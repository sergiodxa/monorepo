/**
 * The `calendar` module: lists and adds calendar events and reminders through EventKit,
 * with dates as ISO 8601 strings. Each kind asks for full access on first use when the
 * app declared `permissions.calendars` or `permissions.reminders`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_CALENDARS
import AppKit
import EventKit

final class CalendarModule: NativeModule {
	let name = "calendar"

	/// One store for the whole run, as EventKit recommends; it caches calendars and access.
	nonisolated(unsafe) static let store = EKEventStore()

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let entity: EKEntityType =
			method == "reminders" || method == "addReminder" || args.string("type") == "reminders"
			? .reminder : .event
		let kind = entity == .event ? "calendars" : "reminders"
		guard Privacy.declared(kind) else { return reply(Privacy.undeclared(kind)) }
		Self.withAccess(entity, reply) {
			switch method {
			case "calendars": reply(.value(Self.store.calendars(for: entity).map(Self.json)))
			case "events": reply(Self.events(args))
			case "addEvent": reply(Self.addEvent(args))
			case "reminders": Self.reminders(args, reply)
			case "addReminder": reply(Self.addReminder(args))
			default: reply(.unknown("calendar", method))
			}
		}
	}

	/// Runs `action` once the app has full access to `entity`, asking first when undecided.
	private static func withAccess(
		_ entity: EKEntityType,
		_ reply: @escaping (NativeReply) -> Void,
		_ action: @escaping () -> Void
	) {
		let denied = NativeReply.error(
			code: "denied",
			message: "The app may not read \(entity == .event ? "calendars" : "reminders")."
		)
		let status = EKEventStore.authorizationStatus(for: entity)
		if status == .fullAccess { return action() }
		guard status == .notDetermined else { return reply(denied) }
		let answer: EKEventStoreRequestAccessCompletionHandler = { granted, _ in
			DispatchQueue.main.async { granted ? action() : reply(denied) }
		}
		if entity == .event {
			store.requestFullAccessToEvents(completion: answer)
		} else {
			store.requestFullAccessToReminders(completion: answer)
		}
	}

	/// Events overlapping `from`…`to`, in the given calendars or all, earliest first.
	private static func events(_ args: NativeArgs) -> NativeReply {
		guard let from = args.string("from").flatMap(parseDate),
			let to = args.string("to").flatMap(parseDate), to > from
		else { return .invalid("events needs from and to dates, to after from.") }
		let predicate = store.predicateForEvents(withStart: from, end: to, calendars: calendars(args, .event))
		let events = store.events(matching: predicate).sorted { $0.startDate < $1.startDate }
		return .value(events.map(json))
	}

	private static func addEvent(_ args: NativeArgs) -> NativeReply {
		guard let title = args.string("title"),
			let start = args.string("start").flatMap(parseDate),
			let end = args.string("end").flatMap(parseDate), end >= start
		else { return .invalid("addEvent needs a title, a start and an end no earlier than it.") }
		let event = EKEvent(eventStore: store)
		event.title = title
		event.startDate = start
		event.endDate = end
		event.isAllDay = args.bool("allDay") ?? false
		event.location = args.string("location")
		event.notes = args.string("notes")
		event.url = args.string("url").flatMap(URL.init(string:))
		guard let calendar = calendars(args, .event)?.first ?? store.defaultCalendarForNewEvents else {
			return .error(code: "not-found", message: "There is no calendar to add the event to.")
		}
		event.calendar = calendar
		do {
			try store.save(event, span: .thisEvent, commit: true)
			return .value(json(event))
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}

	/// Incomplete reminders, or completed ones with `completed: true`, in the given lists or all.
	private static func reminders(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let lists = calendars(args, .reminder)
		let predicate =
			args.bool("completed") == true
			? store.predicateForCompletedReminders(withCompletionDateStarting: nil, ending: nil, calendars: lists)
			: store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: lists)
		store.fetchReminders(matching: predicate) { reminders in
			let found = (reminders ?? []).map(json)
			DispatchQueue.main.async { reply(.value(found)) }
		}
	}

	private static func addReminder(_ args: NativeArgs) -> NativeReply {
		guard let title = args.string("title") else { return .invalid("addReminder needs a title.") }
		let reminder = EKReminder(eventStore: store)
		reminder.title = title
		reminder.notes = args.string("notes")
		reminder.priority = min(9, max(0, args.int("priority") ?? 0))
		if let due = args.string("due") {
			guard let date = parseDate(due) else { return .invalid("addReminder's due is no ISO date.") }
			reminder.dueDateComponents = Calendar.current.dateComponents(
				[.year, .month, .day, .hour, .minute],
				from: date
			)
		}
		guard let list = calendars(args, .reminder)?.first ?? store.defaultCalendarForNewReminders() else {
			return .error(code: "not-found", message: "There is no reminders list to add to.")
		}
		reminder.calendar = list
		do {
			try store.save(reminder, commit: true)
			return .value(json(reminder))
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}

	/// The calendars `args.calendars` names by id, or `nil` for all of them.
	private static func calendars(_ args: NativeArgs, _ entity: EKEntityType) -> [EKCalendar]? {
		guard let ids = args.strings("calendars"), !ids.isEmpty else { return nil }
		return store.calendars(for: entity).filter { ids.contains($0.calendarIdentifier) }
	}

	nonisolated static func json(_ calendar: EKCalendar) -> [String: Any] {
		[
			"id": calendar.calendarIdentifier,
			"title": calendar.title,
			"type": calendar.allowedEntityTypes.contains(.reminder) ? "reminders" : "events",
			"color": hex(calendar.color),
			"writable": calendar.allowsContentModifications,
		]
	}

	nonisolated static func json(_ event: EKEvent) -> [String: Any] {
		[
			"id": event.eventIdentifier ?? event.calendarItemIdentifier,
			"title": event.title ?? "",
			"start": formatDate(event.startDate),
			"end": formatDate(event.endDate),
			"allDay": event.isAllDay,
			"location": event.location ?? NSNull(),
			"notes": event.notes ?? NSNull(),
			"url": event.url?.absoluteString ?? NSNull(),
			"calendar": event.calendar?.calendarIdentifier ?? NSNull(),
		]
	}

	nonisolated static func json(_ reminder: EKReminder) -> [String: Any] {
		let due = reminder.dueDateComponents.flatMap { Calendar.current.date(from: $0) }
		return [
			"id": reminder.calendarItemIdentifier,
			"title": reminder.title ?? "",
			"notes": reminder.notes ?? NSNull(),
			"due": due.map { formatDate($0) as Any } ?? NSNull(),
			"completed": reminder.isCompleted,
			"priority": reminder.priority,
			"list": reminder.calendar?.calendarIdentifier ?? NSNull(),
		]
	}

	/// `#rrggbb` in sRGB.
	nonisolated private static func hex(_ color: NSColor?) -> String {
		guard let rgb = color?.usingColorSpace(.sRGB) else { return "#000000" }
		let channels = [rgb.redComponent, rgb.greenComponent, rgb.blueComponent]
		return "#" + channels.map { String(format: "%02x", Int(($0 * 255).rounded())) }.joined()
	}

	/// An ISO 8601 date with or without fractional seconds, or a plain `YYYY-MM-DD` day
	/// read in the user's time zone.
	nonisolated static func parseDate(_ text: String) -> Date? {
		let formatter = ISO8601DateFormatter()
		formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
		if let date = formatter.date(from: text) { return date }
		formatter.formatOptions = [.withInternetDateTime]
		if let date = formatter.date(from: text) { return date }
		formatter.formatOptions = [.withFullDate]
		formatter.timeZone = .current
		return formatter.date(from: text)
	}

	nonisolated static func formatDate(_ date: Date) -> String {
		let formatter = ISO8601DateFormatter()
		formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
		return formatter.string(from: date)
	}
}
#else
/// Answers `undeclared` for every call, since the config declares no `permissions.calendars`
/// and the app links no framework for it.
final class CalendarModule: NativeModule {
	let name = "calendar"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		reply(Privacy.undeclared("calendars"))
	}
}
#endif
