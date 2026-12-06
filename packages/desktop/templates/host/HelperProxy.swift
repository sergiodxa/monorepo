/**
 * Forwards a request the loopback server accepted to the Bun helper's Unix socket as
 * HTTP/1.1, and writes the answer back on the page's connection as it arrives: whole,
 * chunk by chunk, or, after a WebSocket handshake, as a byte tunnel in both directions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation
import Network

@MainActor
final class HelperProxy {
	/// Hop-by-hop headers the proxy decides itself on the helper's side of the connection.
	private static let hopHeaders: Set<String> = [
		"connection", "keep-alive", "transfer-encoding", "content-length", "expect", "te", "trailer",
		"proxy-connection", "upgrade",
	]

	/// Every proxy still relaying, which keeps it alive until both sides are done.
	private static var active: [ObjectIdentifier: HelperProxy] = [:]

	private let client: HTTPConnection
	private let request: HTTPRequest
	private let upstream: NWConnection
	private var buffer = Data()
	private var response: ProxiedResponse?
	private var finished = false

	/// Opens a connection to `socket` and sends `request` with `headers`, the ones the router
	/// may see; the answer goes to `client`, and the page going away closes the helper's side.
	@discardableResult
	static func forward(_ request: HTTPRequest, headers: [String: String], socket: String, to client: HTTPConnection) -> HelperProxy {
		let proxy = HelperProxy(request, client: client, socket: socket)
		active[ObjectIdentifier(proxy)] = proxy
		proxy.start(headers: headers)
		return proxy
	}

	private init(_ request: HTTPRequest, client: HTTPConnection, socket: String) {
		self.request = request
		self.client = client
		upstream = NWConnection(to: .unix(path: socket), using: .tcp)
	}

	private var isUpgrade: Bool {
		request.header("upgrade")?.lowercased() == "websocket"
	}

	/// Connects and sends the request. A Unix socket's peer closing reports `failed`, so the
	/// receive loop, which sees the bytes before the close, decides how the answer ended.
	private func start(headers: [String: String]) {
		client.onClose = { [weak self] in self?.retire() }
		upstream.stateUpdateHandler = { [weak self] state in
			MainActor.assumeIsolated {
				guard let self else { return }
				switch state {
				case .waiting(let error):
					self.fail("The server is not answering (\(error.localizedDescription)).")
				default:
					break
				}
			}
		}
		upstream.start(queue: .main)
		upstream.send(content: head(headers) + request.body, completion: .idempotent)
		receive()
	}

	/// The request line and headers for the helper: the page's own, less the hop-by-hop ones,
	/// with the body's length and either `Connection: close` or the WebSocket handshake.
	private func head(_ headers: [String: String]) -> Data {
		var text = "\(request.method) \(request.target) HTTP/1.1\r\n"
		for (name, value) in headers where !Self.hopHeaders.contains(name) {
			guard !value.contains("\r"), !value.contains("\n") else { continue }
			text += "\(name): \(value)\r\n"
		}
		if !request.body.isEmpty || !["GET", "HEAD", "OPTIONS", "DELETE"].contains(request.method) {
			text += "content-length: \(request.body.count)\r\n"
		}
		text += isUpgrade ? "connection: Upgrade\r\nupgrade: websocket\r\n" : "connection: close\r\n"
		return Data((text + "\r\n").utf8)
	}

	private func receive() {
		upstream.receive(minimumIncompleteLength: 1, maximumLength: 256 * 1024) { [weak self] data, _, complete, error in
			MainActor.assumeIsolated {
				guard let self, !self.finished else { return }
				if let data, !data.isEmpty { self.received(data) }
				if complete || error != nil {
					self.ended()
				} else if !self.finished {
					self.receive()
				}
			}
		}
	}

	private func received(_ data: Data) {
		if let response {
			deliver(data, to: response)
			return
		}
		buffer.append(data)
		guard let end = buffer.range(of: Data("\r\n\r\n".utf8)) else { return }
		let text = String(decoding: buffer[buffer.startIndex..<end.lowerBound], as: UTF8.self)
		let rest = Data(buffer[end.upperBound...])
		buffer = Data()
		guard let parsed = ProxiedResponse(text, method: request.method) else {
			return fail("The server sent an answer the app cannot read.")
		}
		if parsed.status == 101, isUpgrade {
			return tunnel(parsed, early: rest)
		}
		response = parsed
		if parsed.framing == .none || (parsed.framing == .length && rest.count >= parsed.remaining) {
			finished = true
			client.onClose = nil
			client.respond(status: parsed.status, headers: parsed.headers, body: Data(rest.prefix(parsed.remaining)))
			return retire()
		}
		client.begin(status: parsed.status, headers: parsed.headers, body: Data())
		deliver(rest, to: parsed)
	}

	/// Passes body bytes on, decoding a chunked body so the page's connection frames it anew.
	private func deliver(_ data: Data, to response: ProxiedResponse) {
		guard !data.isEmpty else { return }
		switch response.framing {
		case .none:
			break
		case .length:
			let take = min(data.count, response.remaining)
			client.send(chunk: Data(data.prefix(take)))
			response.remaining -= take
			if response.remaining == 0 { complete() }
		case .untilClose:
			client.send(chunk: data)
		case .chunked:
			for chunk in response.decoder.feed(data) { client.send(chunk: chunk) }
			if response.decoder.done { complete() }
			if response.decoder.invalid {
				finished = true
				client.close()
				retire()
			}
		}
	}

	/// The helper closed its side: a body read to the close ends here, anything else was cut short.
	private func ended() {
		guard !finished else { return }
		if let response {
			if response.framing == .untilClose { return complete() }
			finished = true
			client.close()
			return retire()
		}
		fail("The server closed the connection without answering.")
	}

	private func complete() {
		guard !finished else { return }
		finished = true
		client.end()
		retire()
	}

	/// Closes the helper's side and lets the proxy go.
	private func retire() {
		upstream.cancel()
		Self.active.removeValue(forKey: ObjectIdentifier(self))
	}

	/// Relays the helper's `101` to the page, then every byte both ways until either side closes.
	private func tunnel(_ handshake: ProxiedResponse, early: Data) {
		finished = true
		client.switchProtocols(headers: handshake.headers) { [weak self] bytes in
			self?.upstream.send(content: bytes, completion: .idempotent)
		}
		client.onClose = { [weak self] in self?.retire() }
		if !early.isEmpty { client.write(early) }
		pipeUpstream()
	}

	private func pipeUpstream() {
		upstream.receive(minimumIncompleteLength: 1, maximumLength: 256 * 1024) { [weak self] data, _, complete, error in
			MainActor.assumeIsolated {
				guard let self else { return }
				if let data, !data.isEmpty { self.client.write(data) }
				if complete || error != nil {
					self.client.closeAfterWrites()
					self.retire()
				} else {
					self.pipeUpstream()
				}
			}
		}
	}

	/// A page naming the failure, for a request the helper could not answer.
	private func fail(_ message: String) {
		guard !finished else { return }
		finished = true
		Log.write("bun: \(request.method) \(request.path): \(message)")
		defer { retire() }
		if response != nil {
			client.close()
			return
		}
		let html = "<!DOCTYPE html><meta charset=\"utf-8\"><title>\(escapeHTML(appName))</title><pre>\(escapeHTML(message))</pre>"
		client.onClose = nil
		client.respond(status: 502, headers: [("Content-Type", "text/html; charset=utf-8"), ("Cache-Control", "no-store")], body: Data(html.utf8))
	}
}

/// The head of the helper's answer, and how its body is framed.
@MainActor
final class ProxiedResponse {
	enum Framing {
		case none
		case length
		case chunked
		case untilClose
	}

	let status: Int
	/// The helper's headers, less the framing and connection ones the page's connection writes.
	let headers: [(String, String)]
	let framing: Framing
	var remaining = 0
	let decoder = ChunkedDecoder()

	init?(_ head: String, method: String) {
		let lines = head.components(separatedBy: "\r\n")
		let parts = lines[0].split(separator: " ", maxSplits: 2)
		guard parts.count >= 2, parts[0].hasPrefix("HTTP/1."), let code = Int(parts[1]) else { return nil }
		status = code
		var fields: [(String, String)] = []
		var length: Int?
		var chunked = false
		for line in lines.dropFirst() {
			guard let colon = line.firstIndex(of: ":") else { continue }
			let name = String(line[..<colon])
			let value = line[line.index(after: colon)...].trimmingCharacters(in: .whitespaces)
			switch name.lowercased() {
			case "content-length": length = Int(value)
			case "transfer-encoding": chunked = value.lowercased().contains("chunked")
			default: fields.append((name, value))
			}
		}
		headers = fields
		if method == "HEAD" || code < 200 || code == 204 || code == 304 {
			framing = .none
		} else if chunked {
			framing = .chunked
		} else if let length {
			framing = length == 0 ? .none : .length
			remaining = length
		} else {
			framing = .untilClose
		}
	}
}

/// Decodes a chunked body as it arrives, answering each chunk's bytes once they are whole.
@MainActor
final class ChunkedDecoder {
	private var buffer = Data()
	private var size: Int?
	private(set) var done = false
	private(set) var invalid = false

	func feed(_ data: Data) -> [Data] {
		buffer.append(data)
		var chunks: [Data] = []
		while !done, !invalid {
			if let expected = size {
				guard buffer.count >= expected + 2 else { break }
				chunks.append(Data(buffer.prefix(expected)))
				buffer = Data(buffer.dropFirst(expected + 2))
				size = nil
				continue
			}
			guard let line = buffer.range(of: Data("\r\n".utf8)) else { break }
			let text = String(decoding: buffer[buffer.startIndex..<line.lowerBound], as: UTF8.self)
			buffer = Data(buffer[line.upperBound...])
			let digits = text.split(separator: ";", maxSplits: 1).first.map(String.init) ?? ""
			guard let parsed = Int(digits.trimmingCharacters(in: .whitespaces), radix: 16), parsed >= 0 else {
				invalid = true
				break
			}
			if parsed == 0 {
				done = true
			} else {
				size = parsed
			}
		}
		return chunks
	}
}
