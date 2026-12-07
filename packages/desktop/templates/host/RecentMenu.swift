/**
 * The menu item behind the `recent` role: an "Open Recent" submenu that lists the
 * documents `NSDocumentController` remembers each time it opens, emits `open-file` for
 * the one chosen, and ends with "Clear Menu".
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

@MainActor
final class RecentMenu: NSObject, NSMenuDelegate {
	static let shared = RecentMenu()

	/// An "Open Recent" item whose submenu fills itself from the recent documents on open.
	static func item() -> NSMenuItem {
		let item = NSMenuItem(title: hostText("Open Recent"), action: nil, keyEquivalent: "")
		let submenu = NSMenu(title: hostText("Open Recent"))
		submenu.delegate = shared
		item.submenu = submenu
		return item
	}

	func menuNeedsUpdate(_ menu: NSMenu) {
		menu.removeAllItems()
		let urls = NSDocumentController.shared.recentDocumentURLs
		for url in urls {
			let item = NSMenuItem(
				title: FileManager.default.displayName(atPath: url.path),
				action: #selector(open(_:)),
				keyEquivalent: ""
			)
			item.target = self
			item.representedObject = url
			item.image = NSWorkspace.shared.icon(forFile: url.path)
			item.image?.size = NSSize(width: 16, height: 16)
			item.toolTip = url.path
			menu.addItem(item)
		}
		if !urls.isEmpty { menu.addItem(.separator()) }
		let clear = NSMenuItem(title: hostText("Clear Menu"), action: #selector(clear(_:)), keyEquivalent: "")
		clear.target = self
		clear.isEnabled = !urls.isEmpty
		menu.autoenablesItems = false
		menu.addItem(clear)
	}

	/// Moves the chosen document to the top of the list, as AppKit's own Open Recent does.
	@objc private func open(_ sender: NSMenuItem) {
		guard let url = sender.representedObject as? URL else { return }
		NSDocumentController.shared.noteNewRecentDocumentURL(url)
		Host.shared.emit("open-file", ["path": url.path])
	}

	@objc private func clear(_ sender: NSMenuItem) {
		NSDocumentController.shared.clearRecentDocuments(nil)
	}
}
