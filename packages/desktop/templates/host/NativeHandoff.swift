/**
 * The `handoff` module and continuing activities: a window advertises what it shows as
 * an `NSUserActivity`, so Handoff and search can bring it back, and an activity or a
 * Spotlight item the app is asked to continue emits `continue` and opens its path.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import CoreSpotlight

final class HandoffModule: NativeModule {
	let name = "handoff"
	/// The token of each window's current activity, so a signal that outlived its `set`
	/// clears nothing a later `set` made.
	private var tokens: [String: Int] = [:]
	private var lastToken = 0

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard method == "set" || method == "clear" else { return reply(.unknown(name, method)) }
		guard let page = target(args) else {
			let message = args.string("window").map { "No window has id \($0)." }
			return reply(.error(code: "not-found", message: message ?? "\(method) needs a window outside a page."))
		}
		if method == "set" { return reply(set(on: page, args)) }
		if let token = args.int("token"), tokens[page.id] != token { return reply(.done) }
		if let type = args.string("type"), page.window.userActivity?.activityType != type { return reply(.done) }
		page.window.userActivity?.invalidate()
		page.window.userActivity = nil
		tokens[page.id] = nil
		reply(.done)
	}

	/// The window `args` names, or else the page that made the call or whose request the
	/// server is handling.
	private func target(_ args: NativeArgs) -> PageWindow? {
		guard let id = args.string("window") else { return Host.shared.caller }
		return Host.shared.windows.first(where: { $0.id == id })
	}

	/// Replaces the window's activity with one built from `args`, made current right away
	/// when the window is key and again each time it becomes key. Only the config's
	/// `activities` are accepted, since Handoff continues no type `Info.plist` omits.
	private func set(on page: PageWindow, _ args: NativeArgs) -> NativeReply {
		guard let type = args.string("type"), !type.isEmpty else { return .invalid("set needs a type.") }
		guard appConfig?.activities?.contains(type) == true else {
			return .error(code: "undeclared", message: "\(type) is not in the config's activities.")
		}
		guard let title = args.string("title"), !title.isEmpty else { return .invalid("set needs a title.") }
		guard let path = args.string("path"), path.hasPrefix("/") else {
			return .invalid("set needs a path starting with /.")
		}
		let activity = NSUserActivity(activityType: type)
		activity.title = title
		activity.userInfo = ["path": path]
		activity.requiredUserInfoKeys = ["path"]
		activity.targetContentIdentifier = path
		activity.keywords = Set(args.strings("keywords") ?? [])
		activity.isEligibleForHandoff = args.bool("devices") ?? true
		activity.isEligibleForSearch = args.bool("search") ?? false
		if let link = args.string("url") {
			guard let url = URL(string: link), ["http", "https"].contains(url.scheme?.lowercased() ?? "") else {
				return .invalid("set needs an http or https url.")
			}
			activity.webpageURL = url
		}
		page.window.userActivity?.invalidate()
		page.window.userActivity = activity
		if page.window.isKeyWindow { activity.becomeCurrent() }
		lastToken += 1
		tokens[page.id] = lastToken
		return .value(["window": page.id, "token": lastToken])
	}
}

/// Continues what Handoff, a search result or a Spotlight item hands the app.
@MainActor
enum Continuation {
	/// Whether the app continues `type`: a Spotlight item, or one of the config's activities.
	static func accepts(_ type: String) -> Bool {
		type == CSSearchableItemActionType || appConfig?.activities?.contains(type) == true
	}

	/// Emits `continue` and opens the activity's path in the active window. A Spotlight
	/// item's path and domain are the ones `spotlight` stored for its id.
	static func handle(_ activity: NSUserActivity) -> Bool {
		guard accepts(activity.activityType) else { return false }
		var detail: [String: Any] = ["type": activity.activityType]
		var path: String?
		if activity.activityType == CSSearchableItemActionType {
			guard let id = activity.userInfo?[CSSearchableItemActivityIdentifier] as? String else { return false }
			path = SpotlightModule.path(for: id)
			detail["source"] = "spotlight"
			detail["id"] = id
			detail["domain"] = SpotlightModule.domain(for: id) ?? NSNull()
		} else {
			path = (activity.userInfo?["path"] as? String).flatMap { SpotlightModule.isAppPath($0) ? $0 : nil }
			detail["source"] = "activity"
			detail["title"] = activity.title ?? NSNull()
			detail["url"] = activity.webpageURL?.absoluteString ?? NSNull()
		}
		detail["path"] = path ?? NSNull()
		Host.shared.emit("continue", detail)
		if let path { Host.shared.navigate(path) }
		return true
	}
}
