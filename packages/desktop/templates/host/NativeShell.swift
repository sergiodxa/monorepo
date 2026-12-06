/**
 * The `shell` module: hands URLs and files to the apps macOS assigns them, reveals files
 * in Finder, moves them to the Trash, shows the share picker and plays the alert sound.
 * `file:` URLs go through `openPath`, so a URL from page content never opens a local file.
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
		case "share":
			share(args, reply)
		default:
			reply(.unknown(name, method))
		}
	}

	/// Shows the share picker over the calling page's window, else the active one, at the
	/// page point given (CSS pixels from the web view's top-left) or the web view's center.
	private func share(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let content = args.object("content") ?? [:]
		var items: [Any] = []
		if let text = content.string("text") { items.append(text) }
		if let text = content.string("url") {
			guard let url = URL(string: text), url.scheme != nil else {
				return reply(.invalid("share needs an absolute url."))
			}
			items.append(url)
		}
		for path in content.strings("paths") ?? [] {
			let url = expandedFileURL(path)
			guard FileManager.default.fileExists(atPath: url.path) else {
				return reply(.error(code: "not-found", message: "Nothing exists at \(url.path)."))
			}
			items.append(url)
		}
		guard !items.isEmpty else { return reply(.invalid("share needs text, a url or paths.")) }
		guard let page = Host.shared.caller ?? Host.shared.activeWindow else {
			return reply(.error(code: "no-window", message: "No window is open to share from."))
		}
		let view = page.webView
		let anchor = args.object("anchor") ?? [:]
		let x = anchor.number("x") ?? view.bounds.midX
		let top = anchor.number("y") ?? view.bounds.height / 2
		let y = view.isFlipped ? top : view.bounds.height - top
		let picker = NSSharingServicePicker(items: items)
		let delegate = SharePickerDelegate { service in
			reply(.value(["service": service.map { $0 as Any } ?? NSNull()]))
		}
		picker.delegate = delegate
		page.window.makeKeyAndOrderFront(nil)
		picker.show(relativeTo: NSRect(x: x, y: y, width: 1, height: 1), of: view, preferredEdge: .minY)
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

/// Answers the share call once with the chosen service's title, or `nil` when dismissed,
/// keeping itself alive until then because the picker holds its delegate weakly.
final class SharePickerDelegate: NSObject, NSSharingServicePickerDelegate {
	private static var pending: Set<SharePickerDelegate> = []
	private let done: (String?) -> Void

	init(_ done: @escaping (String?) -> Void) {
		self.done = done
		super.init()
		Self.pending.insert(self)
	}

	func sharingServicePicker(
		_ sharingServicePicker: NSSharingServicePicker,
		didChoose service: NSSharingService?
	) {
		done(service?.title)
		Self.pending.remove(self)
	}
}
