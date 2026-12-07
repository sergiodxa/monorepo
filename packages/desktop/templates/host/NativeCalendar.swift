/**
 * The `calendar` module: lists calendars and reminders lists, and reads, adds, changes and
 * removes the items of one through EventKit, with dates as ISO 8601 strings. Each kind asks
 * for access on first use when the app declared `permissions.calendars` or `.reminders`.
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

	/// A call's failure, thrown by the steps that resolve a calendar or an item.
	private struct Refusal: Error {
		let code: String
		let message: String
	}

	/// The Reminders app's priorities by name; EventKit stores 1 for high and 9 for low.
	private static let priorities: [String: Int] = ["high": 1, "medium": 5, "low": 9, "none": 0]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		if method == "list" { return Self.list(args, reply) }
		let entity: EKEntityType
		switch method {
		case "listEvents", "addEvent", "updateEvent", "removeEvent": entity = .event
		case "listReminders", "addReminder", "updateReminder", "removeReminder": entity = .reminder
		default: return reply(.unknown("calendar", method))
		}
		let kind = Self.kind(entity)
		guard Privacy.declared(kind) else { return reply(Privacy.undeclared(kind)) }
		let adding = method == "addEvent" || method == "addReminder"
		Self.withAccess(entity, writing: adding, reply) {
			if method == "listReminders" { return Self.listReminders(args, reply) }
			reply(Self.answer {
				switch method {
				case "listEvents": try Self.listEvents(args)
				case "addEvent": try Self.saveEvent(args, adding: true)
				case "updateEvent": try Self.saveEvent(args, adding: false)
				case "removeEvent": try Self.removeEvent(args)
				case "addReminder": try Self.saveReminder(args, adding: true)
				case "updateReminder": try Self.saveReminder(args, adding: false)
				default: try Self.removeReminder(args)
				}
			})
		}
	}

	/// Runs `work`, answering its value or the refusal it threw.
	private static func answer(_ work: () throws -> Any?) -> NativeReply {
		do {
			return .value(try work())
		} catch let refusal as Refusal {
			return .error(code: refusal.code, message: refusal.message)
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}

	private static func kind(_ entity: EKEntityType) -> String {
		entity == .event ? "calendars" : "reminders"
	}

	/// Runs `action` once the app may use `entity`: full access, or write-only access when
	/// `writing`. An undecided or write-only status asks the user for full access first.
	private static func withAccess(
		_ entity: EKEntityType,
		writing: Bool,
		_ reply: @escaping (NativeReply) -> Void,
		_ action: @escaping () -> Void
	) {
		let denied = NativeReply.error(code: "denied", message: "The app may not read \(kind(entity)).")
		let status = EKEventStore.authorizationStatus(for: entity)
		if status == .fullAccess || (status == .writeOnly && writing) { return action() }
		guard status == .notDetermined || status == .writeOnly else { return reply(denied) }
		let answer: EKEventStoreRequestAccessCompletionHandler = { granted, _ in
			DispatchQueue.main.async { granted ? action() : reply(denied) }
		}
		if entity == .event {
			store.requestFullAccessToEvents(completion: answer)
		} else {
			store.requestFullAccessToReminders(completion: answer)
		}
	}

	/// Calendars of `args.type`, or of every declared kind, each kind asking for access in turn.
	private static func list(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let entities: [EKEntityType]
		switch args.string("type") {
		case "events": entities = [.event]
		case "reminders": entities = [.reminder]
		case nil: entities = [EKEntityType.event, .reminder].filter { Privacy.declared(kind($0)) }
		default: return reply(.invalid("list's type is events or reminders."))
		}
		guard !entities.isEmpty else { return reply(Privacy.undeclared("calendars")) }
		if let undeclared = entities.first(where: { !Privacy.declared(kind($0)) }) {
			return reply(Privacy.undeclared(kind(undeclared)))
		}
		collect(entities, [], reply)
	}

	private static func collect(
		_ entities: [EKEntityType],
		_ found: [[String: Any]],
		_ reply: @escaping (NativeReply) -> Void
	) {
		guard let entity = entities.first else { return reply(.value(found)) }
		withAccess(entity, writing: false, reply) {
			collect(Array(entities.dropFirst()), found + store.calendars(for: entity).map(json), reply)
		}
	}

	/// The calendar `args.calendar` names, or the default one; a wrong id or kind is `not-found`.
	private static func calendar(_ args: NativeArgs, _ entity: EKEntityType) throws -> EKCalendar {
		let noun = entity == .event ? "calendar" : "reminders list"
		guard let id = args.string("calendar") else {
			let fallback = entity == .event ? store.defaultCalendarForNewEvents : store.defaultCalendarForNewReminders()
			guard let fallback else { throw Refusal(code: "not-found", message: "There is no default \(noun).") }
			return fallback
		}
		let mask: EKEntityMask = entity == .event ? .event : .reminder
		guard let found = store.calendar(withIdentifier: id), found.allowedEntityTypes.contains(mask) else {
			throw Refusal(code: "not-found", message: "There is no \(noun) \(id).")
		}
		return found
	}

	/// The calendar to change; one that takes no changes is `read-only`.
	private static func writable(_ args: NativeArgs, _ entity: EKEntityType) throws -> EKCalendar {
		let target = try calendar(args, entity)
		guard target.allowsContentModifications else {
			throw Refusal(code: "read-only", message: "\(target.title) takes no changes.")
		}
		return target
	}

	/// The item `args.id` names in `target`; one in another calendar is `not-found` too.
	private static func item<Item: EKCalendarItem>(_ args: NativeArgs, in target: EKCalendar, _ find: (String) -> Item?) throws -> Item {
		guard let id = args.string("id") else { throw Refusal(code: "invalid", message: "The call needs an id.") }
		guard let found = find(id), found.calendar?.calendarIdentifier == target.calendarIdentifier else {
			throw Refusal(code: "not-found", message: "There is no item \(id) in \(target.title).")
		}
		return found
	}

	private static func listEvents(_ args: NativeArgs) throws -> Any? {
		guard let from = args.string("from").flatMap(parseDate),
			let to = args.string("to").flatMap(parseDate), to > from
		else { throw Refusal(code: "invalid", message: "list needs from and to dates, to after from.") }
		let target = try calendar(args, .event)
		let predicate = store.predicateForEvents(withStart: from, end: to, calendars: [target])
		return store.events(matching: predicate).sorted { $0.startDate < $1.startDate }.map(json)
	}

	/// Adds an event, or changes the one `args.id` names; a recurring event changes as a series.
	private static func saveEvent(_ args: NativeArgs, adding: Bool) throws -> Any? {
		let target = try writable(args, .event)
		let event = try adding ? EKEvent(eventStore: store) : item(args, in: target) { store.event(withIdentifier: $0) }
		if adding {
			guard args.string("title") != nil, args.string("start") != nil, args.string("end") != nil else {
				throw Refusal(code: "invalid", message: "add needs a title, a start and an end.")
			}
			event.calendar = target
		}
		if let title = args.string("title") { event.title = title }
		if args["start"] != nil { event.startDate = try date(args, "start") }
		if args["end"] != nil { event.endDate = try date(args, "end") }
		if let allDay = args.bool("allDay") { event.isAllDay = allDay }
		if args["location"] != nil { event.location = args.string("location") }
		if args["notes"] != nil { event.notes = args.string("notes") }
		if args["url"] != nil { event.url = args.string("url").flatMap(URL.init(string:)) }
		if args["alert"] != nil { event.alarms = args.number("alert").map { [EKAlarm(relativeOffset: -$0)] } }
		guard event.endDate >= event.startDate else {
			throw Refusal(code: "invalid", message: "An event's end is no earlier than its start.")
		}
		try store.save(event, span: event.hasRecurrenceRules ? .futureEvents : .thisEvent, commit: true)
		return json(event)
	}

	private static func removeEvent(_ args: NativeArgs) throws -> Any? {
		let target = try writable(args, .event)
		let event = try item(args, in: target) { store.event(withIdentifier: $0) }
		try store.remove(event, span: event.hasRecurrenceRules ? .futureEvents : .thisEvent, commit: true)
		return nil
	}

	/// Open reminders due in `from`…`to`, or completed ones done in it, soonest due first.
	private static func listReminders(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let target: EKCalendar
		do {
			target = try calendar(args, .reminder)
		} catch {
			return reply(answer { throw error })
		}
		let from = args.string("from").flatMap(parseDate)
		let to = args.string("to").flatMap(parseDate)
		let predicate =
			args.bool("completed") == true
			? store.predicateForCompletedReminders(withCompletionDateStarting: from, ending: to, calendars: [target])
			: store.predicateForIncompleteReminders(withDueDateStarting: from, ending: to, calendars: [target])
		let request = store.fetchReminders(matching: predicate) { reminders in
			let found = (reminders ?? []).map(json).sorted { dueOrder($0) < dueOrder($1) }
			DispatchQueue.main.async { reply(.value(found)) }
		}
		MainActor.assumeIsolated { NativeCancellation.track(args) { store.cancelFetchRequest(request) } }
	}

	/// A reminder's place in a due-first order; one with no due date goes last.
	private static func dueOrder(_ reminder: [String: Any]) -> String {
		(reminder["due"] as? String) ?? "~"
	}

	/// Adds a reminder, or changes the one `args.id` names. An all-day due keeps only its day.
	private static func saveReminder(_ args: NativeArgs, adding: Bool) throws -> Any? {
		let target = try writable(args, .reminder)
		let reminder = try adding
			? EKReminder(eventStore: store)
			: item(args, in: target) { store.calendarItem(withIdentifier: $0) as? EKReminder }
		if adding {
			guard args.string("title") != nil else { throw Refusal(code: "invalid", message: "add needs a title.") }
			reminder.calendar = target
		}
		if let title = args.string("title") { reminder.title = title }
		if args["notes"] != nil { reminder.notes = args.string("notes") }
		if let name = args.string("priority") {
			guard let priority = priorities[name] else {
				throw Refusal(code: "invalid", message: "priority is high, medium, low or none.")
			}
			reminder.priority = priority
		}
		let due = try args["due"] != nil
			? (args.string("due") != nil ? date(args, "due") : nil)
			: dueDate(reminder)
		let allDay = args.bool("allDay") ?? (reminder.dueDateComponents.map { $0.hour == nil } ?? false)
		reminder.dueDateComponents = due.map { components($0, allDay: allDay) }
		if let completed = args.bool("completed") { reminder.isCompleted = completed }
		if args["alert"] != nil { reminder.alarms = args.number("alert").map { [EKAlarm(relativeOffset: -$0)] } }
		guard reminder.alarms?.isEmpty ?? true || reminder.dueDateComponents != nil else {
			throw Refusal(code: "invalid", message: "A reminder's alert needs a due date.")
		}
		try store.save(reminder, commit: true)
		return json(reminder)
	}

	private static func removeReminder(_ args: NativeArgs) throws -> Any? {
		let target = try writable(args, .reminder)
		let reminder = try item(args, in: target) { store.calendarItem(withIdentifier: $0) as? EKReminder }
		try store.remove(reminder, commit: true)
		return nil
	}

	/// The date at `args[key]`; text that is no ISO date is `invalid`.
	private static func date(_ args: NativeArgs, _ key: String) throws -> Date {
		guard let date = args.string(key).flatMap(parseDate) else {
			throw Refusal(code: "invalid", message: "\(key) is no ISO 8601 date.")
		}
		return date
	}

	/// A due date as Reminders stores it: the day alone when `allDay`, else down to the minute.
	private static func components(_ date: Date, allDay: Bool) -> DateComponents {
		let units: Set<Calendar.Component> = allDay ? [.year, .month, .day] : [.year, .month, .day, .hour, .minute, .timeZone]
		return Calendar.current.dateComponents(units, from: date)
	}

	nonisolated private static func dueDate(_ reminder: EKReminder) -> Date? {
		reminder.dueDateComponents.flatMap { Calendar.current.date(from: $0) }
	}

	/// Milliseconds before `anchor` the first alarm fires, from a relative or an absolute alarm.
	nonisolated private static func alert(_ item: EKCalendarItem, _ anchor: Date?) -> Any {
		guard let alarm = item.alarms?.first else { return NSNull() }
		if let absolute = alarm.absoluteDate {
			return anchor.map { (($0.timeIntervalSince(absolute)) * 1000).rounded() } ?? NSNull()
		}
		return (-alarm.relativeOffset * 1000).rounded()
	}

	nonisolated static func json(_ calendar: EKCalendar) -> [String: Any] {
		let isReminders = calendar.allowedEntityTypes.contains(.reminder)
		let fallback = isReminders ? store.defaultCalendarForNewReminders() : store.defaultCalendarForNewEvents
		return [
			"id": calendar.calendarIdentifier,
			"title": calendar.title,
			"type": isReminders ? "reminders" : "events",
			"color": hex(calendar.color),
			"writable": calendar.allowsContentModifications,
			"isDefault": fallback?.calendarIdentifier == calendar.calendarIdentifier,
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
			"alert": alert(event, event.startDate),
			"recurring": event.hasRecurrenceRules,
			"calendarId": event.calendar?.calendarIdentifier ?? "",
		]
	}

	nonisolated static func json(_ reminder: EKReminder) -> [String: Any] {
		let due = dueDate(reminder)
		return [
			"id": reminder.calendarItemIdentifier,
			"title": reminder.title ?? "",
			"notes": reminder.notes ?? NSNull(),
			"due": due.map { formatDate($0) as Any } ?? NSNull(),
			"allDay": reminder.dueDateComponents.map { $0.hour == nil } ?? false,
			"completed": reminder.isCompleted,
			"completedAt": reminder.completionDate.map { formatDate($0) as Any } ?? NSNull(),
			"priority": priorityName(reminder.priority),
			"alert": alert(reminder, due),
			"listId": reminder.calendar?.calendarIdentifier ?? "",
		]
	}

	/// EventKit's 0–9 priority as the Reminders app names it: 1–4 high, 5 medium, 6–9 low.
	nonisolated private static func priorityName(_ priority: Int) -> String {
		switch priority {
		case 1...4: "high"
		case 5: "medium"
		case 6...9: "low"
		default: "none"
		}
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
