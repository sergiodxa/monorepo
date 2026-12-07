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
		"readText", "read", "write", "copy", "exists", "stat", "readdir", "rm", "mkdir", "rename",
	]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		if method == "bookmark" || method == "resolveBookmark" { return Self.bookmarks(method, args, reply) }
		guard Self.methods.contains(method) else { return reply(.unknown(name, method)) }
		guard let path = args.string("path") else { return reply(.invalid("\(method) needs a path.")) }
		let request = Request(
			method: method,
			url: expandedFileURL(path),
			from: args.string("from").map(expandedFileURL),
			text: args.string("text"),
			data: args.string("data"),
			atomic: args.bool("atomic") ?? true,
			createPath: args.bool("createPath") ?? true,
			recursive: args.bool("recursive") ?? false,
			force: args.bool("force") ?? false,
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
		let atomic: Bool
		let createPath: Bool
		let recursive: Bool
		let force: Bool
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
			return .bytes(try Data(contentsOf: url))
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
			try bytes.write(to: url, options: request.atomic ? .atomic : [])
			return .value(bytes.count)
		case "copy":
			guard let from = request.from else { return .invalid("copy needs a from path.") }
			if request.createPath { try createParent(of: url) }
			return .value(try copy(from, to: url))
		case "exists":
			var isDirectory: ObjCBool = false
			return .value(files.fileExists(atPath: url.path, isDirectory: &isDirectory) && !isDirectory.boolValue)
		case "stat":
			return .value(try stat(url))
		case "readdir":
			return .value(try files.contentsOfDirectory(atPath: url.path).sorted())
		case "rm":
			return try remove(url, recursive: request.recursive, force: request.force)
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

	/// Copies `from` beside `to` and swaps it into place, so `to` is either the old file or the
	/// whole copy. Answers the bytes copied.
	nonisolated private static func copy(_ from: URL, to url: URL) throws -> Int {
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
		let size = try files.attributesOfItem(atPath: url.path)[.size] as? NSNumber
		return size?.intValue ?? 0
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

	/// Deletes `url`: a folder only with `recursive`, and nothing at all succeeds with `force`.
	nonisolated private static func remove(_ url: URL, recursive: Bool, force: Bool) throws -> NativeReply {
		let files = FileManager.default
		var isDirectory: ObjCBool = false
		let isLink = (try? url.resourceValues(forKeys: [.isSymbolicLinkKey]).isSymbolicLink) == true
		guard isLink || files.fileExists(atPath: url.path, isDirectory: &isDirectory) else {
			return force ? .done : .error(code: "not-found", message: "Nothing is at \(url.path).")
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
