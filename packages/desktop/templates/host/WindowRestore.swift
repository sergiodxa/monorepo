/**
 * Window restoration for the config's `window.restore`: at quit the open windows' pages,
 * frames and tab groups are saved, and the next launch reopens them, so the app comes back
 * as the user left it. A smoke run always starts from one fresh window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

@MainActor
enum WindowRestore {
	/// The `UserDefaults` key the saved windows live under.
	private static var key: String { "\(appName) Restored Windows" }

	private static var enabled: Bool { appConfig?.window?.restore == true && smokeScript == nil }

	/// Opens the windows saved at the last quit, the first as the main window, else one
	/// main window on `/`, and saves the open windows whenever the app quits from now on.
	static func openWindows() -> PageWindow {
		NotificationCenter.default.addObserver(
			forName: NSApplication.willTerminateNotification,
			object: nil,
			queue: .main
		) { _ in
			MainActor.assumeIsolated { save() }
		}
		return reopen() ?? Host.shared.openWindow(main: true)
	}

	/// Reopens each saved window on its page, in its frame, tabbed with the window it shared
	/// a tab group with, and makes the one that was key key again.
	private static func reopen() -> PageWindow? {
		guard enabled, let saved = UserDefaults.standard.array(forKey: key) as? [[String: Any]] else {
			return nil
		}
		var pages: [PageWindow] = []
		var key: PageWindow?
		for entry in saved {
			guard let path = entry["path"] as? String, path.hasPrefix("/") else { continue }
			let tabWith = (entry["tabWith"] as? Int).flatMap { pages.indices.contains($0) ? pages[$0] : nil }
			let page = Host.shared.openWindow(
				path: path,
				main: pages.isEmpty,
				tabWith: tabWith,
				restoring: entry["navigation"] as? [String: Any]
			)
			if tabWith == nil, let frame = (entry["frame"] as? String).map(NSRectFromString), frame.width > 0 {
				page.window.setFrame(frame, display: false)
			}
			if entry["key"] as? Bool == true { key = page }
			pages.append(page)
		}
		key?.window.makeKeyAndOrderFront(nil)
		return pages.first
	}

	/// Records every open window's path and frame, the earlier window it is a tab of, and its
	/// navigation tabs' paths and history.
	private static func save() {
		guard enabled else { return }
		let windows = Host.shared.windows
		let entries = windows.enumerated().map { index, page -> [String: Any] in
			var entry: [String: Any] = ["path": page.currentPath, "frame": NSStringFromRect(page.window.frame)]
			let group = page.window.tabbedWindows ?? []
			if let leader = windows.prefix(index).firstIndex(where: { group.contains($0.window) }) {
				entry["tabWith"] = leader
			}
			if page.window.isKeyWindow { entry["key"] = true }
			if let shell = page.shell { entry["navigation"] = shell.savedState() }
			return entry
		}
		UserDefaults.standard.set(entries, forKey: key)
	}
}
