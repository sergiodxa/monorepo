/**
 * One web view browsing the app's loopback origin, as a window's only page, one of its tabs
 * or a sheet: file pickers, alert sheets, `window.open` as another window, downloads saved to
 * ~/Downloads, links to other schemes handed to their apps, and the window's path rules.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

@MainActor
final class PageView: NSObject, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
	/// What the view is to its window: the only page, the tab with this key, or a sheet.
	enum Role {
		case page
		case tab(String)
		case sheet
	}

	/// Opaque and unique; the view's requests carry it, so the server knows which view sent one.
	let id = UUID().uuidString.lowercased()
	let role: Role
	let webView: WKWebView
	/// The view the window shows: the page with the find bar above it.
	let container: PageContainer
	private(set) weak var owner: PageWindow?
	/// The window the view's sheets and panels attach to: its own window, or the sheet's.
	private(set) weak var hostWindow: NSWindow?
	/// The path the view opened on, reported until the page has an app URL of its own.
	private var path: String
	/// A load asked for before the router was ready, run once it is.
	private var pending: (() -> Void)?
	private var pageLoads = 0
	/// Where each running download is being written, and the URL it came from.
	private var downloads: [ObjectIdentifier: (url: String, path: String?)] = [:]
	private var observations: [NSKeyValueObservation] = []
	/// The last path a `visit` event reported, so a same-path change reports nothing.
	private var reportedPath: String?

	/// The user-agent token that carries the view id to the loopback server.
	static let userAgentToken = "SdxcView/"

	init(role: Role, owner: PageWindow, window: NSWindow, path: String, material: NSVisualEffectView.Material?) {
		self.role = role
		self.owner = owner
		self.hostWindow = window
		self.path = path
		let configuration = Host.shared.pageConfiguration()
		let base = configuration.applicationNameForUserAgent ?? ""
		configuration.applicationNameForUserAgent = "\(base) \(Self.userAgentToken)\(id)"
			.trimmingCharacters(in: .whitespaces)
		webView = WKWebView(frame: .zero, configuration: configuration)
		container = PageContainer(frame: NSRect(x: 0, y: 0, width: 800, height: 600), page: webView)
		super.init()
		webView.navigationDelegate = self
		webView.uiDelegate = self
		webView.allowsBackForwardNavigationGestures = true
		webView.isInspectable = debugMode
		container.autoresizingMask = [.width, .height]
		if let material {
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
		FileDrop.install(in: webView)
		observations = [
			webView.observe(\.title) { [weak self] _, _ in
				MainActor.assumeIsolated { self.map { $0.owner?.viewTitleChanged($0) } }
			},
			webView.observe(\.url) { [weak self] _, _ in
				MainActor.assumeIsolated { self?.urlChanged() }
			},
			webView.observe(\.canGoBack) { [weak self] _, _ in
				MainActor.assumeIsolated { self.map { $0.owner?.viewHistoryChanged($0) } }
			},
			webView.observe(\.canGoForward) { [weak self] _, _ in
				MainActor.assumeIsolated { self.map { $0.owner?.viewHistoryChanged($0) } }
			},
		]
	}

	/// The tab's key, or `nil` for a window's only page and for a sheet.
	var tabKey: String? {
		if case .tab(let key) = role { return key }
		return nil
	}

	var isSheet: Bool {
		if case .sheet = role { return true }
		return false
	}

	/// The page's path and query on the app's origin, or the path the view opened on.
	var currentPath: String {
		guard let url = webView.url, Host.shared.loopback.isAppURL(url) else { return path }
		var components = URLComponents(string: Host.shared.loopback.appPath(url))
		components?.fragment = nil
		return components?.string ?? path
	}

	/// The page's `<title>`, or the app's name before it has one.
	var title: String {
		webView.title.flatMap { $0.isEmpty ? nil : $0 } ?? appName
	}

	/// Loads `path` through the loopback server's session exchange, which signs the view in
	/// with the launch's cookie before it lands on the page; before the router runs it waits.
	func load(path: String) {
		let path = path.hasPrefix("/") ? path : "/" + path
		self.path = path
		runWhenReady { [weak self] in
			guard let self, let url = Host.shared.loopback.entryURL(path) else { return }
			self.webView.load(URLRequest(url: url))
		}
	}

	/// Puts back the history `state` held, on `origin`; a state saved on another origin, from a
	/// launch whose port differed, loads `fallback` instead.
	func restore(_ state: Data, origin: String?, fallback: String) {
		path = fallback
		runWhenReady { [weak self] in
			guard let self else { return }
			guard origin == Host.shared.loopback.origin else { return self.load(path: fallback) }
			Host.shared.loopback.installSessionCookie {
				self.webView.interactionState = state
			}
		}
	}

	/// Navigates to `path` in place: a GET through the page's Navigation API, which Remix's
	/// client navigation handles, else a full load; a form body loads as a POST.
	func navigate(_ path: String, replace: Bool = false, form: FormSubmission? = nil) {
		if let form, form.method != "GET" { return submit(path, form) }
		guard Host.shared.pagesReady, let url = webView.url, Host.shared.loopback.isAppURL(url) else {
			return load(path: path)
		}
		webView.callAsyncJavaScript(
			"""
			if (!globalThis.navigation?.navigate) return false;
			navigation.navigate(url, { history });
			return true;
			""",
			arguments: ["url": path, "history": replace ? "replace" : "push"],
			in: nil,
			in: .page
		) { [weak self] result in
			MainActor.assumeIsolated {
				if (try? result.get()) as? Bool != true { self?.load(path: path) }
			}
		}
	}

	/// Submits `form` to `path` from a document on the app's origin, so the request carries the
	/// page's `Origin` as a person's submission does: through the page it shows, else through a
	/// one-off document that submits while it loads and so leaves no history entry of its own.
	private func submit(_ path: String, _ form: FormSubmission) {
		self.path = path
		let script = """
			const form = document.createElement("form");
			form.method = method;
			form.action = action;
			for (const [name, value] of new URLSearchParams(body)) {
				const input = document.createElement("input");
				input.type = "hidden";
				input.name = name;
				input.value = value;
				form.append(input);
			}
			document.body.append(form);
			HTMLFormElement.prototype.submit.call(form);
			"""
		if let url = webView.url, Host.shared.loopback.isAppURL(url) {
			webView.callAsyncJavaScript(
				script,
				arguments: ["method": form.method, "action": path, "body": form.body],
				in: nil,
				in: .page
			) { _ in }
			return
		}
		runWhenReady { [weak self] in
			Host.shared.loopback.installSessionCookie {
				guard let self, let base = URL(string: Host.shared.loopback.origin + "/") else { return }
				let arguments = (try? JSONSerialization.data(withJSONObject: [form.method, path, form.body]))
					.flatMap { String(data: $0, encoding: .utf8) } ?? "[]"
				let html = """
					<!DOCTYPE html><meta charset="utf-8"><body><script>
					const [method, action, body] = \(arguments.replacingOccurrences(of: "<", with: "\\u003c"));
					\(script)
					</script>
					"""
				self.webView.loadHTMLString(html, baseURL: base)
			}
		}
	}

	/// Runs the load that waited for the router, now that it is ready.
	func loadPending() {
		let action = pending
		pending = nil
		action?()
	}

	/// Stops the page and takes the view out of its window, for an unloaded tab or a closed sheet.
	func close() {
		pending = nil
		observations.forEach { $0.invalidate() }
		observations = []
		webView.stopLoading()
		webView.navigationDelegate = nil
		webView.uiDelegate = nil
		(nativeModules["maps"] as? MapsModule)?.detachAll(from: webView)
		container.removeFromSuperview()
	}

	/// Runs `action` now when pages can load, else once they can.
	private func runWhenReady(_ action: @escaping () -> Void) {
		if Host.shared.pagesReady {
			action()
		} else {
			pending = action
		}
	}

	/// Reports a `visit` once the page lands on a new app path, client navigations included.
	private func urlChanged() {
		guard let url = webView.url, Host.shared.loopback.isAppURL(url) else { return }
		let current = currentPath
		guard current != reportedPath, !current.hasPrefix("/__desktop/") else { return }
		reportedPath = current
		owner?.viewVisited(self)
	}

	/// A new document takes the old one's live maps with it, since no script is left to abort them.
	func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
		(nativeModules["maps"] as? MapsModule)?.detachAll(from: webView)
	}

	func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
		pageLoads += 1
		let load = pageLoads
		owner?.viewTitleChanged(self)
		guard debugMode, owner?.main == true, owner?.smokeView === self else { return }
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

	/// Keeps the view on the app: a link or redirect to `https:`, `mailto:` and the like opens
	/// in the app macOS assigns to it, a followed link or form the path rules send elsewhere
	/// opens there, subframes load where they point, and an `<a download>` becomes a download.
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
		if Host.shared.loopback.isAppURL(url), !subframe, routedElsewhere(navigationAction, url) {
			decisionHandler(.cancel)
			return
		}
		if Host.shared.loopback.isAppURL(url) || windowSchemes.contains(scheme) || subframe {
			decisionHandler(.allow)
			return
		}
		openExternally(url)
		decisionHandler(.cancel)
	}

	/// Sends a followed link or submitted GET form to where the path rules put it, when that is
	/// another tab, a sheet, the Settings window or a new window; the page script handles them
	/// first, so this catches a page whose script did not run.
	private func routedElsewhere(_ action: WKNavigationAction, _ url: URL) -> Bool {
		guard let owner, let rules = NavigationRules.shared,
			action.navigationType == .linkActivated
				|| (action.navigationType == .formSubmitted && action.request.httpMethod == "GET")
		else { return false }
		let path = Host.shared.loopback.appPath(url)
		let target = rules.target(for: path)
		switch target {
		case .push, .replace: return false
		case .tab(let key) where key == tabKey: return false
		default:
			owner.route(path, to: target, from: self)
			return true
		}
	}

	/// A response the view cannot show, or one sent as an attachment, is downloaded.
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
		CrashReporter.reportProcessExit(window: owner?.id)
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

	/// `window.close()` closes a sheet as cancelled, and any other view's window.
	func webViewDidClose(_ webView: WKWebView) {
		if isSheet {
			owner?.closeSheet(of: self, with: .cancelled("The sheet closed itself."))
		} else {
			owner?.window.close()
		}
	}

	/// `<input type="file">` opens a picker as a sheet on this view's window.
	func webView(
		_ webView: WKWebView,
		runOpenPanelWith parameters: WKOpenPanelParameters,
		initiatedByFrame frame: WKFrameInfo,
		completionHandler: @escaping @MainActor ([URL]?) -> Void
	) {
		guard let window = hostWindow else { return completionHandler(nil) }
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
		guard let window = hostWindow else { return completionHandler() }
		let alert = pageAlert(message)
		alert.addButton(withTitle: hostText("OK"))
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
		guard let window = hostWindow else { return completionHandler(false) }
		let alert = pageAlert(message)
		alert.addButton(withTitle: hostText("OK"))
		alert.addButton(withTitle: hostText("Cancel"))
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
		guard let window = hostWindow else { return completionHandler(nil) }
		let alert = pageAlert(prompt)
		alert.addButton(withTitle: hostText("OK"))
		alert.addButton(withTitle: hostText("Cancel"))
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

/// A form a page script handed to the host: its method and its fields URL-encoded.
struct FormSubmission {
	let method: String
	let body: String
}

/// Hands a link the window does not show to its default app. A smoke run only logs it, so
/// checking an outside link leaves no dialog behind for a scheme no app opens.
@MainActor
func openExternally(_ url: URL) {
	Log.write("open externally: \(url.absoluteString)")
	if smokeScript == nil { NSWorkspace.shared.open(url) }
}
