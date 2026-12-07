/**
 * The `navigation` module: selects, visits and badges a window's tabs, goes back and forward,
 * and opens sheets whose `dismiss(value)` answers their opener. A call acts on the view that
 * made it (or whose request the server handled), else on the named or key window's selected view.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class NavigationModule: NativeModule {
	let name = "navigation"

	private static let noTabs = NativeReply.error(
		code: "unavailable",
		message: "The config declares no window.navigation tabs."
	)

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let host = Host.shared
		let named = args.string("window")
		guard let page = named.map({ id in host.windows.first { $0.id == id } }) ?? host.caller ?? host.activeWindow else {
			return reply(.error(code: "not-found", message: named.map { "No open window has id \($0)." } ?? "No window is open."))
		}
		let caller = host.callerView.flatMap { $0.owner === page ? $0 : nil }
		let view = caller ?? page.selectedView
		switch method {
		case "tab":
			guard let shell = page.shell else { return reply(Self.noTabs) }
			let slot = view.tabKey == nil ? shell.slots[shell.selectedIndex] : shell.slot(of: view)
			reply(.value(slot.map(shell.info)))
		case "tabs":
			guard let shell = page.shell else { return reply(Self.noTabs) }
			reply(.value(shell.slots.map(shell.info)))
		case "select":
			guard let shell = page.shell else { return reply(Self.noTabs) }
			guard let key = args.string("tab") else { return reply(.invalid("select needs a tab.")) }
			reply(shell.select(key: key) ? .done : Self.unknownTab(key))
		case "visit":
			reply(visit(args, page: page, view: view))
		case "back", "forward":
			let back = method == "back"
			let can = back ? view.webView.canGoBack : view.webView.canGoForward
			if can { _ = back ? view.webView.goBack() : view.webView.goForward() }
			reply(.value(can))
		case "sheet":
			sheet(args, page: page, opener: view, reply)
		case "dismiss":
			guard let caller, caller.isSheet else {
				return reply(.error(code: "not-found", message: "dismiss runs from a sheet's page or its requests."))
			}
			let value = args["value"].flatMap { $0 is NSNull ? nil : $0 }
			page.closeSheet(of: caller, with: .value(value))
			reply(.done)
		case "setBadge":
			guard let spec = NavigationRules.shared?.spec else { return reply(Self.noTabs) }
			guard let key = args.string("tab") else { return reply(.invalid("setBadge needs a tab.")) }
			guard spec.tabs.contains(where: { $0.key == key }) else { return reply(Self.unknownTab(key)) }
			NavigationShell.setBadge(key, args.string("value"))
			reply(.done)
		case "open":
			reply(open(args, page: page, view: caller))
		default:
			reply(.unknown(name, method))
		}
	}

	private static func unknownTab(_ key: String) -> NativeReply {
		.error(code: "not-found", message: "No tab is named \(key).")
	}

	/// Opens `path` where `tab`, `open` or the rules send it, from `view`.
	private func visit(_ args: NativeArgs, page: PageWindow, view: PageView) -> NativeReply {
		guard let path = args.string("path"), path.hasPrefix("/") else {
			return .invalid("visit needs a path starting with /.")
		}
		let replace = args.bool("replace") == true
		if let key = args.string("tab") {
			guard let shell = page.shell else { return Self.noTabs }
			return shell.open(key, path: path, replace: replace) ? .done : Self.unknownTab(key)
		}
		var target = NavigationRules.shared?.target(for: path) ?? .push
		if let open = args.string("open") {
			let size = NavigationRules.shared?.sheetSize(for: path)
			guard let named = NavigationTarget(open, width: size?.width, height: size?.height) else {
				return .invalid("\(open) is not a navigation target.")
			}
			target = named
		}
		if replace, target == .push { target = .replace }
		page.route(path, to: target, from: view)
		return .done
	}

	/// Opens `path` in a sheet on `opener` and answers with what the sheet dismisses with.
	private func sheet(_ args: NativeArgs, page: PageWindow, opener: PageView, _ reply: @escaping (NativeReply) -> Void) {
		guard let path = args.string("path"), path.hasPrefix("/") else {
			return reply(.invalid("sheet needs a path starting with /."))
		}
		let ruled = NavigationRules.shared?.sheetSize(for: path)
		let width = args.number("width") ?? ruled?.width
		let height = args.number("height") ?? ruled?.height
		if let refused = page.openSheet(path, width: width, height: height, opener: opener, reply: reply) {
			return reply(refused)
		}
		guard let session = page.sheet(openedBy: opener) else { return }
		NativeCancellation.track(args) { [weak page, weak session] in
			guard let page, let session else { return }
			page.closeSheet(of: session.view, with: .aborted("The sheet's signal aborted."))
		}
	}

	/// A click or form the page's rules script sent to the host: `path` opens as `open` from the
	/// view that sent it, carrying the form's method and body when it was a submission.
	private func open(_ args: NativeArgs, page: PageWindow, view: PageView?) -> NativeReply {
		guard let view else { return .error(code: "not-found", message: "open runs from a page view.") }
		guard let path = args.string("path"), path.hasPrefix("/"), let name = args.string("open") else {
			return .invalid("open needs a path starting with / and a target.")
		}
		let size = NavigationRules.shared?.sheetSize(for: path)
		guard let target = NavigationTarget(name, width: size?.width, height: size?.height) else {
			return .invalid("\(name) is not a navigation target.")
		}
		let form = args.string("method").map { FormSubmission(method: $0, body: args.string("body") ?? "") }
		page.route(path, to: target, from: view, form: form)
		return .done
	}
}
