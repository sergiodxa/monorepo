/**
 * The `net` module: TCP clients and servers and UDP datagrams over Network.framework.
 * Every socket gets an id; bytes arrive as `net-data`, `net-message` and `net-connection`
 * events and leave through `write`/`send`, so a route handler talks raw protocols.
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

final class NetModule: NativeModule {
	let name = "net"

	/// Open TCP connections and UDP peers, by id.
	private var connections: [String: NWConnection] = [:]
	/// TCP servers and bound UDP ports, by id.
	private var listeners: [String: NWListener] = [:]
	/// UDP peers by the bound port's id, cancelled with it.
	private var peers: [String: [NWConnection]] = [:]
	private var counter = 0
	private let queue = DispatchQueue(label: "sdxc.desktop.net")

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "connect": connect(args, reply)
		case "listen": listen(args, reply, udp: false)
		case "bind": listen(args, reply, udp: true)
		case "write": write(args, reply)
		case "send": send(args, reply)
		case "close":
			guard let id = args.string("id") else { return reply(.invalid("close needs an id.")) }
			if let connection = connections[id] {
				connection.cancel()
				closed(id, nil)
			} else if let listener = listeners.removeValue(forKey: id) {
				listener.cancel()
				peers.removeValue(forKey: id)?.forEach { $0.cancel() }
				Host.shared.emit("net-close", ["id": id, "error": NSNull()])
			} else {
				return reply(.error(code: "not-found", message: "No open socket has that id."))
			}
			reply(.done)
		default: reply(.unknown(name, method))
		}
	}

	private func nextID(_ prefix: String) -> String {
		counter += 1
		ServerReload.watch(name) { [weak self] in self?.closeAll() }
		return "\(prefix)\(counter)"
	}

	/// Opens a TCP connection, over TLS when asked, and answers its id once it is ready.
	private func connect(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let host = args.string("host"), !host.isEmpty, let port = Self.port(args, allowAny: false)
		else {
			return reply(.invalid("connect needs a host and a port from 1 to 65535."))
		}
		let connection = NWConnection(
			host: NWEndpoint.Host(host), port: port, using: args.bool("tls") == true ? .tls : .tcp)
		let id = nextID("c")
		let decoder = ChunkDecoder(encoding: args.string("encoding"))
		let once = Once()
		connection.stateUpdateHandler = { [weak self] state in
			DispatchQueue.main.async {
				MainActor.assumeIsolated {
					switch state {
					case .ready:
						guard once.claim() else { return }
						self?.adopt(id, connection, decoder)
						reply(.value(id))
					case .waiting(let error), .failed(let error):
						if once.claim() {
							connection.cancel()
							reply(.error(code: Self.code(error), message: error.localizedDescription))
						} else {
							connection.cancel()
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
		DispatchQueue.main.asyncAfter(deadline: .now() + timeout) {
			guard once.claim() else { return }
			connection.cancel()
			reply(.error(code: "timeout", message: "\(host):\(port) did not answer in time."))
		}
		connection.start(queue: queue)
	}

	/// Starts a TCP server or binds a UDP port, answering its id and the port it got.
	private func listen(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void, udp: Bool) {
		guard let port = Self.port(args, allowAny: true) else {
			return reply(.invalid("\(udp ? "bind" : "listen") needs a port from 0 to 65535."))
		}
		let parameters: NWParameters = udp ? .udp : .tcp
		parameters.allowLocalEndpointReuse = true
		parameters.requiredLocalEndpoint = .hostPort(
			host: NWEndpoint.Host(args.string("host") ?? "127.0.0.1"), port: port)
		let listener: NWListener
		do {
			listener = try NWListener(using: parameters)
		} catch {
			return reply(.error(code: Self.code(error), message: error.localizedDescription))
		}
		let id = nextID(udp ? "u" : "s")
		let encoding = args.string("encoding")
		let once = Once()
		listener.newConnectionHandler = { [weak self] connection in
			DispatchQueue.main.async {
				MainActor.assumeIsolated {
					guard let self, self.listeners[id] != nil else { return connection.cancel() }
					if udp { self.peer(id, connection, ChunkDecoder(encoding: encoding)) } else {
						self.accept(id, connection, ChunkDecoder(encoding: encoding))
					}
				}
			}
		}
		listener.stateUpdateHandler = { [weak self] state in
			DispatchQueue.main.async {
				MainActor.assumeIsolated {
					switch state {
					case .ready:
						guard once.claim() else { return }
						self?.listeners[id] = listener
						reply(.value(["id": id, "port": Int(listener.port?.rawValue ?? port.rawValue)]))
					case .failed(let error):
						listener.cancel()
						if once.claim() {
							reply(.error(code: Self.code(error), message: error.localizedDescription))
						} else if self?.listeners.removeValue(forKey: id) != nil {
							Host.shared.emit("net-close", ["id": id, "error": error.localizedDescription])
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
		let id = nextID("c")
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

	/// Reads datagrams from one UDP peer of the bound port `server`.
	private func peer(_ server: String, _ connection: NWConnection, _ decoder: ChunkDecoder) {
		peers[server, default: []].append(connection)
		let remote = Self.remote(connection.endpoint)
		func next() {
			connection.receiveMessage { data, _, _, error in
				let text = data.map { decoder.decode($0, final: true) }
				DispatchQueue.main.async {
					MainActor.assumeIsolated {
						if let text {
							Host.shared.emit("net-message", ["id": server, "data": text, "remote": remote])
						}
						if error == nil { next() }
					}
				}
			}
		}
		connection.start(queue: queue)
		next()
	}

	private func write(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let id = args.string("id"), let connection = connections[id] else {
			return reply(.error(code: "not-found", message: "No open connection has that id."))
		}
		guard let data = ChunkDecoder.bytes(args["data"]) else {
			return reply(.invalid("write needs data as text or { base64 }."))
		}
		connection.send(
			content: data,
			completion: .contentProcessed { error in
				reply(error.map { .error(code: "closed", message: $0.localizedDescription) } ?? .done)
			})
	}

	/// Sends one UDP datagram from a fresh port, then lets the port go.
	private func send(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let host = args.string("host"), !host.isEmpty, let port = Self.port(args, allowAny: false)
		else {
			return reply(.invalid("send needs a host and a port from 1 to 65535."))
		}
		guard let data = ChunkDecoder.bytes(args["data"]) else {
			return reply(.invalid("send needs data as text or { base64 }."))
		}
		let connection = NWConnection(host: NWEndpoint.Host(host), port: port, using: .udp)
		connection.start(queue: queue)
		connection.send(
			content: data,
			completion: .contentProcessed { error in
				connection.cancel()
				reply(error.map { .error(code: Self.code($0), message: $0.localizedDescription) } ?? .done)
			})
	}

	/// Forgets connection `id` and reports it closed, once.
	private func closed(_ id: String, _ error: NWError?) {
		guard connections.removeValue(forKey: id) != nil else { return }
		Host.shared.emit("net-close", ["id": id, "error": error.map { $0.localizedDescription } ?? NSNull()])
	}

	/// Closes every socket, since their ids died with the server bundle that held them.
	private func closeAll() {
		for (id, connection) in connections {
			connection.cancel()
			connections[id] = nil
		}
		for (id, listener) in listeners {
			listener.cancel()
			peers.removeValue(forKey: id)?.forEach { $0.cancel() }
			listeners[id] = nil
		}
	}

	/// `args.port` as a Network.framework port; 0 means any free port where `allowAny`.
	private static func port(_ args: NativeArgs, allowAny: Bool) -> NWEndpoint.Port? {
		guard let number = args.int("port"), number >= (allowAny ? 0 : 1), number <= 65_535 else {
			return nil
		}
		return number == 0 ? .any : NWEndpoint.Port(rawValue: UInt16(number))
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
		case .dns: return "not-found"
		case .tls: return "tls"
		default: return "failed"
		}
	}
}
