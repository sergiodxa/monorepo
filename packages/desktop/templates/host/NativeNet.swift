/**
 * The `net` module: TCP clients and servers and UDP ports over Network.framework. TypeScript
 * names every socket with its own id before the call, so the `net-data`, `net-message` and
 * `net-connection` events that follow always find their listener; `close` ends any of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import Network

/// Whether a reply already went out, for state handlers that fire many times.
private final class Once: @unchecked Sendable {
	private var done = false
	/// `true` the first time only.
	func claim() -> Bool {
		if done { return false }
		done = true
		return true
	}
}

/// A connect or send still in flight, so `close` can cancel it and answer `cancelled`.
private struct Pending {
	let connection: NWConnection
	let once: Once
	let reply: (NativeReply) -> Void
}

/// A bound UDP port: its listener, the address it holds, and a connection per peer that wrote.
private final class Bound {
	let listener: NWListener
	let host: NWEndpoint.Host
	var peers: [NWConnection] = []

	init(_ listener: NWListener, host: NWEndpoint.Host) {
		self.listener = listener
		self.host = host
	}
}

final class NetModule: NativeModule {
	let name = "net"

	/// Open TCP connections, by id.
	private var connections: [String: NWConnection] = [:]
	/// Connects not yet ready and sends from a fresh port not yet out, by id.
	private var pending: [String: Pending] = [:]
	/// TCP servers, by id.
	private var servers: [String: NWListener] = [:]
	/// Bound UDP ports, by id.
	private var ports: [String: Bound] = [:]
	/// Ids for connections a server accepted, which TypeScript learns from `net-connection`.
	private var counter = 0
	private let queue = DispatchQueue(label: "sdxc.desktop.net")

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		ServerReload.watch(name) { [weak self] in self?.closeAll() }
		switch method {
		case "connect": connect(args, reply)
		case "listen": listen(args, reply, udp: false)
		case "bind": listen(args, reply, udp: true)
		case "write": write(args, reply, end: false)
		case "end": write(args, reply, end: true)
		case "send": send(args, reply)
		case "close":
			guard let id = args.string("id") else { return reply(.invalid("close needs an id.")) }
			close(id)
			reply(.done)
		default: reply(.unknown(name, method))
		}
	}

	/// Whether `id` names no socket yet, so a caller's id never replaces an open one.
	private func isFree(_ id: String) -> Bool {
		connections[id] == nil && pending[id] == nil && servers[id] == nil && ports[id] == nil
	}

	/// Closes whatever `id` names; an id already closed is left alone.
	private func close(_ id: String) {
		if let waiting = pending.removeValue(forKey: id) {
			waiting.connection.cancel()
			if waiting.once.claim() {
				waiting.reply(.error(code: "cancelled", message: "The call was aborted."))
			}
		} else if let connection = connections[id] {
			connection.cancel()
			closed(id, nil)
		} else if let server = servers.removeValue(forKey: id) {
			server.cancel()
			Host.shared.emit("net-close", ["id": id, "error": NSNull()])
		} else if let port = ports.removeValue(forKey: id) {
			port.listener.cancel()
			port.peers.forEach { $0.cancel() }
			Host.shared.emit("net-close", ["id": id, "error": NSNull()])
		}
	}

	/// Opens a TCP connection, over TLS when asked, and answers its remote address once ready.
	private func connect(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let id = args.string("id"), isFree(id) else {
			return reply(.invalid("connect needs an unused id."))
		}
		guard let host = args.string("host"), !host.isEmpty, let port = Self.port(args, allowAny: false)
		else {
			return reply(.invalid("connect needs a host and a port from 1 to 65535."))
		}
		let connection = NWConnection(
			host: NWEndpoint.Host(host), port: port, using: args.bool("tls") == true ? .tls : .tcp)
		let decoder = ChunkDecoder(encoding: args.string("encoding"))
		let once = Once()
		pending[id] = Pending(connection: connection, once: once, reply: reply)
		connection.stateUpdateHandler = { [weak self] state in
			DispatchQueue.main.async {
				MainActor.assumeIsolated {
					switch state {
					case .ready:
						guard once.claim() else { return }
						self?.pending[id] = nil
						self?.adopt(id, connection, decoder)
						let endpoint = connection.currentPath?.remoteEndpoint ?? connection.endpoint
						reply(.value(["remote": Self.remote(endpoint)]))
					case .waiting(let error), .failed(let error):
						connection.cancel()
						if once.claim() {
							self?.pending[id] = nil
							reply(.error(code: Self.code(error), message: error.localizedDescription))
						} else {
							self?.closed(id, error)
						}
					case .cancelled:
						self?.closed(id, nil)
					default: break
					}
				}
			}
		}
		let timeout = (args.number("timeout") ?? 15_000) / 1000
		DispatchQueue.main.asyncAfter(deadline: .now() + timeout) { [weak self] in
			guard once.claim() else { return }
			self?.pending[id] = nil
			connection.cancel()
			reply(.error(code: "timeout", message: "\(host):\(port) did not answer in time."))
		}
		connection.start(queue: queue)
	}

	/// Starts a TCP server or binds a UDP port, answering the port it got.
	private func listen(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void, udp: Bool) {
		guard let id = args.string("id"), isFree(id) else {
			return reply(.invalid("\(udp ? "bind" : "listen") needs an unused id."))
		}
		guard let port = Self.port(args, allowAny: true) else {
			return reply(.invalid("\(udp ? "bind" : "listen") needs a port from 0 to 65535."))
		}
		let host = NWEndpoint.Host(args.string("host") ?? "127.0.0.1")
		let parameters: NWParameters = udp ? .udp : .tcp
		parameters.allowLocalEndpointReuse = true
		parameters.requiredLocalEndpoint = .hostPort(host: host, port: port)
		let listener: NWListener
		do {
			listener = try NWListener(using: parameters)
		} catch {
			return reply(.error(code: Self.code(error), message: error.localizedDescription))
		}
		let encoding = args.string("encoding")
		let once = Once()
		listener.newConnectionHandler = { [weak self] connection in
			DispatchQueue.main.async {
				MainActor.assumeIsolated {
					guard let self else { return connection.cancel() }
					if udp, let bound = self.ports[id] {
						self.peer(id, bound, connection, ChunkDecoder(encoding: encoding))
					} else if !udp, self.servers[id] != nil {
						self.accept(id, connection, ChunkDecoder(encoding: encoding))
					} else {
						connection.cancel()
					}
				}
			}
		}
		listener.stateUpdateHandler = { [weak self] state in
			DispatchQueue.main.async {
				MainActor.assumeIsolated {
					switch state {
					case .ready:
						guard once.claim(), let self else { return }
						if udp { self.ports[id] = Bound(listener, host: host) } else { self.servers[id] = listener }
						reply(.value(["port": Int(listener.port?.rawValue ?? port.rawValue)]))
					case .failed(let error):
						listener.cancel()
						if once.claim() {
							reply(.error(code: Self.code(error), message: error.localizedDescription))
						} else if self?.servers.removeValue(forKey: id) != nil {
							Host.shared.emit("net-close", ["id": id, "error": Self.code(error)])
						} else if let bound = self?.ports.removeValue(forKey: id) {
							bound.peers.forEach { $0.cancel() }
							Host.shared.emit("net-close", ["id": id, "error": Self.code(error)])
						}
					default: break
					}
				}
			}
		}
		listener.start(queue: queue)
	}

	/// Keeps a connection a server accepted and tells the server bundle who connected.
	private func accept(_ server: String, _ connection: NWConnection, _ decoder: ChunkDecoder) {
		counter += 1
		let id = "\(server):\(counter)"
		connection.stateUpdateHandler = { [weak self] state in
			DispatchQueue.main.async {
				MainActor.assumeIsolated {
					switch state {
					case .failed(let error):
						connection.cancel()
						self?.closed(id, error)
					case .cancelled: self?.closed(id, nil)
					default: break
					}
				}
			}
		}
		connection.start(queue: queue)
		Host.shared.emit(
			"net-connection", ["server": server, "id": id, "remote": Self.remote(connection.endpoint)])
		adopt(id, connection, decoder)
	}

	/// Starts reading a ready connection, emitting `net-data` until the peer closes it.
	private func adopt(_ id: String, _ connection: NWConnection, _ decoder: ChunkDecoder) {
		connections[id] = connection
		receive(id, connection, decoder)
	}

	private func receive(_ id: String, _ connection: NWConnection, _ decoder: ChunkDecoder) {
		connection.receive(minimumIncompleteLength: 1, maximumLength: 65_536) {
			[weak self] data, _, complete, error in
			let ended = complete || error != nil
			let text = decoder.decode(data ?? Data(), final: ended)
			DispatchQueue.main.async {
				MainActor.assumeIsolated {
					if !text.isEmpty { Host.shared.emit("net-data", ["id": id, "data": text]) }
					if ended {
						connection.cancel()
						self?.closed(id, error)
					} else {
						self?.receive(id, connection, decoder)
					}
				}
			}
		}
	}

	/// Reads datagrams from one UDP peer of port `server`, and forgets the peer once it fails.
	private func peer(_ server: String, _ bound: Bound, _ connection: NWConnection, _ decoder: ChunkDecoder) {
		bound.peers.append(connection)
		let remote = Self.remote(connection.endpoint)
		let forget = { [weak bound] in
			connection.cancel()
			bound?.peers.removeAll { $0 === connection }
		}
		connection.stateUpdateHandler = { state in
			switch state {
			case .failed, .cancelled: DispatchQueue.main.async { forget() }
			default: break
			}
		}
		func next() {
			connection.receiveMessage { data, _, _, error in
				let text = data.map { decoder.decode($0, final: true) }
				DispatchQueue.main.async {
					MainActor.assumeIsolated {
						if let text {
							Host.shared.emit("net-message", ["id": server, "data": text, "remote": remote])
						}
						if error == nil { next() } else { forget() }
					}
				}
			}
		}
		connection.start(queue: queue)
		next()
	}

	/// Sends bytes on a connection, or with `end` the end of its stream, which half-closes it.
	private func write(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void, end: Bool) {
		guard let id = args.string("id"), let connection = connections[id] else {
			return reply(.error(code: "closed", message: "The connection is closed."))
		}
		let content: Data?
		if end {
			content = nil
		} else if let data = ChunkDecoder.bytes(args["data"]) {
			content = data
		} else {
			return reply(.invalid("write needs data as text or { base64 }."))
		}
		connection.send(
			content: content, contentContext: end ? .finalMessage : .defaultMessage, isComplete: true,
			completion: .contentProcessed { error in
				reply(error.map { .error(code: Self.code($0), message: $0.localizedDescription) } ?? .done)
			})
	}

	/// Sends one UDP datagram: from bound port `from` when given, else from a fresh port, which
	/// `close` with the send's `id` cancels while the host still resolves.
	private func send(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let id = args.string("id"), isFree(id) else {
			return reply(.invalid("send needs an unused id."))
		}
		guard let host = args.string("host"), !host.isEmpty, let port = Self.port(args, allowAny: false)
		else {
			return reply(.invalid("send needs a host and a port from 1 to 65535."))
		}
		guard let data = ChunkDecoder.bytes(args["data"]) else {
			return reply(.invalid("send needs data as text or { base64 }."))
		}
		let target = NWEndpoint.hostPort(host: NWEndpoint.Host(host), port: port)
		let connection: NWConnection
		if let from = args.string("from") {
			guard let bound = ports[from], let local = bound.listener.port else {
				return reply(.error(code: "closed", message: "The UDP port is closed."))
			}
			if let known = bound.peers.first(where: { Self.same($0.endpoint, target) }) {
				return known.send(
					content: data,
					completion: .contentProcessed { error in
						reply(error.map { .error(code: Self.code($0), message: $0.localizedDescription) } ?? .done)
					})
			}
			let parameters = NWParameters.udp
			parameters.allowLocalEndpointReuse = true
			parameters.requiredLocalEndpoint = .hostPort(host: bound.host, port: local)
			connection = NWConnection(to: target, using: parameters)
		} else {
			connection = NWConnection(to: target, using: .udp)
		}
		let once = Once()
		pending[id] = Pending(connection: connection, once: once, reply: reply)
		connection.start(queue: queue)
		connection.send(
			content: data,
			completion: .contentProcessed { [weak self] error in
				connection.cancel()
				DispatchQueue.main.async {
					MainActor.assumeIsolated {
						guard once.claim() else { return }
						self?.pending[id] = nil
						reply(error.map { .error(code: Self.code($0), message: $0.localizedDescription) } ?? .done)
					}
				}
			})
	}

	/// Forgets connection `id` and reports it closed, once, with the failure's code.
	private func closed(_ id: String, _ error: NWError?) {
		guard connections.removeValue(forKey: id) != nil else { return }
		Host.shared.emit("net-close", ["id": id, "error": error.map { Self.code($0) } ?? NSNull()])
	}

	/// Closes every socket, since their ids died with the server bundle that held them.
	private func closeAll() {
		for (_, waiting) in pending { waiting.connection.cancel() }
		pending.removeAll()
		for (id, connection) in connections {
			connection.cancel()
			connections[id] = nil
		}
		for (_, server) in servers { server.cancel() }
		servers.removeAll()
		for (_, bound) in ports {
			bound.listener.cancel()
			bound.peers.forEach { $0.cancel() }
		}
		ports.removeAll()
	}

	/// `args.port` as a Network.framework port; 0 means any free port where `allowAny`.
	private static func port(_ args: NativeArgs, allowAny: Bool) -> NWEndpoint.Port? {
		guard let number = args.int("port"), number >= (allowAny ? 0 : 1), number <= 65_535 else {
			return nil
		}
		return number == 0 ? .any : NWEndpoint.Port(rawValue: UInt16(number))
	}

	/// Whether two endpoints are the same host and port, comparing hosts as text.
	private static func same(_ one: NWEndpoint, _ other: NWEndpoint) -> Bool {
		let first = remote(one)
		let second = remote(other)
		return first["host"] as? String == second["host"] as? String
			&& first["port"] as? Int == second["port"] as? Int
	}

	/// The far end of a connection as `{ host, port }`.
	private static func remote(_ endpoint: NWEndpoint) -> [String: Any] {
		guard case .hostPort(let host, let port) = endpoint else { return ["host": "", "port": 0] }
		let name: String
		switch host {
		case .ipv4(let address): name = "\(address)"
		case .ipv6(let address): name = "\(address)"
		case .name(let text, _): name = text
		@unknown default: name = "\(host)"
		}
		return ["host": name, "port": Int(port.rawValue)]
	}

	/// The stable code for a Network.framework failure.
	nonisolated private static func code(_ error: Error) -> String {
		guard let error = error as? NWError else { return "failed" }
		switch error {
		case .posix(let code) where code == .ECONNREFUSED: return "refused"
		case .posix(let code) where code == .EADDRINUSE: return "in-use"
		case .posix(let code) where code == .ETIMEDOUT: return "timeout"
		case .posix(let code) where code == .EACCES || code == .EPERM: return "denied"
		case .posix(let code)
		where code == .EPIPE || code == .ECONNRESET || code == .ENOTCONN || code == .ECANCELED:
			return "closed"
		case .dns: return "not-found"
		case .tls: return "tls"
		default: return "failed"
		}
	}
}
