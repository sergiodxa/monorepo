/**
 * The menu bar, the dock menu and the menu bar item, built from the config's commands
 * and menus. Every item for a declared command is kept by its id, so the `menu` module
 * can enable, check or retitle it wherever it appears.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

/// A key equivalent and its modifiers, as `NSMenuItem` takes them.
struct KeyShortcut: Equatable {
	let key: String
	let modifiers: NSEvent.ModifierFlags

	/// Reads `"cmd+shift+s"`, `"cmd+,"`, `"ctrl+alt+k"`, `"cmd+backspace"`, `"cmd+up"` or
	/// `"f5"`; modifiers come first and the last part is the key. `nil` for an unknown key.
	init?(_ text: String) {
		var parts = text.lowercased().split(separator: "+", omittingEmptySubsequences: false).map(String.init)
		if text.hasSuffix("++") {
			parts.removeLast(2)
			parts.append("+")
		}
		guard let last = parts.popLast(), let key = KeyShortcut.key(last) else { return nil }
		var modifiers: NSEvent.ModifierFlags = []
		for part in parts {
			switch part {
			case "cmd", "command", "meta", "super": modifiers.insert(.command)
			case "shift": modifiers.insert(.shift)
			case "alt", "option", "opt": modifiers.insert(.option)
			case "ctrl", "control": modifiers.insert(.control)
			default: return nil
			}
		}
		self.key = key
		self.modifiers = modifiers
	}

	/// The character AppKit matches for a key name.
	private static func key(_ name: String) -> String? {
		func function(_ code: Int) -> String { String(Character(UnicodeScalar(UInt16(code))!)) }
		switch name {
		case "backspace": return function(NSBackspaceCharacter)
		case "delete", "forwarddelete": return function(NSDeleteFunctionKey)
		case "up": return function(NSUpArrowFunctionKey)
		case "down": return function(NSDownArrowFunctionKey)
		case "left": return function(NSLeftArrowFunctionKey)
		case "right": return function(NSRightArrowFunctionKey)
		case "home": return function(NSHomeFunctionKey)
		case "end": return function(NSEndFunctionKey)
		case "pageup": return function(NSPageUpFunctionKey)
		case "pagedown": return function(NSPageDownFunctionKey)
		case "enter", "return": return "\r"
		case "tab": return "\t"
		case "esc", "escape": return "\u{1b}"
		case "space": return " "
		case "plus": return "+"
		case "minus": return "-"
		default: break
		}
		if name.count == 1 { return name }
		if name.hasPrefix("f"), let number = Int(name.dropFirst()), (1...20).contains(number) {
			return function(NSF1FunctionKey + number - 1)
		}
		return nil
	}

	/// The shortcut as the config spells it, for the debug trace.
	var label: String {
		var parts: [String] = []
		if modifiers.contains(.control) { parts.append("ctrl") }
		if modifiers.contains(.option) { parts.append("alt") }
		if modifiers.contains(.shift) { parts.append("shift") }
		if modifiers.contains(.command) { parts.append("cmd") }
		let printable = key.unicodeScalars.allSatisfy { $0.value >= 0x20 && $0.value < 0xF700 }
		parts.append(printable ? key : String(format: "U+%04X", key.unicodeScalars.first?.value ?? 0))
		return parts.joined(separator: "+")
	}
}

/// Where a command was chosen, as the `command` event reports it.
enum MenuSource: String {
	case menu
	case dock
	case statusItem
	case contextMenu = "context-menu"
	/// A `menu.popup` menu, whose chosen command answers the call instead of running.
	case popup

	/// Menus built for one showing, whose items stay out of `Menus.commandItems`.
	var transient: Bool { self == .contextMenu || self == .popup }
}

/// The target of every item the host runs itself: commands, links, Settings and the
/// web view's navigation and zoom. It also enables commands the `menu` module turned off.
@MainActor
final class MenuTarget: NSObject, NSMenuItemValidation {
	static let shared = MenuTarget()

	/// The payload of a command item.
	struct Command {
		let id: String
		let source: MenuSource
		/// The `data-mac-context` of the element a context menu was opened on.
		var context: String? = nil
	}

	/// The command chosen from the last menu, read once a context menu or popup closes.
	var chosenCommand: String?

	@objc func runCommand(_ sender: NSMenuItem) {
		guard let command = sender.representedObject as? Command else { return }
		chosenCommand = command.id
		if command.source == .popup { return }
		if let href = appConfig?.commands?[command.id]?.href {
			Host.shared.navigate(href)
		} else {
			var detail: [String: Any] = ["command": command.id, "source": command.source.rawValue]
			if let context = command.context { detail["context"] = context }
			Host.shared.emit("command", detail)
		}
	}

	@objc func openLink(_ sender: NSMenuItem) {
		guard let href = sender.representedObject as? String else { return }
		Host.shared.navigate(href)
	}

	@objc func openSettings(_ sender: Any?) { SettingsWindow.show() }

	@objc func newWindow(_ sender: Any?) {
		Host.shared.openWindow()
		NSApp.activate()
	}

	@objc func reload(_ sender: Any?) { Host.shared.keyView?.webView.reload() }
	@objc func back(_ sender: Any?) { Host.shared.keyView?.webView.goBack() }
	@objc func forward(_ sender: Any?) { Host.shared.keyView?.webView.goForward() }
	@objc func actualSize(_ sender: Any?) { Host.shared.keyView?.webView.pageZoom = 1 }
	@objc func zoomIn(_ sender: Any?) { zoom(by: 0.1) }
	@objc func zoomOut(_ sender: Any?) { zoom(by: -0.1) }

	/// Keeps the page zoom between 50% and 300%, the range Safari offers.
	private func zoom(by step: CGFloat) {
		guard let webView = Host.shared.keyView?.webView else { return }
		webView.pageZoom = min(3, max(0.5, ((webView.pageZoom + step) * 10).rounded() / 10))
	}

	func validateMenuItem(_ item: NSMenuItem) -> Bool {
		switch item.action {
		case #selector(runCommand(_:)):
			guard let command = item.representedObject as? Command else { return false }
			return !Menus.disabledCommands.contains(command.id)
		case #selector(back(_:)):
			return Host.shared.keyView?.webView.canGoBack ?? false
		case #selector(forward(_:)):
			return Host.shared.keyView?.webView.canGoForward ?? false
		case #selector(reload(_:)), #selector(actualSize(_:)), #selector(zoomIn(_:)), #selector(zoomOut(_:)):
			return Host.shared.activeWindow != nil
		default:
			return true
		}
	}
}

/// A standard item: its title, what runs it, and its usual shortcut.
private struct RoleSpec {
	let title: String
	let action: Selector
	/// `nil` sends the action up the responder chain, where AppKit's own handler lives.
	let target: AnyObject?
	let shortcut: String?
}

@MainActor
enum Menus {
	/// Every item showing a command, wherever it is, by command id.
	private(set) static var commandItems: [String: [NSMenuItem]] = [:]
	/// Commands the `menu` module disabled; their items stay visible and greyed out.
	static var disabledCommands: Set<String> = []
	private(set) static var statusItem: NSStatusItem?
	private static var dockMenu: NSMenu?

	private static var name: String { appConfig?.name ?? appName }

	/// The main menu: the app, File, Edit and View menus, the config's menus, then Window
	/// and Help.
	static func main() -> NSMenu {
		let main = NSMenu()
		main.addItem(top(appMenu()))
		main.addItem(top(fileMenu()))
		main.addItem(top(editMenu()))
		main.addItem(top(viewMenu()))
		for spec in appConfig?.menus ?? [] {
			let menu = NSMenu(title: spec.label)
			trace("menu \(spec.label)")
			for item in spec.items {
				menu.addItem(build(item, source: .menu, path: spec.label))
			}
			main.addItem(top(menu))
		}
		let window = windowMenu()
		main.addItem(top(window))
		NSApp.windowsMenu = window
		let help = NSMenu(title: hostText("Help"))
		main.addItem(top(help))
		NSApp.helpMenu = help
		return main
	}

	/// The dock icon's menu from `dockMenu`, built once so its items stay registered.
	static func dock() -> NSMenu? {
		if let dockMenu { return dockMenu }
		guard let items = appConfig?.dockMenu, !items.isEmpty else { return nil }
		let menu = NSMenu()
		trace("menu Dock")
		for item in items {
			menu.addItem(build(item, source: .dock, path: "Dock"))
		}
		dockMenu = menu
		return menu
	}

	/// A menu built for one showing, from a context menu or `menu.popup`; its command items
	/// carry `context` into the `command` event and take the retitles and checkmarks the
	/// `menu` module applied to the command elsewhere.
	static func transient(_ items: [MenuItemSpec], source: MenuSource, context: String?, path: String) -> NSMenu {
		let menu = NSMenu(title: path)
		for item in items {
			menu.addItem(build(item, source: source, path: path, context: context))
		}
		return menu
	}

	/// Puts the config's `statusItem` in the menu bar, with an SF Symbol drawn as a
	/// template so it follows the menu bar's appearance, a title, or both.
	static func installStatusItem() {
		guard statusItem == nil, let spec = appConfig?.statusItem else { return }
		let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
		statusItem = item
		item.button?.title = spec.title ?? ""
		if let symbol = spec.symbol { setStatusSymbol(symbol) }
		let menu = NSMenu()
		trace("menu StatusItem symbol=\(spec.symbol ?? "-") title=\(spec.title ?? "-")")
		for entry in spec.items {
			menu.addItem(build(entry, source: .statusItem, path: "StatusItem"))
		}
		item.menu = menu
	}

	/// Shows `symbol` in the menu bar item, or no image for `nil`. `false` when SF Symbols has no such name.
	@discardableResult
	static func setStatusSymbol(_ symbol: String?) -> Bool {
		guard let button = statusItem?.button else { return false }
		guard let symbol else {
			button.image = nil
			return true
		}
		guard let image = NSImage(systemSymbolName: symbol, accessibilityDescription: name) else { return false }
		image.isTemplate = true
		button.image = image
		button.imagePosition = .imageLeading
		return true
	}

	private static func appMenu() -> NSMenu {
		let menu = NSMenu(title: name)
		menu.addItem(role("about", in: name))
		if let settings = appConfig?.settings, !settings.entries.isEmpty {
			menu.addItem(.separator())
			menu.addItem(role("settings", in: name))
		}
		menu.addItem(.separator())
		let services = NSMenu(title: hostText("Services"))
		let servicesItem = NSMenuItem(title: hostText("Services"), action: nil, keyEquivalent: "")
		servicesItem.submenu = services
		menu.addItem(servicesItem)
		NSApp.servicesMenu = services
		menu.addItem(.separator())
		menu.addItem(role("hide", in: name))
		menu.addItem(role("hideOthers", in: name))
		menu.addItem(role("showAll", in: name))
		menu.addItem(.separator())
		menu.addItem(role("quit", in: name))
		return menu
	}

	/// New Window steps aside when one of the config's commands claims cmd+n.
	private static func fileMenu() -> NSMenu {
		let menu = NSMenu(title: hostText("File"))
		let newWindow = KeyShortcut("cmd+n")
		let claimed = appConfig?.commands?.entries.contains { entry in
			entry.value.shortcut.flatMap(KeyShortcut.init) == newWindow
		} ?? false
		if !claimed {
			let item = NSMenuItem(title: hostText("New Window"), action: #selector(MenuTarget.newWindow(_:)), keyEquivalent: "")
			item.target = MenuTarget.shared
			apply("cmd+n", to: item)
			menu.addItem(item)
			trace("menu File > New Window [cmd+n]")
		}
		menu.addItem(role("close", in: "File"))
		return menu
	}

	private static func editMenu() -> NSMenu {
		let menu = NSMenu(title: hostText("Edit"))
		menu.addItem(role("undo", in: "Edit"))
		menu.addItem(role("redo", in: "Edit"))
		menu.addItem(.separator())
		menu.addItem(role("cut", in: "Edit"))
		menu.addItem(role("copy", in: "Edit"))
		menu.addItem(role("paste", in: "Edit"))
		menu.addItem(role("selectAll", in: "Edit"))
		return menu
	}

	private static func viewMenu() -> NSMenu {
		let menu = NSMenu(title: hostText("View"))
		menu.addItem(role("reload", in: "View"))
		menu.addItem(role("back", in: "View"))
		menu.addItem(role("forward", in: "View"))
		menu.addItem(.separator())
		menu.addItem(role("actualSize", in: "View"))
		menu.addItem(role("zoomIn", in: "View"))
		menu.addItem(role("zoomOut", in: "View"))
		menu.addItem(.separator())
		menu.addItem(role("toggleFullScreen", in: "View"))
		return menu
	}

	private static func windowMenu() -> NSMenu {
		let menu = NSMenu(title: hostText("Window"))
		menu.addItem(role("minimize", in: "Window"))
		menu.addItem(role("zoom", in: "Window"))
		menu.addItem(.separator())
		menu.addItem(role("bringAllToFront", in: "Window"))
		return menu
	}

	/// One config entry as a menu item; commands are registered under their id.
	private static func build(
		_ spec: MenuItemSpec,
		source: MenuSource,
		path: String,
		context: String? = nil
	) -> NSMenuItem {
		switch spec.type {
		case "command":
			guard let id = spec.command, let command = appConfig?.commands?[id] else {
				Log.write("menu \(path): unknown command \(spec.command ?? "(none)")")
				return disabledItem(spec.command ?? "?")
			}
			let item = NSMenuItem(title: command.label, action: #selector(MenuTarget.runCommand(_:)), keyEquivalent: "")
			item.target = MenuTarget.shared
			item.representedObject = MenuTarget.Command(id: id, source: source, context: context)
			if source == .menu { apply(command.shortcut, to: item) }
			if !source.transient {
				commandItems[id, default: []].append(item)
			} else if let shown = commandItems[id]?.first {
				item.title = shown.title
				item.state = shown.state
			}
			trace("menu \(path) > \(command.label) {\(id)}\(shortcutTrace(source == .menu ? command.shortcut : nil))")
			return item
		case "link":
			let label = spec.label ?? spec.href ?? ""
			let item = NSMenuItem(title: label, action: #selector(MenuTarget.openLink(_:)), keyEquivalent: "")
			item.target = MenuTarget.shared
			item.representedObject = spec.href
			if source == .menu { apply(spec.shortcut, to: item) }
			trace("menu \(path) > \(label) -> \(spec.href ?? "")\(shortcutTrace(spec.shortcut))")
			return item
		case "role":
			let item = role(spec.role ?? "", in: path)
			if let label = spec.label { item.title = label }
			if source != .menu { item.keyEquivalent = "" }
			return item
		case "separator":
			return .separator()
		case "submenu":
			let label = spec.label ?? ""
			let item = NSMenuItem(title: label, action: nil, keyEquivalent: "")
			let submenu = NSMenu(title: label)
			trace("menu \(path) > \(label)")
			for child in spec.items ?? [] {
				submenu.addItem(build(child, source: source, path: "\(path) > \(label)", context: context))
			}
			item.submenu = submenu
			return item
		default:
			Log.write("menu \(path): unknown item type \(spec.type)")
			return disabledItem(spec.label ?? spec.type)
		}
	}

	/// The find roles' `NSTextFinder` actions, carried in the item's tag, which is how
	/// `performTextFinderAction(_:)` learns which step to run.
	private static let findActions: [String: NSTextFinder.Action] = [
		"find": .showFindInterface,
		"findNext": .nextMatch,
		"findPrevious": .previousMatch,
	]

	/// The item for a standard role, titled for the app, with its usual shortcut.
	private static func role(_ role: String, in path: String) -> NSMenuItem {
		if role == "recent" { return RecentMenu.item() }
		guard let spec = roleSpec(role) else {
			Log.write("menu \(path): unknown role \(role)")
			return disabledItem(role)
		}
		let item = NSMenuItem(title: spec.title, action: spec.action, keyEquivalent: "")
		item.target = spec.target
		item.tag = findActions[role]?.rawValue ?? 0
		apply(spec.shortcut, to: item)
		trace("menu \(path) > \(spec.title) (\(role))\(shortcutTrace(spec.shortcut))")
		return item
	}

	private static func roleSpec(_ role: String) -> RoleSpec? {
		let target = MenuTarget.shared
		switch role {
		case "about":
			return RoleSpec(
				title: hostText("About %@", name),
				action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)),
				target: nil,
				shortcut: nil
			)
		case "settings":
			return RoleSpec(title: hostText("Settings…"), action: #selector(MenuTarget.openSettings(_:)), target: target, shortcut: "cmd+,")
		case "hide":
			return RoleSpec(title: hostText("Hide %@", name), action: #selector(NSApplication.hide(_:)), target: nil, shortcut: "cmd+h")
		case "hideOthers":
			return RoleSpec(
				title: hostText("Hide Others"),
				action: #selector(NSApplication.hideOtherApplications(_:)),
				target: nil,
				shortcut: "cmd+alt+h"
			)
		case "showAll":
			return RoleSpec(
				title: hostText("Show All"),
				action: #selector(NSApplication.unhideAllApplications(_:)),
				target: nil,
				shortcut: nil
			)
		case "quit":
			return RoleSpec(title: hostText("Quit %@", name), action: #selector(NSApplication.terminate(_:)), target: nil, shortcut: "cmd+q")
		case "undo":
			return RoleSpec(title: hostText("Undo"), action: Selector(("undo:")), target: nil, shortcut: "cmd+z")
		case "redo":
			return RoleSpec(title: hostText("Redo"), action: Selector(("redo:")), target: nil, shortcut: "cmd+shift+z")
		case "cut":
			return RoleSpec(title: hostText("Cut"), action: #selector(NSText.cut(_:)), target: nil, shortcut: "cmd+x")
		case "copy":
			return RoleSpec(title: hostText("Copy"), action: #selector(NSText.copy(_:)), target: nil, shortcut: "cmd+c")
		case "paste":
			return RoleSpec(title: hostText("Paste"), action: #selector(NSText.paste(_:)), target: nil, shortcut: "cmd+v")
		case "selectAll":
			return RoleSpec(title: hostText("Select All"), action: #selector(NSText.selectAll(_:)), target: nil, shortcut: "cmd+a")
		case "minimize":
			return RoleSpec(title: hostText("Minimize"), action: #selector(NSWindow.performMiniaturize(_:)), target: nil, shortcut: "cmd+m")
		case "zoom":
			return RoleSpec(title: hostText("Zoom"), action: #selector(NSWindow.performZoom(_:)), target: nil, shortcut: nil)
		case "close":
			return RoleSpec(title: hostText("Close"), action: #selector(NSWindow.performClose(_:)), target: nil, shortcut: "cmd+w")
		case "toggleFullScreen":
			return RoleSpec(
				title: hostText("Toggle Full Screen"),
				action: #selector(NSWindow.toggleFullScreen(_:)),
				target: nil,
				shortcut: "ctrl+cmd+f"
			)
		case "bringAllToFront":
			return RoleSpec(
				title: hostText("Bring All to Front"),
				action: #selector(NSApplication.arrangeInFront(_:)),
				target: nil,
				shortcut: nil
			)
		case "reload":
			return RoleSpec(title: hostText("Reload"), action: #selector(MenuTarget.reload(_:)), target: target, shortcut: "cmd+r")
		case "back":
			return RoleSpec(title: hostText("Back"), action: #selector(MenuTarget.back(_:)), target: target, shortcut: "cmd+[")
		case "forward":
			return RoleSpec(title: hostText("Forward"), action: #selector(MenuTarget.forward(_:)), target: target, shortcut: "cmd+]")
		case "actualSize":
			return RoleSpec(title: hostText("Actual Size"), action: #selector(MenuTarget.actualSize(_:)), target: target, shortcut: "cmd+0")
		case "zoomIn":
			return RoleSpec(title: hostText("Zoom In"), action: #selector(MenuTarget.zoomIn(_:)), target: target, shortcut: "cmd+=")
		case "zoomOut":
			return RoleSpec(title: hostText("Zoom Out"), action: #selector(MenuTarget.zoomOut(_:)), target: target, shortcut: "cmd+-")
		case "mergeAllWindows", "selectNextTab", "selectPreviousTab", "moveTabToNewWindow", "toggleTabBar", "showAllTabs":
			return tabRole(role)
		case "find", "findNext", "findPrevious":
			let titles = ["find": hostText("Find…"), "findNext": hostText("Find Next"), "findPrevious": hostText("Find Previous")]
			let shortcuts = ["find": "cmd+f", "findNext": "cmd+g", "findPrevious": "cmd+shift+g"]
			return RoleSpec(
				title: titles[role] ?? role,
				action: #selector(NSResponder.performTextFinderAction(_:)),
				target: nil,
				shortcut: shortcuts[role]
			)
		default:
			return nil
		}
	}

	/// The window-tab roles, sent up the responder chain to the key window, which enables
	/// each only when it applies and retitles Show Tab Bar to Hide Tab Bar.
	private static func tabRole(_ role: String) -> RoleSpec? {
		switch role {
		case "mergeAllWindows":
			return RoleSpec(title: hostText("Merge All Windows"), action: #selector(NSWindow.mergeAllWindows(_:)), target: nil, shortcut: nil)
		case "selectNextTab":
			return RoleSpec(title: hostText("Show Next Tab"), action: #selector(NSWindow.selectNextTab(_:)), target: nil, shortcut: "ctrl+tab")
		case "selectPreviousTab":
			return RoleSpec(
				title: hostText("Show Previous Tab"),
				action: #selector(NSWindow.selectPreviousTab(_:)),
				target: nil,
				shortcut: "ctrl+shift+tab"
			)
		case "moveTabToNewWindow":
			return RoleSpec(
				title: hostText("Move Tab to New Window"),
				action: #selector(NSWindow.moveTabToNewWindow(_:)),
				target: nil,
				shortcut: nil
			)
		case "toggleTabBar":
			return RoleSpec(title: hostText("Show Tab Bar"), action: #selector(NSWindow.toggleTabBar(_:)), target: nil, shortcut: nil)
		case "showAllTabs":
			return RoleSpec(
				title: hostText("Show All Tabs"),
				action: #selector(NSWindow.toggleTabOverview(_:)),
				target: nil,
				shortcut: "cmd+shift+\\"
			)
		default:
			return nil
		}
	}

	private static func top(_ menu: NSMenu) -> NSMenuItem {
		let item = NSMenuItem(title: menu.title, action: nil, keyEquivalent: "")
		item.submenu = menu
		return item
	}

	private static func disabledItem(_ title: String) -> NSMenuItem {
		let item = NSMenuItem(title: title, action: nil, keyEquivalent: "")
		item.isEnabled = false
		return item
	}

	/// Sets `shortcut` on `item`; one that does not parse is logged and left off.
	private static func apply(_ shortcut: String?, to item: NSMenuItem) {
		guard let shortcut else { return }
		guard let parsed = KeyShortcut(shortcut) else {
			Log.write("menu: cannot read shortcut \(shortcut)")
			return
		}
		item.keyEquivalent = parsed.key
		item.keyEquivalentModifierMask = parsed.modifiers
	}

	private static func shortcutTrace(_ shortcut: String?) -> String {
		guard let shortcut, let parsed = KeyShortcut(shortcut) else { return "" }
		return " [\(parsed.label)]"
	}

	/// Writes the menu structure to the log in debug mode, where a smoke run can read it.
	private static func trace(_ line: @autoclosure () -> String) {
		guard debugMode else { return }
		Log.write(line())
	}
}
