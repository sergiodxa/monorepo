/**
 * The `menu` module: changes a declared command's items in every menu that shows it
 * (enabled, checked, title, menu bar shortcut), changes the menu bar item, and pops up
 * context menus over a page. A command, context menu or window that does not exist is `not-found`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class MenuModule: NativeModule {
	let name = "menu"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "update":
			guard let commands = args["commands"] as? [String: Any] else {
				return reply(.invalid("commands must map command ids to changes."))
			}
			var changes: [(String, CommandChange)] = []
			for (id, raw) in commands {
				switch CommandChange.read(id, raw) {
				case .success(let change): changes.append((id, change))
				case .failure(let error): return reply(error.reply)
				}
			}
			for (id, change) in changes { change.apply(to: id) }
			reply(.done)
		case "updateStatusItem":
			guard let item = Menus.statusItem else { return reply(missingStatusItem()) }
			for key in ["title", "symbol"] where !(args[key] == nil || args[key] is String || args[key] is NSNull) {
				return reply(.invalid("\(key) must be a string or null."))
			}
			if args["visible"] != nil, args.bool("visible") == nil {
				return reply(.invalid("visible must be a boolean."))
			}
			if let symbol = args.string("symbol"), NSImage(systemSymbolName: symbol, accessibilityDescription: nil) == nil {
				return reply(.invalid("SF Symbols has no symbol named \(symbol)."))
			}
			if args["title"] != nil { item.button?.title = args.string("title") ?? "" }
			if args["symbol"] != nil { Menus.setStatusSymbol(args.string("symbol")) }
			if let visible = args.bool("visible") { item.isVisible = visible }
			reply(.done)
		case "showContext":
			guard let menuName = args.string("name") else { return reply(.invalid("name must be a string.")) }
			guard let items = appConfig?.contextMenus?[menuName] else { return reply(missingContextMenu(menuName)) }
			popUp(items, source: .contextMenu, context: args.string("context"), path: "Context \(menuName)", args, reply)
		case "popup":
			if let menuName = args.string("name") {
				guard let items = appConfig?.contextMenus?[menuName] else { return reply(missingContextMenu(menuName)) }
				popUp(items, source: .popup, context: nil, path: "Popup \(menuName)", args, reply)
			} else {
				guard let raw = args["items"] as? [Any],
					let data = try? JSONSerialization.data(withJSONObject: raw),
					let items = try? JSONDecoder().decode([MenuItemSpec].self, from: data)
				else { return reply(.invalid("popup needs a context menu name or an array of menu items.")) }
				popUp(items, source: .popup, context: nil, path: "Popup", args, reply)
			}
		default:
			reply(.unknown(name, method))
		}
	}

	/// Shows `items` over the window `args` names (else the calling page's, else the active
	/// one) at its `x` and `y`, answering `{ command }` with the chosen id or `null`.
	private func popUp(
		_ items: [MenuItemSpec],
		source: MenuSource,
		context: String?,
		path: String,
		_ args: NativeArgs,
		_ reply: @escaping (NativeReply) -> Void
	) {
		guard let x = args.number("x"), let y = args.number("y") else {
			return reply(.invalid("x and y must be numbers."))
		}
		let page: PageWindow?
		if let id = args.string("window") {
			page = Host.shared.windows.first { $0.id == id }
			guard page != nil else { return reply(.error(code: "not-found", message: "No window has id \(id).")) }
		} else {
			page = Host.shared.caller ?? Host.shared.activeWindow
		}
		guard let page else { return reply(.error(code: "not-found", message: "No window is open.")) }
		let caller = Host.shared.callerView
		let webView = (caller?.owner === page ? caller?.webView : nil) ?? page.webView
		let menu = Menus.transient(items, source: source, context: context, path: path)
		ContextMenu.popUp(menu, x: x, y: y, in: webView) { chosen in
			if source == .popup, let chosen, let href = appConfig?.commands?[chosen]?.href {
				Host.shared.navigate(href)
			}
			reply(.value(["command": chosen.map { $0 as Any } ?? NSNull()]))
		}
	}

	private func missingContextMenu(_ name: String) -> NativeReply {
		.error(code: "not-found", message: "The app declares no context menu \(name).")
	}

	private func missingStatusItem() -> NativeReply {
		.error(code: "not-found", message: "The app declares no menu bar item.")
	}
}

/// One command's changes from `menu.update`, read in full before any is applied so a call
/// changes every command it names or none.
@MainActor
private struct CommandChange {
	struct Failure: Error {
		let reply: NativeReply
	}

	var enabled: Bool?
	var checked: Bool?
	/// `.some(nil)` restores the declared label.
	var label: String??
	/// `.some(nil)` removes the shortcut.
	var shortcut: KeyShortcut??

	static func read(_ id: String, _ raw: Any) -> Result<CommandChange, Failure> {
		guard let declared = appConfig?.commands?[id] else {
			return .failure(Failure(reply: .error(code: "not-found", message: "The app declares no command \(id).")))
		}
		guard let args = raw as? NativeArgs else {
			return .failure(Failure(reply: .invalid("The changes to \(id) must be an object.")))
		}
		var change = CommandChange()
		for key in ["enabled", "checked"] where args[key] != nil && args.bool(key) == nil {
			return .failure(Failure(reply: .invalid("\(key) must be a boolean.")))
		}
		change.enabled = args.bool("enabled")
		change.checked = args.bool("checked")
		if args["label"] is NSNull {
			change.label = .some(declared.label)
		} else if args["label"] != nil {
			guard let label = args.string("label"), !label.isEmpty else {
				return .failure(Failure(reply: .invalid("label must be a non-empty string or null.")))
			}
			change.label = .some(label)
		}
		if args["shortcut"] is NSNull {
			change.shortcut = .some(nil)
		} else if args["shortcut"] != nil {
			guard let text = args.string("shortcut"), let parsed = KeyShortcut(text) else {
				return .failure(Failure(reply: .invalid("The menu bar cannot show the shortcut for \(id).")))
			}
			change.shortcut = .some(parsed)
		}
		return .success(change)
	}

	/// Applies the changes to every item showing `id`; only menu bar items take a shortcut.
	func apply(to id: String) {
		if let enabled {
			if enabled { Menus.disabledCommands.remove(id) } else { Menus.disabledCommands.insert(id) }
		}
		for item in Menus.commandItems[id] ?? [] {
			if let checked { item.state = checked ? .on : .off }
			if let label { item.title = label ?? "" }
			if let shortcut, (item.representedObject as? MenuTarget.Command)?.source == .menu {
				item.keyEquivalent = shortcut?.key ?? ""
				item.keyEquivalentModifierMask = shortcut?.modifiers ?? []
			}
		}
	}
}
