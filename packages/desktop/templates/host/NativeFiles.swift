/**
 * The `files` module: reads and writes files anywhere the user can, off the main
 * thread, with a leading `~` expanded to the home folder. Bytes cross as base64, dates as
 * ISO 8601, and failures as `not-found`, `denied`, `invalid` or `failed`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class FilesModule: NativeModule {
	let name = "files"

	private static let methods: Set<String> = [
		"readText", "read", "write", "copy", "exists", "stat", "list", "listNext", "listClose", "rm", "mkdir",
		"rename",
	]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		if method == "bookmark" || method == "resolveBookmark" { return Self.bookmarks(method, args, reply) }
		if method == "watch" { return Self.watch(args, reply) }
		guard Self.methods.contains(method) else { return reply(.unknown(name, method)) }
		guard let path = args.string("path") else { return reply(.invalid("\(method) needs a path.")) }
		let request = Request(
			method: method,
			url: expandedFileURL(path),
			from: args.string("from").map(expandedFileURL),
			text: args.string("text"),
			data: args.string("data"),
			start: args.int("start"),
			end: args.int("end"),
			atomic: args.bool("atomic") ?? true,
			append: args.bool("append") ?? false,
			createPath: args.bool("createPath") ?? true,
			recursive: args.bool("recursive") ?? false,
			directory: args.bool("directory") ?? false,
			hidden: args.bool("hidden") ?? true,
			cursor: args.string("cursor"),
			module: name
		)
		DispatchQueue.global(qos: .userInitiated).async {
			do {
				reply(try Self.run(request))
			} catch {
				reply(Self.failure(error))
			}
		}
	}

	/// One call's arguments, read on the main thread and handed to the work queue.
	private struct Request: Sendable {
		let method: String
		let url: URL
		let from: URL?
		let text: String?
		let data: String?
		let start: Int?
		let end: Int?
		let atomic: Bool
		let append: Bool
		let createPath: Bool
		let recursive: Bool
		let directory: Bool
		let hidden: Bool
		let cursor: String?
		let module: String
	}

	nonisolated private static func run(_ request: Request) throws -> NativeReply {
		let files = FileManager.default
		let url = request.url
		switch request.method {
		case "readText":
			let bytes = try Data(contentsOf: url)
			guard let text = String(data: bytes, encoding: .utf8) else {
				return .invalid("\(url.path) is not UTF-8 text.")
			}
			return .value(text)
		case "read":
			if request.start == nil && request.end == nil {
				return .bytes(try Data(contentsOf: url, options: .mappedIfSafe))
			}
			return .bytes(try readRange(url, start: request.start, end: request.end))
		case "write":
			let bytes: Data
			if let text = request.text {
				bytes = Data(text.utf8)
			} else if let data = request.data, let decoded = Data(base64Encoded: data) {
				bytes = decoded
			} else {
				return .invalid("write needs text or base64 data.")
			}
			if request.createPath { try createParent(of: url) }
			if request.append && files.fileExists(atPath: url.path) {
				let handle = try FileHandle(forWritingTo: url)
				defer { try? handle.close() }
				try handle.seekToEnd()
				try handle.write(contentsOf: bytes)
			} else {
				try bytes.write(to: url, options: request.atomic ? .atomic : [])
			}
			return .value(bytes.count)
		case "copy":
			guard let from = request.from else { return .invalid("copy needs a from path.") }
			var isDirectory: ObjCBool = false
			guard files.fileExists(atPath: from.path, isDirectory: &isDirectory) else {
				return .error(code: "not-found", message: "Nothing is at \(from.path).")
			}
			if isDirectory.boolValue && !request.recursive {
				return .invalid("\(from.path) is a folder; copy it with cp and recursive.")
			}
			try createParent(of: url)
			try copy(from, to: url)
			if isDirectory.boolValue { return .done }
			return .value((try files.attributesOfItem(atPath: url.path)[.size] as? NSNumber)?.intValue ?? 0)
		case "exists":
			var isDirectory: ObjCBool = false
			let found = files.fileExists(atPath: url.path, isDirectory: &isDirectory)
			return .value(found && isDirectory.boolValue == request.directory)
		case "stat":
			return .value(try stat(url))
		case "list":
			return try FileListings.shared.start(url, recursive: request.recursive, hidden: request.hidden)
		case "listNext":
			guard let cursor = request.cursor else { return .invalid("listNext needs a cursor.") }
			return FileListings.shared.next(cursor)
		case "listClose":
			if let cursor = request.cursor { FileListings.shared.close(cursor) }
			return .done
		case "rm":
			return try remove(url, recursive: request.recursive, directory: request.directory)
		case "mkdir":
			try files.createDirectory(at: url, withIntermediateDirectories: request.recursive)
			return .done
		case "rename":
			guard let from = request.from else { return .invalid("rename needs a from path.") }
			if files.fileExists(atPath: url.path) {
				_ = try files.replaceItemAt(url, withItemAt: from)
			} else {
				try files.moveItem(at: from, to: url)
			}
			return .done
		default:
			return .unknown(request.module, request.method)
		}
	}

	/// Creates the folders above `url` that are missing.
	nonisolated private static func createParent(of url: URL) throws {
		try FileManager.default.createDirectory(
			at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
	}

	/// The bytes from `start` up to `end`, exclusive, negatives counted from the end of the file,
	/// read through a handle so only the range is loaded.
	nonisolated private static func readRange(_ url: URL, start: Int?, end: Int?) throws -> Data {
		let handle = try FileHandle(forReadingFrom: url)
		defer { try? handle.close() }
		let size = Int(try handle.seekToEnd())
		func offset(_ value: Int?, _ fallback: Int) -> Int {
			guard let value else { return fallback }
			return value < 0 ? max(size + value, 0) : min(value, size)
		}
		let from = offset(start, 0)
		let to = offset(end, size)
		guard to > from else { return Data() }
		try handle.seek(toOffset: UInt64(from))
		return try handle.read(upToCount: to - from) ?? Data()
	}

	/// Copies `from` beside `to` and swaps it into place, so `to` is either what was there or
	/// the whole copy, file or folder.
	nonisolated private static func copy(_ from: URL, to url: URL) throws {
		let files = FileManager.default
		let temporary = url.deletingLastPathComponent()
			.appendingPathComponent(".\(url.lastPathComponent).\(UUID().uuidString).tmp")
		try files.copyItem(at: from, to: temporary)
		do {
			if files.fileExists(atPath: url.path) {
				_ = try files.replaceItemAt(url, withItemAt: temporary)
			} else {
				try files.moveItem(at: temporary, to: url)
			}
		} catch {
			try? files.removeItem(at: temporary)
			throw error
		}
	}

	/// Size, dates and kind of what is at `url`, a symbolic link reported as itself.
	nonisolated private static func stat(_ url: URL) throws -> [String: Any] {
		let attributes = try FileManager.default.attributesOfItem(atPath: url.path)
		let formatter = ISO8601DateFormatter()
		formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
		let epoch = Date(timeIntervalSince1970: 0)
		let type: String
		switch attributes[.type] as? FileAttributeType {
		case .typeDirectory?: type = "directory"
		case .typeSymbolicLink?: type = "symlink"
		default: type = "file"
		}
		return [
			"size": (attributes[.size] as? NSNumber) ?? 0,
			"created": formatter.string(from: attributes[.creationDate] as? Date ?? epoch),
			"modified": formatter.string(from: attributes[.modificationDate] as? Date ?? epoch),
			"type": type,
		]
	}

	/// Deletes `url`: a folder only with `recursive`, and only a folder when `directory` is set.
	nonisolated private static func remove(_ url: URL, recursive: Bool, directory: Bool) throws -> NativeReply {
		let files = FileManager.default
		var isDirectory: ObjCBool = false
		let isLink = (try? url.resourceValues(forKeys: [.isSymbolicLinkKey]).isSymbolicLink) == true
		guard isLink || files.fileExists(atPath: url.path, isDirectory: &isDirectory) else {
			return .error(code: "not-found", message: "Nothing is at \(url.path).")
		}
		if directory && (isLink || !isDirectory.boolValue) {
			return .invalid("\(url.path) is a file; delete it with file(path).delete().")
		}
		if isDirectory.boolValue && !isLink && !recursive {
			return .invalid("\(url.path) is a folder; remove it with recursive.")
		}
		try files.removeItem(at: url)
		return .done
	}

	/// Maps Foundation's file errors, and the POSIX errors under them, to the module's codes.
	nonisolated static func failure(_ error: Error) -> NativeReply {
		let nsError = error as NSError
		let message = nsError.localizedDescription
		let notFound: Set<Int> = [
			CocoaError.fileNoSuchFile.rawValue, CocoaError.fileReadNoSuchFile.rawValue,
		]
		let denied: Set<Int> = [
			CocoaError.fileReadNoPermission.rawValue, CocoaError.fileWriteNoPermission.rawValue,
			CocoaError.fileWriteVolumeReadOnly.rawValue,
		]
		let underlying = nsError.userInfo[NSUnderlyingErrorKey] as? NSError
		let posix = nsError.domain == NSPOSIXErrorDomain ? nsError.code : underlying.flatMap {
			$0.domain == NSPOSIXErrorDomain ? $0.code : nil
		}
		if nsError.domain == NSCocoaErrorDomain && notFound.contains(nsError.code) || posix == Int(ENOENT) {
			return .error(code: "not-found", message: message)
		}
		if nsError.domain == NSCocoaErrorDomain && denied.contains(nsError.code) || posix == Int(EACCES)
			|| posix == Int(EPERM)
		{
			return .error(code: "denied", message: message)
		}
		return .error(code: "failed", message: message)
	}
}

/// A file URL for `path`, with a leading `~` expanded to the home folder.
func expandedFileURL(_ path: String) -> URL {
	URL(fileURLWithPath: (path as NSString).expandingTildeInPath)
}

/// Folder listings read a page at a time. Each stays open under its cursor until it is read to
/// the end, closed, or left unread for five minutes, so an abandoned loop frees it.
final class FileListings: @unchecked Sendable {
	static let shared = FileListings()

	/// Entries per page, small enough that one page crosses the bridge quickly.
	private let pageSize = 1000
	private let idleLimit: TimeInterval = 300
	private let lock = NSLock()
	private var open: [String: Listing] = [:]

	/// The entries still to read, as paths inside the folder with their kind.
	private final class Listing {
		let next: () -> [String: Any]?
		var used = Date()
		init(_ next: @escaping () -> [String: Any]?) { self.next = next }
	}

	/// Opens a listing of the folder at `url` and answers its first page.
	func start(_ url: URL, recursive: Bool, hidden: Bool) throws -> NativeReply {
		var isDirectory: ObjCBool = false
		guard FileManager.default.fileExists(atPath: url.path, isDirectory: &isDirectory) else {
			return .error(code: "not-found", message: "Nothing is at \(url.path).")
		}
		guard isDirectory.boolValue else { return .invalid("\(url.path) is a file, not a folder.") }
		let listing = Listing(try recursive ? Self.walk(url, hidden: hidden) : Self.children(url, hidden: hidden))
		lock.lock()
		let now = Date()
		open = open.filter { now.timeIntervalSince($0.value.used) < idleLimit }
		lock.unlock()
		return page(of: listing, cursor: UUID().uuidString)
	}

	/// The next page of the listing under `cursor`; an unknown cursor answers an empty last page.
	func next(_ cursor: String) -> NativeReply {
		lock.lock()
		let listing = open.removeValue(forKey: cursor)
		lock.unlock()
		guard let listing else { return .value(["entries": [[String: Any]]()]) }
		return page(of: listing, cursor: cursor)
	}

	func close(_ cursor: String) {
		lock.lock()
		open[cursor] = nil
		lock.unlock()
	}

	/// Reads up to a page from `listing`, keeping it open under `cursor` while entries remain.
	private func page(of listing: Listing, cursor: String) -> NativeReply {
		var entries: [[String: Any]] = []
		while entries.count < pageSize, let entry = listing.next() { entries.append(entry) }
		guard entries.count == pageSize else { return .value(["entries": entries]) }
		listing.used = Date()
		lock.lock()
		open[cursor] = listing
		lock.unlock()
		return .value(["entries": entries, "cursor": cursor])
	}

	/// The folder's own entries, sorted by name, each with its kind read without following links.
	private static func children(_ url: URL, hidden: Bool) throws -> () -> [String: Any]? {
		let names = try FileManager.default.contentsOfDirectory(atPath: url.path)
			.filter { hidden || !$0.hasPrefix(".") }
			.sorted()
		var index = 0
		return {
			guard index < names.count else { return nil }
			let name = names[index]
			index += 1
			let attributes = try? FileManager.default.attributesOfItem(atPath: url.appendingPathComponent(name).path)
			return ["path": name, "type": kind(attributes?[.type] as? FileAttributeType)]
		}
	}

	/// Every entry below the folder, depth first, skipping hidden folders whole when `hidden` is off.
	private static func walk(_ url: URL, hidden: Bool) throws -> () -> [String: Any]? {
		guard let enumerator = FileManager.default.enumerator(atPath: url.path) else {
			throw CocoaError(.fileReadUnknown)
		}
		return {
			while let path = enumerator.nextObject() as? String {
				let type = enumerator.fileAttributes?[.type] as? FileAttributeType
				if !hidden && (path as NSString).lastPathComponent.hasPrefix(".") {
					if type == .typeDirectory { enumerator.skipDescendants() }
					continue
				}
				return ["path": path, "type": kind(type)]
			}
			return nil
		}
	}

	/// The module's name for a Foundation file type.
	static func kind(_ type: FileAttributeType?) -> String {
		switch type {
		case .typeDirectory?: "directory"
		case .typeSymbolicLink?: "symlink"
		default: "file"
		}
	}
}

/// One running watch: its FSEvents stream and what it reports. A file is watched through its
/// folder, keeping only its own path; a folder without `recursive` keeps only its own entries.
@MainActor
final class FileWatch {
	let id: String
	let root: String
	let target: String?
	let recursive: Bool
	var stream: FSEventStreamRef?

	init(id: String, root: String, target: String?, recursive: Bool) {
		self.id = id
		self.root = root
		self.target = target
		self.recursive = recursive
	}

	/// Emits the changes among `paths` this watch covers, as one `files` event.
	func receive(_ paths: [String], _ flags: [FSEventStreamEventFlags]) {
		var changes: [[String: Any]] = []
		for (path, flag) in zip(paths, flags) {
			if flag & FSEventStreamEventFlags(kFSEventStreamEventFlagRootChanged) != 0 {
				changes.append(["type": "delete", "path": target ?? root, "kind": target == nil ? "directory" : "file"])
				Host.shared.emit("files", ["id": id, "changes": changes, "ended": true])
				return stop()
			}
			guard covers(path) else { continue }
			let isDirectory = flag & FSEventStreamEventFlags(kFSEventStreamEventFlagItemIsDir) != 0
			changes.append(["type": Self.type(path, flag), "path": path, "kind": isDirectory ? "directory" : "file"])
		}
		if !changes.isEmpty { Host.shared.emit("files", ["id": id, "changes": changes]) }
	}

	/// Whether a change at `path` belongs to this watch.
	private func covers(_ path: String) -> Bool {
		if let target { return path == target }
		if path == root { return false }
		return recursive || (path as NSString).deletingLastPathComponent == root
	}

	/// The change FSEvents' coalesced `flag` most likely means, checked against the disk.
	private static func type(_ path: String, _ flag: FSEventStreamEventFlags) -> String {
		let has = { (bit: Int) in flag & FSEventStreamEventFlags(bit) != 0 }
		if has(kFSEventStreamEventFlagItemRemoved) && !FileManager.default.fileExists(atPath: path) { return "delete" }
		if has(kFSEventStreamEventFlagItemRenamed) { return "rename" }
		if has(kFSEventStreamEventFlagItemCreated) { return "create" }
		return "modify"
	}

	func stop() {
		guard let stream else { return }
		FSEventStreamStop(stream)
		FSEventStreamInvalidate(stream)
		FSEventStreamRelease(stream)
		self.stream = nil
	}
}

/// Hands FSEvents' batches to the watch they belong to, on the main queue the stream runs on.
private let fileEventsCallback: FSEventStreamCallback = { _, info, count, paths, flags, _ in
	guard let info else { return }
	let watch = Unmanaged<FileWatch>.fromOpaque(info).takeUnretainedValue()
	let list = unsafeBitCast(paths, to: NSArray.self) as? [String] ?? []
	let flagList = Array(UnsafeBufferPointer(start: flags, count: count))
	MainActor.assumeIsolated { watch.receive(list, flagList) }
}

extension FilesModule {
	/// Watches running now, by the id TypeScript gave each.
	private static var watches: [String: FileWatch] = [:]

	/// Starts a watch on `path`, a folder or a file, and keeps it until the call's signal aborts.
	static func watch(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let path = args.string("path"), let id = args.string("id") else {
			return reply(.invalid("watch needs a path and an id."))
		}
		let url = expandedFileURL(path)
		var isDirectory: ObjCBool = false
		guard FileManager.default.fileExists(atPath: url.path, isDirectory: &isDirectory) else {
			return reply(.error(code: "not-found", message: "Nothing is at \(url.path)."))
		}
		let real = canonicalPath(url.path)
		let root = isDirectory.boolValue ? real : (real as NSString).deletingLastPathComponent
		if coversTooMuch(root) {
			return reply(.invalid("Watching \(root) would cover too much of the Mac; watch a folder inside it."))
		}
		let watch = FileWatch(
			id: id, root: root, target: isDirectory.boolValue ? nil : real,
			recursive: isDirectory.boolValue && (args.bool("recursive") ?? false)
		)
		var context = FSEventStreamContext(
			version: 0, info: Unmanaged.passUnretained(watch).toOpaque(), retain: nil, release: nil,
			copyDescription: nil
		)
		let flags = kFSEventStreamCreateFlagFileEvents | kFSEventStreamCreateFlagUseCFTypes
			| kFSEventStreamCreateFlagNoDefer | kFSEventStreamCreateFlagWatchRoot
		guard
			let stream = FSEventStreamCreate(
				nil, fileEventsCallback, &context, [root] as CFArray,
				FSEventStreamEventId(kFSEventStreamEventIdSinceNow), (args.number("latency") ?? 100) / 1000,
				FSEventStreamCreateFlags(flags)
			)
		else { return reply(.error(code: "failed", message: "macOS refused to watch \(root).")) }
		FSEventStreamSetDispatchQueue(stream, .main)
		guard FSEventStreamStart(stream) else {
			FSEventStreamInvalidate(stream)
			FSEventStreamRelease(stream)
			return reply(.error(code: "failed", message: "macOS refused to watch \(root)."))
		}
		watch.stream = stream
		watches[id] = watch
		NativeCancellation.track(args, ongoing: true) { watches.removeValue(forKey: id)?.stop() }
		reply(.done)
	}

	/// Whether watching `root` reaches too far: the disk's root, a top-level folder or a volume,
	/// a home folder (the sandbox container's included) or its `Library`.
	private static func coversTooMuch(_ root: String) -> Bool {
		let depth = (root as NSString).pathComponents.filter { $0 != "/" }.count
		let homes = [NSHomeDirectory(), FileManager.default.homeDirectoryForCurrentUser.path, realHome()]
			.compactMap { $0 }
			.map(canonicalPath)
		let refused = Set(homes + homes.map { ($0 as NSString).appendingPathComponent("Library") })
		return depth < 3 || refused.contains(root)
	}

	/// The user's own home folder, outside any sandbox container.
	private static func realHome() -> String? {
		guard let entry = getpwuid(getuid()), let directory = entry.pointee.pw_dir else { return nil }
		return String(cString: directory)
	}
}

/// `path` with every symbolic link resolved, as FSEvents reports paths; `path` when it is missing.
func canonicalPath(_ path: String) -> String {
	guard let resolved = realpath(path, nil) else { return path }
	defer { free(resolved) }
	return String(cString: resolved)
}
