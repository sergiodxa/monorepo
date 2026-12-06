/**
 * The `files` module: reads and writes files anywhere the user can, off the main
 * thread, with a leading `~` expanded to the home folder. Binary content crosses as
 * base64, dates as ISO 8601, and failures as `not-found`, `denied` or `failed`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class FilesModule: NativeModule {
	let name = "files"

	private static let methods: Set<String> = [
		"readText", "writeText", "read", "write", "exists", "stat", "list", "remove", "makeDirectory",
	]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		if method == "bookmark" || method == "resolveBookmark" { return Self.bookmarks(method, args, reply) }
		guard Self.methods.contains(method) else { return reply(.unknown(name, method)) }
		guard let path = args.string("path") else { return reply(.invalid("\(method) needs a path.")) }
		let url = expandedFileURL(path)
		let name = name
		let text = args.string("text")
		let data = args.string("data")
		let atomic = args.bool("atomic") ?? true
		let recursive = args.bool("recursive") ?? true
		DispatchQueue.global(qos: .userInitiated).async {
			do {
				reply(
					try Self.run(
						method, url: url, text: text, data: data, atomic: atomic, recursive: recursive,
						module: name
					))
			} catch {
				reply(Self.failure(error))
			}
		}
	}

	nonisolated private static func run(
		_ method: String, url: URL, text: String?, data: String?, atomic: Bool, recursive: Bool,
		module: String
	) throws -> NativeReply {
		let files = FileManager.default
		switch method {
		case "readText":
			return .value(try String(contentsOf: url, encoding: .utf8))
		case "writeText":
			guard let text else { return .invalid("writeText needs text.") }
			try text.write(to: url, atomically: atomic, encoding: .utf8)
			return .done
		case "read":
			return .value(try Data(contentsOf: url).base64EncodedString())
		case "write":
			guard let data, let bytes = Data(base64Encoded: data) else {
				return .invalid("write needs base64 data.")
			}
			try bytes.write(to: url, options: atomic ? .atomic : [])
			return .done
		case "exists":
			return .value(files.fileExists(atPath: url.path))
		case "stat":
			let attributes = try files.attributesOfItem(atPath: url.path)
			let modified = attributes[.modificationDate] as? Date ?? Date(timeIntervalSince1970: 0)
			return .value([
				"size": (attributes[.size] as? NSNumber) ?? 0,
				"modified": ISO8601DateFormatter().string(from: modified),
				"directory": attributes[.type] as? FileAttributeType == .typeDirectory,
			])
		case "list":
			return .value(try files.contentsOfDirectory(atPath: url.path).sorted())
		case "remove":
			try files.removeItem(at: url)
			return .done
		case "makeDirectory":
			try files.createDirectory(at: url, withIntermediateDirectories: recursive)
			return .done
		default:
			return .unknown(module, method)
		}
	}

	/// Maps Foundation's file errors, and the POSIX errors under them, to the module's codes.
	nonisolated private static func failure(_ error: Error) -> NativeReply {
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
