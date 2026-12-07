/**
 * The `crashes` module: writes a report when the host dies of an uncaught exception or a
 * fatal signal, with raw frame addresses, the images they fall in and the app's metadata,
 * announces saved reports as `crash` events, and reports web process exits and script errors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import MachO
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
		case "setMetadata":
			guard let values = args.object("values") else {
				reply(.invalid("crashes.setMetadata needs an object of values."))
				return
			}
			reply(CrashReporter.setMetadata(values))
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

/// The largest metadata, as JSON, a report carries; the header is written whole by a signal handler.
private let maxMetadataBytes = 16 * 1024

/// What the signal handler reads, prepared ahead so the handler only reads memory and calls
/// async-signal-safe functions: `open`, `write`, `backtrace`, `backtrace_symbols_fd`, `close`, `raise`.
nonisolated(unsafe) private var signalReportPath: UnsafeMutablePointer<CChar>?
nonisolated(unsafe) private var signalFrames: UnsafeMutablePointer<UnsafeMutableRawPointer?>?
nonisolated(unsafe) private var signalDigits: UnsafeMutablePointer<CChar>?
/// The `key: value` lines naming the app, the Mac and the metadata, swapped whole on every
/// metadata change; the previous one is freed one change later so a crashing thread never reads freed memory.
nonisolated(unsafe) private var signalReportHeader: UnsafeMutablePointer<CChar>?
nonisolated(unsafe) private var retiredReportHeader: UnsafeMutablePointer<CChar>?
/// The same fields as `signalReportHeader`, for the exception handler, which may allocate.
nonisolated(unsafe) private var reportContext: [String: Any] = [:]
/// Where an uncaught exception's report goes; set at install.
nonisolated(unsafe) private var exceptionReportPath: String?
/// Set by whichever handler wrote first, so the `SIGABRT` after an exception keeps its report.
nonisolated(unsafe) private var crashReported: Int32 = 0

/// Writes `text`, which must be NUL-terminated, to `fd`.
private func writeC(_ fd: Int32, _ text: UnsafePointer<CChar>) {
	_ = write(fd, text, strlen(text))
}

/// Writes `value` in `base` 10 or 16 without allocating, padded with zeros to `width` digits.
private func writeNumber(_ fd: Int32, _ value: UInt, base: UInt = 10, width: Int = 1) {
	guard let digits = signalDigits else { return }
	var number = value
	var index = 31
	digits[index] = 0
	repeat {
		index -= 1
		let digit = Int(number % base)
		digits[index] = CChar(digit < 10 ? 48 + digit : 87 + digit)
		number /= base
	} while (number > 0 || 31 - index < width) && index > 0
	writeC(fd, digits + index)
}

/// Writes `value` as `0x` and sixteen hex digits.
private func writeAddress(_ fd: Int32, _ value: UInt) {
	writeC(fd, "0x")
	writeNumber(fd, value, base: 16, width: 16)
}

/// Hands each loaded 64-bit image's header address, `__TEXT` size, UUID bytes and path to
/// `body`. It only reads memory dyld keeps mapped, so the signal handler can call it.
private func forEachImage(_ body: (UInt, UInt, UnsafeRawPointer?, UnsafePointer<CChar>) -> Void) {
	for index in 0..<_dyld_image_count() {
		guard let header = _dyld_get_image_header(index), let path = _dyld_get_image_name(index),
			header.pointee.magic == MH_MAGIC_64
		else { continue }
		var command = UnsafeRawPointer(header) + MemoryLayout<mach_header_64>.size
		var uuid: UnsafeRawPointer?
		var size: UInt = 0
		for _ in 0..<header.pointee.ncmds {
			let load = command.load(as: load_command.self)
			if load.cmd == UInt32(LC_UUID) {
				uuid = command + MemoryLayout<load_command>.size
			} else if load.cmd == UInt32(LC_SEGMENT_64) {
				var segment = command.load(as: segment_command_64.self)
				let isText = withUnsafeBytes(of: &segment.segname) { name in
					strncmp(name.baseAddress!.assumingMemoryBound(to: CChar.self), "__TEXT", 16) == 0
				}
				if isText { size = UInt(segment.vmsize) }
			}
			command += Int(load.cmdsize)
		}
		body(UInt(bitPattern: header), size, uuid, path)
	}
}

/// Records the signal, the time, the header, the frame addresses, the images they fall in and
/// the symbol lines, then lets the signal end the process.
private func handleFatalSignal(_ signal: Int32) {
	if crashReported == 0, let path = signalReportPath, let frames = signalFrames {
		crashReported = 1
		let fd = open(path, O_WRONLY | O_CREAT | O_TRUNC, 0o644)
		if fd >= 0 {
			let count = Int(backtrace(frames, maxFrames))
			writeC(fd, "signal: ")
			writeNumber(fd, UInt(signal))
			writeC(fd, "\ntime: ")
			writeNumber(fd, UInt(max(0, time(nil))))
			writeC(fd, "\n")
			if let header = signalReportHeader { writeC(fd, header) }
			for index in 0..<count {
				writeC(fd, "frame: ")
				writeAddress(fd, UInt(bitPattern: frames[index]))
				writeC(fd, "\n")
			}
			forEachImage { address, size, uuid, name in
				var used = false
				for index in 0..<count {
					let frame = UInt(bitPattern: frames[index])
					if frame >= address && frame < address + size { used = true }
				}
				guard used else { return }
				writeC(fd, "image: ")
				writeAddress(fd, address)
				writeC(fd, " ")
				writeNumber(fd, size)
				writeC(fd, " ")
				if let uuid {
					for byte in 0..<16 { writeNumber(fd, UInt(uuid.load(fromByteOffset: byte, as: UInt8.self)), base: 16, width: 2) }
				} else {
					writeC(fd, "-")
				}
				writeC(fd, " ")
				writeC(fd, name)
				writeC(fd, "\n")
			}
			writeC(fd, "symbols:\n")
			backtrace_symbols_fd(frames, Int32(count), fd)
			close(fd)
		}
	}
	Darwin.signal(signal, SIG_DFL)
	raise(signal)
}

/// A loaded image a crashing frame falls in, as reports carry it.
private struct CrashImage {
	let path: String
	let uuid: String
	let address: UInt
	let size: UInt

	var json: [String: Any] {
		["path": path, "uuid": uuid, "address": hex(address), "size": size]
	}
}

/// An address as `0x` and sixteen hex digits, the form reports carry and symbolicators read.
private func hex(_ value: UInt) -> String {
	"0x" + String(repeating: "0", count: max(0, 16 - String(value, radix: 16).count)) + String(value, radix: 16)
}

/// 32 hex digits as the dashed, uppercase UUID `dwarfdump --uuid` prints for a dSYM.
private func formatUUID(_ digits: String) -> String {
	guard digits.count == 32 else { return digits.uppercased() }
	let text = digits.uppercased()
	var parts: [Substring] = []
	var start = text.startIndex
	for length in [8, 4, 4, 4, 12] {
		let end = text.index(start, offsetBy: length)
		parts.append(text[start..<end])
		start = end
	}
	return parts.joined(separator: "-")
}

@MainActor
enum CrashReporter {
	/// The metadata `crashes.setMetadata` merged, attached to reports and live `crash` events.
	private static var metadata: [String: Any] = [:]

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
		signalFrames = .allocate(capacity: Int(maxFrames))
		signalDigits = .allocate(capacity: 32)
		updateContext()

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

	/// Merges `values` into the metadata; a `null` value removes its key. The JSON stays
	/// within `maxMetadataBytes` so the signal handler writes it in one piece.
	static func setMetadata(_ values: [String: Any]) -> NativeReply {
		var next = metadata
		for (key, value) in values {
			if value is NSNull { next.removeValue(forKey: key) } else { next[key] = value }
		}
		guard JSONSerialization.isValidJSONObject(next),
			let data = try? JSONSerialization.data(withJSONObject: next, options: [.sortedKeys])
		else { return .invalid("crashes.setMetadata takes JSON values only.") }
		guard data.count <= maxMetadataBytes else {
			return .invalid("Crash metadata is \(data.count) bytes as JSON; it holds \(maxMetadataBytes) at most.")
		}
		metadata = next
		updateContext()
		return .done
	}

	/// Emits a `crash` event per saved report; they reach the server once it loads, and stay
	/// on disk, announced again every launch, until `crashes.clear` removes them.
	static func announce() {
		for report in reports() {
			Host.shared.emit("crash", ["kind": "report", "report": report])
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
			"metadata": metadata,
		]
		if let page { detail["window"] = page.id }
		for key in ["source", "stack"] { if let value = args.string(key) { detail[key] = value } }
		for key in ["line", "column"] { if let value = args.int(key) { detail[key] = value } }
		if args.bool("rejection") == true { detail["rejection"] = true }
		Host.shared.emit("crash", detail)
	}

	/// A page's web content process or the server process ended and was restarted; `window`
	/// is `nil` for the server, and `status` is the server process's exit status when it had one.
	static func reportProcessExit(window: String?, status: Int32? = nil) {
		var detail: [String: Any] = [
			"kind": "process",
			"process": window == nil ? "server" : "page",
			"message": window == nil
				? "The server process ended; it was restarted."
				: "A page's web content process ended; the page was reloaded.",
			"metadata": metadata,
		]
		if let window { detail["window"] = window }
		if let status { detail["exitCode"] = Int(status) }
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

	/// Rebuilds what both handlers write about the app, the Mac and the metadata.
	private static func updateContext() {
		let system = ProcessInfo.processInfo.operatingSystemVersion
		let info = Bundle.main.infoDictionary ?? [:]
		#if arch(arm64)
			let arch = "arm64"
		#else
			let arch = "x86_64"
		#endif
		let fields: [(String, String)] = [
			("version", info["CFBundleShortVersionString"] as? String ?? "0.0.0"),
			("build", info["CFBundleVersion"] as? String ?? ""),
			("os", "\(system.majorVersion).\(system.minorVersion).\(system.patchVersion)"),
			("osBuild", sysctl("kern.osversion")),
			("model", sysctl("hw.model")),
			("arch", arch),
		]
		let json = (try? JSONSerialization.data(withJSONObject: metadata, options: [.sortedKeys]))
			.map { String(decoding: $0, as: UTF8.self) } ?? "{}"
		var context: [String: Any] = ["metadata": metadata]
		for (key, value) in fields { context[key] = value }
		reportContext = context
		let header = fields.map { "\($0.0): \($0.1)\n" }.joined() + "metadata: \(json)\n"
		free(retiredReportHeader)
		retiredReportHeader = signalReportHeader
		signalReportHeader = strdup(header)
	}

	/// A string `sysctl` value, empty when the kernel has no such key.
	private static func sysctl(_ key: String) -> String {
		var size = 0
		guard sysctlbyname(key, nil, &size, nil, 0) == 0, size > 0 else { return "" }
		var buffer = [CChar](repeating: 0, count: size)
		guard sysctlbyname(key, &buffer, &size, nil, 0) == 0 else { return "" }
		return String(cString: buffer)
	}

	/// Writes the exception, the context, the return addresses, the images they fall in and
	/// the symbol lines as JSON; runs on the crashing thread.
	nonisolated private static func writeException(_ exception: NSException) {
		guard crashReported == 0, let path = exceptionReportPath else { return }
		crashReported = 1
		let addresses = exception.callStackReturnAddresses.map(\.uintValue)
		var report = reportContext
		report["kind"] = "exception"
		report["name"] = exception.name.rawValue
		report["reason"] = exception.reason ?? ""
		report["time"] = ISO8601DateFormatter().string(from: Date())
		report["addresses"] = addresses.map(hex)
		report["symbols"] = exception.callStackSymbols
		report["images"] = images(containing: addresses).map(\.json)
		guard let data = try? JSONSerialization.data(withJSONObject: report) else { return }
		FileManager.default.createFile(atPath: path, contents: data)
	}

	/// The loaded images at least one of `addresses` falls in.
	nonisolated private static func images(containing addresses: [UInt]) -> [CrashImage] {
		var found: [CrashImage] = []
		forEachImage { address, size, uuid, path in
			guard addresses.contains(where: { $0 >= address && $0 < address + size }) else { return }
			let digits = uuid.map { bytes in
				(0..<16).map { String(format: "%02x", bytes.load(fromByteOffset: $0, as: UInt8.self)) }.joined()
			}
			found.append(
				CrashImage(path: String(cString: path), uuid: formatUUID(digits ?? ""), address: address, size: size)
			)
		}
		return found
	}

	/// One saved report in the shape `crashes.reports()` answers, or `nil` for an unreadable file.
	private static func read(_ file: URL) -> [String: Any]? {
		let id = file.deletingPathExtension().lastPathComponent
		guard let data = try? Data(contentsOf: file) else { return nil }
		switch file.pathExtension {
		case "json":
			guard let saved = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else {
				return nil
			}
			let images = (saved["images"] as? [[String: Any]] ?? []).compactMap(image)
			let addresses = (saved["addresses"] as? [String] ?? []).compactMap(address)
			return report(
				id: id,
				fields: saved,
				frames: frames(addresses, symbols: saved["symbols"] as? [String] ?? [], images: images),
				images: images
			)
		case "crash":
			return readSignalReport(String(decoding: data, as: UTF8.self), id: id)
		default:
			return nil
		}
	}

	/// Parses what the signal handler writes: `key: value` lines, `frame:` and `image:` lines,
	/// then the symbol lines after `symbols:`.
	private static func readSignalReport(_ text: String, id: String) -> [String: Any] {
		var fields: [String: Any] = [:]
		var addresses: [UInt] = []
		var images: [CrashImage] = []
		var symbols: [String] = []
		var inSymbols = false
		for line in text.split(separator: "\n", omittingEmptySubsequences: true) {
			if inSymbols {
				symbols.append(String(line))
				continue
			}
			if line == "symbols:" {
				inSymbols = true
				continue
			}
			guard let colon = line.firstIndex(of: ":") else { continue }
			let key = String(line[..<colon])
			let value = line[line.index(after: colon)...].trimmingCharacters(in: .whitespaces)
			switch key {
			case "frame": if let frame = address(value) { addresses.append(frame) }
			case "image": if let image = signalImage(value) { images.append(image) }
			case "metadata":
				fields["metadata"] = (try? JSONSerialization.jsonObject(with: Data(value.utf8))) ?? [:]
			default: fields[key] = value
			}
		}
		let number = Int32(fields["signal"] as? String ?? "") ?? 0
		let seconds = Double(fields["time"] as? String ?? "") ?? 0
		fields["kind"] = "signal"
		fields["name"] = signalName(number)
		fields["reason"] = String(cString: strsignal(number))
		fields["signal"] = Int(number)
		fields["time"] = ISO8601DateFormatter().string(from: Date(timeIntervalSince1970: seconds))
		return report(id: id, fields: fields, frames: frames(addresses, symbols: symbols, images: images), images: images)
	}

	/// The report's public shape, from either handler's fields.
	private static func report(
		id: String,
		fields: [String: Any],
		frames: [[String: Any]],
		images: [CrashImage]
	) -> [String: Any] {
		var report: [String: Any] = [
			"id": id,
			"kind": fields["kind"] ?? "exception",
			"name": fields["name"] ?? "",
			"reason": fields["reason"] ?? "",
			"time": fields["time"] ?? "",
			"version": fields["version"] ?? "",
			"build": fields["build"] ?? "",
			"os": ["version": fields["os"] ?? "", "build": fields["osBuild"] ?? ""],
			"device": ["model": fields["model"] ?? "", "arch": fields["arch"] ?? ""],
			"metadata": fields["metadata"] as? [String: Any] ?? [:],
			"frames": frames,
			"images": images.map(\.json),
		]
		if let signal = fields["signal"] as? Int { report["signal"] = signal }
		return report
	}

	/// Each address with the image it falls in and its symbol, innermost first, starting after
	/// the signal trampoline so the reporter's own frames stay out.
	private static func frames(_ addresses: [UInt], symbols: [String], images: [CrashImage]) -> [[String: Any]] {
		let names = symbols.map(symbol)
		let start = names.lastIndex { $0?.hasPrefix("_sigtramp") == true }.map { $0 + 1 } ?? 0
		return addresses.indices.filter { $0 >= start }.map { index in
			let address = addresses[index]
			var frame: [String: Any] = ["address": hex(address)]
			if let image = images.first(where: { address >= $0.address && address < $0.address + $0.size }) {
				frame["image"] = image.path
			}
			if index < names.count, let name = names[index] { frame["symbol"] = name }
			return frame
		}
	}

	/// The symbol in a `backtrace_symbols` line, the text after its address, such as `main + 12`.
	private static func symbol(_ line: String) -> String? {
		let words = line.split(separator: " ", omittingEmptySubsequences: true)
		guard let index = words.firstIndex(where: { $0.hasPrefix("0x") }), index + 1 < words.count else {
			return nil
		}
		let name = words[(index + 1)...].joined(separator: " ")
		return name.hasPrefix("0x") ? nil : name
	}

	private static func address(_ text: String) -> UInt? {
		UInt(text.hasPrefix("0x") ? String(text.dropFirst(2)) : text, radix: 16)
	}

	/// An image the exception handler saved as JSON.
	private static func image(_ json: [String: Any]) -> CrashImage? {
		guard let path = json["path"] as? String, let start = (json["address"] as? String).flatMap(address),
			let size = (json["size"] as? NSNumber)?.uintValue
		else { return nil }
		return CrashImage(path: path, uuid: json["uuid"] as? String ?? "", address: start, size: size)
	}

	/// An `image:` line: the header address, the `__TEXT` size, the UUID digits or `-`, then the path.
	private static func signalImage(_ text: String) -> CrashImage? {
		let parts = text.split(separator: " ", maxSplits: 3, omittingEmptySubsequences: true)
		guard parts.count == 4, let start = address(String(parts[0])), let size = UInt(parts[1]) else {
			return nil
		}
		let uuid = parts[2] == "-" ? "" : formatUUID(String(parts[2]))
		return CrashImage(path: String(parts[3]), uuid: uuid, address: start, size: size)
	}

	private static func signalName(_ number: Int32) -> String {
		switch number {
		case SIGABRT: "SIGABRT"
		case SIGSEGV: "SIGSEGV"
		case SIGBUS: "SIGBUS"
		case SIGILL: "SIGILL"
		case SIGFPE: "SIGFPE"
		case SIGTRAP: "SIGTRAP"
		default: "SIG\(number)"
		}
	}
}
