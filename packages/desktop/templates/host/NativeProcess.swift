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

	func append(_ chunk: Data, to stream: String) {
		lock.lock()
		data[stream, default: Data()].append(chunk)
		lock.unlock()
	}

	func take(_ stream: String) -> Data {
		lock.lock()
		defer { lock.unlock() }
		return data[stream] ?? Data()
	}
}

/// Whether a `run` outlived its timeout, set on the main thread and read there.
private final class Flag: @unchecked Sendable {
	var raised = false
}

/// A spawned process and the queue its stdin writes go through, in order.
private struct Spawned {
	let process: Process
	let input: FileHandle
	let writes: DispatchQueue
}

final class ProcessModule: NativeModule {
	let name = "process"

	private var spawned: [String: Spawned] = [:]
	private var counter = 0

	/// Signals `kill` sends by name.
	private static let signals: [String: Int32] = [
		"SIGTERM": SIGTERM, "SIGKILL": SIGKILL, "SIGINT": SIGINT, "SIGHUP": SIGHUP,
		"SIGQUIT": SIGQUIT, "SIGUSR1": SIGUSR1, "SIGUSR2": SIGUSR2,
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

	/// The first executable named `command` on `PATH`, as the app's environment sets it.
	static func which(_ command: String) -> String? {
		let path = ProcessInfo.processInfo.environment["PATH"] ?? "/usr/bin:/bin:/usr/sbin:/sbin"
		for folder in path.split(separator: ":") where !folder.isEmpty {
			let candidate = URL(fileURLWithPath: String(folder)).appendingPathComponent(command).path
			if FileManager.default.isExecutableFile(atPath: candidate) { return candidate }
		}
		return nil
	}

	/// A configured, unstarted process for `args`, or the reply refusing it.
	private func prepare(_ args: NativeArgs) -> Result<Process, ProcessRefusal> {
		guard let command = args.string("command"), !command.isEmpty else {
			return .failure(.init(.invalid("Pass the command to run.")))
		}
		guard args["args"] == nil || args["args"] is [String] else {
			return .failure(.init(.invalid("args must be an array of strings.")))
		}
		let path = command.contains("/") ? expandedFileURL(command).path : Self.which(command)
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
		if let cwd = args.string("cwd") { process.currentDirectoryURL = expandedFileURL(cwd) }
		if let extra = args.object("env") {
			guard let strings = extra as? [String: String] else {
				return .failure(.init(.invalid("env values must be strings.")))
			}
			process.environment = ProcessInfo.processInfo.environment.merging(strings) { $1 }
		}
		return .success(process)
	}

	/// Runs to the end and answers the exit code with all of stdout and stderr.
	private func run(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let process: Process
		switch prepare(args) {
		case .failure(let refusal): return reply(refusal.reply)
		case .success(let prepared): process = prepared
		}
		let input = Pipe()
		let collected = Collected()
		let group = DispatchGroup()
		process.standardInput = input
		for stream in ["stdout", "stderr"] {
			let pipe = Pipe()
			if stream == "stdout" { process.standardOutput = pipe } else { process.standardError = pipe }
			group.enter()
			pipe.fileHandleForReading.readabilityHandler = { handle in
				let chunk = handle.availableData
				if chunk.isEmpty {
					handle.readabilityHandler = nil
					group.leave()
				} else {
					collected.append(chunk, to: stream)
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
		let stdin = ChunkDecoder.bytes(args["input"])
		DispatchQueue.global().async {
			if let stdin { try? input.fileHandleForWriting.write(contentsOf: stdin) }
			try? input.fileHandleForWriting.close()
		}
		let timedOut = Flag()
		if let timeout = args.number("timeout"), timeout > 0 {
			DispatchQueue.main.asyncAfter(deadline: .now() + timeout / 1000) {
				guard process.isRunning else { return }
				timedOut.raised = true
				process.terminate()
			}
		}
		let encoding = args.string("encoding")
		group.notify(queue: .main) {
			if timedOut.raised {
				return reply(.error(code: "timeout", message: "The process ran past its timeout and was stopped."))
			}
			var result = Self.exit(process)
			result["stdout"] = ChunkDecoder(encoding: encoding).decode(collected.take("stdout"), final: true)
			result["stderr"] = ChunkDecoder(encoding: encoding).decode(collected.take("stderr"), final: true)
			reply(.value(result))
		}
	}

	/// Starts the process and answers its id; output and the exit arrive as events.
	private func spawn(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let process: Process
		switch prepare(args) {
		case .failure(let refusal): return reply(refusal.reply)
		case .success(let prepared): process = prepared
		}
		counter += 1
		let id = "p\(counter)"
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
		spawned[id] = Spawned(
			process: process, input: input.fileHandleForWriting,
			writes: DispatchQueue(label: "sdxc.desktop.process.\(id)"))
		ServerReload.watch(name) { [weak self] in self?.terminateAll() }
		group.notify(queue: .main) { [weak self] in
			self?.spawned[id] = nil
			var detail = Self.exit(process)
			detail["id"] = id
			detail["type"] = "exit"
			Host.shared.emit("process-output", detail)
		}
		reply(.value(id))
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

	private func kill(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let child = running(args, reply) else { return }
		let name = args.string("signal") ?? "SIGTERM"
		guard let number = Self.signals[name] else {
			return reply(.invalid("kill takes \(Self.signals.keys.sorted().joined(separator: ", ")).")
			)
		}
		Darwin.kill(child.process.processIdentifier, number)
		reply(.done)
	}

	/// The spawned process `args.id` names, or `nil` after replying `not-found`.
	private func running(_ args: NativeArgs, _ reply: (NativeReply) -> Void) -> Spawned? {
		guard let id = args.string("id"), let child = spawned[id] else {
			reply(.error(code: "not-found", message: "No running process has that id."))
			return nil
		}
		return child
	}

	/// Stops every spawned process, since nothing reads their output once the server reloads
	/// or the app quits.
	private func terminateAll() {
		for child in spawned.values where child.process.isRunning { child.process.terminate() }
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
