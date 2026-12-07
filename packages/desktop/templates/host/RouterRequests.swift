/**
 * Hands each request the loopback server accepted to the router in the hidden server view
 * and writes its answer back on the connection: whole with its length, or, for a body still
 * being written, its head first and then each chunk as the bridge streams it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

@preconcurrency import WebKit

@MainActor
final class RouterRequests {
	/// Each forwarded request's answer, by the id the router's bridge streams its body under.
	private var streams: [Int: ResponseStream] = [:]
	private var nextStream = 0

	/// Sends `request` to the router as `url` with `headers`, and answers it on `connection`.
	/// A client that goes away before the answer ends cancels the body at its source.
	func forward(_ request: HTTPRequest, url: String, headers: [String: String], on connection: HTTPConnection) {
		guard Host.shared.serverReady, let serverView = Host.shared.serverView else {
			fail(connection, status: 503, message: "The router is not running yet.")
			return
		}
		let body: Any = request.body.isEmpty ? NSNull() : request.body.base64EncodedString()
		nextStream += 1
		let id = nextStream
		let stream = ResponseStream(connection: connection, serial: connection.serial)
		streams[id] = stream
		connection.onClose = { [weak self] in self?.cancel(id) }
		let label = "\(request.method) \(request.path)"
		Log.write("\(label) \(request.body.count) bytes in")
		var arguments: [String: Any] = ["method": request.method, "url": url, "headers": headers, "body": body]
		arguments["stream"] = request.method == "HEAD" ? NSNull() : id
		serverView.callAsyncJavaScript(
			"return await globalThis.\(handlerGlobal)(method, url, headers, body, stream ?? undefined);",
			arguments: arguments,
			in: nil,
			in: .page
		) { result in
			let deliver = {
				switch result {
				case .success(let value):
					self.deliver(id, value: value, label: label)
				case .failure(let error):
					self.streams.removeValue(forKey: id)
					let thrown = (error as NSError).userInfo["WKJavaScriptExceptionMessage"] as? String
					self.fail(connection, status: 500, message: thrown ?? error.localizedDescription)
				}
			}
			if Thread.isMainThread {
				deliver()
			} else {
				DispatchQueue.main.async(execute: deliver)
			}
		}
	}

	/// Passes a chunk of stream `id`'s body on, held until the head is sent. Answers `false`
	/// once the client went away, so the bridge stops reading.
	func receiveChunk(_ id: Int, _ data: Data) -> Bool {
		guard let stream = streams[id], stream.isCurrent else { return false }
		if stream.started {
			stream.connection.send(chunk: data)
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

	/// The client closed the connection: forgets the answer and stops its body in the bridge.
	private func cancel(_ id: Int) {
		guard streams.removeValue(forKey: id) != nil else { return }
		Host.shared.serverView?.callAsyncJavaScript(
			"globalThis.\(handlerGlobal)?.cancel?.(stream);",
			arguments: ["stream": id],
			in: nil,
			in: .page
		) { _ in }
	}

	private func deliver(_ id: Int, value: Any, label: String) {
		guard let stream = streams[id] else { return }
		guard let result = value as? [String: Any] else {
			streams.removeValue(forKey: id)
			fail(stream.connection, status: 500, message: "The router returned \(type(of: value)) instead of a response.")
			return
		}
		let status = statusCode(result["status"])
		let fields = headerPairs(result["headers"])
		let encoded = result["body"] as? String ?? ""
		let body = encoded.isEmpty ? Data() : (Data(base64Encoded: encoded) ?? Data())
		guard stream.isCurrent else {
			streams.removeValue(forKey: id)
			return
		}
		if (result["stream"] as? NSNumber)?.intValue == id {
			Log.write("\(label) -> \(status) streaming, \(body.count) bytes first")
			stream.connection.begin(status: status, headers: fields, body: body)
			stream.started = true
			stream.pending.forEach { stream.connection.send(chunk: $0) }
			stream.pending = []
			if let failure = stream.failure {
				finishStream(id, failure: failure)
			} else if stream.ended {
				finishStream(id, failure: nil)
			}
			return
		}
		streams.removeValue(forKey: id)
		stream.connection.onClose = nil
		Log.write("\(label) -> \(status) \(body.count) bytes")
		stream.connection.respond(status: status, headers: fields, body: body)
	}

	/// Ends a started answer: its last chunk, or a closed connection the client reads as cut short.
	private func finishStream(_ id: Int, failure: String?) {
		guard let stream = streams.removeValue(forKey: id), stream.isCurrent else { return }
		stream.connection.onClose = nil
		if let failure {
			Log.write("stream \(id) failed: \(failure)")
			stream.connection.close()
		} else {
			stream.connection.end()
		}
	}

	/// A page naming the failure, for a request the router could not answer.
	private func fail(_ connection: HTTPConnection, status: Int, message: String) {
		Log.write("fail: \(message)")
		let html = """
		<!DOCTYPE html><meta charset="utf-8"><title>\(escapeHTML(appName))</title><pre>\(escapeHTML(message))</pre>
		"""
		connection.onClose = nil
		connection.respond(
			status: status,
			headers: [("Content-Type", "text/html; charset=utf-8"), ("Cache-Control", "no-store")],
			body: Data(html.utf8)
		)
	}

	private func statusCode(_ value: Any?) -> Int {
		if let number = value as? Int { return number }
		if let number = value as? NSNumber { return number.intValue }
		return 500
	}

	/// The bridge's `[name, value]` pairs in order, repeated names such as `Set-Cookie` kept apart.
	private func headerPairs(_ value: Any?) -> [(String, String)] {
		guard let pairs = value as? [Any] else { return [] }
		return pairs.compactMap { pair in
			guard let columns = pair as? [Any], columns.count >= 2,
				let name = columns[0] as? String, let headerValue = columns[1] as? String
			else { return nil }
			return (name, headerValue)
		}
	}
}

/// A forwarded request's answer: chunks wait in `pending` until the head is written.
@MainActor
private final class ResponseStream {
	let connection: HTTPConnection
	/// The connection's request this answers; a later request on it is someone else's.
	let serial: Int
	var started = false
	var pending: [Data] = []
	var ended = false
	var failure: String?

	init(connection: HTTPConnection, serial: Int) {
		self.connection = connection
		self.serial = serial
	}

	var isCurrent: Bool {
		!connection.isClosed && connection.serial == serial
	}
}

/// The bridge's side of a streaming body: each `chunk` reaches the page as it arrives, and a
/// chunk for a client that went away answers `closed`, which cancels the body.
@MainActor
final class StreamModule: NativeModule {
	let name = "stream"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let id = args.int("id") else {
			reply(.invalid("A stream call needs an id."))
			return
		}
		let requests = Host.shared.loopback.requests
		switch method {
		case "chunk":
			guard let encoded = args.string("body"), let data = Data(base64Encoded: encoded) else {
				reply(.invalid("A chunk needs a base64 body."))
				return
			}
			if requests.receiveChunk(id, data) {
				reply(.done)
			} else {
				reply(.error(code: "closed", message: "The page stopped reading this response."))
			}
		case "end":
			requests.endStream(id, failure: nil)
			reply(.done)
		case "fail":
			requests.endStream(id, failure: args.string("message") ?? "The response failed.")
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}
}
