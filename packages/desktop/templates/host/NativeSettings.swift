/**
 * The `settings` module and the store behind it and the Settings window. Values live in the
 * standard user defaults under `settings.<key>`, keyed `tab.key` when the config has tabs,
 * and every change, from either side, reaches the server as a `setting` event.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import Combine

/// A row of a settings pane: a control under its full key, a titled group of rows, or a page.
enum SettingsRow {
	case setting(key: String, spec: SettingSpec)
	case section(label: String, rows: [SettingsRow])
	case page(SettingsPageSpec)
}

/// A tab of the Settings window: a form of rows, or one of the app's pages.
struct SettingsTab {
	enum Content {
		case form([SettingsRow])
		case page(SettingsPageSpec)
	}

	let name: String
	let label: String
	let symbol: String?
	let content: Content
}

/// How the window lays the config's settings out: one pane, or tabs.
enum SettingsLayout {
	case pane([SettingsRow])
	case tabs([SettingsTab])

	/// The config's settings, read once: tabs when any top-level entry is a tab or a page.
	static let current: SettingsLayout = {
		let entries = appConfig?.settings?.entries ?? []
		let tabbed = entries.contains { entry in
			switch entry.value {
			case .tab, .page: true
			default: false
			}
		}
		guard tabbed else { return .pane(rows(entries, prefix: "")) }
		return .tabs(entries.compactMap { name, entry in
			switch entry {
			case .tab(let label, let symbol, let settings):
				SettingsTab(name: name, label: label, symbol: symbol, content: .form(rows(settings.entries, prefix: "\(name).")))
			case .page(let page):
				SettingsTab(name: name, label: page.label ?? name, symbol: page.symbol, content: .page(page))
			default:
				nil
			}
		})
	}()

	private static func rows(_ entries: [(key: String, value: SettingEntry)], prefix: String) -> [SettingsRow] {
		entries.compactMap { key, entry in
			switch entry {
			case .setting(let spec): .setting(key: prefix + key, spec: spec)
			case .section(let label, let settings): .section(label: label, rows: rows(settings.entries, prefix: prefix))
			case .page(let page): .page(page)
			case .tab: nil
			}
		}
	}

	var isEmpty: Bool {
		switch self {
		case .pane(let rows): rows.isEmpty
		case .tabs(let tabs): tabs.isEmpty
		}
	}

	/// Every control by its full key, in declared order.
	var fields: [(key: String, spec: SettingSpec)] {
		func collect(_ rows: [SettingsRow]) -> [(key: String, spec: SettingSpec)] {
			rows.flatMap { row -> [(key: String, spec: SettingSpec)] in
				switch row {
				case .setting(let key, let spec): [(key, spec)]
				case .section(_, let rows): collect(rows)
				case .page: []
				}
			}
		}
		switch self {
		case .pane(let rows): return collect(rows)
		case .tabs(let tabs):
			return tabs.flatMap { tab -> [(key: String, spec: SettingSpec)] in
				if case .form(let rows) = tab.content { return collect(rows) }
				return []
			}
		}
	}
}

/// The config's settings over `UserDefaults.standard`. A key never set, or holding a value its
/// declaration no longer accepts, reads as the declared default.
@MainActor
enum SettingsStore {
	/// Tells the Settings window to redraw after any change, from it or from the server.
	static let changed = PassthroughSubject<String, Never>()

	private static let specs: [String: SettingSpec] = Dictionary(
		SettingsLayout.current.fields.map { ($0.key, $0.spec) },
		uniquingKeysWith: { first, _ in first }
	)

	static func spec(_ key: String) -> SettingSpec? { specs[key] }

	static func defaultsKey(_ key: String) -> String { "settings.\(key)" }

	/// The value typed by its declaration: Bool for a toggle, Double for a number, String for
	/// text and select. `nil` for a key the config does not declare.
	static func value(_ key: String) -> Any? {
		guard let spec = spec(key) else { return nil }
		if let stored = UserDefaults.standard.object(forKey: defaultsKey(key)), problem(stored, for: spec) == nil {
			return typed(stored, spec)
		}
		return spec.default.value
	}

	/// Every value by key in one pane, or by tab and then key.
	static func all() -> [String: Any] {
		switch SettingsLayout.current {
		case .pane(let rows):
			return values(SettingsLayout.pane(rows).fields, dropping: "")
		case .tabs(let tabs):
			var result: [String: Any] = [:]
			for tab in tabs {
				guard case .form(let rows) = tab.content else { continue }
				result[tab.name] = values(SettingsLayout.pane(rows).fields, dropping: "\(tab.name).")
			}
			return result
		}
	}

	private static func values(_ fields: [(key: String, spec: SettingSpec)], dropping prefix: String) -> [String: Any] {
		var result: [String: Any] = [:]
		for field in fields {
			result[String(field.key.dropFirst(prefix.count))] = value(field.key) ?? NSNull()
		}
		return result
	}

	/// Why `value` cannot be stored under `spec`, or `nil` when it fits its type, its select
	/// options and its number range and step.
	static func problem(_ value: Any?, for spec: SettingSpec) -> String? {
		switch spec.type {
		case "toggle":
			guard isBool(value) else { return "\(spec.label) takes a boolean." }
		case "number":
			guard let number = value as? NSNumber, !isBool(value), number.doubleValue.isFinite else {
				return "\(spec.label) takes a number."
			}
			let given = number.doubleValue
			if let min = spec.min, given < min { return "\(spec.label) is at least \(format(min))." }
			if let max = spec.max, given > max { return "\(spec.label) is at most \(format(max))." }
			if let step = spec.step, step > 0 {
				let steps = (given - (spec.min ?? 0)) / step
				if abs(steps - steps.rounded()) > 1e-9 { return "\(spec.label) moves in steps of \(format(step))." }
			}
		case "select":
			guard let text = value as? String else { return "\(spec.label) takes a string." }
			let options = spec.options ?? []
			guard options.contains(where: { $0.value == text }) else {
				return "\(spec.label) is one of \(options.map(\.value).joined(separator: ", "))."
			}
		default:
			guard value is String else { return "\(spec.label) takes a string." }
		}
		return nil
	}

	/// Stores a value already checked with `problem(_:for:)` and announces it; a value equal
	/// to the current one is neither stored nor announced.
	static func set(_ key: String, _ value: Any) {
		guard let spec = spec(key) else { return }
		let next = typed(value, spec)
		if let current = self.value(key) as? NSObject, let given = next as? NSObject, current.isEqual(given) { return }
		UserDefaults.standard.set(next, forKey: defaultsKey(key))
		announce(key)
	}

	/// Returns `key` to its default, or every setting when `key` is `nil`, announcing each
	/// one whose value changed.
	static func reset(_ key: String?) {
		let keys = key.map { [$0] } ?? SettingsLayout.current.fields.map(\.key)
		for key in keys {
			let before = value(key) as? NSObject
			UserDefaults.standard.removeObject(forKey: defaultsKey(key))
			if let before, let after = value(key) as? NSObject, before.isEqual(after) { continue }
			announce(key)
		}
	}

	private static func announce(_ key: String) {
		changed.send(key)
		Host.shared.emit("setting", ["key": key, "value": value(key) ?? NSNull()])
	}

	/// `value` as its declaration's Swift type, so a toggle reads as Bool and a number as Double.
	private static func typed(_ value: Any, _ spec: SettingSpec) -> Any {
		switch spec.type {
		case "toggle": (value as? NSNumber)?.boolValue ?? false
		case "number": (value as? NSNumber)?.doubleValue ?? 0
		default: value
		}
	}

	private static func format(_ number: Double) -> String { String(format: "%g", number) }

	private static func isBool(_ value: Any?) -> Bool {
		guard let number = value as? NSNumber else { return false }
		return CFGetTypeID(number) == CFBooleanGetTypeID()
	}
}

final class SettingsModule: NativeModule {
	let name = "settings"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "get":
			guard let key = args.string("key") else { return reply(.invalid("key must be a string.")) }
			guard let value = SettingsStore.value(key) else { return reply(notFound(key)) }
			reply(.value(value))
		case "all":
			reply(.value(SettingsStore.all()))
		case "set":
			guard let key = args.string("key") else { return reply(.invalid("key must be a string.")) }
			guard let spec = SettingsStore.spec(key) else { return reply(notFound(key)) }
			let value = args["value"]
			if let problem = SettingsStore.problem(value, for: spec) { return reply(.invalid(problem)) }
			guard let value else { return reply(.invalid("value is missing.")) }
			SettingsStore.set(key, value)
			reply(.done)
		case "reset":
			let key = args.string("key")
			if let key, SettingsStore.spec(key) == nil { return reply(notFound(key)) }
			SettingsStore.reset(key)
			reply(.done)
		case "open":
			let layout = SettingsLayout.current
			guard !layout.isEmpty else {
				return reply(.error(code: "not-found", message: "The app declares no settings."))
			}
			let tab = args.string("tab")
			if let tab {
				guard case .tabs(let tabs) = layout, tabs.contains(where: { $0.name == tab }) else {
					return reply(.error(code: "not-found", message: "The Settings window has no tab \(tab)."))
				}
			}
			SettingsWindow.show(tab: tab)
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}

	private func notFound(_ key: String) -> NativeReply {
		.error(code: "not-found", message: "The app declares no setting \(key).")
	}
}
