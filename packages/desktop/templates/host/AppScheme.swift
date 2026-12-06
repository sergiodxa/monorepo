/**
 * Answers `app://` for every window: files under `/assets/` from `Resources/assets`,
 * the way a CDN sits in front of a server, and everything else from the router in the
 * hidden server view, a body still being written streamed chunk by chunk after its head.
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
	/// Each forwarded request's stream, by the id the router's bridge streams its body under.
	private var streams: [Int: ResponseStream] = [:]
	/// The stream id of each forwarded task, so stopping the task cancels its body.
	private var streamIds: [ObjectIdentifier: Int] = [:]
	private var nextStream = 0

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
		let key = ObjectIdentifier(urlSchemeTask as AnyObject)
		activeTasks.removeValue(forKey: key)
		guard let id = streamIds.removeValue(forKey: key) else { return }
		streams.removeValue(forKey: id)
		Host.shared.serverView?.callAsyncJavaScript(
			"globalThis.\(handlerGlobal)?.cancel?.(stream);",
			arguments: ["stream": id],
			in: nil,
			in: .page
		) { _ in }
	}

	/// Passes a chunk of stream `id`'s body to its task, held until the head is sent.
	/// Answers `false` once WebKit stopped the task, so the bridge stops reading.
	func receiveChunk(_ id: Int, _ data: Data) -> Bool {
		guard let stream = streams[id], isActive(stream.task) else { return false }
		if stream.started {
			stream.task.didReceive(data)
		} else {
			stream.pending.append(data)
		}
		return true
	}

	/// Ends stream `id`, or fails it with `failure`, once its head and held chunks are sent.
	func endStream(_ id: Int, failure: String?) {
		guard let stream = streams[id] else { return }
		guard stream.started else {
			if let failure { stream.failure = failure } else { stream.ended = true }
			return
		}
		finishStream(id, failure: failure)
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
		nextStream += 1
		let stream = nextStream
		streams[stream] = ResponseStream(task: task)
		streamIds[ObjectIdentifier(task as AnyObject)] = stream
		Log.write("\(method) \(url) \(data.count) bytes in")
		serverView.callAsyncJavaScript(
			"return await globalThis.\(handlerGlobal)(method, url, headers, body, stream);",
			arguments: ["method": method, "url": url, "headers": headers, "body": body, "stream": stream],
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
		if let stream = (result["stream"] as? NSNumber)?.intValue {
			Log.write("\(method) \(url) -> \(status) streaming, \(body.count) bytes first")
			begin(task, status: status, headers: fields, body: body, stream: stream)
			return
		}
		Log.write("\(method) \(url) -> \(status) \(body.count) bytes")
		complete(task, status: status, headers: fields, body: body)
	}

	/// Sends the head and first bytes of a streaming body, then the chunks that arrived
	/// before it, and ends the task when the body already ended.
	private func begin(_ task: WKURLSchemeTask, status: Int, headers: [String: String], body: Data, stream id: Int) {
		guard let stream = streams[id], stream.task === task, isActive(task) else { return }
		guard let response = response(for: task, status: status, headers: headers) else {
			finishStream(id, failure: "Could not build the response.")
			return
		}
		task.didReceive(response)
		if !body.isEmpty { task.didReceive(body) }
		stream.started = true
		stream.pending.forEach { task.didReceive($0) }
		stream.pending = []
		if let failure = stream.failure {
			finishStream(id, failure: failure)
		} else if stream.ended {
			finishStream(id, failure: nil)
		}
	}

	private func finishStream(_ id: Int, failure: String?) {
		guard let stream = streams.removeValue(forKey: id) else { return }
		let key = ObjectIdentifier(stream.task as AnyObject)
		streamIds.removeValue(forKey: key)
		guard activeTasks[key] === stream.task else { return }
		activeTasks.removeValue(forKey: key)
		if let failure {
			Log.write("stream \(id) failed: \(failure)")
			stream.task.didFailWithError(hostError(failure))
		} else {
			stream.task.didFinish()
		}
	}

	private func isActive(_ task: WKURLSchemeTask) -> Bool {
		activeTasks[ObjectIdentifier(task as AnyObject)] === task
	}

	private func response(for task: WKURLSchemeTask, status: Int, headers: [String: String]) -> HTTPURLResponse? {
		guard let url = task.request.url else { return nil }
		return HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)
	}

	/// Answers `task` once. A task WebKit stopped, or one already answered, is left
	/// alone, because messaging a stopped task raises an exception.
	private func complete(_ task: WKURLSchemeTask, status: Int, headers: [String: String], body: Data) {
		let id = ObjectIdentifier(task as AnyObject)
		guard activeTasks[id] === task else { return }
		activeTasks.removeValue(forKey: id)
		if let stream = streamIds.removeValue(forKey: id) { streams.removeValue(forKey: stream) }
		guard let response = response(for: task, status: status, headers: headers) else {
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

/// A forwarded request whose body may stream: chunks wait in `pending` until the head is
/// sent, since WebKit takes a task's data only after its response.
@MainActor
private final class ResponseStream {
	let task: WKURLSchemeTask
	var started = false
	var pending: [Data] = []
	var ended = false
	var failure: String?

	init(task: WKURLSchemeTask) {
		self.task = task
	}
}

/// The bridge's side of a streaming body: each `chunk` reaches the window as it arrives,
/// and a chunk for a request WebKit stopped answers `closed`, which cancels the body.
@MainActor
final class StreamModule: NativeModule {
	let name = "stream"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let id = args.int("id") else {
			reply(.invalid("A stream call needs an id."))
			return
		}
		let scheme = Host.shared.appScheme
		switch method {
		case "chunk":
			guard let encoded = args.string("body"), let data = Data(base64Encoded: encoded) else {
				reply(.invalid("A chunk needs a base64 body."))
				return
			}
			if scheme.receiveChunk(id, data) {
				reply(.done)
			} else {
				reply(.error(code: "closed", message: "The window stopped reading this response."))
			}
		case "end":
			scheme.endStream(id, failure: nil)
			reply(.done)
		case "fail":
			scheme.endStream(id, failure: args.string("message") ?? "The response failed.")
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}
}
