/**
 * The `menu` module: enables, checks and retitles a declared command's items in every
 * menu that shows it, changes the menu bar item, and pops up context menus over a page.
 * A command, context menu or window that does not exist is `not-found`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class MenuModule: NativeModule {
	let name = "menu"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "setCommandEnabled":
			guard let enabled = args.bool("enabled") else { return reply(.invalid("enabled must be a boolean.")) }
			reply(withCommand(args) { id, _ in
				if enabled { Menus.disabledCommands.remove(id) } else { Menus.disabledCommands.insert(id) }
			})
		case "setCommandChecked":
			guard let checked = args.bool("checked") else { return reply(.invalid("checked must be a boolean.")) }
			reply(withCommand(args) { _, items in
				items.forEach { $0.state = checked ? .on : .off }
			})
		case "setCommandLabel":
			guard let label = args.string("label"), !label.isEmpty else {
				return reply(.invalid("label must be a non-empty string."))
			}
			reply(withCommand(args) { _, items in
				items.forEach { $0.title = label }
			})
		case "setStatusTitle":
			guard let button = Menus.statusItem?.button else { return reply(missingStatusItem()) }
			guard args["title"] is String || args["title"] is NSNull || args["title"] == nil else {
				return reply(.invalid("title must be a string or null."))
			}
			button.title = args.string("title") ?? ""
			reply(.done)
		case "setStatusSymbol":
			guard Menus.statusItem != nil else { return reply(missingStatusItem()) }
			guard args["symbol"] is String || args["symbol"] is NSNull || args["symbol"] == nil else {
				return reply(.invalid("symbol must be a string or null."))
			}
			let symbol = args.string("symbol")
			guard Menus.setStatusSymbol(symbol) else {
				return reply(.invalid("SF Symbols has no symbol named \(symbol ?? "")."))
			}
			reply(.done)
		case "setStatusVisible":
			guard let item = Menus.statusItem else { return reply(missingStatusItem()) }
			guard let visible = args.bool("visible") else { return reply(.invalid("visible must be a boolean.")) }
			item.isVisible = visible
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
			reply(.value(["command": chosen.map { $0 as Any } ?? NSNull()]))
		}
	}

	private func missingContextMenu(_ name: String) -> NativeReply {
		.error(code: "not-found", message: "The app declares no context menu \(name).")
	}

	/// Runs `change` on the items of the command `args` names, after checking the
	/// config declares it. A declared command shown in no menu still answers done.
	private func withCommand(_ args: NativeArgs, _ change: (String, [NSMenuItem]) -> Void) -> NativeReply {
		guard let id = args.string("command") else { return .invalid("command must be a string.") }
		guard appConfig?.commands?[id] != nil else {
			return .error(code: "not-found", message: "The app declares no command \(id).")
		}
		change(id, Menus.commandItems[id] ?? [])
		return .done
	}

	private func missingStatusItem() -> NativeReply {
		.error(code: "not-found", message: "The app declares no menu bar item.")
	}
}
