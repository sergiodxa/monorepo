/**
 * The `notifications` module: registers the app's kinds of notification as categories,
 * posts, updates, lists and withdraws notifications through `UNUserNotificationCenter`,
 * and turns a click, a chosen action or a dismissal into a `notification` event.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import UserNotifications

/// The `userInfo` key holding the JSON a notification carries back on a click.
private let notificationDataKey = "sdxcData"

/// The `userInfo` key listing the actions that run without bringing the app forward.
private let backgroundActionsKey = "sdxcBackground"

final class NotificationsModule: NativeModule {
	let name = "notifications"

	/// Kept alive for the whole run: the center holds its delegate weakly.
	private static let delegate = NotificationDelegate()

	/// The background action ids of every registered kind, copied onto each notification
	/// so a click in a later run still knows whether to bring the app forward.
	private static var backgroundActions: [String: [String]] = [:]

	/// Becomes the center's delegate. Runs at launch, before macOS delivers the click
	/// that opened the app, so that click reaches the server bundle once it is ready.
	static func install() {
		UNUserNotificationCenter.current().delegate = delegate
	}

	init() {
		Self.install()
	}

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let center = UNUserNotificationCenter.current()
		switch method {
		case "register":
			register(args, center: center, reply)
		case "show":
			show(args, center: center, reply)
		case "update":
			update(args, center: center, reply)
		case "dismiss":
			if let ids = args.strings("ids") {
				center.removePendingNotificationRequests(withIdentifiers: ids)
				center.removeDeliveredNotifications(withIdentifiers: ids)
			} else {
				center.removeAllPendingNotificationRequests()
				center.removeAllDeliveredNotifications()
			}
			reply(.done)
		case "list":
			center.getPendingNotificationRequests { requests in
				center.getDeliveredNotifications { notifications in
					let scheduled = requests.map { Self.entry($0, delivered: false) }
					let shown = notifications.map { Self.entry($0.request, delivered: true) }
					reply(.value(scheduled + shown))
				}
			}
		default:
			reply(.unknown(name, method))
		}
	}

	/// Replaces the app's categories with one per kind, so buttons match the current
	/// catalog and a kind dropped from it leaves nothing behind.
	private func register(
		_ args: NativeArgs,
		center: UNUserNotificationCenter,
		_ reply: @escaping (NativeReply) -> Void
	) {
		var categories = Set<UNNotificationCategory>()
		var background: [String: [String]] = [:]
		for kind in args.objects("kinds") ?? [] {
			guard let kindName = kind.string("name"), !kindName.isEmpty else {
				return reply(.invalid("Every kind needs a name."))
			}
			var actions: [UNNotificationAction] = []
			for action in kind.objects("actions") ?? [] {
				guard let actionId = action.string("id"), let title = action.string("title") else {
					return reply(.invalid("Every action of \(kindName) needs an id and a title."))
				}
				actions.append(Self.action(action, id: actionId, title: title))
			}
			background[kindName] = (kind.objects("actions") ?? [])
				.filter { $0.bool("background") == true }
				.compactMap { $0.string("id") }
			categories.insert(
				UNNotificationCategory(
					identifier: kindName,
					actions: actions,
					intentIdentifiers: [],
					options: kind.bool("dismiss") == true ? [.customDismissAction] : []
				)
			)
		}
		Self.backgroundActions = background
		center.setNotificationCategories(categories)
		reply(.done)
	}

	private func show(
		_ args: NativeArgs,
		center: UNUserNotificationCenter,
		_ reply: @escaping (NativeReply) -> Void
	) {
		guard let title = args.string("title"), !title.isEmpty else {
			return reply(.invalid("show needs a title."))
		}
		let id = args.string("id") ?? UUID().uuidString
		let content = UNMutableNotificationContent()
		content.title = title
		content.sound = .default
		Self.apply(args, to: content)
		if let kind = args.string("kind") {
			content.categoryIdentifier = kind
			if let background = Self.backgroundActions[kind], !background.isEmpty {
				content.userInfo[backgroundActionsKey] = background
			}
		}
		var trigger: UNNotificationTrigger?
		if let at = args.string("at") {
			guard let date = Self.parseDate(at) else {
				return reply(.invalid("show's at must be an ISO 8601 date."))
			}
			if date > Date() {
				let components = Calendar.current.dateComponents(
					[.year, .month, .day, .hour, .minute, .second],
					from: date
				)
				trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)
			}
		}
		Self.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger), center: center, reply)
	}

	/// Changes the fields `args` names on a scheduled or shown notification and posts it
	/// again under its id: a scheduled one keeps its moment, a shown one shows again now.
	private func update(
		_ args: NativeArgs,
		center: UNUserNotificationCenter,
		_ reply: @escaping (NativeReply) -> Void
	) {
		guard let id = args.string("id") else { return reply(.invalid("update needs an id.")) }
		if let title = args.string("title"), title.isEmpty {
			return reply(.invalid("update's title cannot be empty."))
		}
		center.getPendingNotificationRequests { requests in
			center.getDeliveredNotifications { notifications in
				let scheduled = requests.first { $0.identifier == id }
				guard
					let found = scheduled ?? notifications.first(where: { $0.request.identifier == id })?.request,
					let content = found.content.mutableCopy() as? UNMutableNotificationContent
				else {
					return reply(.error(code: "not-found", message: "No notification has the id \(id)."))
				}
				Self.apply(args, to: content)
				let request = UNNotificationRequest(
					identifier: id,
					content: content,
					trigger: scheduled?.trigger
				)
				Self.add(request, center: center, reply)
			}
		}
	}

	/// Sets the optional fields `args` carries; a field it leaves out keeps its value.
	nonisolated private static func apply(_ args: NativeArgs, to content: UNMutableNotificationContent) {
		if let title = args.string("title") { content.title = title }
		if let subtitle = args.string("subtitle") { content.subtitle = subtitle }
		if let body = args.string("body") { content.body = body }
		if let silent = args.bool("silent") { content.sound = silent ? nil : .default }
		if let group = args.string("group") { content.threadIdentifier = group }
		if let data = args.string("data") { content.userInfo[notificationDataKey] = data }
	}

	/// Posts `request` and answers its id, or `denied` when the user turned notifications off.
	nonisolated private static func add(
		_ request: UNNotificationRequest,
		center: UNUserNotificationCenter,
		_ reply: @escaping (NativeReply) -> Void
	) {
		let id = request.identifier
		center.add(request) { error in
			if let error {
				let denied = (error as? UNError)?.code == .notificationsNotAllowed
				reply(.error(code: denied ? "denied" : "failed", message: error.localizedDescription))
			} else {
				reply(.value(id))
			}
		}
	}

	/// A button, or a text field when the action has `reply`. A `background` action runs
	/// without bringing the app forward, as a reply usually should.
	nonisolated private static func action(_ action: [String: Any], id: String, title: String) -> UNNotificationAction {
		var options: UNNotificationActionOptions = action.bool("background") == true ? [] : [.foreground]
		if action.bool("destructive") == true { options.insert(.destructive) }
		guard let field = action.object("reply") else {
			return UNNotificationAction(identifier: id, title: title, options: options)
		}
		return UNTextInputNotificationAction(
			identifier: id,
			title: title,
			options: options,
			textInputButtonTitle: field.string("button") ?? title,
			textInputPlaceholder: field.string("placeholder") ?? ""
		)
	}

	/// A request as `list()` answers it; `at` is when a scheduled one fires, if known.
	nonisolated private static func entry(_ request: UNNotificationRequest, delivered: Bool) -> [String: Any] {
		let content = request.content
		var entry: [String: Any] = [
			"id": request.identifier,
			"kind": content.categoryIdentifier.isEmpty ? NSNull() : content.categoryIdentifier,
			"title": content.title,
			"subtitle": content.subtitle,
			"body": content.body,
			"data": content.userInfo[notificationDataKey] as? String ?? NSNull(),
			"delivered": delivered,
		]
		let next: Date? = switch request.trigger {
		case let trigger as UNCalendarNotificationTrigger: trigger.nextTriggerDate()
		case let trigger as UNTimeIntervalNotificationTrigger: trigger.nextTriggerDate()
		default: nil
		}
		if let next, !delivered { entry["at"] = ISO8601DateFormatter().string(from: next) }
		return entry
	}

	nonisolated private static func parseDate(_ text: String) -> Date? {
		let formatter = ISO8601DateFormatter()
		formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
		if let date = formatter.date(from: text) { return date }
		formatter.formatOptions = [.withInternetDateTime]
		return formatter.date(from: text)
	}
}

/// Shows notifications while the app is frontmost and reports clicks, actions and dismissals.
final class NotificationDelegate: NSObject, UNUserNotificationCenterDelegate {
	func userNotificationCenter(
		_ center: UNUserNotificationCenter,
		willPresent notification: UNNotification,
		withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
	) {
		completionHandler([.banner, .sound, .list])
	}

	/// Emits `{ id, kind, type, action, data, reply? }`: `type` is `click`, `action` or
	/// `dismiss`, and `data` the JSON string the notification was posted with.
	func userNotificationCenter(
		_ center: UNUserNotificationCenter,
		didReceive response: UNNotificationResponse,
		withCompletionHandler completionHandler: @escaping () -> Void
	) {
		let content = response.notification.request.content
		let id = response.notification.request.identifier
		let actionId = response.actionIdentifier
		let kind: Any = content.categoryIdentifier.isEmpty ? NSNull() : content.categoryIdentifier
		let data: Any = content.userInfo[notificationDataKey] as? String ?? NSNull()
		let background = content.userInfo[backgroundActionsKey] as? [String] ?? []
		let reply = (response as? UNTextInputNotificationResponse)?.userText
		completionHandler()
		let type = switch actionId {
		case UNNotificationDefaultActionIdentifier: "click"
		case UNNotificationDismissActionIdentifier: "dismiss"
		default: "action"
		}
		let action: Any = type == "action" ? actionId : NSNull()
		let activates = type != "dismiss" && !background.contains(actionId)
		DispatchQueue.main.async {
			MainActor.assumeIsolated {
				if activates { NSApp.activate() }
				var detail: [String: Any] = ["id": id, "kind": kind, "type": type, "action": action, "data": data]
				if let reply { detail["reply"] = reply }
				Host.shared.emit("notification", detail)
			}
		}
	}
}
