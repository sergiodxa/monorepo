/**
 * The `http` module behind the server view's `fetch()`: outbound HTTP through URLSession, so
 * route handlers reach any server with no CORS and the headers they set. The head answers the call; body chunks are pushed to
 * the calling view one at a time, each awaiting the view's acknowledgement before the next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

/// The `globalThis` function a web view receives body chunks through. Both sides spell it this way.
let httpBodyGlobal = "__sdxcDesktopHttp"

/// Request headers the connection owns. URLSession writes its own framing, so a script never sets them.
private let hopByHopHeaders: Set<String> = [
	"connection", "content-length", "keep-alive", "proxy-connection", "te", "trailer",
	"transfer-encoding", "upgrade",
]

/// The largest chunk one push carries, before base64.
private let maxPushBytes = 512 * 1024
/// Received bytes waiting for the view above which the task pauses reading from the network.
private let pauseAboveBytes = 4 * 1024 * 1024
/// Waiting bytes below which a paused task reads again.
private let resumeBelowBytes = 1024 * 1024

/// One request in flight for a web view: its head reply until sent, and the body bytes the
/// view has not acknowledged yet.
@MainActor
private final class HTTPExchange {
	let key: String
	let id: Int
	weak var view: WKWebView?
	let task: URLSessionDataTask
	/// `follow`, `manual` or `error`.
	let redirect: String
	/// Whether responses' cookies go in the app's jar; `credentials: "omit"` turns it off.
	let jar: Bool
	/// Whether the script sent its own `Cookie` header, which then replaces the jar's.
	let ownCookie: Bool
	var head: ((NativeReply) -> Void)?
	var redirected = false
	var refusedRedirect = false
	var pending = Data()
	var pushing = false
	var finished = false
	/// Why the body broke, as the code and message TypeScript reads.
	var failure: (code: String, message: String)?

	init(
		key: String,
		id: Int,
		view: WKWebView,
		task: URLSessionDataTask,
		redirect: String,
		jar: Bool,
		ownCookie: Bool,
		head: @escaping (NativeReply) -> Void
	) {
		self.key = key
		self.id = id
		self.view = view
		self.task = task
		self.redirect = redirect
		self.jar = jar
		self.ownCookie = ownCookie
		self.head = head
	}
}

/// The bytes each task received that the main actor has not pushed yet, counted on URLSession's
/// delegate queue so a task pauses as soon as it gets ahead, however busy the main thread is.
final class HTTPBacklog: @unchecked Sendable {
	private let lock = NSLock()
	private var bytes: [Int: Int] = [:]
	private var paused: Set<Int> = []

	/// Counts `count` more bytes for `task`; `true` means the caller suspends it now.
	func add(_ count: Int, task: Int) -> Bool {
		lock.lock()
		defer { lock.unlock() }
		let total = bytes[task, default: 0] + count
		bytes[task] = total
		guard total > pauseAboveBytes, !paused.contains(task) else { return false }
		paused.insert(task)
		return true
	}

	/// Counts `count` bytes as pushed; `true` means the caller resumes the paused task.
	func remove(_ count: Int, task: Int) -> Bool {
		lock.lock()
		defer { lock.unlock() }
		let total = max(0, bytes[task, default: 0] - count)
		bytes[task] = total
		guard total < resumeBelowBytes, paused.contains(task) else { return false }
		paused.remove(task)
		return true
	}

	func forget(_ task: Int) {
		lock.lock()
		defer { lock.unlock() }
		bytes.removeValue(forKey: task)
		paused.remove(task)
	}
}

final class HTTPModule: NativeModule {
	let name = "http"

	private var exchanges: [Int: HTTPExchange] = [:]
	private var keys: [String: Int] = [:]
	private let backlog = HTTPBacklog()
	private lazy var delegate = HTTPSessionDelegate(module: self, backlog: backlog)
	/// One session for the app: the system's proxy and TLS settings, no HTTP cache, and no
	/// cookie storage, since the module keeps its own jar apart from WebKit's.
	private lazy var session: URLSession = {
		let configuration = URLSessionConfiguration.default
		configuration.httpCookieStorage = nil
		configuration.httpCookieAcceptPolicy = .never
		configuration.httpShouldSetCookies = false
		configuration.urlCache = nil
		configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
		let queue = OperationQueue()
		queue.name = "sdxc.desktop.http"
		queue.maxConcurrentOperationCount = 1
		return URLSession(configuration: configuration, delegate: delegate, delegateQueue: queue)
	}()

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "config":
			reply(.value(["nativeFetch": appConfig?.server?.nativeFetch ?? true]))
		case "fetch":
			fetch(args, reply)
		case "cancel":
			guard let id = args.int("id"), let view = callerView() else {
				return reply(.invalid("cancel needs an id."))
			}
			if let exchange = exchange(key: Self.key(view, id)) { abandon(exchange) }
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}

	/// The view whose script made the call: a page window's, else the hidden server view.
	private func callerView() -> WKWebView? {
		Host.shared.caller?.webView ?? Host.shared.serverView
	}

	private static func key(_ view: WKWebView, _ id: Int) -> String {
		"\(ObjectIdentifier(view).hashValue)/\(id)"
	}

	private func exchange(key: String) -> HTTPExchange? {
		keys[key].flatMap { exchanges[$0] }
	}

	/// Starts the request and answers its head once the final response arrives.
	private func fetch(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let id = args.int("id"), let view = callerView() else {
			return reply(.invalid("fetch needs an id."))
		}
		guard let address = args.string("url"), let url = URL(string: address),
			let scheme = url.scheme?.lowercased(), scheme == "http" || scheme == "https"
		else {
			return reply(.invalid("fetch needs an http or https URL."))
		}
		var request = URLRequest(url: url)
		request.httpMethod = args.string("method") ?? "GET"
		request.httpShouldHandleCookies = false
		var ownCookie = false
		for pair in (args["headers"] as? [[String]]) ?? [] where pair.count == 2 {
			let field = pair[0].lowercased()
			if hopByHopHeaders.contains(field) { continue }
			if field == "cookie" { ownCookie = true }
			request.addValue(pair[1], forHTTPHeaderField: pair[0])
		}
		if let body = args.string("body") {
			guard let data = Data(base64Encoded: body) else { return reply(.invalid("The body is not base64.")) }
			request.httpBody = data
		}
		let jar = args.string("credentials") != "omit"
		if jar && !ownCookie, let cookie = HTTPCookieJar.header(for: url) {
			request.setValue(cookie, forHTTPHeaderField: "Cookie")
		}
		let task = session.dataTask(with: request)
		let key = Self.key(view, id)
		if let earlier = exchange(key: key) { abandon(earlier) }
		let exchange = HTTPExchange(
			key: key,
			id: id,
			view: view,
			task: task,
			redirect: args.string("redirect") ?? "follow",
			jar: jar,
			ownCookie: ownCookie,
			head: reply
		)
		exchanges[task.taskIdentifier] = exchange
		keys[key] = task.taskIdentifier
		ServerReload.watch(name) { [weak self] in self?.cancelServerExchanges() }
		task.resume()
	}

	/// Cancels what the server view started, since a reloaded bundle has no stream to push to.
	private func cancelServerExchanges() {
		let server = Host.shared.serverView
		for exchange in exchanges.values where exchange.view == nil || exchange.view === server {
			abandon(exchange)
		}
	}

	/// Stops the task and answers a head still owed, since every call gets exactly one reply.
	private func abandon(_ exchange: HTTPExchange) {
		exchange.task.cancel()
		if let head = exchange.head {
			exchange.head = nil
			head(.error(code: "cancelled", message: "The request was cancelled."))
		}
		forget(exchange)
	}

	private func forget(_ exchange: HTTPExchange) {
		exchanges.removeValue(forKey: exchange.task.taskIdentifier)
		keys.removeValue(forKey: exchange.key)
		backlog.forget(exchange.task.taskIdentifier)
	}

	/// Follows, stops on, or refuses a redirect as the script asked. A followed redirect to
	/// another origin drops the script's `Cookie` and `Authorization`, and carries the jar's.
	func redirect(
		_ task: URLSessionTask,
		response: HTTPURLResponse,
		request: URLRequest,
		decide: @escaping (URLRequest?) -> Void
	) {
		guard let exchange = exchanges[task.taskIdentifier] else { return decide(nil) }
		if exchange.jar { HTTPCookieJar.store(response) }
		switch exchange.redirect {
		case "manual":
			decide(nil)
		case "error":
			exchange.refusedRedirect = true
			decide(nil)
		default:
			exchange.redirected = true
			var next = request
			let sameOrigin = Self.origin(response.url) == Self.origin(request.url)
			if !sameOrigin { next.setValue(nil, forHTTPHeaderField: "Authorization") }
			if !exchange.ownCookie || !sameOrigin {
				let cookie = exchange.jar ? request.url.flatMap(HTTPCookieJar.header(for:)) : nil
				next.setValue(cookie, forHTTPHeaderField: "Cookie")
			}
			decide(next)
		}
	}

	private static func origin(_ url: URL?) -> String {
		guard let url else { return "" }
		return "\(url.scheme ?? "")://\(url.host ?? ""):\(url.port ?? -1)"
	}

	/// Answers the head, or the refused redirect, and lets the body flow.
	func received(_ task: URLSessionTask, response: URLResponse) -> Bool {
		guard let exchange = exchanges[task.taskIdentifier], let head = exchange.head else { return false }
		exchange.head = nil
		if exchange.refusedRedirect {
			forget(exchange)
			head(.error(code: "redirect", message: "The server redirected and the request asked for redirect: \"error\"."))
			return false
		}
		guard let http = response as? HTTPURLResponse else {
			forget(exchange)
			head(.error(code: "failed", message: "The server answered something other than HTTP."))
			return false
		}
		if exchange.jar { HTTPCookieJar.store(http) }
		var headers: [[String]] = []
		for (field, value) in http.allHeaderFields {
			guard let field = field as? String, let value = value as? String else { continue }
			headers.append([field.lowercased(), value])
		}
		head(
			.value([
				"status": http.statusCode,
				"statusText": reasonPhrases[http.statusCode] ?? "",
				"headers": headers,
				"url": http.url?.absoluteString ?? task.originalRequest?.url?.absoluteString ?? "",
				"redirected": exchange.redirected,
			]))
		return true
	}

	func received(_ task: URLSessionTask, data: Data) {
		guard let exchange = exchanges[task.taskIdentifier] else { return }
		exchange.pending.append(data)
		push(exchange)
	}

	func completed(_ task: URLSessionTask, error: Error?) {
		guard let exchange = exchanges[task.taskIdentifier] else { return }
		if let head = exchange.head {
			forget(exchange)
			head(Self.reply(for: error))
			return
		}
		exchange.finished = true
		if let error { exchange.failure = Self.failure(for: error) }
		push(exchange)
	}

	/// The error a request that ended before its head answers.
	private static func reply(for error: Error?) -> NativeReply {
		guard let error else { return .error(code: "failed", message: "The request ended without a response.") }
		let failure = failure(for: error)
		return .error(code: failure.code, message: failure.message)
	}

	/// The stable code TypeScript reads for a failed task, before or after its head.
	private static func failure(for error: Error) -> (code: String, message: String) {
		let message = error.localizedDescription
		guard let error = error as? URLError else { return ("failed", message) }
		switch error.code {
		case .timedOut: return ("timeout", message)
		case .cancelled: return ("cancelled", message)
		case .notConnectedToInternet, .networkConnectionLost: return ("offline", message)
		case .serverCertificateUntrusted, .serverCertificateHasBadDate, .serverCertificateHasUnknownRoot,
			.serverCertificateNotYetValid, .clientCertificateRejected, .clientCertificateRequired,
			.secureConnectionFailed:
			return ("tls", message)
		default: return ("failed", message)
		}
	}

	/// Sends the next chunk once the view acknowledged the last, then the end or the failure
	/// once every byte went out. A view that answers `false` stopped reading, which cancels the task.
	private func push(_ exchange: HTTPExchange) {
		guard !exchange.pushing else { return }
		guard let view = exchange.view else { return abandon(exchange) }
		let event: [String: Any]
		if !exchange.pending.isEmpty {
			let size = min(maxPushBytes, exchange.pending.count)
			event = ["chunk": exchange.pending.prefix(size).base64EncodedString()]
			exchange.pending = Data(exchange.pending.dropFirst(size))
			if backlog.remove(size, task: exchange.task.taskIdentifier) { exchange.task.resume() }
		} else if exchange.finished {
			event = exchange.failure.map { ["error": $0.message, "code": $0.code] } ?? ["end": true]
			forget(exchange)
		} else {
			return
		}
		let ending = event["chunk"] == nil
		exchange.pushing = true
		view.callAsyncJavaScript(
			"return (await globalThis.\(httpBodyGlobal)?.(id, event)) ?? false;",
			arguments: ["id": exchange.id, "event": event],
			in: nil,
			in: .page
		) { [weak self] result in
			MainActor.assumeIsolated {
				guard let self, !ending else { return }
				exchange.pushing = false
				let wanted = (try? result.get()) as? Bool ?? false
				guard wanted else { return self.abandon(exchange) }
				self.push(exchange)
			}
		}
	}
}

/// URLSession's delegate on its own serial queue: it counts each task's backlog and suspends a
/// task that got ahead right away, then hands every event to the module on the main actor, in order.
private final class HTTPSessionDelegate: NSObject, URLSessionDataDelegate, @unchecked Sendable {
	private weak var module: HTTPModule?
	private let backlog: HTTPBacklog

	init(module: HTTPModule, backlog: HTTPBacklog) {
		self.module = module
		self.backlog = backlog
	}

	/// Runs `action` with the module on the main actor, after the events queued before it.
	private func onMain(_ action: @escaping @MainActor (HTTPModule?) -> Void) {
		DispatchQueue.main.async {
			MainActor.assumeIsolated { action(self.module) }
		}
	}

	func urlSession(
		_ session: URLSession,
		task: URLSessionTask,
		willPerformHTTPRedirection response: HTTPURLResponse,
		newRequest request: URLRequest,
		completionHandler: @escaping (URLRequest?) -> Void
	) {
		onMain { module in
			guard let module else { return completionHandler(nil) }
			module.redirect(task, response: response, request: request, decide: completionHandler)
		}
	}

	func urlSession(
		_ session: URLSession,
		dataTask: URLSessionDataTask,
		didReceive response: URLResponse,
		completionHandler: @escaping (URLSession.ResponseDisposition) -> Void
	) {
		onMain { module in
			let allowed = module?.received(dataTask, response: response) ?? false
			completionHandler(allowed ? .allow : .cancel)
		}
	}

	func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
		if backlog.add(data.count, task: dataTask.taskIdentifier) { dataTask.suspend() }
		onMain { module in module?.received(dataTask, data: data) }
	}

	func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
		onMain { module in module?.completed(task, error: error) }
	}
}

/// The cookie jar outbound requests share, kept apart from the pages' WebKit cookies and saved
/// to `~/Library/Application Support/<bundle id>/HTTP/cookies.plist`, so a login a route made
/// survives a relaunch. Session cookies live until the app quits.
@MainActor
enum HTTPCookieJar {
	private static var cookies: [HTTPCookie] = load()
	private static var saveScheduled = false

	private static var file: URL? {
		guard
			let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
		else { return nil }
		return support
			.appendingPathComponent(Bundle.main.bundleIdentifier ?? "app", isDirectory: true)
			.appendingPathComponent("HTTP", isDirectory: true)
			.appendingPathComponent("cookies.plist")
	}

	/// The `Cookie` header for `url`, longest paths first as RFC 6265 orders them, or `nil` when none match.
	static func header(for url: URL) -> String? {
		let now = Date()
		let matching = cookies
			.filter { matches($0, url, now: now) }
			.sorted { $0.path.count > $1.path.count }
		guard !matching.isEmpty else { return nil }
		return HTTPCookie.requestHeaderFields(with: matching)["Cookie"]
	}

	/// Keeps the cookies `response` sets, replacing those with the same name, domain and path;
	/// a cookie that already expired deletes its namesake.
	static func store(_ response: HTTPURLResponse) {
		guard let url = response.url, let fields = response.allHeaderFields as? [String: String] else { return }
		let received = HTTPCookie.cookies(withResponseHeaderFields: fields, for: url)
		guard !received.isEmpty else { return }
		let now = Date()
		for cookie in received {
			cookies.removeAll {
				$0.name == cookie.name && $0.domain.lowercased() == cookie.domain.lowercased() && $0.path == cookie.path
			}
			if let expires = cookie.expiresDate, expires <= now { continue }
			cookies.append(cookie)
		}
		scheduleSave()
	}

	/// Whether `cookie` goes with a request to `url`: its domain, path and `Secure` flag match and it has not expired.
	private static func matches(_ cookie: HTTPCookie, _ url: URL, now: Date) -> Bool {
		guard let host = url.host?.lowercased() else { return false }
		if let expires = cookie.expiresDate, expires <= now { return false }
		if cookie.isSecure && url.scheme?.lowercased() != "https" { return false }
		let domain = cookie.domain.lowercased()
		let domainMatches =
			domain.hasPrefix(".")
			? host == String(domain.dropFirst()) || host.hasSuffix(domain)
			: host == domain
		guard domainMatches else { return false }
		let path = url.path.isEmpty ? "/" : url.path
		if path == cookie.path { return true }
		guard path.hasPrefix(cookie.path) else { return false }
		return cookie.path.hasSuffix("/") || path.dropFirst(cookie.path.count).hasPrefix("/")
	}

	private static func load() -> [HTTPCookie] {
		guard let file, let data = try? Data(contentsOf: file),
			let saved = try? PropertyListSerialization.propertyList(from: data, format: nil) as? [[String: Any]]
		else { return [] }
		let now = Date()
		return saved.compactMap { entry in
			let properties = Dictionary(uniqueKeysWithValues: entry.map { (HTTPCookiePropertyKey($0.key), $0.value) })
			guard let cookie = HTTPCookie(properties: properties) else { return nil }
			if let expires = cookie.expiresDate, expires <= now { return nil }
			return cookie
		}
	}

	/// Saves the cookies with an expiry shortly after they change, once for a burst of responses.
	private static func scheduleSave() {
		guard !saveScheduled else { return }
		saveScheduled = true
		DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
			MainActor.assumeIsolated {
				saveScheduled = false
				save()
			}
		}
	}

	private static func save() {
		guard let file else { return }
		let now = Date()
		let entries: [[String: Any]] = cookies.compactMap { cookie in
			guard let expires = cookie.expiresDate, expires > now, let properties = cookie.properties else {
				return nil
			}
			var entry: [String: Any] = [:]
			for (key, value) in properties {
				switch value {
				case let url as URL: entry[key.rawValue] = url.absoluteString
				case is String, is Date, is NSNumber: entry[key.rawValue] = value
				default: continue
				}
			}
			return entry
		}
		guard let data = try? PropertyListSerialization.data(fromPropertyList: entries, format: .binary, options: 0)
		else { return }
		try? FileManager.default.createDirectory(
			at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
		try? data.write(to: file, options: .atomic)
	}
}

/// The reason phrases of RFC 9110, which URLSession does not report.
private let reasonPhrases: [Int: String] = [
	200: "OK", 201: "Created", 202: "Accepted", 203: "Non-Authoritative Information",
	204: "No Content", 205: "Reset Content", 206: "Partial Content", 300: "Multiple Choices",
	301: "Moved Permanently", 302: "Found", 303: "See Other", 304: "Not Modified",
	307: "Temporary Redirect", 308: "Permanent Redirect", 400: "Bad Request", 401: "Unauthorized",
	402: "Payment Required", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed",
	406: "Not Acceptable", 407: "Proxy Authentication Required", 408: "Request Timeout",
	409: "Conflict", 410: "Gone", 411: "Length Required", 412: "Precondition Failed",
	413: "Content Too Large", 414: "URI Too Long", 415: "Unsupported Media Type",
	416: "Range Not Satisfiable", 417: "Expectation Failed", 421: "Misdirected Request",
	422: "Unprocessable Content", 425: "Too Early", 426: "Upgrade Required",
	428: "Precondition Required", 429: "Too Many Requests", 431: "Request Header Fields Too Large",
	451: "Unavailable For Legal Reasons", 500: "Internal Server Error", 501: "Not Implemented",
	502: "Bad Gateway", 503: "Service Unavailable", 504: "Gateway Timeout",
	505: "HTTP Version Not Supported",
]
