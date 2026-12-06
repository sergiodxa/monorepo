/**
 * The `dialogs` module: open and save panels and alerts, shown as a sheet on the
 * window the user is working in, else app-modal. Cancelling a panel answers `nil`,
 * so a dismissed dialog is a value for the caller rather than an error.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import UniformTypeIdentifiers

final class DialogsModule: NativeModule {
	let name = "dialogs"

	/// A dialog a caller may dismiss by id, and whether it asked to before the dialog showed.
	private final class Pending {
		var window: NSWindow?
		var dismissed = false
	}

	/// The dialogs started with an id and still open, so `dismiss` can close one.
	private static var pending: [String: Pending] = [:]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "open": open(args, reply)
		case "save": save(args, reply)
		case "alert": alert(args, reply)
		case "dismiss":
			if let id = args.string("id") { Self.dismiss(id) }
			reply(.done)
		default: reply(.unknown(name, method))
		}
	}

	private func open(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let panel = NSOpenPanel()
		if let failure = configure(panel, args) { return reply(failure) }
		let multiple = args.bool("multiple") ?? false
		panel.allowsMultipleSelection = multiple
		switch args.string("select") ?? "files" {
		case "files": (panel.canChooseFiles, panel.canChooseDirectories) = (true, false)
		case "directories": (panel.canChooseFiles, panel.canChooseDirectories) = (false, true)
		case "any": (panel.canChooseFiles, panel.canChooseDirectories) = (true, true)
		default: return reply(.invalid("select must be files, directories or any."))
		}
		present(panel, args.string("id"), reply) { response in
			guard response == .OK else { return reply(.value(nil)) }
			let paths = panel.urls.map(\.path)
			reply(.value(multiple ? paths : paths.first))
		}
	}

	private func save(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let panel = NSSavePanel()
		if let failure = configure(panel, args) { return reply(failure) }
		panel.canCreateDirectories = true
		if let name = args.string("suggestedName") { panel.nameFieldStringValue = name }
		present(panel, args.string("id"), reply) { response in
			guard response == .OK, let url = panel.url else { return reply(.value(nil)) }
			reply(.value(url.path))
		}
	}

	private func alert(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let text = args.string("message"), !text.isEmpty else {
			return reply(.invalid("alert needs a message."))
		}
		let buttons = args.strings("buttons") ?? ["OK"]
		guard !buttons.isEmpty else { return reply(.invalid("alert needs at least one button.")) }
		let cancel = args.string("cancel")
		if let cancel, !buttons.contains(cancel) {
			return reply(.invalid("alert's cancel must be one of its buttons."))
		}
		let alert = NSAlert()
		alert.messageText = text
		if let detail = args.string("detail") { alert.informativeText = detail }
		switch args.string("style") ?? "info" {
		case "info": alert.alertStyle = .informational
		case "warning": alert.alertStyle = .warning
		case "critical": alert.alertStyle = .critical
		default: return reply(.invalid("style must be info, warning or critical."))
		}
		for label in buttons {
			let button = alert.addButton(withTitle: label)
			if label == cancel { button.keyEquivalent = "\u{1b}" }
		}
		if let label = args.string("checkbox") {
			alert.showsSuppressionButton = true
			alert.suppressionButton?.title = label
		}
		present(alert.window, args.string("id"), reply) { response in
			let index = response.rawValue - NSApplication.ModalResponse.alertFirstButtonReturn.rawValue
			reply(
				.value([
					"button": buttons[max(0, min(index, buttons.count - 1))],
					"checked": alert.suppressionButton?.state == .on,
				])
			)
		} sheet: { parent, finish in
			alert.beginSheetModal(for: parent, completionHandler: finish)
		} run: {
			alert.runModal()
		}
	}

	/// The options both panels share; answers `invalid` for a type it cannot resolve.
	private func configure(_ panel: NSSavePanel, _ args: NativeArgs) -> NativeReply? {
		if let message = args.string("message") { panel.message = message }
		if let prompt = args.string("prompt") { panel.prompt = prompt }
		panel.showsHiddenFiles = args.bool("showHiddenFiles") ?? false
		if let types = args.strings("types"), !types.isEmpty {
			var resolved: [UTType] = []
			for type in types {
				guard let uti = Self.contentType(type) else {
					return .invalid("\(type) is neither a file extension nor a known type identifier.")
				}
				resolved.append(uti)
			}
			panel.allowedContentTypes = resolved
		}
		if let directory = args.string("directory") {
			panel.directoryURL = URL(
				fileURLWithPath: (directory as NSString).expandingTildeInPath,
				isDirectory: true
			)
		}
		return nil
	}

	/// An extension, with or without its leading dot, or an identifier, which has a dot inside.
	private static func contentType(_ type: String) -> UTType? {
		if type.hasPrefix(".") { return UTType(filenameExtension: String(type.dropFirst())) }
		if type.contains(".") { return UTType(type) }
		return UTType(filenameExtension: type)
	}

	private func present(
		_ panel: NSSavePanel,
		_ id: String?,
		_ reply: @escaping (NativeReply) -> Void,
		_ done: @escaping (NSApplication.ModalResponse) -> Void
	) {
		present(panel, id, reply, done) { parent, finish in
			panel.beginSheetModal(for: parent, completionHandler: finish)
		} run: {
			panel.runModal()
		}
	}

	/// Shows `window` as a sheet on the active window, else app-modal through `run`. A dialog
	/// started with an id is tracked until it closes, and one dismissed by it answers `aborted`.
	private func present(
		_ window: NSWindow,
		_ id: String?,
		_ reply: @escaping (NativeReply) -> Void,
		_ done: @escaping (NSApplication.ModalResponse) -> Void,
		sheet: (NSWindow, @escaping (NSApplication.ModalResponse) -> Void) -> Void,
		run: @escaping () -> NSApplication.ModalResponse
	) {
		let entry = Pending()
		if let id { Self.pending[id] = entry }
		let finish: (NSApplication.ModalResponse) -> Void = { response in
			if let id { Self.pending[id] = nil }
			if entry.dismissed { return reply(.error(code: "aborted", message: "The dialog was aborted.")) }
			done(response)
		}
		if let parent = Host.shared.activeWindow?.window, parent.isVisible {
			entry.window = window
			sheet(parent, finish)
		} else {
			DispatchQueue.main.async {
				MainActor.assumeIsolated {
					if entry.dismissed { return finish(.abort) }
					entry.window = window
					finish(run())
				}
			}
		}
	}

	/// Closes the dialog started with `id`, or marks it so it never shows when it has not yet.
	private static func dismiss(_ id: String) {
		guard let entry = pending[id] else { return }
		entry.dismissed = true
		guard let window = entry.window else { return }
		if let parent = window.sheetParent {
			parent.endSheet(window, returnCode: .abort)
		} else if NSApp.modalWindow === window {
			NSApp.stopModal(withCode: .abort)
		}
	}
}
