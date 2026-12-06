/**
 * Native window tabs: every page window shares one tab group, follows the config's
 * `window.tabbing`, and the tab bar's "+" opens `window.newTab`, a path or a command.
 * The `windows` module opens tabs, merges windows and lists a window's tab group here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

@MainActor
enum WindowTabs {
	/// Whether the config turns tabs off, which also drops AppKit's tab items from the menus.
	static var disallowed: Bool { appConfig?.window?.tabbing == "disallowed" }

	/// Every page window carries the same identifier, so AppKit groups any of them as tabs.
	private static var identifier: String {
		"\(Bundle.main.bundleIdentifier ?? appName).page"
	}

	/// Gives `window` the shared tab identifier and the configured tabbing mode. The first
	/// window turns automatic tabbing off app-wide when the config disallows tabs.
	static func configure(_ window: NSWindow) {
		if disallowed { NSWindow.allowsAutomaticWindowTabbing = false }
		window.tabbingIdentifier = identifier
		switch appConfig?.window?.tabbing {
		case "preferred": window.tabbingMode = .preferred
		case "disallowed": window.tabbingMode = .disallowed
		default: window.tabbingMode = .automatic
		}
	}

	/// Opens what `window.newTab` names as a tab of `page`: a path opens directly, a
	/// command with an `href` opens that path, and any other command reaches the server
	/// as a `command` event from `tab-bar`, whose handler opens the tab it wants.
	static func newTab(from page: PageWindow) {
		let target = appConfig?.window?.newTab ?? "/"
		if target.hasPrefix("/") {
			Host.shared.openWindow(path: target, tabWith: page)
		} else if let href = appConfig?.commands?[target]?.href {
			Host.shared.openWindow(path: href, tabWith: page)
		} else {
			Host.shared.emit("command", ["command": target, "source": "tab-bar"])
		}
	}

	/// The ids of the windows in `page`'s tab group, in tab order; a window with no tabs
	/// is a group of one.
	static func group(of page: PageWindow) -> [String] {
		let members = page.window.tabbedWindows ?? [page.window]
		return members.compactMap { window in
			Host.shared.windows.first { $0.window === window }?.id
		}
	}
}
