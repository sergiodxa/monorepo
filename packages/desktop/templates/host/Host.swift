/**
 * The one place every part of the host reaches: the hidden server view, the open
 * windows, and `emit()`, which sends an event to the server bundle's listeners and to
 * every page as a `desktop:<type>` DOM event.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

@MainActor
final class Host: NSObject, WKNavigationDelegate {
	static let shared = Host()

	private(set) var serverView: WKWebView?
	private(set) var serverReady = false
	/// Open windows, the first one opened first. Closing a window removes it.
	private(set) var windows: [PageWindow] = []
	private let bridge = NativeBridge()
	/// The HTTP server on 127.0.0.1 every page window browses.
	let loopback = Loopback()
	/// The `bun` runtime's server process, started in place of the server view.
	let bunHelper = BunHelper()
	/// Events sent before the server finished loading, delivered once it has.
	private var pendingEvents: [(String, [String: Any])] = []
	/// Runs once the server bundle has installed its handler.
	private var whenReady: [() -> Void] = []

	/// The page view that made the native call being dispatched, or whose request the server
	/// was handling when it made it; `nil` otherwise. Set only while a module's `call` runs
	/// synchronously; read it before any await.
	var callerView: PageView?

	/// The window of {@link callerView}.
	var caller: PageWindow? { callerView?.owner }

	/// The page view showing in `webView`, in any window.
	func view(for webView: WKWebView?) -> PageView? {
		guard let webView else { return nil }
		for page in windows {
			if let view = page.views.first(where: { $0.webView === webView }) { return view }
		}
		return nil
	}

	/// The page view whose id is `id`, in any window.
	func view(id: String) -> PageView? {
		for page in windows {
			if let view = page.views.first(where: { $0.id == id }) { return view }
		}
		return nil
	}

	var mainWindow: PageWindow? { windows.first }

	/// The window the user is working in, else the first one.
	var activeWindow: PageWindow? {
		windows.first { $0.window.isKeyWindow } ?? windows.first
	}

	/// The view the user is working in: the key sheet's or tab's, else the active window's selected one.
	var keyView: PageView? {
		windows.flatMap(\.views).first { $0.hostWindow?.isKeyWindow == true } ?? activeWindow?.selectedView
	}

	/// Whether page windows can load: the router is running and the loopback server listens.
	var pagesReady: Bool { serverReady && loopback.port != nil }

	/// A configuration whose page browses the loopback server and calls native modules. Every
	/// page shares the default data store, so the session cookie reaches every window.
	func pageConfiguration() -> WKWebViewConfiguration {
		let configuration = WKWebViewConfiguration()
		configuration.websiteDataStore = .default()
		configuration.userContentController.addScriptMessageHandler(
			bridge,
			contentWorld: .page,
			name: messageHandlerName
		)
		configuration.userContentController.addUserScript(ContextMenu.userScript())
		configuration.userContentController.addUserScript(CrashReporter.userScript())
		if let rules = NavigationRules.shared {
			configuration.userContentController.addUserScript(rules.userScript())
		}
		return configuration
	}

	/// Starts the loopback server and the hidden server view inside `container`, one pixel
	/// under the page, because WebKit runs a view's scripts reliably only while it is in a window.
	/// The server view loads from the loopback origin too, so it shares the pages' storage.
	func startServer(in container: NSView) {
		if usesBunRuntime {
			loopback.onListening {
				self.bunHelper.start()
				self.loadPendingWindows()
			}
			loopback.start()
			return
		}
		loopback.onListening {
			self.loadServerView()
			self.loadPendingWindows()
		}
		loopback.start()
		let configuration = WKWebViewConfiguration()
		configuration.websiteDataStore = .default()
		configuration.userContentController.addScriptMessageHandler(
			bridge,
			contentWorld: .page,
			name: messageHandlerName
		)
		configuration.userContentController.addUserScript(CrashReporter.userScript())
		let server = WKWebView(frame: NSRect(x: 0, y: 0, width: 1, height: 1), configuration: configuration)
		server.navigationDelegate = self
		server.isInspectable = debugMode
		server.alphaValue = 0
		container.addSubview(server, positioned: .below, relativeTo: nil)
		serverView = server
	}

	/// Loads the server view's page through the session exchange, so its own requests, the
	/// bundle's chunks and any same-origin `fetch()`, carry the launch's cookie.
	private func loadServerView() {
		guard let serverView, let url = loopback.entryURL(serverPagePath) else { return }
		serverView.load(URLRequest(url: url))
	}

	/// Runs `action` now when the server is ready, else once it is.
	func onReady(_ action: @escaping () -> Void) {
		if serverReady { action() } else { whenReady.append(action) }
	}

	/// Opens a window on `path`, as a tab of `tabWith` when given, and keeps it listed until it
	/// closes; `restoring` holds the navigation tabs a previous launch saved for it.
	@discardableResult
	func openWindow(
		path: String = "/",
		main: Bool = false,
		style: WindowStyle = .configured,
		tabWith: PageWindow? = nil,
		restoring: [String: Any]? = nil
	) -> PageWindow {
		let page = PageWindow(
			path: path,
			main: main || windows.isEmpty,
			style: style,
			tabWith: tabWith,
			restoring: restoring
		)
		windows.append(page)
		return page
	}

	func windowClosed(_ page: PageWindow) {
		windows.removeAll { $0 === page }
	}

	/// Shows `path` in the active window where the path rules send it, opening one when none is open.
	func navigate(_ path: String) {
		if let window = activeWindow {
			window.visit(path)
			window.window.makeKeyAndOrderFront(nil)
		} else {
			openWindow(path: path)
		}
		NSApp.activate()
	}

	/// Sends `type` to the server bundle's `on(type, …)` listeners and to every page.
	func emit(_ type: String, _ detail: [String: Any]) {
		guard serverReady, usesBunRuntime || serverView != nil else {
			pendingEvents.append((type, detail))
			return
		}
		Log.write(type == "crash" ? "event crash \(detail)" : "event \(type)")
		if usesBunRuntime { bunHelper.emit(type, detail) }
		serverView?.callAsyncJavaScript(
			"globalThis.\(eventGlobal)?.(type, detail);",
			arguments: ["type": type, "detail": detail],
			in: nil,
			in: .page
		) { _ in }
		for view in windows.flatMap(\.views) {
			view.webView.callAsyncJavaScript(
				"dispatchEvent(new CustomEvent('desktop:' + type, { detail }));",
				arguments: ["type": type, "detail": detail],
				in: nil,
				in: .page
			) { _ in }
		}
	}

	func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
		webView.callAsyncJavaScript(
			"await import(entry); return typeof globalThis.\(handlerGlobal);",
			arguments: ["entry": loopback.origin + serverScriptPath],
			in: nil,
			in: .page
		) { outcome in
			let result = try? outcome.get()
			let error: Error? = if case .failure(let failure) = outcome { failure } else { nil }
			DispatchQueue.main.async {
				if (result as? String) == "function" {
					self.ready()
				} else {
					self.readServerFailure(error)
				}
			}
		}
	}

	func webView(
		_ webView: WKWebView,
		didFailProvisionalNavigation navigation: WKNavigation!,
		withError error: Error
	) {
		Log.write("server failed to load: \(error.localizedDescription)")
		mainWindow?.show(error.localizedDescription)
	}

	func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
		Log.write("server process ended; restarting")
		serverReady = false
		CrashReporter.reportProcessExit(window: nil)
		loadServerView()
	}

	/// The Bun helper listens: requests and events reach it from now on.
	func runtimeReady() {
		ready()
	}

	/// The Bun helper exited: requests answer `503` and events wait until it listens again.
	func runtimeStopped() {
		serverReady = false
	}

	private func ready() {
		serverReady = true
		Log.write("server ready")
		let actions = whenReady
		whenReady = []
		actions.forEach { $0() }
		let events = pendingEvents
		pendingEvents = []
		events.forEach { emit($0.0, $0.1) }
		loadPendingWindows()
	}

	/// Loads the first page of every window that waited for the router and the loopback server.
	private func loadPendingWindows() {
		guard pagesReady else { return }
		windows.filter { !$0.loaded }.forEach { $0.loadInitial() }
	}

	private func readServerFailure(_ error: Error?) {
		let fallback = error.map { "The server script failed: \($0.localizedDescription)" }
			?? "The server script did not install a handler. Does it call serve()?"
		serverView?.evaluateJavaScript("document.body ? document.body.innerText : ''") { result, _ in
			DispatchQueue.main.async {
				let detail = (result as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
				self.mainWindow?.show(detail.isEmpty ? fallback : detail)
				if smokeScript != nil { exit(1) }
			}
		}
	}
}
