/**
 * The native window `sdxc-desktop build` compiles. A hidden WKWebView loads the app's
 * server bundle from `server://local/` and installs a handler on `globalThis`. The
 * visible WKWebView loads `app://local/`, and this process forwards each request to
 * that handler over `callAsyncJavaScript`. Nothing listens on a TCP port.
 *
 * Files under `/assets/` are answered from the bundle's `Resources/assets` before the
 * router is asked, the way a CDN sits in front of a server. The server view sits one
 * pixel under the page because WebKit runs a view's scripts reliably only in a window,
 * and request bodies are read off the main thread so a large upload keeps it drawing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

/// The origin the visible window browses. The router matches on the path.
private let windowOrigin = "app://local/"

/// The page the hidden view loads. The host then imports `serverScript` into it,
/// so readiness is the import settling and a failed import comes back with its reason.
private let serverEntry = "server://local/index.html"

/// The server bundle `sdxc-desktop build` writes. Its chunks load from the same origin.
private let serverScript = "server://local/server.js"

/// The `globalThis` property `serve()` installs and every request calls.
private let handlerGlobal = "__sdxcDesktop"

/// Schemes the window loads itself. Anything else opens in the app macOS assigns to it.
private let windowSchemes: Set<String> = ["app", "about", "blob", "data"]

/// The path prefix answered from `Resources/assets`.
private let assetPrefix = "/assets/"

/// Content types by file extension, for the files the bundle serves itself.
private let contentTypes: [String: String] = [
	"html": "text/html; charset=utf-8",
	"js": "text/javascript; charset=utf-8",
	"mjs": "text/javascript; charset=utf-8",
	"css": "text/css; charset=utf-8",
	"json": "application/json",
	"map": "application/json",
	"svg": "image/svg+xml",
	"png": "image/png",
	"jpg": "image/jpeg",
	"jpeg": "image/jpeg",
	"gif": "image/gif",
	"webp": "image/webp",
	"ico": "image/x-icon",
	"woff": "font/woff",
	"woff2": "font/woff2",
	"txt": "text/plain; charset=utf-8",
	"wasm": "application/wasm",
]

private let environment = ProcessInfo.processInfo.environment

/// `DESKTOP_SMOKE=<file.js>` runs that script in the window after every page load. It
/// defines `globalThis.__desktopSmoke = async (load) => …`, called with 1, 2, … per page,
/// which may return `"done"` to quit with status 0, or a string starting with `"fail"`
/// to quit with status 1.
private let smokeScript = environment["DESKTOP_SMOKE"].flatMap { path in
	try? String(contentsOfFile: path, encoding: .utf8)
}

/// `DESKTOP_DEBUG=1` (or a smoke run) writes the request trace and page text to a log in
/// the temporary directory and lets Safari's Develop menu attach to both web views.
private let debugMode = smokeScript != nil || environment["DESKTOP_DEBUG"] == "1"

/// The app's name, as `sdxc-desktop build` wrote it into `Info.plist`.
private let appName =
	Bundle.main.object(forInfoDictionaryKey: "CFBundleName") as? String ?? "App"

/// Retains the delegate for the life of the process. `NSApplication` holds it weakly.
private let delegate = AppDelegate()

private let application = NSApplication.shared
application.setActivationPolicy(.regular)
application.delegate = delegate
application.run()

/// Answers `server://` from `Resources/server`, so the server bundle can import its chunks.
/// WebKit loads module scripts in CORS mode and a custom scheme's origin is opaque, so
/// every file allows any origin.
final class ServerFiles: NSObject, WKURLSchemeHandler {
	func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
		guard let url = urlSchemeTask.request.url,
			let file = bundleFile(root: "server", path: url.path),
			let data = try? Data(contentsOf: file)
		else {
			let missing = Data("Not found".utf8)
			reply(urlSchemeTask, status: 404, type: "text/plain; charset=utf-8", body: missing)
			return
		}
		reply(urlSchemeTask, status: 200, type: contentType(file), body: data)
	}

	func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}

	private func reply(_ task: WKURLSchemeTask, status: Int, type: String, body: Data) {
		guard let url = task.request.url,
			let response = HTTPURLResponse(
				url: url,
				statusCode: status,
				httpVersion: "HTTP/1.1",
				headerFields: [
					"Content-Type": type,
					"Cache-Control": "no-cache",
					"Access-Control-Allow-Origin": "*",
				]
			)
		else { return }
		task.didReceive(response)
		task.didReceive(body)
		task.didFinish()
	}
}

/// Builds the window, loads the router, and answers `app://` from it.
final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKURLSchemeHandler {
	private var window: NSWindow?
	private var pageView: WKWebView?
	private var serverView: WKWebView?
	private let serverFiles = ServerFiles()
	private var logHandle: FileHandle?
	/// Tasks WebKit has started and neither stopped nor been answered. Holding each
	/// one keeps its address from being reused by a later task while it is listed.
	private var activeTasks: [ObjectIdentifier: WKURLSchemeTask] = [:]
	private var pageLoads = 0
	private var serverReady = false

	func applicationDidFinishLaunching(_ notification: Notification) {
		openLog()
		log("launch \(appName)")
		NSApp.mainMenu = makeMenu()

		let pageConfiguration = WKWebViewConfiguration()
		pageConfiguration.setURLSchemeHandler(self, forURLScheme: "app")
		let page = WKWebView(frame: .zero, configuration: pageConfiguration)
		page.navigationDelegate = self
		page.allowsBackForwardNavigationGestures = true
		page.isInspectable = debugMode
		pageView = page

		let serverConfiguration = WKWebViewConfiguration()
		serverConfiguration.websiteDataStore = .default()
		serverConfiguration.setURLSchemeHandler(serverFiles, forURLScheme: "server")
		let server = WKWebView(frame: .zero, configuration: serverConfiguration)
		server.navigationDelegate = self
		server.isInspectable = debugMode
		serverView = server

		let window = NSWindow(
			contentRect: NSRect(x: 0, y: 0, width: 880, height: 640),
			styleMask: [.titled, .closable, .miniaturizable, .resizable],
			backing: .buffered,
			defer: false
		)
		window.title = appName
		window.backgroundColor = .windowBackgroundColor
		window.setFrameAutosaveName("\(appName) Window")
		let container = NSView(frame: window.contentLayoutRect)
		window.contentView = container
		page.frame = container.bounds
		page.autoresizingMask = [.width, .height]
		container.addSubview(page)
		server.frame = NSRect(x: 0, y: 0, width: 1, height: 1)
		server.alphaValue = 0
		container.addSubview(server, positioned: .below, relativeTo: page)
		window.center()
		window.makeKeyAndOrderFront(nil)
		self.window = window
		NSApp.activate()

		if smokeScript != nil {
			DispatchQueue.main.asyncAfter(deadline: .now() + 60) {
				self.log("smoke: timed out")
				exit(1)
			}
		}

		guard let url = URL(string: serverEntry) else { return }
		server.load(URLRequest(url: url))
	}

	func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
		true
	}

	func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
		if webView === serverView {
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
						self.serverReady = true
						self.log("server ready")
						guard let url = URL(string: windowOrigin) else { return }
						self.pageView?.load(URLRequest(url: url))
					} else {
						self.readServerFailure(error)
					}
				}
			}
			return
		}
		pageLoads += 1
		let load = pageLoads
		window?.title = webView.title.flatMap { $0.isEmpty ? nil : $0 } ?? appName
		guard debugMode else { return }
		webView.evaluateJavaScript("document.body ? document.body.innerText : ''") { result, _ in
			DispatchQueue.main.async {
				let text = result as? String ?? ""
				self.log("page \(load) \(webView.url?.absoluteString ?? ""):\n\(text)")
				self.snapshot(webView, load: load) {
					self.smoke(webView, load: load)
				}
			}
		}
	}

	/// Writes the painted page next to the log on a smoke run, so a run can be looked
	/// at without screen-recording permission.
	private func snapshot(_ webView: WKWebView, load: Int, then next: @escaping () -> Void) {
		guard smokeScript != nil else { return next() }
		webView.takeSnapshot(with: nil) { image, error in
			DispatchQueue.main.async {
				defer { next() }
				guard let tiff = image?.tiffRepresentation,
					let rep = NSBitmapImageRep(data: tiff),
					let png = rep.representation(using: .png, properties: [:])
				else {
					self.log("snapshot \(load): \(error?.localizedDescription ?? "no image")")
					return
				}
				let file = logDirectory().appendingPathComponent("\(executableName())-page-\(load).png")
				try? png.write(to: file)
				self.log("snapshot \(load) \(file.path)")
			}
		}
	}

	/// Runs the smoke script for page `load` and quits when it says it is finished.
	private func smoke(_ webView: WKWebView, load: Int) {
		guard let script = smokeScript else { return }
		webView.callAsyncJavaScript(
			"\(script)\n;return await globalThis.__desktopSmoke(load);",
			arguments: ["load": load],
			in: nil,
			in: .page
		) { result in
			DispatchQueue.main.async {
				switch result {
				case .success(let value):
					let said = value as? String ?? ""
					self.log("smoke \(load): \(said.isEmpty ? "ok" : said)")
					if said == "done" { exit(0) }
					if said.hasPrefix("fail") { exit(1) }
				case .failure(let error):
					self.log("smoke \(load) failed: \(error.localizedDescription)")
					exit(1)
				}
			}
		}
	}

	/// Keeps the window on the app: a link or redirect to `https:`, `mailto:` and the
	/// like opens in the app macOS assigns to it. Subframes load where they point.
	func webView(
		_ webView: WKWebView,
		decidePolicyFor navigationAction: WKNavigationAction,
		decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void
	) {
		guard webView === pageView, let url = navigationAction.request.url else {
			decisionHandler(.allow)
			return
		}
		let scheme = url.scheme?.lowercased() ?? ""
		let subframe = navigationAction.targetFrame.map { !$0.isMainFrame } ?? false
		if windowSchemes.contains(scheme) || subframe {
			decisionHandler(.allow)
			return
		}
		log("open externally: \(url.absoluteString)")
		NSWorkspace.shared.open(url)
		decisionHandler(.cancel)
	}

	func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
		log("navigation failed: \(error.localizedDescription)")
	}

	func webView(
		_ webView: WKWebView,
		didFailProvisionalNavigation navigation: WKNavigation!,
		withError error: Error
	) {
		log("provisional navigation failed: \(error.localizedDescription)")
		if webView === serverView {
			show(error.localizedDescription)
		}
	}

	func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
		activeTasks[ObjectIdentifier(urlSchemeTask as AnyObject)] = urlSchemeTask
		let request = urlSchemeTask.request
		if let url = request.url, url.path.hasPrefix(assetPrefix),
			let file = bundleFile(root: "assets", path: String(url.path.dropFirst(assetPrefix.count)))
		{
			serveAsset(urlSchemeTask, file: file)
			return
		}
		guard serverReady else {
			fail(urlSchemeTask, message: "The router is not running yet.")
			return
		}
		DispatchQueue.global(qos: .userInitiated).async {
			let data = requestBody(request)
			DispatchQueue.main.async {
				self.forward(urlSchemeTask, request: request, data: data)
			}
		}
	}

	func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
		activeTasks.removeValue(forKey: ObjectIdentifier(urlSchemeTask as AnyObject))
	}

	/// Sends one request to the router in the hidden view and answers the task with its reply.
	private func forward(_ task: WKURLSchemeTask, request: URLRequest, data: Data) {
		guard let serverView else {
			fail(task, message: "The router is not running.")
			return
		}
		let method = request.httpMethod ?? "GET"
		let url = request.url?.absoluteString ?? windowOrigin
		let headers = request.allHTTPHeaderFields ?? [:]
		let body: Any = data.isEmpty ? NSNull() : data.base64EncodedString()
		log("\(method) \(url) \(data.count) bytes in")
		serverView.callAsyncJavaScript(
			"return await globalThis.\(handlerGlobal)(method, url, headers, body);",
			arguments: ["method": method, "url": url, "headers": headers, "body": body],
			in: nil,
			in: .page
		) { result in
			let deliver = {
				switch result {
				case .success(let value):
					self.deliver(task, value: value, method: method, url: url)
				case .failure(let error):
					self.fail(task, message: error.localizedDescription)
				}
			}
			if Thread.isMainThread {
				deliver()
			} else {
				DispatchQueue.main.async(execute: deliver)
			}
		}
	}

	private func serveAsset(_ task: WKURLSchemeTask, file: URL) {
		guard let data = try? Data(contentsOf: file) else {
			fail(task, message: "Could not read \(file.lastPathComponent).")
			return
		}
		log("asset \(file.lastPathComponent) \(data.count) bytes")
		complete(
			task,
			status: 200,
			headers: ["Content-Type": contentType(file), "Cache-Control": "no-cache"],
			body: data
		)
	}

	private func deliver(_ task: WKURLSchemeTask, value: Any, method: String, url: String) {
		guard let result = value as? [String: Any] else {
			fail(task, message: "The router returned \(type(of: value)) instead of a response.")
			return
		}
		let status = statusCode(result["status"])
		let fields = headerFields(result["headers"])
		let encoded = result["body"] as? String ?? ""
		let body = encoded.isEmpty ? Data() : (Data(base64Encoded: encoded) ?? Data())
		log("\(method) \(url) -> \(status) \(body.count) bytes")
		complete(task, status: status, headers: fields, body: body)
	}

	/// Answers `task` once. A task WebKit stopped, or one already answered, is left
	/// alone, because messaging a stopped task raises an exception.
	private func complete(_ task: WKURLSchemeTask, status: Int, headers: [String: String], body: Data) {
		let id = ObjectIdentifier(task as AnyObject)
		guard activeTasks[id] === task else { return }
		activeTasks.removeValue(forKey: id)
		guard let url = task.request.url else {
			task.didFailWithError(failure("The request has no URL."))
			return
		}
		guard
			let response = HTTPURLResponse(
				url: url,
				statusCode: status,
				httpVersion: "HTTP/1.1",
				headerFields: headers
			)
		else {
			task.didFailWithError(failure("Could not build the response."))
			return
		}
		task.didReceive(response)
		if !body.isEmpty {
			task.didReceive(body)
		}
		task.didFinish()
	}

	private func fail(_ task: WKURLSchemeTask, message: String) {
		log("fail: \(message)")
		let html = """
		<!DOCTYPE html><meta charset="utf-8"><title>\(escape(appName))</title><pre>\(escape(message))</pre>
		"""
		complete(
			task,
			status: 500,
			headers: ["Content-Type": "text/html; charset=utf-8"],
			body: Data(html.utf8)
		)
	}

	private func readServerFailure(_ error: Error?) {
		let fallback = error.map { "The server script failed: \($0.localizedDescription)" }
			?? "The server script did not install a handler. Does it call serve()?"
		serverView?.evaluateJavaScript("document.body ? document.body.innerText : ''") { result, _ in
			DispatchQueue.main.async {
				let detail = (result as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
				self.show(detail.isEmpty ? fallback : detail)
				if smokeScript != nil { exit(1) }
			}
		}
	}

	private func show(_ message: String) {
		log("show: \(message)")
		let html = """
		<!DOCTYPE html><meta charset="utf-8"><title>\(escape(appName))</title>
		<body style="font: 16px ui-sans-serif; padding: 2rem"><pre>\(escape(message))</pre>
		"""
		pageView?.loadHTMLString(html, baseURL: nil)
	}

	private func openLog() {
		guard debugMode else { return }
		let file = logDirectory().appendingPathComponent("\(executableName()).log")
		FileManager.default.createFile(atPath: file.path, contents: Data())
		logHandle = try? FileHandle(forWritingTo: file)
		FileHandle.standardError.write(Data("log: \(file.path)\n".utf8))
	}

	/// Writes `message` to standard error and, in debug mode, to the log file.
	private func log(_ message: String) {
		let line = Data("\(message)\n".utf8)
		FileHandle.standardError.write(line)
		logHandle?.write(line)
	}

	private func statusCode(_ value: Any?) -> Int {
		if let number = value as? Int { return number }
		if let number = value as? NSNumber { return number.intValue }
		return 500
	}

	private func headerFields(_ value: Any?) -> [String: String] {
		var fields: [String: String] = [:]
		guard let pairs = value as? [Any] else { return fields }
		for pair in pairs {
			guard let columns = pair as? [Any], columns.count >= 2 else { continue }
			guard let name = columns[0] as? String, let headerValue = columns[1] as? String else { continue }
			fields[name] = headerValue
		}
		return fields
	}

	private func failure(_ message: String) -> NSError {
		NSError(domain: appName, code: 1, userInfo: [NSLocalizedDescriptionKey: message])
	}
}

/// The file `path` names under `Resources/<root>`, or `nil` when it is missing or
/// would resolve outside that folder.
private func bundleFile(root: String, path: String) -> URL? {
	guard let resources = Bundle.main.resourceURL else { return nil }
	let base = resources.appendingPathComponent(root, isDirectory: true).standardizedFileURL
	let relative = path.hasPrefix("/") ? String(path.dropFirst()) : path
	guard !relative.isEmpty else { return nil }
	let file = base.appendingPathComponent(relative).standardizedFileURL
	guard file.path.hasPrefix(base.path + "/") else { return nil }
	var isDirectory: ObjCBool = false
	guard FileManager.default.fileExists(atPath: file.path, isDirectory: &isDirectory),
		!isDirectory.boolValue
	else { return nil }
	return file
}

private func contentType(_ file: URL) -> String {
	contentTypes[file.pathExtension.lowercased()] ?? "application/octet-stream"
}

/// `httpBody` is empty for a document POST. The bytes are on the stream, and
/// `hasBytesAvailable` is false until something reads, so this reads until the stream ends.
private func requestBody(_ request: URLRequest) -> Data {
	if let body = request.httpBody, !body.isEmpty { return body }
	guard let stream = request.httpBodyStream else { return Data() }
	stream.open()
	defer { stream.close() }
	var data = Data()
	let capacity = 64 * 1024
	let buffer = UnsafeMutablePointer<UInt8>.allocate(capacity: capacity)
	defer { buffer.deallocate() }
	while true {
		let count = stream.read(buffer, maxLength: capacity)
		if count <= 0 { break }
		data.append(buffer, count: count)
	}
	return data
}

private func executableName() -> String {
	Bundle.main.executableURL?.lastPathComponent ?? appName
}

/// The per-user temporary directory, where a debug run's log and snapshots go.
private func logDirectory() -> URL {
	FileManager.default.temporaryDirectory
}

private func escape(_ text: String) -> String {
	text
		.replacingOccurrences(of: "&", with: "&amp;")
		.replacingOccurrences(of: "<", with: "&lt;")
		.replacingOccurrences(of: ">", with: "&gt;")
}

/// The app menu with Hide and Quit, the Edit menu text fields look up for copy and
/// paste, and a Window menu for minimizing and closing.
private func makeMenu() -> NSMenu {
	let main = NSMenu()
	let appItem = NSMenuItem()
	main.addItem(appItem)
	let appMenu = NSMenu()
	appItem.submenu = appMenu
	appMenu.addItem(
		NSMenuItem(title: "Hide \(appName)", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
	)
	appMenu.addItem(.separator())
	appMenu.addItem(
		NSMenuItem(title: "Quit \(appName)", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
	)

	let editItem = NSMenuItem()
	main.addItem(editItem)
	let editMenu = NSMenu(title: "Edit")
	editItem.submenu = editMenu
	editMenu.addItem(NSMenuItem(title: "Undo", action: Selector(("undo:")), keyEquivalent: "z"))
	editMenu.addItem(NSMenuItem(title: "Redo", action: Selector(("redo:")), keyEquivalent: "Z"))
	editMenu.addItem(.separator())
	editMenu.addItem(NSMenuItem(title: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x"))
	editMenu.addItem(NSMenuItem(title: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c"))
	editMenu.addItem(NSMenuItem(title: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v"))
	editMenu.addItem(NSMenuItem(title: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a"))

	let windowItem = NSMenuItem()
	main.addItem(windowItem)
	let windowMenu = NSMenu(title: "Window")
	windowItem.submenu = windowMenu
	windowMenu.addItem(
		NSMenuItem(title: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
	)
	windowMenu.addItem(
		NSMenuItem(title: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
	)
	NSApp.windowsMenu = windowMenu
	return main
}
