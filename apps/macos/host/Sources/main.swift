/**
 * The native window. A hidden WKWebView runs the bundled Remix router. The visible
 * WKWebView loads `app://`, and this process forwards each request to that router
 * over `callAsyncJavaScript`. Nothing listens on a TCP port.
 *
 * WebKit calls the scheme handler with an empty `httpBody` for a form POST and puts
 * the bytes on `httpBodyStream`, so the body is read from the stream. A custom-scheme
 * response cannot hand a stream back, so the body crosses as base64.
 */

import Cocoa
import WebKit

/// The origin the visible window browses. The router matches on the path.
private let origin = "app://local/"

/// Where a launch writes what each request did, including when the app is opened
/// from Finder and its standard error is nowhere to read.
private let logURL = URL(fileURLWithPath: "/tmp/remix-macos.log")

/// Retains the delegate for the life of the process. `NSApplication` holds it weakly.
private let delegate = AppDelegate()

private let application = NSApplication.shared
application.setActivationPolicy(.regular)
application.delegate = delegate
application.run()

/// Builds the window, loads the router, and answers `app://` from it.
final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKURLSchemeHandler {
	private var window: NSWindow?
	private var pageView: WKWebView?
	private var serverView: WKWebView?
	private var logHandle: FileHandle?
	private var stoppedTasks = Set<ObjectIdentifier>()
	private var pageLoads = 0
	private var serverReady = false
	private var smokeOpenedAbout = false

	func applicationDidFinishLaunching(_ notification: Notification) {
		openLog()
		log("launch")
		NSApp.mainMenu = makeMenu()

		let pageConfiguration = WKWebViewConfiguration()
		pageConfiguration.setURLSchemeHandler(self, forURLScheme: "app")
		let page = WKWebView(frame: .zero, configuration: pageConfiguration)
		page.navigationDelegate = self
		page.allowsBackForwardNavigationGestures = true
		page.isInspectable = true
		pageView = page

		let server = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
		server.navigationDelegate = self
		server.isInspectable = true
		serverView = server

		let window = NSWindow(
			contentRect: NSRect(x: 0, y: 0, width: 880, height: 640),
			styleMask: [.titled, .closable, .miniaturizable, .resizable],
			backing: .buffered,
			defer: false
		)
		window.title = "Remix"
		window.backgroundColor = .windowBackgroundColor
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

		guard let resources = Bundle.main.resourceURL else {
			show("The app bundle has no Resources directory.")
			return
		}
		let html = resources.appendingPathComponent("server.html")
		server.loadFileURL(html, allowingReadAccessTo: resources)
	}

	func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
		true
	}

	func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
		if webView === serverView {
			webView.evaluateJavaScript("typeof globalThis.__sdxcHandle") { result, error in
				DispatchQueue.main.async {
					if (result as? String) == "function" {
						self.serverReady = true
						self.log("server ready")
						guard let url = URL(string: origin) else { return }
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
		window?.title = webView.title ?? "Remix"
		webView.evaluateJavaScript("document.body ? document.body.innerText : ''") { result, _ in
			DispatchQueue.main.async {
				let text = result as? String ?? ""
				self.log("page \(load) \(webView.url?.absoluteString ?? ""):\n\(text)")
				self.snapshot(webView, load: load)
				self.smoke(webView, load: load, text: text)
			}
		}
	}

	/// Writes the painted page to `/tmp` when `REMIX_SMOKE` is set, so a run can be
	/// looked at without screen-recording permission.
	private func snapshot(_ webView: WKWebView, load: Int) {
		guard ProcessInfo.processInfo.environment["REMIX_SMOKE"] == "1" else { return }
		webView.takeSnapshot(with: nil) { image, error in
			DispatchQueue.main.async {
				guard let tiff = image?.tiffRepresentation,
					let rep = NSBitmapImageRep(data: tiff),
					let png = rep.representation(using: .png, properties: [:])
				else {
					self.log("snapshot \(load): \(error?.localizedDescription ?? "no image")")
					return
				}
				let path = "/tmp/remix-page-\(load).png"
				try? png.write(to: URL(fileURLWithPath: path))
				self.log("snapshot \(load) \(path)")
			}
		}
	}

	/// Fills the form once, and opens About after the note is on the page.
	private func smoke(_ webView: WKWebView, load: Int, text: String) {
		guard ProcessInfo.processInfo.environment["REMIX_SMOKE"] == "1" else { return }
		if load == 1 {
			webView.evaluateJavaScript(
				"document.querySelector('#note').value = 'Hello from the shell'; document.querySelector('form').requestSubmit();"
			) { _, error in
				DispatchQueue.main.async {
					self.log("smoke submit: \(error?.localizedDescription ?? "ok")")
				}
			}
			return
		}
		if text.contains("Hello from the shell") && !smokeOpenedAbout {
			smokeOpenedAbout = true
			webView.evaluateJavaScript("location.assign('/about')") { _, error in
				DispatchQueue.main.async {
					self.log("smoke about: \(error?.localizedDescription ?? "ok")")
				}
			}
		}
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
		let taskID = ObjectIdentifier(urlSchemeTask as AnyObject)
		guard serverReady, let serverView else {
			fail(urlSchemeTask, message: "The router is not running yet.")
			return
		}
		let request = urlSchemeTask.request
		let method = request.httpMethod ?? "GET"
		let url = request.url?.absoluteString ?? origin
		let headers = request.allHTTPHeaderFields ?? [:]
		let data = requestBody(request)
		let body: Any = data.isEmpty ? NSNull() : data.base64EncodedString()
		log("\(method) \(url) \(data.count) bytes in")
		serverView.callAsyncJavaScript(
			"return await globalThis.__sdxcHandle(method, url, headers, body);",
			arguments: ["method": method, "url": url, "headers": headers, "body": body],
			in: nil,
			in: .page
		) { result in
			let deliver = {
				if self.stoppedTasks.contains(taskID) { return }
				switch result {
				case .success(let value):
					self.deliver(urlSchemeTask, value: value, method: method, url: url)
				case .failure(let error):
					self.fail(urlSchemeTask, message: error.localizedDescription)
				}
			}
			if Thread.isMainThread {
				deliver()
			} else {
				DispatchQueue.main.async(execute: deliver)
			}
		}
	}

	func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
		stoppedTasks.insert(ObjectIdentifier(urlSchemeTask as AnyObject))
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
		// WebKit aborts a 3xx on a custom scheme ("Frame load interrupted") and never
		// requests the Location. A document that replaces the history entry starts a
		// fresh GET the scheme handler can answer, and the address bar follows it.
		if (300..<400).contains(status), let location = fields["Location"] ?? fields["location"] {
			let html = """
			<!DOCTYPE html><meta charset="utf-8"><title>Remix</title>
			<script>location.replace("\(escape(location))")</script>
			<p><a href="\(escape(location))">Continue</a></p>
			"""
			complete(
				task,
				status: 200,
				headers: ["Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store"],
				body: Data(html.utf8)
			)
			return
		}
		complete(task, status: status, headers: fields, body: body)
	}

	private func complete(_ task: WKURLSchemeTask, status: Int, headers: [String: String], body: Data) {
		if stoppedTasks.contains(ObjectIdentifier(task as AnyObject)) { return }
		guard let url = task.request.url else { return }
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
		let redirect = (300..<400).contains(status)
		if !redirect && !body.isEmpty {
			task.didReceive(body)
		}
		task.didFinish()
	}

	private func fail(_ task: WKURLSchemeTask, message: String) {
		log("fail: \(message)")
		let html = """
		<!DOCTYPE html><meta charset="utf-8"><title>Remix</title><pre>\(escape(message))</pre>
		"""
		complete(
			task,
			status: 500,
			headers: ["Content-Type": "text/html; charset=utf-8"],
			body: Data(html.utf8)
		)
	}

	private func readServerFailure(_ error: Error?) {
		let fallback = error?.localizedDescription ?? "The router script did not start."
		serverView?.evaluateJavaScript("document.body ? document.body.innerText : ''") { result, _ in
			DispatchQueue.main.async {
				let detail = (result as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
				self.show(detail.isEmpty ? fallback : detail)
			}
		}
	}

	private func show(_ message: String) {
		log("show: \(message)")
		let html = """
		<!DOCTYPE html><meta charset="utf-8"><title>Remix</title>
		<body style="font: 16px ui-sans-serif; padding: 2rem"><pre>\(escape(message))</pre>
		"""
		pageView?.loadHTMLString(html, baseURL: nil)
	}

	private func openLog() {
		FileManager.default.createFile(atPath: logURL.path, contents: Data())
		logHandle = try? FileHandle(forWritingTo: logURL)
	}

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
		NSError(domain: "Remix", code: 1, userInfo: [NSLocalizedDescriptionKey: message])
	}

	private func escape(_ text: String) -> String {
		text
			.replacingOccurrences(of: "&", with: "&amp;")
			.replacingOccurrences(of: "<", with: "&lt;")
			.replacingOccurrences(of: ">", with: "&gt;")
	}
}

/// The menu the text field's copy and paste commands look up, plus Quit.
private func makeMenu() -> NSMenu {
	let main = NSMenu()
	let appItem = NSMenuItem()
	main.addItem(appItem)
	let appMenu = NSMenu()
	appItem.submenu = appMenu
	appMenu.addItem(
		NSMenuItem(title: "Quit Remix", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
	)

	let editItem = NSMenuItem()
	main.addItem(editItem)
	let editMenu = NSMenu(title: "Edit")
	editItem.submenu = editMenu
	editMenu.addItem(NSMenuItem(title: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x"))
	editMenu.addItem(NSMenuItem(title: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c"))
	editMenu.addItem(NSMenuItem(title: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v"))
	editMenu.addItem(NSMenuItem(title: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a"))
	return main
}
