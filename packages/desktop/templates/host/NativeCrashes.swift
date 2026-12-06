/**
 * The `crashes` module: writes a report when the host dies of an uncaught exception or a
 * fatal signal, announces saved reports as `crash` events on the next launch, and turns
 * web content process exits and uncaught script errors into `crash` events as they happen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

final class CrashesModule: NativeModule {
	let name = "crashes"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "reports":
			reply(.value(CrashReporter.reports()))
		case "clear":
			CrashReporter.clear(args.strings("ids"))
			reply(.done)
		case "report":
			CrashReporter.reportScriptError(args, from: Host.shared.caller)
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}
}

/// The signals that end the process with a report; Swift's runtime traps arrive as `SIGTRAP`.
private let fatalSignals: [Int32] = [SIGABRT, SIGSEGV, SIGBUS, SIGILL, SIGFPE, SIGTRAP]

/// Frames a report keeps.
private let maxFrames: Int32 = 128

/// What the signal handler reads, prepared at install so the handler only calls
/// async-signal-safe functions: `open`, `write`, `backtrace_symbols_fd`, `close`, `raise`.
nonisolated(unsafe) private var signalReportPath: UnsafeMutablePointer<CChar>?
nonisolated(unsafe) private var signalReportHeader: UnsafeMutablePointer<CChar>?
nonisolated(unsafe) private var signalFrames: UnsafeMutablePointer<UnsafeMutableRawPointer?>?
nonisolated(unsafe) private var signalDigits: UnsafeMutablePointer<CChar>?
/// Where an uncaught exception's report goes; set at install.
nonisolated(unsafe) private var exceptionReportPath: String?
/// Set by whichever handler wrote first, so the `SIGABRT` after an exception keeps its report.
nonisolated(unsafe) private var crashReported: Int32 = 0

/// Writes `text`, which must be NUL-terminated, to `fd`.
private func writeC(_ fd: Int32, _ text: UnsafePointer<CChar>) {
	_ = write(fd, text, strlen(text))
}

/// Writes `value` in decimal without allocating.
private func writeNumber(_ fd: Int32, _ value: Int) {
	guard let digits = signalDigits else { return }
	var number = value < 0 ? 0 : value
	var index = 31
	digits[index] = 0
	repeat {
		index -= 1
		digits[index] = CChar(48 + number % 10)
		number /= 10
	} while number > 0 && index > 0
	writeC(fd, digits + index)
}

/// Records the signal, the time and the stack, then lets the signal end the process.
private func handleFatalSignal(_ signal: Int32) {
	if crashReported == 0, let path = signalReportPath {
		crashReported = 1
		let fd = open(path, O_WRONLY | O_CREAT | O_TRUNC, 0o644)
		if fd >= 0 {
			writeC(fd, "signal: ")
			writeNumber(fd, Int(signal))
			writeC(fd, "\ntime: ")
			writeNumber(fd, time(nil))
			writeC(fd, "\n")
			if let header = signalReportHeader { writeC(fd, header) }
			writeC(fd, "stack:\n")
			if let frames = signalFrames {
				backtrace_symbols_fd(frames, backtrace(frames, maxFrames), fd)
			}
			close(fd)
		}
	}
	Darwin.signal(signal, SIG_DFL)
	raise(signal)
}

@MainActor
enum CrashReporter {
	/// `~/Library/Application Support/<bundle id>/Crashes`, made on demand.
	static func folder() -> URL? {
		let identifier = Bundle.main.bundleIdentifier ?? appName
		guard
			let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)
				.first
		else { return nil }
		let folder = support.appendingPathComponent(identifier).appendingPathComponent("Crashes")
		try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
		return folder
	}

	/// Installs the handlers first thing at launch. An exception AppKit would otherwise log
	/// and swallow ends the app instead, so it leaves a report rather than a broken state.
	static func install() {
		guard let folder = folder() else { return }
		UserDefaults.standard.register(defaults: ["NSApplicationCrashOnExceptions": true])
		let id = "\(Int(Date().timeIntervalSince1970))-\(UUID().uuidString.prefix(8))"
		exceptionReportPath = folder.appendingPathComponent("\(id).json").path
		signalReportPath = strdup(folder.appendingPathComponent("\(id).crash").path)
		signalReportHeader = strdup("version: \(version)\n")
		signalFrames = .allocate(capacity: Int(maxFrames))
		signalDigits = .allocate(capacity: 32)

		NSSetUncaughtExceptionHandler { exception in
			CrashReporter.writeException(exception)
		}
		let stackSize = Int(SIGSTKSZ) * 4
		var stack = stack_t(
			ss_sp: UnsafeMutableRawPointer.allocate(byteCount: stackSize, alignment: 16),
			ss_size: stackSize,
			ss_flags: 0
		)
		sigaltstack(&stack, nil)
		for signal in fatalSignals {
			var action = sigaction()
			action.__sigaction_u.__sa_handler = handleFatalSignal
			action.sa_flags = SA_ONSTACK
			sigemptyset(&action.sa_mask)
			sigaction(signal, &action, nil)
		}
	}

	/// Emits a `crash` event per saved report; they reach the server once it loads, and stay
	/// on disk, announced again every launch, until `crashes.clear` removes them.
	static func announce() {
		for report in reports() {
			Host.shared.emit(
				"crash",
				["kind": "native", "message": report["reason"] ?? "", "report": report]
			)
		}
	}

	/// Saved reports, oldest first.
	static func reports() -> [[String: Any]] {
		guard let folder = folder(),
			let files = try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
		else { return [] }
		let current = [exceptionReportPath, signalReportPath.map { String(cString: $0) }]
		return files
			.filter { !current.contains($0.path) }
			.sorted { $0.lastPathComponent < $1.lastPathComponent }
			.compactMap(read)
	}

	/// Removes the reports `ids`, or every report.
	static func clear(_ ids: [String]?) {
		guard let folder = folder(),
			let files = try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
		else { return }
		for file in files where ids?.contains(file.deletingPathExtension().lastPathComponent) ?? true {
			try? FileManager.default.removeItem(at: file)
		}
	}

	/// An uncaught script error or rejection a page or the server view posted.
	static func reportScriptError(_ args: NativeArgs, from page: PageWindow?) {
		var detail: [String: Any] = [
			"kind": "script",
			"process": page == nil ? "server" : "page",
			"message": args.string("message") ?? "Script error",
		]
		if let page { detail["window"] = page.id }
		for key in ["source", "stack"] { if let value = args.string(key) { detail[key] = value } }
		for key in ["line", "column"] { if let value = args.int(key) { detail[key] = value } }
		if args.bool("rejection") == true { detail["rejection"] = true }
		Host.shared.emit("crash", detail)
	}

	/// A web content process ended; `window` is `nil` for the server view's.
	static func reportProcessExit(window: String?) {
		var detail: [String: Any] = [
			"kind": window == nil ? "server-process" : "page-process",
			"message": window == nil
				? "The server's web content process ended; it was restarted."
				: "A page's web content process ended; the page was reloaded.",
		]
		if let window { detail["window"] = window }
		Host.shared.emit("crash", detail)
	}

	/// The script that posts every uncaught error and unhandled rejection, twenty per page
	/// load at most, so a listener that throws on `crash` cannot loop forever.
	static func userScript() -> WKUserScript {
		let source = """
		(() => {
			let sent = 0;
			let report = (args) => {
				if (sent++ >= 20) return;
				window.webkit.messageHandlers.\(messageHandlerName)
					.postMessage({ module: "crashes", method: "report", args })
					.catch(() => {});
			};
			let text = (value) => (value === undefined || value === null ? null : String(value));
			addEventListener("error", (event) => {
				report({
					message: text(event.message) ?? text(event.error) ?? "Script error",
					source: text(event.filename),
					line: event.lineno || null,
					column: event.colno || null,
					stack: text(event.error && event.error.stack),
				});
			});
			addEventListener("unhandledrejection", (event) => {
				let reason = event.reason;
				report({
					message: reason instanceof Error ? reason.message : text(reason) ?? "Unhandled rejection",
					stack: text(reason && reason.stack),
					rejection: true,
				});
			});
		})();
		"""
		return WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true, in: .page)
	}

	private static var version: String {
		Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "0.0.0"
	}

	/// Writes the exception's name, reason and stack as JSON; runs on the crashing thread.
	nonisolated private static func writeException(_ exception: NSException) {
		guard crashReported == 0, let path = exceptionReportPath else { return }
		crashReported = 1
		let report: [String: Any] = [
			"reason": "\(exception.name.rawValue): \(exception.reason ?? "no reason")",
			"stack": exception.callStackSymbols,
			"time": ISO8601DateFormatter().string(from: Date()),
			"version": Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String
				?? "0.0.0",
		]
		guard let data = try? JSONSerialization.data(withJSONObject: report) else { return }
		FileManager.default.createFile(atPath: path, contents: data)
	}

	/// One saved report as `{ id, reason, stack, time, version }`, or `nil` for an unreadable file.
	private static func read(_ file: URL) -> [String: Any]? {
		let id = file.deletingPathExtension().lastPathComponent
		guard let data = try? Data(contentsOf: file) else { return nil }
		switch file.pathExtension {
		case "json":
			guard var report = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else {
				return nil
			}
			report["id"] = id
			return report
		case "crash":
			return readSignalReport(String(decoding: data, as: UTF8.self), id: id)
		default:
			return nil
		}
	}

	/// Parses the plain text the signal handler writes: `key: value` lines, then the stack.
	private static func readSignalReport(_ text: String, id: String) -> [String: Any] {
		var fields: [String: String] = [:]
		var stack: [String] = []
		var inStack = false
		for line in text.split(separator: "\n", omittingEmptySubsequences: true) {
			if inStack {
				stack.append(String(line))
			} else if line == "stack:" {
				inStack = true
			} else if let colon = line.firstIndex(of: ":") {
				fields[String(line[..<colon])] = line[line.index(after: colon)...]
					.trimmingCharacters(in: .whitespaces)
			}
		}
		let number = Int32(fields["signal"] ?? "") ?? 0
		let seconds = Double(fields["time"] ?? "") ?? 0
		return [
			"id": id,
			"reason": "Signal \(signalName(number)) (\(number))",
			"stack": stack,
			"time": ISO8601DateFormatter().string(from: Date(timeIntervalSince1970: seconds)),
			"version": fields["version"] ?? "",
			"signal": Int(number),
		]
	}

	private static func signalName(_ number: Int32) -> String {
		switch number {
		case SIGABRT: "SIGABRT"
		case SIGSEGV: "SIGSEGV"
		case SIGBUS: "SIGBUS"
		case SIGILL: "SIGILL"
		case SIGFPE: "SIGFPE"
		case SIGTRAP: "SIGTRAP"
		default: "unknown"
		}
	}
}
