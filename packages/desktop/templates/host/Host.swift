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
	private let serverFiles = ServerFiles()
	private let bridge = NativeBridge()
	let appScheme = AppScheme()
	/// Events sent before the server finished loading, delivered once it has.
	private var pendingEvents: [(String, [String: Any])] = []
	/// Runs once the server bundle has installed its handler.
	private var whenReady: [() -> Void] = []

	/// The window whose page made the native call being dispatched, `nil` for the server
	/// view. Set only while a module's `call` runs synchronously; read it before any await.
	var caller: PageWindow?

	var mainWindow: PageWindow? { windows.first }

	/// The window the user is working in, else the first one.
	var activeWindow: PageWindow? {
		windows.first { $0.window.isKeyWindow } ?? windows.first
	}

	/// A configuration whose page can browse `app://` and call native modules.
	func pageConfiguration() -> WKWebViewConfiguration {
		let configuration = WKWebViewConfiguration()
		configuration.setURLSchemeHandler(appScheme, forURLScheme: "app")
		configuration.userContentController.addScriptMessageHandler(
			bridge,
			contentWorld: .page,
			name: messageHandlerName
		)
		configuration.userContentController.addUserScript(ContextMenu.userScript())
		configuration.userContentController.addUserScript(SocketShim.userScript())
		configuration.userContentController.addUserScript(CrashReporter.userScript())
		return configuration
	}

	/// Starts the hidden server view inside `container`, one pixel under the page,
	/// because WebKit runs a view's scripts reliably only while it is in a window.
	func startServer(in container: NSView) {
		let configuration = WKWebViewConfiguration()
		configuration.websiteDataStore = .default()
		configuration.setURLSchemeHandler(serverFiles, forURLScheme: "server")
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
		guard let url = URL(string: serverEntry) else { return }
		server.load(URLRequest(url: url))
	}

	/// Runs `action` now when the server is ready, else once it is.
	func onReady(_ action: @escaping () -> Void) {
		if serverReady { action() } else { whenReady.append(action) }
	}

	/// Opens a window on `path`, as a tab of `tabWith` when given, and keeps it listed until it closes.
	@discardableResult
	func openWindow(
		path: String = "/",
		main: Bool = false,
		style: WindowStyle = .configured,
		tabWith: PageWindow? = nil
	) -> PageWindow {
		let page = PageWindow(path: path, main: main || windows.isEmpty, style: style, tabWith: tabWith)
		windows.append(page)
		return page
	}

	func windowClosed(_ page: PageWindow) {
		windows.removeAll { $0 === page }
	}

	/// Shows `path` in the active window, opening one when none is open.
	func navigate(_ path: String) {
		if let window = activeWindow {
			window.load(path: path)
			window.window.makeKeyAndOrderFront(nil)
		} else {
			openWindow(path: path)
		}
		NSApp.activate()
	}

	/// Sends `type` to the server bundle's `on(type, …)` listeners and to every page.
	func emit(_ type: String, _ detail: [String: Any]) {
		guard serverReady, let serverView else {
			pendingEvents.append((type, detail))
			return
		}
		Log.write(type == "crash" ? "event crash \(detail)" : "event \(type)")
		serverView.callAsyncJavaScript(
			"globalThis.\(eventGlobal)?.(type, detail);",
			arguments: ["type": type, "detail": detail],
			in: nil,
			in: .page
		) { _ in }
		for page in windows {
			page.webView.callAsyncJavaScript(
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
			arguments: ["entry": serverScript],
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
		guard let url = URL(string: serverEntry) else { return }
		webView.load(URLRequest(url: url))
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
