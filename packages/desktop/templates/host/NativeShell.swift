/**
 * The `shell` module: hands URLs and files to the apps macOS assigns them or the caller
 * picks, names those apps, reveals files in Finder, moves them to the Trash, shows the share picker and plays the alert sound.
 * `file:` URLs go through `openPath`, and `openPath` launches apps and scripts only when
 * the caller allows it, so a path or URL from page content never runs local code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import UniformTypeIdentifiers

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
			guard args.string("app") != nil || NSWorkspace.shared.urlForApplication(toOpen: url) != nil
			else { return reply(.error(code: "not-found", message: "No app opens \(scheme): URLs.")) }
			open(url, args, reply)
		case "openPath":
			guard let path = args.string("path") else { return reply(.invalid("openPath needs a path.")) }
			let url = expandedFileURL(path)
			guard FileManager.default.fileExists(atPath: url.path) else {
				return reply(.error(code: "not-found", message: "Nothing exists at \(url.path)."))
			}
			guard args.bool("allowApps") == true || !launches(url) else {
				return reply(
					.error(code: "denied", message: "\(url.path) is an app or script; pass allowApps to open it."))
			}
			open(url, args, reply)
		case "appFor":
			appFor(args, reply)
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
			guard let url = URL(string: text), let scheme = url.scheme, !scheme.isEmpty else {
				return reply(.invalid("share needs an absolute url."))
			}
			guard scheme.lowercased() != "file" else {
				return reply(.invalid("share refuses file: URLs; pass files in paths."))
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

	/// Whether opening `url` runs code: an app, an executable, a script, an installer, an
	/// Automator workflow or a location file that opens another URL.
	private func launches(_ url: URL) -> Bool {
		let keys: Set<URLResourceKey> = [.contentTypeKey, .isExecutableKey, .isDirectoryKey]
		guard let values = try? url.resourceValues(forKeys: keys) else { return true }
		if values.isDirectory != true && values.isExecutable == true { return true }
		if Self.launchingExtensions.contains(url.pathExtension.lowercased()) { return true }
		guard let type = values.contentType else { return false }
		return [UTType.application, .applicationBundle, .executable, .script, .shellScript]
			.contains { type.conforms(to: $0) }
	}

	/// Extensions macOS opens by running something, whatever type their file reports.
	private static let launchingExtensions: Set<String> = [
		"command", "tool", "terminal", "workflow", "action", "scpt", "scptd", "applescript",
		"pkg", "mpkg", "prefpane", "jar", "webloc", "inetloc", "fileloc",
	]

	/// Opens `url` in the app whose bundle identifier is `args.app`, else its default app, bringing
	/// that app forward unless `args.background` is set.
	private func open(_ url: URL, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let configuration = NSWorkspace.OpenConfiguration()
		configuration.activates = args.bool("background") != true
		let done: (Any?, Error?) -> Void = { _, error in
			reply(error.map { .error(code: "failed", message: $0.localizedDescription) } ?? .done)
		}
		guard let bundleId = args.string("app") else {
			return NSWorkspace.shared.open(url, configuration: configuration, completionHandler: done)
		}
		guard let app = NSWorkspace.shared.urlForApplication(withBundleIdentifier: bundleId) else {
			return reply(.error(code: "not-found", message: "No app has the identifier \(bundleId)."))
		}
		NSWorkspace.shared.open(
			[url], withApplicationAt: app, configuration: configuration, completionHandler: done)
	}

	/// Answers the app that opens `args.url` or the file at `args.path`, or `null` when none does.
	private func appFor(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		var target: URL
		if let text = args.string("url") {
			guard let url = URL(string: text), let scheme = url.scheme, !scheme.isEmpty else {
				return reply(.invalid("appFor needs an absolute URL."))
			}
			target = url
		} else if let path = args.string("path") {
			target = expandedFileURL(path)
			guard FileManager.default.fileExists(atPath: target.path) else {
				return reply(.error(code: "not-found", message: "Nothing exists at \(target.path)."))
			}
		} else {
			return reply(.invalid("appFor needs a url or a path."))
		}
		guard let app = NSWorkspace.shared.urlForApplication(toOpen: target) else {
			return reply(.value(NSNull()))
		}
		var name = FileManager.default.displayName(atPath: app.path)
		if name.hasSuffix(".app") { name = String(name.dropLast(4)) }
		reply(
			.value([
				"name": name,
				"identifier": Bundle(url: app)?.bundleIdentifier.map { $0 as Any } ?? NSNull(),
				"path": app.path,
			]))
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
