/**
 * The `shell` module: hands URLs and files to the apps macOS assigns them, reveals files
 * in Finder, moves them to the Trash and plays the alert sound. `file:` URLs go through
 * `openPath`, so a URL from page content never opens a local file by itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class ShellModule: NativeModule {
	let name = "shell"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "openExternal":
			guard let text = args.string("url"), let url = URL(string: text), let scheme = url.scheme,
				!scheme.isEmpty
			else { return reply(.invalid("openExternal needs an absolute URL.")) }
			guard scheme.lowercased() != "file" else {
				return reply(.invalid("openExternal refuses file: URLs; use openPath."))
			}
			reply(open(url))
		case "openPath":
			guard let path = args.string("path") else { return reply(.invalid("openPath needs a path.")) }
			let url = expandedFileURL(path)
			guard FileManager.default.fileExists(atPath: url.path) else {
				return reply(.error(code: "not-found", message: "Nothing exists at \(url.path)."))
			}
			reply(open(url))
		case "showInFinder":
			guard let paths = args.strings("paths"), !paths.isEmpty else {
				return reply(.invalid("showInFinder needs at least one path."))
			}
			let urls = paths.map(expandedFileURL)
			if let missing = urls.first(where: { !FileManager.default.fileExists(atPath: $0.path) }) {
				return reply(.error(code: "not-found", message: "Nothing exists at \(missing.path)."))
			}
			NSWorkspace.shared.activateFileViewerSelecting(urls)
			reply(.done)
		case "trash":
			guard let path = args.string("path") else { return reply(.invalid("trash needs a path.")) }
			reply(trash(expandedFileURL(path)))
		case "beep":
			NSSound.beep()
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}

	private func open(_ url: URL) -> NativeReply {
		NSWorkspace.shared.open(url)
			? .done : .error(code: "failed", message: "No app opened \(url.absoluteString).")
	}

	private func trash(_ url: URL) -> NativeReply {
		var resulting: NSURL?
		do {
			try FileManager.default.trashItem(at: url, resultingItemURL: &resulting)
			return .value(resulting?.path ?? url.path)
		} catch let error as CocoaError where error.code == .fileNoSuchFile {
			return .error(code: "not-found", message: error.localizedDescription)
		} catch let error as CocoaError where error.code == .fileWriteNoPermission {
			return .error(code: "denied", message: error.localizedDescription)
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}
}
