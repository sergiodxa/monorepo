/**
 * One window browsing the app's loopback origin, behaving like a browser window: file pickers,
 * alert/confirm/prompt sheets, `window.open` as another window, downloads saved to
 * ~/Downloads, and links to other schemes handed to the app macOS assigns to them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

@MainActor
final class PageWindow: NSObject, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate, NSWindowDelegate {
	/// The next window's `id`. Ids count up from 1 and are never reused in one run.
	private static var nextID = 1

	/// Stable for the life of the window, so TypeScript can name it in `windows.*` calls.
	let id: Int
	let window: NSWindow
	let webView: WKWebView
	let main: Bool
	private let path: String
	/// Whether the first page was requested; it waits for the server to be ready.
	private(set) var loaded = false
	private var pageLoads = 0
	/// A title set through `windows.setTitle`, kept over the page's `<title>`.
	var fixedTitle: String? {
		didSet { window.title = fixedTitle ?? pageTitle }
	}
	/// Where each running download is being written, and the URL it came from.
	private var downloads: [ObjectIdentifier: (url: String, path: String?)] = [:]
	/// The `resize` and `move` events waiting for the window to hold still.
	private var settling: [String: DispatchWorkItem] = [:]
	/// Follows the page's `<title>`, which a client navigation changes without a page load.
	private var titleObservation: NSKeyValueObservation?

	/// The key the main window's full-screen state is kept under between launches.
	private var fullScreenKey: String { "\(appName) Window FullScreen" }

	/// Opens on `path` with `style`'s title bar and background, the config's by default,
	/// as a tab of `tabWith` when one is given.
	init(path: String, main: Bool, style: WindowStyle = .configured, tabWith: PageWindow? = nil) {
		self.path = path
		self.main = main
		id = PageWindow.nextID
		PageWindow.nextID += 1
		let spec = appConfig?.window
		webView = WKWebView(frame: .zero, configuration: Host.shared.pageConfiguration())
		window = NSWindow(
			contentRect: NSRect(x: 0, y: 0, width: spec?.width ?? 880, height: spec?.height ?? 640),
			styleMask: style.styleMask,
			backing: .buffered,
			defer: false
		)
		super.init()
		webView.navigationDelegate = self
		webView.uiDelegate = self
		webView.allowsBackForwardNavigationGestures = true
		webView.isInspectable = debugMode
		window.title = appName
		window.isReleasedWhenClosed = false
		window.backgroundColor = .windowBackgroundColor
		window.delegate = self
		style.apply(to: window)
		WindowTabs.configure(window)
		if let minWidth = spec?.minWidth, let minHeight = spec?.minHeight {
			window.contentMinSize = NSSize(width: minWidth, height: minHeight)
			window.minFullScreenContentSize = window.contentMinSize
		}
		let contentSize = window.contentRect(forFrameRect: window.frame).size
		let container = PageContainer(frame: NSRect(origin: .zero, size: contentSize), page: webView)
		window.contentView = container
		if let material = style.material {
			let effect = NSVisualEffectView(frame: container.bounds)
			effect.material = material
			effect.blendingMode = .behindWindow
			effect.state = .followsWindowActiveState
			effect.autoresizingMask = [.width, .height]
			container.addSubview(effect)
			webView.setValue(false, forKey: "drawsBackground")
			webView.underPageBackgroundColor = .clear
		}
		webView.frame = container.bounds
		webView.autoresizingMask = [.width, .height]
		container.addSubview(webView)
		DragRegions.install(in: webView, for: window)
		titleObservation = webView.observe(\.title) { [weak self] _, _ in
			MainActor.assumeIsolated {
				guard let self else { return }
				self.window.title = self.fixedTitle ?? self.pageTitle
			}
		}
		FileDrop.install(in: webView)
		if let tabWith {
			tabWith.window.addTabbedWindow(window, ordered: .above)
		} else if main {
			window.setFrameAutosaveName("\(appName) Window")
			if !window.setFrameUsingName("\(appName) Window") { window.center() }
		} else {
			window.cascadeTopLeft(from: NSApp.keyWindow?.frame.origin ?? .zero)
		}
		window.makeKeyAndOrderFront(nil)
		if main, UserDefaults.standard.bool(forKey: fullScreenKey) {
			DispatchQueue.main.async { self.window.toggleFullScreen(nil) }
		}
		if Host.shared.pagesReady { loadInitial() }
	}

	/// The view the hidden server view lives in, which only the main window hosts.
	var container: NSView? { window.contentView }

	/// The page's path and query on the app's origin, or the path the window opened on.
	var currentPath: String {
		guard let url = webView.url, Host.shared.loopback.isAppURL(url) else { return path }
		var components = URLComponents(string: Host.shared.loopback.appPath(url))
		components?.fragment = nil
		return components?.string ?? path
	}

	private var pageTitle: String {
		webView.title.flatMap { $0.isEmpty ? nil : $0 } ?? appName
	}

	func loadInitial() {
		loaded = true
		load(path: path)
	}

	/// Loads `path` through the loopback server's session exchange, which signs this window
	/// in with the launch's cookie before it lands on the page.
	func load(path: String) {
		guard let url = Host.shared.loopback.entryURL(path.hasPrefix("/") ? path : "/" + path) else { return }
		loaded = true
		webView.load(URLRequest(url: url))
	}

	/// Resizes the window's content area, keeping its top-left corner where it is.
	func setContentSize(width: Double, height: Double) {
		var frame = window.frameRect(forContentRect: NSRect(x: 0, y: 0, width: width, height: height))
		frame.origin = NSPoint(x: window.frame.minX, y: window.frame.maxY - frame.height)
		window.setFrame(frame, display: true, animate: false)
	}

	/// Replaces the page with `message`, for failures the router cannot render.
	func show(_ message: String) {
		Log.write("show: \(message)")
		let html = """
		<!DOCTYPE html><meta charset="utf-8"><title>\(escapeHTML(appName))</title>
		<body style="font: 16px ui-sans-serif; padding: 2rem"><pre>\(escapeHTML(message))</pre>
		"""
		webView.loadHTMLString(html, baseURL: nil)
	}

	/// Sends the `window` event for this window in `state`.
	private func emitState(_ state: String) {
		Host.shared.emit("window", ["id": id, "state": state])
	}

	/// Sends `state` once the window has held still for 250ms, so a drag or a resize
	/// reports where it ended instead of every step on the way.
	private func emitSettled(_ state: String) {
		settling[state]?.cancel()
		let work = DispatchWorkItem { [weak self] in
			MainActor.assumeIsolated {
				guard let self else { return }
				self.settling[state] = nil
				self.emitState(state)
			}
		}
		settling[state] = work
		DispatchQueue.main.asyncAfter(deadline: .now() + 0.25, execute: work)
	}

	/// The tab bar's "+" button, which AppKit shows because this responder handles it.
	@objc func newWindowForTab(_ sender: Any?) {
		WindowTabs.newTab(from: self)
	}

	func windowWillClose(_ notification: Notification) {
		window.userActivity?.invalidate()
		window.userActivity = nil
		settling.values.forEach { $0.cancel() }
		settling = [:]
		emitState("close")
		Host.shared.windowClosed(self)
	}

	/// The window's `activity.set` activity becomes current whenever the user returns to it.
	func windowDidBecomeKey(_ notification: Notification) {
		window.userActivity?.becomeCurrent()
		emitState("focus")
	}

	func windowDidResignKey(_ notification: Notification) {
		emitState("blur")
	}

	/// A live resize reports once, when the user lets go.
	func windowDidResize(_ notification: Notification) {
		if !window.inLiveResize { emitSettled("resize") }
	}

	func windowDidEndLiveResize(_ notification: Notification) {
		settling.removeValue(forKey: "resize")?.cancel()
		emitState("resize")
	}

	func windowDidMove(_ notification: Notification) {
		emitSettled("move")
	}

	func windowDidMiniaturize(_ notification: Notification) {
		emitState("minimize")
	}

	func windowDidDeminiaturize(_ notification: Notification) {
		emitState("restore")
	}

	/// The main window reopens in full screen when it was left there.
	func windowDidEnterFullScreen(_ notification: Notification) {
		if main { UserDefaults.standard.set(true, forKey: fullScreenKey) }
		emitState("fullscreen")
	}

	/// Leaving full screen reports `restore`, the window back to its own frame.
	func windowDidExitFullScreen(_ notification: Notification) {
		if main { UserDefaults.standard.set(false, forKey: fullScreenKey) }
		emitState("restore")
	}

	func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
		pageLoads += 1
		let load = pageLoads
		window.title = fixedTitle ?? pageTitle
		guard debugMode, main else { return }
		webView.evaluateJavaScript("document.body ? document.body.innerText : ''") { result, _ in
			DispatchQueue.main.async {
				let text = result as? String ?? ""
				Log.write("page \(load) \(webView.url?.absoluteString ?? ""):\n\(text)")
				Smoke.snapshot(webView, load: load) {
					Smoke.run(webView, load: load)
				}
			}
		}
	}

	/// Keeps the window on the app: a link or redirect to `https:`, `mailto:` and the
	/// like opens in the app macOS assigns to it. Subframes load where they point, and
	/// an `<a download>` becomes a download.
	func webView(
		_ webView: WKWebView,
		decidePolicyFor navigationAction: WKNavigationAction,
		decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void
	) {
		if navigationAction.shouldPerformDownload {
			decisionHandler(.download)
			return
		}
		guard let url = navigationAction.request.url else {
			decisionHandler(.allow)
			return
		}
		let scheme = url.scheme?.lowercased() ?? ""
		let subframe = navigationAction.targetFrame.map { !$0.isMainFrame } ?? false
		if Host.shared.loopback.isAppURL(url) || windowSchemes.contains(scheme) || subframe {
			decisionHandler(.allow)
			return
		}
		openExternally(url)
		decisionHandler(.cancel)
	}

	/// A response the window cannot show, or one sent as an attachment, is downloaded.
	func webView(
		_ webView: WKWebView,
		decidePolicyFor navigationResponse: WKNavigationResponse,
		decisionHandler: @escaping @MainActor (WKNavigationResponsePolicy) -> Void
	) {
		let disposition = (navigationResponse.response as? HTTPURLResponse)?
			.value(forHTTPHeaderField: "Content-Disposition")?.lowercased() ?? ""
		let attachment = disposition.hasPrefix("attachment")
		if navigationResponse.isForMainFrame, attachment || !navigationResponse.canShowMIMEType {
			decisionHandler(.download)
		} else {
			decisionHandler(.allow)
		}
	}

	func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
		track(download, from: navigationAction.request.url)
	}

	func webView(
		_ webView: WKWebView,
		navigationResponse: WKNavigationResponse,
		didBecome download: WKDownload
	) {
		track(download, from: navigationResponse.response.url)
	}

	func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
		Log.write("navigation failed: \(error.localizedDescription)")
	}

	func webView(
		_ webView: WKWebView,
		didFailProvisionalNavigation navigation: WKNavigation!,
		withError error: Error
	) {
		Log.write("provisional navigation failed: \(error.localizedDescription)")
	}

	/// A crashed page process takes only the page with it; reloading asks the router again.
	func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
		Log.write("page process ended; reloading")
		CrashReporter.reportProcessExit(window: id)
		webView.reload()
	}

	/// `window.open`, `target="_blank"` and "Open Link in New Window" open an app path in
	/// a new window and anything else in its own app. The page receives `null`, and a
	/// request with no URL opens nothing, so no blank window appears.
	func webView(
		_ webView: WKWebView,
		createWebViewWith configuration: WKWebViewConfiguration,
		for navigationAction: WKNavigationAction,
		windowFeatures: WKWindowFeatures
	) -> WKWebView? {
		guard let url = navigationAction.request.url, url.absoluteString != "about:blank" else {
			return nil
		}
		guard Host.shared.loopback.isAppURL(url) else {
			if windowSchemes.contains(url.scheme?.lowercased() ?? "") { return nil }
			openExternally(url)
			return nil
		}
		let page = Host.shared.openWindow(path: Host.shared.loopback.appPath(url))
		if let width = windowFeatures.width?.doubleValue, let height = windowFeatures.height?.doubleValue {
			page.setContentSize(width: width, height: height)
		}
		return nil
	}

	/// `window.close()` closes the window.
	func webViewDidClose(_ webView: WKWebView) {
		window.close()
	}

	/// `<input type="file">` opens a picker as a sheet on this window.
	func webView(
		_ webView: WKWebView,
		runOpenPanelWith parameters: WKOpenPanelParameters,
		initiatedByFrame frame: WKFrameInfo,
		completionHandler: @escaping @MainActor ([URL]?) -> Void
	) {
		let panel = NSOpenPanel()
		panel.canChooseFiles = true
		panel.canChooseDirectories = parameters.allowsDirectories
		panel.allowsMultipleSelection = parameters.allowsMultipleSelection
		panel.beginSheetModal(for: window) { response in
			MainActor.assumeIsolated {
				completionHandler(response == .OK ? panel.urls : nil)
			}
		}
	}

	func webView(
		_ webView: WKWebView,
		runJavaScriptAlertPanelWithMessage message: String,
		initiatedByFrame frame: WKFrameInfo,
		completionHandler: @escaping @MainActor () -> Void
	) {
		let alert = pageAlert(message)
		alert.addButton(withTitle: "OK")
		alert.beginSheetModal(for: window) { _ in
			MainActor.assumeIsolated { completionHandler() }
		}
	}

	func webView(
		_ webView: WKWebView,
		runJavaScriptConfirmPanelWithMessage message: String,
		initiatedByFrame frame: WKFrameInfo,
		completionHandler: @escaping @MainActor (Bool) -> Void
	) {
		let alert = pageAlert(message)
		alert.addButton(withTitle: "OK")
		alert.addButton(withTitle: "Cancel")
		alert.beginSheetModal(for: window) { response in
			MainActor.assumeIsolated { completionHandler(response == .alertFirstButtonReturn) }
		}
	}

	func webView(
		_ webView: WKWebView,
		runJavaScriptTextInputPanelWithPrompt prompt: String,
		defaultText: String?,
		initiatedByFrame frame: WKFrameInfo,
		completionHandler: @escaping @MainActor (String?) -> Void
	) {
		let alert = pageAlert(prompt)
		alert.addButton(withTitle: "OK")
		alert.addButton(withTitle: "Cancel")
		let field = NSTextField(frame: NSRect(x: 0, y: 0, width: 260, height: 24))
		field.stringValue = defaultText ?? ""
		alert.accessoryView = field
		alert.window.initialFirstResponder = field
		alert.beginSheetModal(for: window) { response in
			MainActor.assumeIsolated {
				completionHandler(response == .alertFirstButtonReturn ? field.stringValue : nil)
			}
		}
	}

	/// An alert titled with the page's message, as the window's sheet.
	private func pageAlert(_ message: String) -> NSAlert {
		let alert = NSAlert()
		alert.messageText = message
		alert.alertStyle = .informational
		return alert
	}

	private func track(_ download: WKDownload, from url: URL?) {
		download.delegate = self
		downloads[ObjectIdentifier(download)] = (url?.absoluteString ?? "", nil)
	}

	/// Saves into ~/Downloads under the suggested name, numbered when that name is taken.
	func download(
		_ download: WKDownload,
		decideDestinationUsing response: URLResponse,
		suggestedFilename: String,
		completionHandler: @escaping @MainActor (URL?) -> Void
	) {
		let folder = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first
			?? FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Downloads")
		let destination = uniqueFile(in: folder, named: suggestedFilename)
		let id = ObjectIdentifier(download)
		downloads[id] = (downloads[id]?.url ?? response.url?.absoluteString ?? "", destination.path)
		Log.write("download to \(destination.path)")
		completionHandler(destination)
	}

	func downloadDidFinish(_ download: WKDownload) {
		guard let entry = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
		if let path = entry.path {
			DistributedNotificationCenter.default().post(
				name: Notification.Name("com.apple.DownloadFileFinished"),
				object: path
			)
		}
		Host.shared.emit("download", ["path": entry.path ?? NSNull(), "url": entry.url, "state": "finished"])
	}

	func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
		let entry = downloads.removeValue(forKey: ObjectIdentifier(download))
		Log.write("download failed: \(error.localizedDescription)")
		Host.shared.emit(
			"download",
			["path": entry?.path ?? NSNull(), "url": entry?.url ?? "", "state": "failed"]
		)
	}

	/// A file in `folder` named after `suggested` that does not exist yet: `name.ext`,
	/// then `name 2.ext`, `name 3.ext`…, with path separators in the name made dashes.
	private func uniqueFile(in folder: URL, named suggested: String) -> URL {
		let cleaned = suggested
			.replacingOccurrences(of: "/", with: "-")
			.replacingOccurrences(of: ":", with: "-")
			.trimmingCharacters(in: .whitespacesAndNewlines)
		let name = cleaned.isEmpty || cleaned.hasPrefix(".") ? "download\(cleaned)" : cleaned
		let base = (name as NSString).deletingPathExtension
		let ext = (name as NSString).pathExtension
		var candidate = folder.appendingPathComponent(name)
		var number = 2
		while FileManager.default.fileExists(atPath: candidate.path) {
			let numbered = ext.isEmpty ? "\(base) \(number)" : "\(base) \(number).\(ext)"
			candidate = folder.appendingPathComponent(numbered)
			number += 1
		}
		return candidate
	}
}

/// Hands a link the window does not show to its default app. A smoke run only logs it, so
/// checking an outside link leaves no dialog behind for a scheme no app opens.
@MainActor
func openExternally(_ url: URL) {
	Log.write("open externally: \(url.absoluteString)")
	if smokeScript == nil { NSWorkspace.shared.open(url) }
}
