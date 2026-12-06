/**
 * Answers `app://` for every window: files under `/assets/` from `Resources/assets`,
 * the way a CDN sits in front of a server, and everything else from the router in the
 * hidden server view. Request bodies are read off the main thread so uploads stay smooth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

@preconcurrency import WebKit

@MainActor
final class AppScheme: NSObject, WKURLSchemeHandler {
	/// Tasks WebKit has started and neither stopped nor been answered. Holding each
	/// one keeps its address from being reused by a later task while it is listed.
	private var activeTasks: [ObjectIdentifier: WKURLSchemeTask] = [:]

	func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
		activeTasks[ObjectIdentifier(urlSchemeTask as AnyObject)] = urlSchemeTask
		let request = urlSchemeTask.request
		if let url = request.url, url.path.hasPrefix(assetPrefix),
			let file = bundleFile(root: "assets", path: String(url.path.dropFirst(assetPrefix.count)))
		{
			serveAsset(urlSchemeTask, file: file)
			return
		}
		guard Host.shared.serverReady else {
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
		guard let serverView = Host.shared.serverView else {
			fail(task, message: "The router is not running.")
			return
		}
		let method = request.httpMethod ?? "GET"
		let url = request.url?.absoluteString ?? windowOrigin
		let headers = request.allHTTPHeaderFields ?? [:]
		let body: Any = data.isEmpty ? NSNull() : data.base64EncodedString()
		Log.write("\(method) \(url) \(data.count) bytes in")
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
		Log.write("asset \(file.lastPathComponent) \(data.count) bytes")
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
		Log.write("\(method) \(url) -> \(status) \(body.count) bytes")
		complete(task, status: status, headers: fields, body: body)
	}

	/// Answers `task` once. A task WebKit stopped, or one already answered, is left
	/// alone, because messaging a stopped task raises an exception.
	private func complete(_ task: WKURLSchemeTask, status: Int, headers: [String: String], body: Data) {
		let id = ObjectIdentifier(task as AnyObject)
		guard activeTasks[id] === task else { return }
		activeTasks.removeValue(forKey: id)
		guard let url = task.request.url else {
			task.didFailWithError(hostError("The request has no URL."))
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
			task.didFailWithError(hostError("Could not build the response."))
			return
		}
		task.didReceive(response)
		if !body.isEmpty {
			task.didReceive(body)
		}
		task.didFinish()
	}

	private func fail(_ task: WKURLSchemeTask, message: String) {
		Log.write("fail: \(message)")
		let html = """
		<!DOCTYPE html><meta charset="utf-8"><title>\(escapeHTML(appName))</title><pre>\(escapeHTML(message))</pre>
		"""
		complete(
			task,
			status: 500,
			headers: ["Content-Type": "text/html; charset=utf-8"],
			body: Data(html.utf8)
		)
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
}
