/**
 * The `windows` module: opens more windows on app paths and lists, focuses, closes,
 * titles and sizes them by the stable id each window gets when it opens. A window
 * id that is no longer open answers `not-found`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class WindowsModule: NativeModule {
	let name = "windows"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "open":
			reply(open(args))
		case "list":
			reply(.value(Host.shared.windows.map(describe)))
		case "current":
			reply(.value((Host.shared.caller ?? Host.shared.activeWindow).map { NSNumber(value: $0.id) }))
		case "focus", "close", "setTitle", "setSize", "toggleFullScreen":
			guard let id = args.int("id") else { return reply(.invalid("\(method) needs a window id.")) }
			guard let page = Host.shared.windows.first(where: { $0.id == id }) else {
				return reply(.error(code: "not-found", message: "No window has id \(id)."))
			}
			reply(apply(method, to: page, args))
		default:
			reply(.unknown(name, method))
		}
	}

	/// Opens a window on `path`, sized and titled when asked, and answers its id.
	private func open(_ args: NativeArgs) -> NativeReply {
		guard let path = args.string("path"), path.hasPrefix("/") else {
			return .invalid("open needs a path starting with /.")
		}
		let page = Host.shared.openWindow(path: path)
		if let width = args.number("width"), let height = args.number("height") {
			page.setContentSize(width: width, height: height)
		}
		if let title = args.string("title") { page.fixedTitle = title }
		NSApp.activate()
		return .value(NSNumber(value: page.id))
	}

	private func apply(_ method: String, to page: PageWindow, _ args: NativeArgs) -> NativeReply {
		switch method {
		case "focus":
			if page.window.isMiniaturized { page.window.deminiaturize(nil) }
			page.window.makeKeyAndOrderFront(nil)
			NSApp.activate()
		case "close":
			page.window.close()
		case "setTitle":
			page.fixedTitle = args.string("title")
		case "setSize":
			guard let width = args.number("width"), let height = args.number("height"), width > 0, height > 0
			else { return .invalid("setSize needs a positive width and height.") }
			page.setContentSize(width: width, height: height)
		default:
			page.window.toggleFullScreen(nil)
		}
		return .done
	}

	private func describe(_ page: PageWindow) -> [String: Any] {
		[
			"id": page.id,
			"title": page.window.title,
			"path": page.currentPath,
			"focused": page.window.isKeyWindow,
			"main": page.main,
		]
	}
}
