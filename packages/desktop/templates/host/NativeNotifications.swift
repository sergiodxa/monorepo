/**
 * The `notifications` module: asks for permission, posts and schedules notifications
 * through `UNUserNotificationCenter`, and turns a click or a chosen action into a
 * `notification` event, including the click that launched the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import UserNotifications

/// The `userInfo` key holding the string data a notification carries back on a click.
private let notificationDataKey = "sdxcData"

final class NotificationsModule: NativeModule {
	let name = "notifications"

	/// Kept alive for the whole run: the center holds its delegate weakly.
	private static let delegate = NotificationDelegate()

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
		case "permission":
			center.getNotificationSettings { settings in
				reply(.value(Self.permission(settings.authorizationStatus)))
			}
		case "requestPermission":
			var options: UNAuthorizationOptions = [.alert]
			if args.bool("sound") != false { options.insert(.sound) }
			if args.bool("badge") == true { options.insert(.badge) }
			center.requestAuthorization(options: options) { _, error in
				if let error {
					reply(.error(code: "failed", message: error.localizedDescription))
					return
				}
				center.getNotificationSettings { settings in
					reply(.value(Self.permission(settings.authorizationStatus)))
				}
			}
		case "show":
			show(args, center: center, reply)
		case "cancel":
			guard let id = args.string("id") else { return reply(.invalid("cancel needs an id.")) }
			center.removePendingNotificationRequests(withIdentifiers: [id])
			center.removeDeliveredNotifications(withIdentifiers: [id])
			reply(.done)
		case "cancelAll":
			center.removeAllPendingNotificationRequests()
			reply(.done)
		case "delivered":
			center.getDeliveredNotifications { notifications in
				reply(
					.value(
						notifications.map { notification -> [String: Any] in
							[
								"id": notification.request.identifier,
								"title": notification.request.content.title,
							]
						}
					)
				)
			}
		case "removeDelivered":
			if let ids = args.strings("ids") {
				center.removeDeliveredNotifications(withIdentifiers: ids)
			} else {
				center.removeAllDeliveredNotifications()
			}
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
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
		if let subtitle = args.string("subtitle") { content.subtitle = subtitle }
		if let body = args.string("body") { content.body = body }
		if args.bool("sound") != false { content.sound = .default }
		if let thread = args.string("threadId") { content.threadIdentifier = thread }
		if let data = args["data"] as? [String: String] {
			content.userInfo = [notificationDataKey: data]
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
		} else if let delay = args.number("delaySeconds"), delay > 0 {
			trigger = UNTimeIntervalNotificationTrigger(timeInterval: delay, repeats: false)
		}
		let post = {
			let request = UNNotificationRequest(identifier: id, content: content, trigger: trigger)
			center.add(request) { error in
				if let error {
					let denied = (error as? UNError)?.code == .notificationsNotAllowed
					reply(.error(code: denied ? "denied" : "failed", message: error.localizedDescription))
				} else {
					reply(.value(id))
				}
			}
		}
		guard let actions = args.objects("actions"), !actions.isEmpty else { return post() }
		var notificationActions: [UNNotificationAction] = []
		for action in actions {
			guard let actionId = action.string("id"), let actionTitle = action.string("title") else {
				return reply(.invalid("Every action needs an id and a title."))
			}
			let options: UNNotificationActionOptions =
				action.bool("destructive") == true ? [.foreground, .destructive] : [.foreground]
			notificationActions.append(
				UNNotificationAction(identifier: actionId, title: actionTitle, options: options)
			)
		}
		let category = UNNotificationCategory(
			identifier: Self.categoryIdentifier(actions),
			actions: notificationActions,
			intentIdentifiers: []
		)
		content.categoryIdentifier = category.identifier
		center.getNotificationCategories { existing in
			var categories = existing.filter { $0.identifier != category.identifier }
			categories.insert(category)
			center.setNotificationCategories(categories)
			DispatchQueue.main.async { MainActor.assumeIsolated { post() } }
		}
	}

	/// One category per distinct action set, named by a hash that stays the same across
	/// launches, so notifications delivered by an earlier run keep their buttons.
	nonisolated private static func categoryIdentifier(_ actions: [[String: Any]]) -> String {
		let key = actions.map { action in
			"\(action.string("id") ?? "")\u{1F}\(action.string("title") ?? "")\u{1F}\(action.bool("destructive") == true)"
		}.joined(separator: "\u{1E}")
		var hash: UInt64 = 0xcbf2_9ce4_8422_2325
		for byte in key.utf8 {
			hash ^= UInt64(byte)
			hash = hash &* 0x0000_0100_0000_01b3
		}
		return "sdxc-actions-\(String(hash, radix: 16))"
	}

	nonisolated private static func parseDate(_ text: String) -> Date? {
		let formatter = ISO8601DateFormatter()
		formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
		if let date = formatter.date(from: text) { return date }
		formatter.formatOptions = [.withInternetDateTime]
		return formatter.date(from: text)
	}

	nonisolated private static func permission(_ status: UNAuthorizationStatus) -> String {
		switch status {
		case .authorized, .ephemeral: return "granted"
		case .denied: return "denied"
		case .provisional: return "provisional"
		case .notDetermined: return "not-determined"
		@unknown default: return "not-determined"
		}
	}
}

/// Shows notifications while the app is frontmost and reports clicks and actions.
final class NotificationDelegate: NSObject, UNUserNotificationCenterDelegate {
	func userNotificationCenter(
		_ center: UNUserNotificationCenter,
		willPresent notification: UNNotification,
		withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
	) {
		completionHandler([.banner, .sound, .list])
	}

	/// A click answers `action: null`; a chosen action answers its id.
	func userNotificationCenter(
		_ center: UNUserNotificationCenter,
		didReceive response: UNNotificationResponse,
		withCompletionHandler completionHandler: @escaping () -> Void
	) {
		let id = response.notification.request.identifier
		let actionId = response.actionIdentifier
		let data = response.notification.request.content.userInfo[notificationDataKey] as? [String: String] ?? [:]
		completionHandler()
		guard actionId != UNNotificationDismissActionIdentifier else { return }
		let action: Any = actionId == UNNotificationDefaultActionIdentifier ? NSNull() : actionId
		DispatchQueue.main.async {
			MainActor.assumeIsolated {
				NSApp.activate()
				Host.shared.emit("notification", ["id": id, "action": action, "data": data])
			}
		}
	}
}
