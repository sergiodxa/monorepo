/**
 * WebSockets from pages to the router. A page's `new WebSocket("/path")` reaches the loopback
 * server as an HTTP upgrade; the router decides whether to accept it, and `SocketModule`
 * relays RFC 6455 frames between the connection and the server view's socket of the same id.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

/// The server end of one page socket on the loopback server: the handshake answer, then
/// frames read from the page (masked, possibly fragmented) and frames written to it.
@MainActor
final class WebSocketSession {
	enum State {
		case connecting
		case open
		case closing
		case closed
	}

	/// The largest message accepted from a page; a bigger one closes the socket with `1009`.
	private static let maxMessage = 64 * 1024 * 1024

	private let connection: HTTPConnection
	private let key: String
	private var buffer: [UInt8] = []
	private var message: (opcode: UInt8, payload: [UInt8])?
	private(set) var state = State.connecting
	/// Receives what the page did: a `message` with `text` or base64 `binary`, or a `close`.
	var onEvent: (([String: Any]) -> Void)?

	init(connection: HTTPConnection, key: String) {
		self.connection = connection
		self.key = key
		connection.onClose = { [weak self] in self?.dropped() }
	}

	/// Completes the handshake, answering with `protocol` when the route chose one.
	func accept(protocol chosen: String) {
		guard state == .connecting else { return }
		var headers = [
			("Upgrade", "websocket"),
			("Connection", "Upgrade"),
			("Sec-WebSocket-Accept", webSocketAccept(key)),
		]
		if !chosen.isEmpty { headers.append(("Sec-WebSocket-Protocol", chosen)) }
		state = .open
		connection.switchProtocols(headers: headers) { [weak self] data in self?.received(data) }
	}

	/// Refuses the handshake with the route's status, so the page sees the socket fail.
	func reject(status: Int) {
		guard state == .connecting else { return }
		state = .closed
		connection.onClose = nil
		let code = status >= 400 ? status : 403
		connection.respond(
			status: code,
			headers: [("Content-Type", "text/plain; charset=utf-8")],
			body: Data("The app refused this WebSocket.".utf8),
			close: true
		)
	}

	/// Sends a text frame, or a binary one; `false` once the socket no longer takes frames.
	func send(text: String?, binary: Data?) -> Bool {
		guard state == .open else { return false }
		if let text {
			write(opcode: 0x1, Array(text.utf8))
		} else {
			write(opcode: 0x2, Array(binary ?? Data()))
		}
		return true
	}

	/// Closes from the server's side with `code` and `reason`; the page's answering close ends the connection.
	func close(code: Int, reason: String) {
		guard state == .open else {
			if state == .connecting { reject(status: 403) }
			return
		}
		state = .closing
		write(opcode: 0x8, closePayload(code: code, reason: reason))
		DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
			MainActor.assumeIsolated { self?.finish() }
		}
	}

	/// Reads every whole frame in the bytes so far; a protocol error closes the socket.
	private func received(_ data: Data) {
		buffer.append(contentsOf: data)
		while state == .open || state == .closing {
			guard buffer.count >= 2 else { return }
			let fin = buffer[0] & 0x80 != 0
			let opcode = buffer[0] & 0x0F
			let masked = buffer[1] & 0x80 != 0
			var length = Int(buffer[1] & 0x7F)
			var offset = 2
			if length == 126 {
				guard buffer.count >= 4 else { return }
				length = Int(buffer[2]) << 8 | Int(buffer[3])
				offset = 4
			} else if length == 127 {
				guard buffer.count >= 10 else { return }
				length = buffer[2..<10].reduce(0) { $0 << 8 | Int($1) }
				offset = 10
			}
			guard masked, buffer[0] & 0x70 == 0 else { return fail(1002) }
			guard length >= 0, length <= Self.maxMessage else { return fail(1009) }
			guard buffer.count >= offset + 4 + length else { return }
			let mask = Array(buffer[offset..<offset + 4])
			var payload = Array(buffer[offset + 4..<offset + 4 + length])
			for index in payload.indices { payload[index] ^= mask[index % 4] }
			buffer.removeFirst(offset + 4 + length)
			frame(fin: fin, opcode: opcode, payload: payload)
		}
	}

	private func frame(fin: Bool, opcode: UInt8, payload: [UInt8]) {
		switch opcode {
		case 0x1, 0x2:
			guard message == nil else { return fail(1002) }
			if fin { deliver(opcode, payload) } else { message = (opcode, payload) }
		case 0x0:
			guard var pending = message else { return fail(1002) }
			pending.payload += payload
			guard pending.payload.count <= Self.maxMessage else { return fail(1009) }
			if fin {
				message = nil
				deliver(pending.opcode, pending.payload)
			} else {
				message = pending
			}
		case 0x8:
			let code = payload.count >= 2 ? Int(payload[0]) << 8 | Int(payload[1]) : 1005
			let reason = payload.count > 2 ? String(decoding: payload[2...], as: UTF8.self) : ""
			if state == .open {
				write(opcode: 0x8, code == 1005 ? [] : closePayload(code: code, reason: ""))
				onEvent?(["type": "close", "code": code, "reason": reason])
			}
			finish()
		case 0x9:
			write(opcode: 0xA, payload)
		case 0xA:
			break
		default:
			fail(1002)
		}
	}

	/// Hands a whole message to the server: text as it is, binary as base64.
	private func deliver(_ opcode: UInt8, _ payload: [UInt8]) {
		guard state == .open else { return }
		if opcode == 0x1 {
			guard let text = String(bytes: payload, encoding: .utf8) else { return fail(1007) }
			onEvent?(["type": "message", "text": text])
		} else {
			onEvent?(["type": "message", "binary": Data(payload).base64EncodedString()])
		}
	}

	/// Closes with `code` after a page broke the protocol, and tells the server it ended.
	private func fail(_ code: Int) {
		guard state == .open || state == .closing else { return }
		if state == .open {
			write(opcode: 0x8, closePayload(code: code, reason: ""))
			onEvent?(["type": "close", "code": code, "reason": ""])
		}
		finish()
	}

	/// The connection ended without a closing handshake: the server hears `1006`.
	private func dropped() {
		let wasOpen = state == .open || state == .connecting
		state = .closed
		if wasOpen { onEvent?(["type": "close", "code": 1006, "reason": ""]) }
		onEvent = nil
	}

	private func finish() {
		guard state != .closed else { return }
		state = .closed
		onEvent = nil
		connection.onClose = nil
		connection.closeAfterWrites()
	}

	/// One unmasked frame with FIN set, as a server sends them.
	private func write(opcode: UInt8, _ payload: [UInt8]) {
		var frame: [UInt8] = [0x80 | opcode]
		if payload.count < 126 {
			frame.append(UInt8(payload.count))
		} else if payload.count <= 0xFFFF {
			frame += [126, UInt8(payload.count >> 8), UInt8(payload.count & 0xFF)]
		} else {
			frame.append(127)
			frame += (0..<8).reversed().map { UInt8((payload.count >> ($0 * 8)) & 0xFF) }
		}
		frame += payload
		connection.write(Data(frame))
	}

	private func closePayload(code: Int, reason: String) -> [UInt8] {
		[UInt8((code >> 8) & 0xFF), UInt8(code & 0xFF)] + Array(reason.utf8.prefix(123))
	}
}

/// Relays sockets between the loopback server and the server view, by an id it gives each.
/// The server's bridge calls `accept`, `reject`, `deliver` and `end`; a frame for a page that
/// went away answers `closed`, which closes the server's socket.
@MainActor
final class SocketModule: NativeModule {
	let name = "socket"

	private var sockets: [Int: WebSocketSession] = [:]
	private var nextId = 0

	/// Asks the router whether to accept `socket`, the upgrade request for `url` with `headers`.
	func open(_ socket: WebSocketSession, url: String, headers: [String: String]) {
		guard Host.shared.serverReady else {
			socket.reject(status: 503)
			return
		}
		nextId += 1
		let id = nextId
		sockets[id] = socket
		socket.onEvent = { [weak self] event in
			if event["type"] as? String == "close" { self?.sockets.removeValue(forKey: id) }
			self?.toServer(id, event)
		}
		toServer(id, ["type": "open", "url": url, "headers": headers])
	}

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let id = args.int("id") else {
			reply(.invalid("A socket call needs an id."))
			return
		}
		switch method {
		case "accept":
			sockets[id]?.accept(protocol: args.string("protocol") ?? "")
			reply(.done)
		case "reject":
			sockets.removeValue(forKey: id)?.reject(status: args.int("status") ?? 403)
			reply(.done)
		case "deliver":
			let binary = args.string("binary").flatMap { Data(base64Encoded: $0) }
			if sockets[id]?.send(text: args.string("text"), binary: binary) == true {
				reply(.done)
			} else {
				sockets.removeValue(forKey: id)
				reply(.error(code: "closed", message: "The page closed this socket."))
			}
		case "end":
			sockets.removeValue(forKey: id)?.close(code: args.int("code") ?? 1000, reason: args.string("reason") ?? "")
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}

	private func toServer(_ id: Int, _ event: [String: Any]) {
		guard Host.shared.serverReady, let server = Host.shared.serverView else { return }
		server.callAsyncJavaScript(
			"await globalThis.\(handlerGlobal)?.socket?.(id, event);",
			arguments: ["id": id, "event": event],
			in: nil,
			in: .page
		) { _ in }
	}
}
