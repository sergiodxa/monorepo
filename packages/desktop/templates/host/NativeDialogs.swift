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

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "openFile": openFile(args, reply)
		case "saveFile": saveFile(args, reply)
		case "message": message(args, reply)
		default: reply(.unknown(name, method))
		}
	}

	private func openFile(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let panel = NSOpenPanel()
		configure(panel, args)
		if let prompt = args.string("prompt") { panel.prompt = prompt }
		panel.allowsMultipleSelection = args.bool("multiple") ?? false
		panel.canChooseDirectories = args.bool("directories") ?? false
		panel.canChooseFiles = args.bool("files") ?? true
		guard panel.canChooseFiles || panel.canChooseDirectories else {
			return reply(.invalid("openFile needs files or directories to be choosable."))
		}
		present(panel) { response in
			guard response == .OK else { return reply(.value(nil)) }
			reply(.value(panel.urls.map(\.path)))
		}
	}

	private func saveFile(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let panel = NSSavePanel()
		configure(panel, args)
		panel.canCreateDirectories = true
		if let name = args.string("defaultName") { panel.nameFieldStringValue = name }
		present(panel) { response in
			guard response == .OK, let url = panel.url else { return reply(.value(nil)) }
			reply(.value(url.path))
		}
	}

	private func message(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let text = args.string("message"), !text.isEmpty else {
			return reply(.invalid("message needs a message."))
		}
		let buttons = args.strings("buttons") ?? ["OK"]
		guard !buttons.isEmpty else { return reply(.invalid("message needs at least one button.")) }
		let alert = NSAlert()
		alert.messageText = text
		if let detail = args.string("detail") { alert.informativeText = detail }
		switch args.string("style") ?? "info" {
		case "info": alert.alertStyle = .informational
		case "warning": alert.alertStyle = .warning
		case "critical": alert.alertStyle = .critical
		default: return reply(.invalid("style must be info, warning or critical."))
		}
		for button in buttons { alert.addButton(withTitle: button) }
		if let label = args.string("suppressible") {
			alert.showsSuppressionButton = true
			alert.suppressionButton?.title = label
		}
		let finish: (NSApplication.ModalResponse) -> Void = { response in
			let index = response.rawValue - NSApplication.ModalResponse.alertFirstButtonReturn.rawValue
			reply(
				.value([
					"button": max(0, min(index, buttons.count - 1)),
					"suppressed": alert.suppressionButton?.state == .on,
				])
			)
		}
		if let window = Host.shared.activeWindow?.window, window.isVisible {
			alert.beginSheetModal(for: window, completionHandler: finish)
		} else {
			DispatchQueue.main.async {
				MainActor.assumeIsolated { finish(alert.runModal()) }
			}
		}
	}

	/// The options both panels share: title, file extensions and starting folder.
	private func configure(_ panel: NSSavePanel, _ args: NativeArgs) {
		if let title = args.string("title") {
			panel.title = title
			panel.message = title
		}
		if let extensions = args.strings("extensions"), !extensions.isEmpty {
			panel.allowedContentTypes = extensions.compactMap { ext in
				UTType(filenameExtension: ext.hasPrefix(".") ? String(ext.dropFirst()) : ext)
			}
		}
		if let directory = args.string("directory") {
			panel.directoryURL = URL(
				fileURLWithPath: (directory as NSString).expandingTildeInPath,
				isDirectory: true
			)
		}
	}

	private func present(_ panel: NSSavePanel, _ done: @escaping (NSApplication.ModalResponse) -> Void) {
		if let window = Host.shared.activeWindow?.window, window.isVisible {
			panel.beginSheetModal(for: window, completionHandler: done)
		} else {
			DispatchQueue.main.async {
				MainActor.assumeIsolated { done(panel.runModal()) }
			}
		}
	}
}
