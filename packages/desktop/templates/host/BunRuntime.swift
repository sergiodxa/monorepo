/**
 * The `bun` runtime: starts the server executable in `Contents/Helpers`, hands it two private
 * Unix sockets (HTTP and native calls), restarts it with backoff when it exits, stops it on
 * quit, and pipes its output into the host log. Pages still browse the loopback server.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import Network

/// Whether the config moves the router out of the hidden WebKit view into the Bun helper.
let usesBunRuntime = appConfig?.runtime == "bun"

@MainActor
final class BunHelper {
	/// The helper's Unix socket for HTTP; `HelperProxy` connects to it once per request.
	private(set) var httpSocket = ""
	private var nativeSocket = ""
	/// Never logged: it reaches the helper only through its environment.
	private let token = randomToken()
	private var process: Process?
	private var listener: NWListener?
	private var channel: HelperChannel?
	/// Connections waiting for their hello frame, held until it arrives or they close.
	private var candidates: [ObjectIdentifier: HelperChannel] = [:]
	private var stopping = false
	private var startedAt = Date()
	private var failures = 0
	private var whenRestarted: [() -> Void] = []

	/// `Contents/Helpers/<executable> Server`, which `sdxc-desktop build` compiles with Bun.
	private var executable: URL {
		Bundle.main.bundleURL
			.appendingPathComponent("Contents/Helpers", isDirectory: true)
			.appendingPathComponent("\(executableName()) Server")
	}

	/// Makes the sockets' folder, listens for the native channel, then launches the helper.
	func start() {
		guard process == nil else { return }
		Self.removeStaleFolders()
		let folder = FileManager.default.temporaryDirectory
			.appendingPathComponent("desktop-\(getpid())", isDirectory: true)
		try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
		httpSocket = folder.appendingPathComponent("http.sock").path
		nativeSocket = folder.appendingPathComponent("native.sock").path
		guard nativeSocket.utf8.count < 104 else {
			Log.write("bun: the socket path \(nativeSocket) is too long for a Unix socket")
			Host.shared.mainWindow?.show("The app could not start its server.")
			return
		}
		NotificationCenter.default.addObserver(forName: NSApplication.willTerminateNotification, object: nil, queue: .main) { _ in
			MainActor.assumeIsolated { Host.shared.bunHelper.stop() }
		}
		listen()
	}

	/// Removes the socket folders of earlier launches whose host process is gone, which a
	/// crash or a forced quit leaves behind.
	private static func removeStaleFolders() {
		let temporary = FileManager.default.temporaryDirectory
		let names = (try? FileManager.default.contentsOfDirectory(atPath: temporary.path)) ?? []
		for name in names where name.hasPrefix("desktop-") {
			guard let pid = Int32(name.dropFirst("desktop-".count)), pid != getpid(), kill(pid, 0) != 0, errno == ESRCH else { continue }
			try? FileManager.default.removeItem(at: temporary.appendingPathComponent(name))
		}
	}

	/// Ends the helper for good: on quit, the app's last act.
	func stop() {
		stopping = true
		process?.terminate()
		listener?.cancel()
		try? FileManager.default.removeItem(atPath: (httpSocket as NSString).deletingLastPathComponent)
	}

	/// Restarts the helper, for a dev reload, and runs `then` once the new one serves.
	func restart(then: @escaping () -> Void) {
		whenRestarted.append(then)
		failures = 0
		if let process, process.isRunning {
			process.terminate()
		} else {
			launch()
		}
	}

	/// Sends an event to the helper's `on(type, …)` listeners.
	func emit(_ type: String, _ detail: [String: Any]) {
		channel?.send(["type": "event", "event": type, "detail": jsonSafe(detail)])
	}

	private func listen() {
		unlink(nativeSocket)
		let parameters = NWParameters.tcp
		parameters.requiredLocalEndpoint = .unix(path: nativeSocket)
		guard let listener = try? NWListener(using: parameters) else {
			Log.write("bun: cannot listen on the native socket")
			return
		}
		self.listener = listener
		listener.newConnectionHandler = { [weak self] connection in
			MainActor.assumeIsolated { self?.accept(connection) }
		}
		listener.stateUpdateHandler = { [weak self] state in
			MainActor.assumeIsolated {
				guard let self else { return }
				switch state {
				case .ready:
					chmod(self.nativeSocket, 0o600)
					self.launch()
				case .failed(let error):
					Log.write("bun: the native socket failed (\(error.localizedDescription))")
				default:
					break
				}
			}
		}
		listener.start(queue: .main)
	}

	/// Launches the helper with the sockets, the token, the app's origin and its data folder.
	private func launch() {
		guard !stopping else { return }
		unlink(httpSocket)
		let child = Process()
		child.executableURL = executable
		var variables = environment
		variables["DESKTOP_RUNTIME"] = "bun"
		variables["DESKTOP_HTTP_SOCKET"] = httpSocket
		variables["DESKTOP_NATIVE_SOCKET"] = nativeSocket
		variables["DESKTOP_NATIVE_TOKEN"] = token
		variables["DESKTOP_ORIGIN"] = Host.shared.loopback.origin
		variables["DESKTOP_RESOURCES"] = Bundle.main.resourcePath ?? ""
		if let data = dataFolder() { variables["DESKTOP_DATA_DIR"] = data.path }
		child.environment = variables
		child.standardOutput = logPipe("server")
		child.standardError = logPipe("server")
		child.terminationHandler = { [weak self] ended in
			let status = ended.terminationStatus
			DispatchQueue.main.async { self?.exited(status) }
		}
		do {
			try child.run()
		} catch {
			Log.write("bun: cannot start \(executable.lastPathComponent): \(error.localizedDescription)")
			Host.shared.mainWindow?.show("The app could not start its server: \(error.localizedDescription)")
			return
		}
		process = child
		startedAt = Date()
		Log.write("bun: started \(executable.lastPathComponent) (pid \(child.processIdentifier))")
	}

	/// The helper ended: modules release what it owned, and unless the app is quitting it
	/// starts again, waiting longer after each quick failure, up to ten seconds.
	private func exited(_ status: Int32) {
		process = nil
		channel?.close()
		channel = nil
		Host.shared.runtimeStopped()
		ServerReload.reloaded()
		guard !stopping else { return }
		Log.write("bun: the server exited with status \(status)")
		if Date().timeIntervalSince(startedAt) > 30 { failures = 0 }
		let delay = whenRestarted.isEmpty ? min(10, 0.25 * pow(2, Double(failures))) : 0
		failures += 1
		if status != 0, whenRestarted.isEmpty { CrashReporter.reportProcessExit(window: nil) }
		DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
			MainActor.assumeIsolated { self?.launch() }
		}
	}

	/// Keeps the first connection that proves it knows the token; any other is dropped.
	private func accept(_ connection: NWConnection) {
		let candidate = HelperChannel(connection, token: token)
		let key = ObjectIdentifier(candidate)
		candidates[key] = candidate
		candidate.onClose = { [weak self] in self?.candidates.removeValue(forKey: key) }
		candidate.onHello = { [weak self, weak candidate] in
			guard let self, let candidate else { return }
			self.candidates.removeValue(forKey: key)
			self.channel?.close()
			self.channel = candidate
		}
		candidate.onReady = { [weak self] in
			guard let self else { return }
			Log.write("bun: the server is listening")
			Host.shared.runtimeReady()
			let actions = self.whenRestarted
			self.whenRestarted = []
			actions.forEach { $0() }
		}
		candidate.start()
	}

	/// `~/Library/Application Support/<bundle id>`, made on demand, for `createFileStorage()`.
	private func dataFolder() -> URL? {
		guard let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first else { return nil }
		let folder = support.appendingPathComponent(Bundle.main.bundleIdentifier ?? "app", isDirectory: true)
		try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
		return folder
	}

	/// A pipe whose lines go to the host log, prefixed with `label`.
	private func logPipe(_ label: String) -> Pipe {
		let pipe = Pipe()
		let lines = LineSplitter()
		pipe.fileHandleForReading.readabilityHandler = { handle in
			let data = handle.availableData
			if data.isEmpty {
				handle.readabilityHandler = nil
				return
			}
			for line in lines.feed(data) { Log.write("\(label): \(line)") }
		}
		return pipe
	}
}

/// Splits a byte stream into lines, holding a partial line until its end arrives.
final class LineSplitter: @unchecked Sendable {
	private var pending = Data()
	private let lock = NSLock()

	func feed(_ data: Data) -> [String] {
		lock.lock()
		defer { lock.unlock() }
		pending.append(data)
		var lines: [String] = []
		while let newline = pending.firstIndex(of: 0x0A) {
			lines.append(String(decoding: pending[pending.startIndex..<newline], as: UTF8.self))
			pending = Data(pending[pending.index(after: newline)...])
		}
		return lines
	}
}

/// The host's end of the native channel: newline-delimited JSON frames. The first frame
/// must be `hello` with the launch's token; then `call` frames run native modules and
/// `ready` reports the helper's HTTP server listening.
@MainActor
final class HelperChannel {
	private let connection: NWConnection
	private let token: String
	private let lines = LineSplitter()
	private var greeted = false
	private var closed = false
	var onHello: (() -> Void)?
	var onClose: (() -> Void)?
	var onReady: (() -> Void)?

	init(_ connection: NWConnection, token: String) {
		self.connection = connection
		self.token = token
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

	func close() {
		guard !closed else { return }
		closed = true
		connection.cancel()
		let action = onClose
		onClose = nil
		action?()
	}

	/// Writes `frame` as one JSON line.
	func send(_ frame: [String: Any]) {
		guard !closed, greeted, var data = try? JSONSerialization.data(withJSONObject: frame) else { return }
		data.append(0x0A)
		connection.send(content: data, completion: .idempotent)
	}

	private func receive() {
		connection.receive(minimumIncompleteLength: 1, maximumLength: 256 * 1024) { [weak self] data, _, complete, error in
			MainActor.assumeIsolated {
				guard let self, !self.closed else { return }
				if let data { self.lines.feed(data).forEach(self.handle) }
				if complete || error != nil { self.close() } else { self.receive() }
			}
		}
	}

	private func handle(_ line: String) {
		guard let frame = (try? JSONSerialization.jsonObject(with: Data(line.utf8))) as? [String: Any],
			let type = frame["type"] as? String
		else { return }
		guard greeted else {
			guard type == "hello", let given = frame["token"] as? String, constantTimeEqual(given, token) else {
				Log.write("bun: refused a native channel without the launch's token")
				return close()
			}
			greeted = true
			onHello?()
			return
		}
		switch type {
		case "call": call(frame)
		case "ready": onReady?()
		default: break
		}
	}

	/// Runs one native call the way the WebKit bridge does, with no calling window.
	private func call(_ frame: [String: Any]) {
		guard let id = frame["id"] as? NSNumber else { return }
		let respond: (NativeReply) -> Void = { [weak self] reply in
			self?.send(["type": "reply", "id": id, "reply": jsonSafe(reply.message)])
		}
		guard let moduleName = frame["module"] as? String, let method = frame["method"] as? String else {
			respond(.invalid("A call needs a module and a method."))
			return
		}
		guard let module = nativeModules[moduleName] else {
			respond(.error(code: "unknown-module", message: "There is no module \(moduleName)."))
			return
		}
		var replied = false
		Host.shared.caller = nil
		module.call(method, frame["args"] as? [String: Any] ?? [:]) { reply in
			let deliver = {
				guard !replied else { return }
				replied = true
				if case .error(let code, let text) = reply {
					Log.write("native \(moduleName).\(method): \(code) \(text)")
				}
				respond(reply)
			}
			if Thread.isMainThread {
				MainActor.assumeIsolated { deliver() }
			} else {
				DispatchQueue.main.async { deliver() }
			}
		}
	}
}

/// Whether `a` and `b` are equal, compared in time that does not depend on where they differ.
func constantTimeEqual(_ a: String, _ b: String) -> Bool {
	let given = Array(a.utf8)
	let expected = Array(b.utf8)
	guard given.count == expected.count else { return false }
	return zip(given, expected).reduce(UInt8(0)) { $0 | ($1.0 ^ $1.1) } == 0
}

/// `value` in a form JSON can carry: dates as ISO 8601 text, bytes as base64, URLs as text,
/// and anything else unknown as its description, where WebKit would convert it itself.
func jsonSafe(_ value: Any?) -> Any {
	switch value {
	case nil, is NSNull: return NSNull()
	case let text as String: return text
	case let number as NSNumber: return number
	case let date as Date: return ISO8601DateFormatter().string(from: date)
	case let data as Data: return data.base64EncodedString()
	case let url as URL: return url.absoluteString
	case let list as [Any?]: return list.map(jsonSafe)
	case let object as [String: Any?]: return object.mapValues(jsonSafe)
	case let some?: return String(describing: some)
	}
}
