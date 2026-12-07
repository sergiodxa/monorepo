/**
 * The app's HTTP server on 127.0.0.1, which every page window browses. Pages get a real
 * origin, so WebKit's navigation, cookies, redirects and sockets behave as on the web; a
 * per-launch secret cookie keeps other processes and websites from using the server.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import CryptoKit
import Foundation
import Network
import WebKit

@MainActor
final class Loopback {
	/// Paths the host answers itself; the router never sees a request under this prefix.
	static let reservedPrefix = "/__desktop/"
	/// The path that trades a one-time entry token for the session cookie, then redirects.
	static let sessionPath = "/__desktop/session"
	/// The cookie that proves a request comes from one of this launch's page windows.
	static let cookieName = "__sdxc_desktop"
	/// How long an entry token stays valid; a window loads it right after minting it.
	private static let tokenLifetime: TimeInterval = 60

	private(set) var port: UInt16?
	let requests = RouterRequests()
	private var listener: NWListener?
	private var candidates: [UInt16] = []
	/// Never logged and never put in a URL: it travels only in the `Set-Cookie` and `Cookie` headers.
	private let secret = randomToken()
	private var tokens: [String: Date] = [:]
	private var connections: [ObjectIdentifier: HTTPConnection] = [:]
	private var whenListening: [() -> Void] = []

	/// `http://127.0.0.1:<port>`, the origin every page has.
	var origin: String { "http://127.0.0.1:\(port ?? 0)" }

	/// Starts listening on the first free candidate port, then runs what waited for it.
	func start() {
		candidates = Self.candidatePorts()
		listenOnNextPort()
	}

	/// Runs `action` now when the server listens, else once it does.
	func onListening(_ action: @escaping () -> Void) {
		if port != nil { action() } else { whenListening.append(action) }
	}

	/// The URL a window loads to show `path`: the session exchange, with a fresh one-time
	/// token, which sets the cookie and redirects to `path` on the app's origin.
	func entryURL(_ path: String) -> URL? {
		let now = Date()
		tokens = tokens.filter { $0.value > now }
		let token = randomToken()
		tokens[token] = now.addingTimeInterval(Self.tokenLifetime)
		var components = URLComponents(string: origin + Self.sessionPath)
		components?.queryItems = [URLQueryItem(name: "token", value: token), URLQueryItem(name: "next", value: path)]
		return components?.url
	}

	/// The `Cookie` pair that signs a request the host itself sends, such as a Settings page's.
	var sessionCookie: String { "\(Self.cookieName)=\(secret)" }

	/// Whether `url` is on the app's origin, so a window shows it instead of handing it to another app.
	func isAppURL(_ url: URL) -> Bool {
		guard let port, url.scheme?.lowercased() == "http" else { return false }
		return url.host == "127.0.0.1" && url.port == Int(port)
	}

	/// The path, query and fragment of an app URL, with the session exchange read as the page it opens.
	func appPath(_ url: URL) -> String {
		if url.path == Self.sessionPath,
			let next = URLComponents(url: url, resolvingAgainstBaseURL: false)?
				.queryItems?.first(where: { $0.name == "next" })?.value,
			Self.isLocalPath(next)
		{
			return next
		}
		let query = url.query.map { "?\($0)" } ?? ""
		let fragment = url.fragment.map { "#\($0)" } ?? ""
		return (url.path.isEmpty ? "/" : url.path) + query + fragment
	}

	/// The configured port first, then ports derived from the bundle identifier, then any free
	/// port. The derived ones keep the page origin, and so its storage, the same between launches.
	private static func candidatePorts() -> [UInt16] {
		var ports: [UInt16] = []
		if let configured = appConfig?.server?.port, (1024...65535).contains(configured) {
			ports.append(UInt16(configured))
		}
		let identifier = Bundle.main.bundleIdentifier ?? appName
		for salt in 0..<3 {
			let port = derivedPort(identifier, salt: salt)
			if !ports.contains(port) { ports.append(port) }
		}
		ports.append(0)
		return ports
	}

	/// A port in the dynamic range (49152–65535) from an FNV-1a hash of `identifier` and `salt`.
	private static func derivedPort(_ identifier: String, salt: Int) -> UInt16 {
		var hash: UInt32 = 2_166_136_261
		for byte in Array("\(identifier)#\(salt)".utf8) {
			hash ^= UInt32(byte)
			hash = hash &* 16_777_619
		}
		return UInt16(49152 + hash % 16384)
	}

	private func listenOnNextPort() {
		guard !candidates.isEmpty else {
			Log.write("loopback: no port to listen on")
			Host.shared.mainWindow?.show(hostText("The app could not start its local server."))
			return
		}
		let candidate = candidates.removeFirst()
		let parameters = NWParameters.tcp
		parameters.allowLocalEndpointReuse = true
		parameters.requiredLocalEndpoint = .hostPort(host: .ipv4(.loopback), port: NWEndpoint.Port(rawValue: candidate) ?? .any)
		guard let listener = try? NWListener(using: parameters) else {
			listenOnNextPort()
			return
		}
		self.listener = listener
		listener.newConnectionHandler = { [weak self] connection in
			MainActor.assumeIsolated { self?.accept(connection) }
		}
		listener.stateUpdateHandler = { [weak self] state in
			MainActor.assumeIsolated { self?.listenerChanged(listener, state, candidate: candidate) }
		}
		listener.start(queue: .main)
	}

	private func listenerChanged(_ listener: NWListener, _ state: NWListener.State, candidate: UInt16) {
		guard listener === self.listener else { return }
		switch state {
		case .ready:
			guard port == nil, let bound = listener.port?.rawValue else { return }
			port = bound
			Log.write("loopback: listening on 127.0.0.1:\(bound)")
			let actions = whenListening
			whenListening = []
			actions.forEach { $0() }
		case .failed(let error), .waiting(let error):
			listener.cancel()
			self.listener = nil
			if port == nil {
				Log.write("loopback: port \(candidate) unavailable (\(error.localizedDescription))")
				listenOnNextPort()
			} else {
				Log.write("loopback: stopped listening (\(error.localizedDescription))")
			}
		default:
			break
		}
	}

	private func accept(_ raw: NWConnection) {
		let connection = HTTPConnection(raw, handler: { [weak self] request, connection in
			self?.handle(request, on: connection)
		}, closed: { [weak self] connection in
			self?.connections.removeValue(forKey: ObjectIdentifier(connection))
		})
		connections[ObjectIdentifier(connection)] = connection
		connection.start()
		if connection.remoteHost != "127.0.0.1" { connection.close() }
	}

	/// Checks a request against the server's rules, then answers it: the session exchange, the
	/// server view's files, an asset, a WebSocket for the router, or the router itself.
	private func handle(_ request: HTTPRequest, on connection: HTTPConnection) {
		guard request.header("host") == "127.0.0.1:\(port ?? 0)" else {
			return refuse(connection, request, "an unexpected Host")
		}
		if request.path == Self.sessionPath { return exchange(request, on: connection) }
		guard hasSession(request) else { return refuse(connection, request, "no session cookie") }
		guard isSameOrigin(request) else { return refuse(connection, request, "a cross-site origin") }
		if request.path.hasPrefix(Self.reservedPrefix) { return serveReserved(request, on: connection) }
		if request.header("upgrade")?.lowercased() == "websocket" {
			guard request.method == "GET", request.header("origin") == origin,
				let key = request.header("sec-websocket-key"), request.header("sec-websocket-version") == "13"
			else { return refuse(connection, request, "an invalid WebSocket handshake") }
			if usesBunRuntime { return forwardToHelper(request, on: connection) }
			let socket = WebSocketSession(connection: connection, key: key)
			Log.write("socket \(request.path)")
			socketModule?.open(socket, url: origin + request.target, headers: routerHeaders(request))
			return
		}
		if request.method == "GET" || request.method == "HEAD", request.path.hasPrefix(assetPrefix),
			let file = bundleFile(root: "assets", path: String(request.path.dropFirst(assetPrefix.count)))
		{
			return serveFile(file, request, on: connection)
		}
		if usesBunRuntime { return forwardToHelper(request, on: connection) }
		requests.forward(request, url: origin + request.target, headers: routerHeaders(request), on: connection)
	}

	/// Hands an accepted request to the Bun helper, or answers `503` while it is not listening.
	private func forwardToHelper(_ request: HTTPRequest, on connection: HTTPConnection) {
		guard Host.shared.serverReady else {
			connection.respond(status: 503, headers: [("Content-Type", "text/plain; charset=utf-8"), ("Retry-After", "1")], body: Data("The server is starting.".utf8))
			return
		}
		HelperProxy.forward(request, headers: routerHeaders(request), socket: Host.shared.bunHelper.httpSocket, to: connection)
	}

	/// Spends an entry token: sets the session cookie and redirects to `next`. An unknown or
	/// spent token is refused, so only a URL this launch just minted signs a window in.
	private func exchange(_ request: HTTPRequest, on connection: HTTPConnection) {
		let items = URLComponents(string: "http://127.0.0.1" + request.target)?.queryItems ?? []
		guard request.method == "GET", let token = items.first(where: { $0.name == "token" })?.value,
			let expiry = tokens.removeValue(forKey: token), expiry > Date()
		else { return refuse(connection, request, "an invalid entry token") }
		let next = items.first(where: { $0.name == "next" })?.value ?? "/"
		connection.respond(
			status: 303,
			headers: [
				("Location", Self.isLocalPath(next) ? next : "/"),
				("Set-Cookie", "\(Self.cookieName)=\(secret); Path=/; HttpOnly; SameSite=Strict"),
				("Cache-Control", "no-store"),
				("Referrer-Policy", "no-referrer"),
			],
			body: Data()
		)
	}

	/// Whether the request carries this launch's session cookie, compared in constant time.
	private func hasSession(_ request: HTTPRequest) -> Bool {
		guard let value = cookies(request).first(where: { $0.name == Self.cookieName })?.value else { return false }
		let given = Array(value.utf8)
		let expected = Array(secret.utf8)
		guard given.count == expected.count else { return false }
		return zip(given, expected).reduce(UInt8(0)) { $0 | ($1.0 ^ $1.1) } == 0
	}

	/// A request that changes state must come from the app's own pages: its `Origin`, when sent,
	/// is the app's, and `Sec-Fetch-Site`, when sent, is `same-origin` or `none`.
	private func isSameOrigin(_ request: HTTPRequest) -> Bool {
		if ["GET", "HEAD", "OPTIONS"].contains(request.method), request.header("upgrade") == nil { return true }
		if let origin = request.header("origin"), origin != self.origin { return false }
		if let site = request.header("sec-fetch-site"), site != "same-origin", site != "none" { return false }
		return true
	}

	/// The headers the router sees: every one sent, repeats joined, without the session cookie.
	/// The page view's tag leaves the `User-Agent` and becomes `x-sdxc-view`, which the server
	/// reads to act on the view that sent the request; a page cannot send that header itself.
	private func routerHeaders(_ request: HTTPRequest) -> [String: String] {
		var headers: [String: String] = [:]
		for (name, _) in request.headers where headers[name.lowercased()] == nil {
			let lower = name.lowercased()
			if lower == "cookie" {
				let kept = cookies(request).filter { $0.name != Self.cookieName }
				if !kept.isEmpty { headers[lower] = kept.map { "\($0.name)=\($0.value)" }.joined(separator: "; ") }
			} else if lower == Self.viewHeader {
				continue
			} else if lower == "user-agent", let value = request.header(lower) {
				let (agent, view) = Self.splitViewTag(value)
				headers[lower] = agent
				if let view { headers[Self.viewHeader] = view }
			} else if let value = request.header(lower) {
				headers[lower] = value
			}
		}
		return headers
	}

	/// The header that names the page view a request came from.
	static let viewHeader = "x-sdxc-view"

	/// `agent` without its ` SdxcView/<id>` tag, and the id it carried.
	static func splitViewTag(_ agent: String) -> (agent: String, view: String?) {
		guard let range = agent.range(of: " " + PageView.userAgentToken) else { return (agent, nil) }
		let rest = agent[range.upperBound...]
		let id = rest.prefix { $0.isLetter || $0.isNumber || $0 == "-" }
		let after = rest.dropFirst(id.count)
		return (String(agent[..<range.lowerBound] + after), id.isEmpty ? nil : String(id))
	}

	/// Puts this launch's session cookie in the shared data store, for a view that loads a
	/// request or saved history directly instead of through the session exchange.
	func installSessionCookie(_ done: @escaping @MainActor () -> Void) {
		let properties: [HTTPCookiePropertyKey: Any] = [
			.name: Self.cookieName,
			.value: secret,
			.domain: "127.0.0.1",
			.path: "/",
			HTTPCookiePropertyKey("HttpOnly"): "TRUE",
			.sameSitePolicy: HTTPCookieStringPolicy.sameSiteStrict.rawValue,
		]
		guard let cookie = HTTPCookie(properties: properties) else { return done() }
		WKWebsiteDataStore.default().httpCookieStore.setCookie(cookie) {
			MainActor.assumeIsolated { done() }
		}
	}

	private func cookies(_ request: HTTPRequest) -> [(name: String, value: String)] {
		(request.header("cookie") ?? "").split(separator: ";").compactMap { pair in
			let parts = pair.split(separator: "=", maxSplits: 1)
			guard let name = parts.first else { return nil }
			return (name.trimmingCharacters(in: .whitespaces), parts.count > 1 ? String(parts[1]) : "")
		}
	}

	/// The host's own paths: the server view's page and bundle under `serverPagePath`, from
	/// `Resources/server`. Nothing under the reserved prefix reaches the router.
	private func serveReserved(_ request: HTTPRequest, on connection: HTTPConnection) {
		let notFound = { connection.respond(status: 404, headers: [("Content-Type", "text/plain; charset=utf-8")], body: Data("Not Found".utf8)) }
		guard request.method == "GET" || request.method == "HEAD", request.path.hasPrefix(serverPagePath) else { return notFound() }
		let relative = String(request.path.dropFirst(serverPagePath.count))
		guard let file = bundleFile(root: "server", path: relative.isEmpty ? "index.html" : relative) else { return notFound() }
		serveFile(file, request, on: connection)
	}

	/// A file from the bundle, revalidated on every use through its `ETag`, since the bundle's
	/// file names stay the same from one build to the next.
	private func serveFile(_ file: URL, _ request: HTTPRequest, on connection: HTTPConnection) {
		let attributes = try? FileManager.default.attributesOfItem(atPath: file.path)
		let size = (attributes?[.size] as? NSNumber)?.intValue ?? 0
		let modified = (attributes?[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0
		let etag = "\"\(String(size, radix: 16))-\(String(Int(modified * 1000), radix: 16))\""
		let headers = [("Content-Type", contentType(file)), ("Cache-Control", "no-cache"), ("ETag", etag)]
		if request.header("if-none-match") == etag {
			connection.respond(status: 304, headers: headers, body: Data())
			return
		}
		guard let data = try? Data(contentsOf: file) else {
			connection.respond(status: 404, headers: [("Content-Type", "text/plain; charset=utf-8")], body: Data("Not Found".utf8))
			return
		}
		Log.write("asset \(file.lastPathComponent) \(data.count) bytes")
		connection.respond(status: 200, headers: headers, body: data)
	}

	/// Answers `403` and closes. The log names the rule and the path, never the query or cookies.
	private func refuse(_ connection: HTTPConnection, _ request: HTTPRequest, _ rule: String) {
		Log.write("loopback: refused \(request.method) \(request.path): \(rule)")
		connection.respond(status: 403, headers: [("Content-Type", "text/plain; charset=utf-8")], body: Data("Forbidden".utf8), close: true)
	}

	private var socketModule: SocketModule? {
		nativeModules["socket"] as? SocketModule
	}

	/// Whether `path` stays on this origin: it starts with one `/` and has no backslash.
	private static func isLocalPath(_ path: String) -> Bool {
		path.hasPrefix("/") && !path.hasPrefix("//") && !path.contains("\\")
	}
}

/// 32 random bytes as hex, for the session secret and entry tokens.
func randomToken() -> String {
	SymmetricKey(size: .bits256).withUnsafeBytes { bytes in
		bytes.map { String(format: "%02x", $0) }.joined()
	}
}

/// The `Sec-WebSocket-Accept` value for a handshake's key, as RFC 6455 defines it.
func webSocketAccept(_ key: String) -> String {
	let digest = Insecure.SHA1.hash(data: Data((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").utf8))
	return Data(digest).base64EncodedString()
}
