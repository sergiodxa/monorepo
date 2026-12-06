/**
 * The `process` module: runs executables with Foundation's `Process`, arguments passed as
 * an array and never through a shell, collecting the output or streaming it as
 * `process-output` events. A sandboxed app runs only executables inside its own bundle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

/// Output gathered from two pipes read on different threads.
private final class Collected: @unchecked Sendable {
	private let lock = NSLock()
	private var data: [String: Data] = ["stdout": Data(), "stderr": Data()]

	/// Appends `chunk` and answers how many bytes `stream` now holds.
	func append(_ chunk: Data, to stream: String) -> Int {
		lock.lock()
		defer { lock.unlock() }
		data[stream, default: Data()].append(chunk)
		return data[stream]?.count ?? 0
	}

	func take(_ stream: String) -> Data {
		lock.lock()
		defer { lock.unlock() }
		return data[stream] ?? Data()
	}
}

/// A started process, the queue its stdin writes go through in order, and why the host
/// stopped it, if it did: `timeout`, `aborted` or `too-large`. Touched on the main thread.
private final class Child: @unchecked Sendable {
	let process: Process
	let input: FileHandle
	let writes: DispatchQueue
	var stopped: String?

	init(process: Process, input: FileHandle, id: String) {
		self.process = process
		self.input = input
		writes = DispatchQueue(label: "sdxc.desktop.process.\(id)")
	}
}

final class ProcessModule: NativeModule {
	let name = "process"

	/// Running processes: a spawned one under the id TypeScript chose, a run under its own,
	/// so a server reload stops them all.
	private var children: [String: Child] = [:]

	/// Seconds a stopped process gets to exit after `SIGTERM` before `SIGKILL` ends it.
	private static let grace: Double = 2

	/// Every macOS signal by name, for `kill` and for reporting what stopped a process.
	private static let signals: [String: Int32] = [
		"SIGHUP": SIGHUP, "SIGINT": SIGINT, "SIGQUIT": SIGQUIT, "SIGILL": SIGILL,
		"SIGTRAP": SIGTRAP, "SIGABRT": SIGABRT, "SIGEMT": SIGEMT, "SIGFPE": SIGFPE,
		"SIGKILL": SIGKILL, "SIGBUS": SIGBUS, "SIGSEGV": SIGSEGV, "SIGSYS": SIGSYS,
		"SIGPIPE": SIGPIPE, "SIGALRM": SIGALRM, "SIGTERM": SIGTERM, "SIGURG": SIGURG,
		"SIGSTOP": SIGSTOP, "SIGTSTP": SIGTSTP, "SIGCONT": SIGCONT, "SIGCHLD": SIGCHLD,
		"SIGTTIN": SIGTTIN, "SIGTTOU": SIGTTOU, "SIGIO": SIGIO, "SIGXCPU": SIGXCPU,
		"SIGXFSZ": SIGXFSZ, "SIGVTALRM": SIGVTALRM, "SIGPROF": SIGPROF, "SIGWINCH": SIGWINCH,
		"SIGINFO": SIGINFO, "SIGUSR1": SIGUSR1, "SIGUSR2": SIGUSR2,
	]

	init() {
		/// A write to a child that already exited fails with an error instead of ending the app.
		signal(SIGPIPE, SIG_IGN)
		NotificationCenter.default.addObserver(
			forName: NSApplication.willTerminateNotification, object: nil, queue: .main
		) { [weak self] _ in
			MainActor.assumeIsolated { self?.terminateAll() }
		}
	}

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "run": run(args, reply)
		case "spawn": spawn(args, reply)
		case "write": write(args, reply)
		case "end": end(args, reply)
		case "kill": kill(args, reply)
		case "which":
			guard let command = args.string("name"), !command.isEmpty, !command.contains("/") else {
				return reply(.invalid("which needs a command name without a slash."))
			}
			reply(.value(Self.which(command) ?? NSNull()))
		default: reply(.unknown(name, method))
		}
	}

	/// Whether macOS runs this app in the App Sandbox, which every child process inherits.
	static var sandboxed: Bool {
		ProcessInfo.processInfo.environment["APP_SANDBOX_CONTAINER_ID"] != nil
	}

	/// The first executable named `command` on `path`, the app's own `PATH` by default.
	static func which(_ command: String, path: String? = nil) -> String? {
		let folders = path ?? ProcessInfo.processInfo.environment["PATH"] ?? "/usr/bin:/bin:/usr/sbin:/sbin"
		for folder in folders.split(separator: ":") where !folder.isEmpty {
			let candidate = URL(fileURLWithPath: String(folder)).appendingPathComponent(command).path
			if FileManager.default.isExecutableFile(atPath: candidate) { return candidate }
		}
		return nil
	}

	/// A configured, unstarted process for `args`, or the reply refusing it. A bare command
	/// name is looked up on the `PATH` the process itself gets, `env.PATH` included.
	private func prepare(_ args: NativeArgs) -> Result<Process, ProcessRefusal> {
		guard let command = args.string("command"), !command.isEmpty else {
			return .failure(.init(.invalid("Pass the command to run.")))
		}
		guard args["args"] == nil || args["args"] is [String] else {
			return .failure(.init(.invalid("args must be an array of strings.")))
		}
		var environment = ProcessInfo.processInfo.environment
		if let extra = args.object("env") {
			guard let strings = extra as? [String: String] else {
				return .failure(.init(.invalid("env values must be strings.")))
			}
			environment.merge(strings) { $1 }
		}
		let path = command.contains("/")
			? expandedFileURL(command).path : Self.which(command, path: environment["PATH"])
		guard let path, FileManager.default.isExecutableFile(atPath: path) else {
			return .failure(.init(.error(code: "not-found", message: "No executable \(command) was found.")))
		}
		let executable = URL(fileURLWithPath: path).resolvingSymlinksInPath()
		let bundle = Bundle.main.bundleURL.resolvingSymlinksInPath().path + "/"
		if Self.sandboxed && !executable.path.hasPrefix(bundle) {
			return .failure(.init(.error(
				code: "unsupported",
				message: "A sandboxed app runs only executables it ships inside its bundle.")))
		}
		let process = Process()
		process.executableURL = executable
		process.arguments = args.strings("args") ?? []
		process.environment = environment
		if let cwd = args.string("cwd") {
			let folder = expandedFileURL(cwd)
			var isFolder: ObjCBool = false
			guard FileManager.default.fileExists(atPath: folder.path, isDirectory: &isFolder), isFolder.boolValue
			else {
				return .failure(.init(.error(code: "not-found", message: "No folder \(cwd) was found.")))
			}
			process.currentDirectoryURL = folder
		}
		return .success(process)
	}

	/// Runs to the end and answers the exit code with all of stdout and stderr. A timeout
	/// still answers what was printed; an aborted signal and `maxBuffer` stop it and fail the call.
	private func run(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let process: Process
		switch prepare(args) {
		case .failure(let refusal): return reply(refusal.reply)
		case .success(let prepared): process = prepared
		}
		let id = UUID().uuidString
		let input = Pipe()
		let collected = Collected()
		let group = DispatchGroup()
		let limit = args.int("maxBuffer").flatMap { $0 > 0 ? $0 : nil }
		process.standardInput = input
		let child = Child(process: process, input: input.fileHandleForWriting, id: id)
		for stream in ["stdout", "stderr"] {
			let pipe = Pipe()
			if stream == "stdout" { process.standardOutput = pipe } else { process.standardError = pipe }
			group.enter()
			pipe.fileHandleForReading.readabilityHandler = { [weak self] handle in
				let chunk = handle.availableData
				if chunk.isEmpty {
					handle.readabilityHandler = nil
					return group.leave()
				}
				let size = collected.append(chunk, to: stream)
				if let limit, size > limit {
					DispatchQueue.main.async { self?.stop(child, because: "too-large") }
				}
			}
		}
		group.enter()
		process.terminationHandler = { _ in group.leave() }
		do {
			try process.run()
		} catch {
			return reply(.error(code: "failed", message: error.localizedDescription))
		}
		children[id] = child
		NativeCancellation.track(args) { [weak self] in self?.stop(child, because: "aborted") }
		ServerReload.watch(name) { [weak self] in self?.terminateAll() }
		let stdin = ChunkDecoder.bytes(args["input"])
		DispatchQueue.global().async {
			if let stdin { try? input.fileHandleForWriting.write(contentsOf: stdin) }
			try? input.fileHandleForWriting.close()
		}
		if let timeout = args.number("timeout"), timeout > 0 {
			DispatchQueue.main.asyncAfter(deadline: .now() + timeout / 1000) { [weak self] in
				self?.stop(child, because: "timeout")
			}
		}
		let encoding = args.string("encoding")
		group.notify(queue: .main) { [weak self] in
			self?.children[id] = nil
			switch child.stopped {
			case "aborted":
				return reply(.aborted("The run was aborted."))
			case "too-large":
				return reply(.error(code: "too-large", message: "The process printed more than maxBuffer bytes."))
			default:
				var result = Self.exit(process)
				result["stdout"] = ChunkDecoder(encoding: encoding).decode(collected.take("stdout"), final: true)
				result["stderr"] = ChunkDecoder(encoding: encoding).decode(collected.take("stderr"), final: true)
				result["timedOut"] = child.stopped == "timeout"
				reply(.value(result))
			}
		}
	}

	/// Starts the process under the id TypeScript chose and answers its pid; output and the
	/// exit arrive as events for that id, which TypeScript listens for before this call.
	private func spawn(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let process: Process
		switch prepare(args) {
		case .failure(let refusal): return reply(refusal.reply)
		case .success(let prepared): process = prepared
		}
		guard let id = args.string("id"), !id.isEmpty, children[id] == nil else {
			return reply(.invalid("Pass an id no running process uses."))
		}
		let input = Pipe()
		let group = DispatchGroup()
		let encoding = args.string("encoding")
		process.standardInput = input
		for stream in ["stdout", "stderr"] {
			let pipe = Pipe()
			let decoder = ChunkDecoder(encoding: encoding)
			if stream == "stdout" { process.standardOutput = pipe } else { process.standardError = pipe }
			group.enter()
			pipe.fileHandleForReading.readabilityHandler = { handle in
				let chunk = handle.availableData
				let text = decoder.decode(chunk, final: chunk.isEmpty)
				if !text.isEmpty {
					DispatchQueue.main.async {
						Host.shared.emit("process-output", ["id": id, "type": stream, "data": text])
					}
				}
				if chunk.isEmpty {
					handle.readabilityHandler = nil
					group.leave()
				}
			}
		}
		group.enter()
		process.terminationHandler = { _ in group.leave() }
		do {
			try process.run()
		} catch {
			return reply(.error(code: "failed", message: error.localizedDescription))
		}
		let child = Child(process: process, input: input.fileHandleForWriting, id: id)
		children[id] = child
		NativeCancellation.track(args, ongoing: true) { [weak self] in self?.stop(child, because: "aborted") }
		ServerReload.watch(name) { [weak self] in self?.terminateAll() }
		group.notify(queue: .main) { [weak self] in
			self?.children[id] = nil
			NativeCancellation.end(args)
			var detail = Self.exit(process)
			detail["id"] = id
			detail["type"] = "exit"
			Host.shared.emit("process-output", detail)
		}
		reply(.value(["pid": Int(process.processIdentifier)]))
	}

	/// Writes to a spawned process's stdin after every earlier write.
	private func write(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let child = running(args, reply) else { return }
		guard let data = ChunkDecoder.bytes(args["data"]) else {
			return reply(.invalid("write needs data as text or { base64 }."))
		}
		child.writes.async {
			do {
				try child.input.write(contentsOf: data)
				reply(.done)
			} catch {
				reply(.error(code: "closed", message: "The process no longer reads its input."))
			}
		}
	}

	/// Closes a spawned process's stdin, which a program reading to the end waits for.
	private func end(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let child = running(args, reply) else { return }
		child.writes.async {
			try? child.input.close()
			reply(.done)
		}
	}

	/// Sends the named signal as is, so `SIGSTOP`, `SIGCONT` or `SIGHUP` reach the program.
	private func kill(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let child = running(args, reply) else { return }
		let name = args.string("signal") ?? "SIGTERM"
		guard let number = Self.signals[name] else {
			return reply(.invalid("kill takes a signal name such as SIGTERM, SIGINT or SIGKILL."))
		}
		Darwin.kill(child.process.processIdentifier, number)
		reply(.done)
	}

	/// The process `args.id` names, or `nil` after replying `not-found`.
	private func running(_ args: NativeArgs, _ reply: (NativeReply) -> Void) -> Child? {
		guard let id = args.string("id"), let child = children[id] else {
			reply(.error(code: "not-found", message: "No running process has that id."))
			return nil
		}
		return child
	}

	/// Ends `child` with `SIGTERM`, then `SIGKILL` once the grace period passes, so a program
	/// that ignores `SIGTERM` still stops. The first reason recorded is the one reported.
	private func stop(_ child: Child, because reason: String) {
		guard child.process.isRunning else { return }
		if child.stopped == nil { child.stopped = reason }
		child.process.terminate()
		DispatchQueue.main.asyncAfter(deadline: .now() + Self.grace) {
			if child.process.isRunning { Darwin.kill(child.process.processIdentifier, SIGKILL) }
		}
	}

	/// Stops every process, since nothing reads their output once the server reloads or the
	/// app quits.
	private func terminateAll() {
		for child in children.values { stop(child, because: "aborted") }
	}

	/// How `process` ended: an exit code, or the name of the signal that stopped it.
	private static func exit(_ process: Process) -> [String: Any] {
		let status = Int(process.terminationStatus)
		guard process.terminationReason == .uncaughtSignal else {
			return ["code": status, "signal": NSNull()]
		}
		let name = signals.first { $0.value == Int32(status) }?.key ?? "SIG\(status)"
		return ["code": NSNull(), "signal": name]
	}
}

/// A reply refusing to start a process, carried through `Result`.
private struct ProcessRefusal: Error {
	let reply: NativeReply
	init(_ reply: NativeReply) { self.reply = reply }
}
