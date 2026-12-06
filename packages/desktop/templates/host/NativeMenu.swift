/**
 * The `menu` module: enables, checks and retitles a declared command's items in every
 * menu that shows it, and changes the menu bar item's title, symbol and visibility.
 * A command the config does not declare, or a missing menu bar item, is `not-found`.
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
		default:
			reply(.unknown(name, method))
		}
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
