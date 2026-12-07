/**
 * The `quickLook` module: shows files in the Quick Look panel Finder opens with the space
 * bar, paging between them with the arrow keys. The app delegate takes control of the
 * panel, which finds its data source by walking the responder chain.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import Quartz

final class QuickLookModule: NativeModule {
	let name = "quickLook"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "preview": reply(preview(args))
		case "close":
			if QLPreviewPanel.sharedPreviewPanelExists() { QLPreviewPanel.shared()?.orderOut(nil) }
			reply(.done)
		default: reply(.unknown(name, method))
		}
	}

	/// Opens the panel on the files, starting at `index`; every file must exist and `index`
	/// must point at one of them.
	private func preview(_ args: NativeArgs) -> NativeReply {
		guard let paths = args.strings("paths"), !paths.isEmpty else {
			return .invalid("preview needs at least one path.")
		}
		let files = paths.map { URL(fileURLWithPath: ($0 as NSString).expandingTildeInPath) }
		if let missing = files.first(where: { !FileManager.default.fileExists(atPath: $0.path) }) {
			return .error(code: "not-found", message: "No file at \(missing.path).")
		}
		let index = args.int("index") ?? 0
		guard files.indices.contains(index) else {
			return .invalid("index \(index) is outside the \(files.count) files.")
		}
		QuickLookItems.shared.show(files, at: index)
		return .done
	}
}

/// The files the panel pages through, handed to it as its data source.
@MainActor
final class QuickLookItems: NSObject, @preconcurrency QLPreviewPanelDataSource {
	static let shared = QuickLookItems()

	private var files: [URL] = []

	func show(_ files: [URL], at index: Int) {
		self.files = files
		guard let panel = QLPreviewPanel.shared() else { return }
		panel.updateController()
		panel.reloadData()
		panel.currentPreviewItemIndex = index
		NSApp.activate()
		panel.makeKeyAndOrderFront(nil)
	}

	func numberOfPreviewItems(in panel: QLPreviewPanel!) -> Int {
		files.count
	}

	func previewPanel(_ panel: QLPreviewPanel!, previewItemAt index: Int) -> (any QLPreviewItem)! {
		files[index] as NSURL
	}
}

/// The panel's controller: it accepts control whenever the app shows a preview.
extension AppDelegate {
	override func acceptsPreviewPanelControl(_ panel: QLPreviewPanel!) -> Bool {
		true
	}

	override func beginPreviewPanelControl(_ panel: QLPreviewPanel!) {
		panel.dataSource = QuickLookItems.shared
	}

	override func endPreviewPanelControl(_ panel: QLPreviewPanel!) {
		panel.dataSource = nil
	}
}
