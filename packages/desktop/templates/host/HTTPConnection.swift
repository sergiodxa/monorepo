/**
 * One connection to the loopback server. It reads HTTP/1.1 requests one after another on
 * a kept-alive connection, with `Content-Length` or chunked bodies and `Expect: 100-continue`,
 * writes each answer whole or chunked, and hands an upgraded connection's bytes to a socket.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation
import Network

/// One request as it arrived: the method, the origin-form target, header pairs in order, and the body.
struct HTTPRequest {
	let method: String
	let target: String
	let version: String
	let headers: [(name: String, value: String)]
	var body = Data()

	/// The values of header `name`, compared case-insensitively, joined as one field.
	func header(_ name: String) -> String? {
		let values = headers.filter { $0.name.caseInsensitiveCompare(name) == .orderedSame }.map(\.value)
		return values.isEmpty ? nil : values.joined(separator: name.lowercased() == "cookie" ? "; " : ", ")
	}

	/// The target's path, without its query.
	var path: String {
		String(target.prefix { $0 != "?" })
	}

	/// HTTP/1.1 keeps the connection open unless the request says `close`; HTTP/1.0 only on `keep-alive`.
	var keepsAlive: Bool {
		let connection = header("connection")?.lowercased() ?? ""
		if version == "HTTP/1.0" { return connection.contains("keep-alive") }
		return !connection.contains("close")
	}
}

/// Reads requests out of a connection's bytes. A head is parsed once; its body is then
/// awaited across reads, so a request arriving in many packets is read in one pass.
struct HTTPParser {
	/// The largest request line and headers accepted, answered `431` beyond it.
	static let maxHead = 64 * 1024
	/// The largest body accepted, answered `413` beyond it.
	static let maxBody = 512 * 1024 * 1024

	enum Step {
		case incomplete
		case request(HTTPRequest)
		case invalid(Int)
	}

	private enum Body {
		case none
		case length(Int)
		case chunked
	}

	private static let headEnd = Data("\r\n\r\n".utf8)
	private static let lineEnd = Data("\r\n".utf8)

	private var head: HTTPRequest?
	private var body = Body.none

	/// Whether a parsed head waits on a body its client holds back until it hears `100 Continue`.
	var awaitsContinue: Bool {
		guard let head, head.header("expect")?.lowercased() == "100-continue" else { return false }
		if case .none = body { return false }
		return true
	}

	/// The next request in `buffer`, which loses the bytes it used; `incomplete` until all arrived.
	mutating func parse(_ buffer: inout Data) -> Step {
		if head == nil {
			guard let end = buffer.range(of: Self.headEnd) else {
				return buffer.count > Self.maxHead ? .invalid(431) : .incomplete
			}
			guard end.lowerBound - buffer.startIndex <= Self.maxHead else { return .invalid(431) }
			let text = String(decoding: buffer[buffer.startIndex..<end.lowerBound], as: UTF8.self)
			buffer = Data(buffer[end.upperBound...])
			guard let parsed = Self.head(text) else { return .invalid(400) }
			switch Self.body(of: parsed) {
			case .success(let kind): body = kind
			case .failure(let status): return .invalid(status.code)
			}
			head = parsed
		}
		guard var request = head else { return .incomplete }
		switch body {
		case .none:
			break
		case .length(let count):
			guard buffer.count >= count else { return .incomplete }
			request.body = Data(buffer.prefix(count))
			buffer = Data(buffer.dropFirst(count))
		case .chunked:
			switch Self.chunked(buffer) {
			case .incomplete: return .incomplete
			case .invalid(let status): return .invalid(status)
			case .complete(let data, let used):
				request.body = data
				buffer = Data(buffer.dropFirst(used))
			}
		}
		head = nil
		body = .none
		return .request(request)
	}

	/// The request line and headers, or `nil` when either is malformed or the target is not a path.
	private static func head(_ text: String) -> HTTPRequest? {
		let lines = text.components(separatedBy: "\r\n")
		let parts = lines[0].split(separator: " ", omittingEmptySubsequences: false)
		guard parts.count == 3, !parts[0].isEmpty, parts[1].hasPrefix("/"),
			parts[2] == "HTTP/1.1" || parts[2] == "HTTP/1.0"
		else { return nil }
		var headers: [(name: String, value: String)] = []
		for line in lines.dropFirst() {
			guard let colon = line.firstIndex(of: ":") else { return nil }
			let name = String(line[..<colon])
			guard !name.isEmpty, !name.contains(" "), !name.contains("\t") else { return nil }
			let value = line[line.index(after: colon)...].trimmingCharacters(in: CharacterSet(charactersIn: " \t"))
			headers.append((name, value))
		}
		return HTTPRequest(method: String(parts[0]), target: String(parts[1]), version: String(parts[2]), headers: headers)
	}

	private struct Status: Error {
		let code: Int
	}

	/// How the body is framed: chunked when `Transfer-Encoding` ends with it, else by `Content-Length`.
	private static func body(of request: HTTPRequest) -> Result<Body, Status> {
		if let encoding = request.header("transfer-encoding") {
			let last = encoding.split(separator: ",").last?.trimmingCharacters(in: .whitespaces).lowercased()
			return last == "chunked" ? .success(.chunked) : .failure(Status(code: 501))
		}
		guard let length = request.header("content-length") else { return .success(.none) }
		guard let count = Int(length), count >= 0 else { return .failure(Status(code: 400)) }
		guard count <= maxBody else { return .failure(Status(code: 413)) }
		return .success(count == 0 ? .none : .length(count))
	}

	private enum Chunked {
		case incomplete
		case invalid(Int)
		case complete(Data, used: Int)
	}

	/// A whole chunked body from the start of `buffer`, with the bytes it took, trailers included.
	private static func chunked(_ buffer: Data) -> Chunked {
		var index = buffer.startIndex
		var data = Data()
		while true {
			guard let line = buffer.range(of: lineEnd, in: index..<buffer.endIndex) else { return .incomplete }
			let sizeText = String(decoding: buffer[index..<line.lowerBound], as: UTF8.self)
			let digits = sizeText.split(separator: ";", maxSplits: 1).first.map(String.init) ?? ""
			guard let size = Int(digits.trimmingCharacters(in: .whitespaces), radix: 16), size >= 0 else {
				return .invalid(400)
			}
			index = line.upperBound
			if size == 0 {
				while true {
					guard let trailer = buffer.range(of: lineEnd, in: index..<buffer.endIndex) else {
						return .incomplete
					}
					let empty = trailer.lowerBound == index
					index = trailer.upperBound
					if empty { return .complete(data, used: index - buffer.startIndex) }
				}
			}
			guard data.count + size <= maxBody else { return .invalid(413) }
			guard buffer.endIndex - index >= size + 2 else { return .incomplete }
			data.append(buffer[index..<index + size])
			guard buffer[index + size..<index + size + 2] == lineEnd else { return .invalid(400) }
			index += size + 2
		}
	}
}

/// A client connection: answers one request at a time, keeps the connection for the next
/// unless either side closes it, and tells `onClose` when the client goes away mid-answer.
@MainActor
final class HTTPConnection {
	private let connection: NWConnection
	private let handler: (HTTPRequest, HTTPConnection) -> Void
	private let closed: (HTTPConnection) -> Void
	private var buffer = Data()
	private var parser = HTTPParser()
	private var busy = false
	private var continued = false
	private var closeAfterAnswer = false
	private var streaming = false
	private var headOnly = false
	private(set) var isClosed = false
	/// Counts the requests answered, so a late answer to an earlier one is dropped.
	private(set) var serial = 0
	/// Runs once when the connection ends, to stop the answer or socket it carries.
	var onClose: (() -> Void)?
	/// Receives every byte once the connection switched protocols.
	private var upgraded: ((Data) -> Void)?

	init(
		_ connection: NWConnection,
		handler: @escaping (HTTPRequest, HTTPConnection) -> Void,
		closed: @escaping (HTTPConnection) -> Void
	) {
		self.connection = connection
		self.handler = handler
		self.closed = closed
	}

	/// The peer's address, when it is an IP endpoint.
	var remoteHost: String? {
		guard case .hostPort(let host, _) = connection.endpoint else { return nil }
		return "\(host)"
	}

	func start() {
		connection.stateUpdateHandler = { [weak self] state in
			MainActor.assumeIsolated {
				switch state {
				case .failed, .cancelled: self?.close()
				default: break
				}
			}
		}
		connection.start(queue: .main)
		receive()
	}

	private func receive() {
		connection.receive(minimumIncompleteLength: 1, maximumLength: 256 * 1024) { [weak self] data, _, isComplete, error in
			MainActor.assumeIsolated {
				guard let self, !self.isClosed else { return }
				if let data, !data.isEmpty { self.received(data) }
				if isComplete || error != nil {
					self.close()
				} else {
					self.receive()
				}
			}
		}
	}

	private func received(_ data: Data) {
		if let upgraded {
			upgraded(data)
			return
		}
		buffer.append(data)
		process()
	}

	/// Parses the next request once the previous one is answered.
	private func process() {
		guard !busy, !isClosed, upgraded == nil else { return }
		switch parser.parse(&buffer) {
		case .incomplete:
			if parser.awaitsContinue, !continued {
				continued = true
				write(Data("HTTP/1.1 100 Continue\r\n\r\n".utf8))
			}
		case .invalid(let status):
			busy = true
			closeAfterAnswer = true
			respond(status: status, headers: [("Content-Type", "text/plain; charset=utf-8")], body: Data(reason(status).utf8))
		case .request(let request):
			busy = true
			continued = false
			serial += 1
			closeAfterAnswer = !request.keepsAlive
			headOnly = request.method == "HEAD"
			handler(request, self)
		}
	}

	/// Answers the current request whole, with its `Content-Length`, and with `close` ends the
	/// connection after it.
	func respond(status: Int, headers: [(String, String)], body: Data, close: Bool = false) {
		guard busy, !isClosed, !streaming else { return }
		if close { closeAfterAnswer = true }
		let bodiless = status == 204 || status == 304 || status < 200
		let own = bodiless ? [] : [("Content-Length", String(body.count))]
		var bytes = head(status: status, headers: headers, own: own)
		if !bodiless, !headOnly { bytes.append(body) }
		write(bytes)
		finished()
	}

	/// Starts a chunked answer with `body` as its first chunk; `send(chunk:)` and `end()` follow.
	func begin(status: Int, headers: [(String, String)], body: Data) {
		guard busy, !isClosed, !streaming else { return }
		streaming = true
		write(head(status: status, headers: headers, own: [("Transfer-Encoding", "chunked")]))
		send(chunk: body)
	}

	func send(chunk: Data) {
		guard streaming, !isClosed, !chunk.isEmpty else { return }
		var bytes = Data(String(chunk.count, radix: 16).utf8)
		bytes.append(Data("\r\n".utf8))
		bytes.append(chunk)
		bytes.append(Data("\r\n".utf8))
		write(bytes)
	}

	/// Ends a chunked answer, leaving the connection ready for the next request.
	func end() {
		guard streaming, !isClosed else { return }
		write(Data("0\r\n\r\n".utf8))
		streaming = false
		finished()
	}

	/// Sends `101 Switching Protocols` and hands every later byte, and any already read, to `receive`.
	func switchProtocols(headers: [(String, String)], receive: @escaping (Data) -> Void) {
		guard busy, !isClosed else { return }
		write(head(status: 101, headers: [], own: headers))
		upgraded = receive
		let early = buffer
		buffer = Data()
		if !early.isEmpty { receive(early) }
	}

	/// Writes raw bytes on an upgraded connection.
	func write(_ data: Data) {
		guard !isClosed else { return }
		connection.send(content: data, completion: .contentProcessed { [weak self] error in
			guard error != nil else { return }
			MainActor.assumeIsolated { self?.close() }
		})
	}

	/// Closes once every byte written so far has been sent.
	func closeAfterWrites() {
		guard !isClosed else { return }
		connection.send(content: nil, contentContext: .finalMessage, isComplete: true, completion: .contentProcessed { [weak self] _ in
			MainActor.assumeIsolated { self?.close() }
		})
	}

	func close() {
		guard !isClosed else { return }
		isClosed = true
		upgraded = nil
		connection.cancel()
		let action = onClose
		onClose = nil
		action?()
		closed(self)
	}

	/// Readies the connection for its next request, or closes it when either side asked to.
	private func finished() {
		busy = false
		onClose = nil
		if closeAfterAnswer {
			closeAfterWrites()
			return
		}
		DispatchQueue.main.async { [weak self] in
			MainActor.assumeIsolated { self?.process() }
		}
	}

	/// The status line, the router's headers less the framing and connection ones, which the
	/// connection decides, and then `own`, the framing this answer uses.
	private func head(status: Int, headers: [(String, String)], own: [(String, String)]) -> Data {
		var text = "HTTP/1.1 \(status) \(reason(status))\r\n"
		for (name, value) in headers where !Self.framing.contains(name.lowercased()) {
			guard !value.contains("\r"), !value.contains("\n") else { continue }
			text += "\(name): \(value)\r\n"
		}
		for (name, value) in own {
			text += "\(name): \(value)\r\n"
		}
		if closeAfterAnswer, status != 101 { text += "Connection: close\r\n" }
		text += "\r\n"
		return Data(text.utf8)
	}

	/// Headers that frame a message or manage the connection, which only the connection writes.
	private static let framing: Set<String> = [
		"connection", "content-length", "transfer-encoding", "keep-alive", "upgrade", "proxy-connection", "te", "trailer",
	]
}

/// The reason phrase for `status`, for the status line and plain-text error bodies.
func reason(_ status: Int) -> String {
	switch status {
	case 100: "Continue"
	case 101: "Switching Protocols"
	case 200: "OK"
	case 201: "Created"
	case 202: "Accepted"
	case 204: "No Content"
	case 206: "Partial Content"
	case 301: "Moved Permanently"
	case 302: "Found"
	case 303: "See Other"
	case 304: "Not Modified"
	case 307: "Temporary Redirect"
	case 308: "Permanent Redirect"
	case 400: "Bad Request"
	case 401: "Unauthorized"
	case 403: "Forbidden"
	case 404: "Not Found"
	case 405: "Method Not Allowed"
	case 409: "Conflict"
	case 413: "Content Too Large"
	case 422: "Unprocessable Content"
	case 426: "Upgrade Required"
	case 429: "Too Many Requests"
	case 431: "Request Header Fields Too Large"
	case 500: "Internal Server Error"
	case 501: "Not Implemented"
	case 502: "Bad Gateway"
	case 503: "Service Unavailable"
	default: status < 400 ? "OK" : "Error"
	}
}
