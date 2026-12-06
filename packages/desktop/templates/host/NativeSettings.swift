/**
 * The `settings` module and the store behind it and the Settings window. Values live in
 * the standard user defaults under `settings.<key>`, typed by the config's declaration,
 * and every change, from either side, reaches the server as a `setting` event.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import Combine

/// The config's settings over `UserDefaults.standard`. Defaults are registered before the
/// first read, so a value never set reads as the config's default.
@MainActor
enum SettingsStore {
	/// Tells the Settings window to redraw after any change, from it or from the server.
	static let changed = PassthroughSubject<String, Never>()

	private static var registered = false

	static var specs: [(key: String, value: SettingSpec)] { appConfig?.settings?.entries ?? [] }

	static func spec(_ key: String) -> SettingSpec? { appConfig?.settings?[key] }

	static func defaultsKey(_ key: String) -> String { "settings.\(key)" }

	/// Registers the config's defaults with `UserDefaults`; later calls do nothing.
	static func registerDefaults() {
		guard !registered else { return }
		registered = true
		var defaults: [String: Any] = [:]
		for (key, spec) in specs {
			defaults[defaultsKey(key)] = spec.default.value
		}
		UserDefaults.standard.register(defaults: defaults)
	}

	/// The stored value typed by its declaration: Bool for a toggle, Double for a number,
	/// String for text and select. `nil` for a key the config does not declare.
	static func value(_ key: String) -> Any? {
		registerDefaults()
		guard let spec = spec(key) else { return nil }
		let defaults = UserDefaults.standard
		let name = defaultsKey(key)
		switch spec.type {
		case "toggle": return defaults.bool(forKey: name)
		case "number": return defaults.double(forKey: name)
		default: return defaults.string(forKey: name) ?? (spec.default.value as? String) ?? ""
		}
	}

	static func all() -> [String: Any] {
		var values: [String: Any] = [:]
		for (key, _) in specs {
			values[key] = value(key)
		}
		return values
	}

	/// Why `value` cannot be stored under `spec`, or `nil` when it fits its type, its
	/// select options and its number range.
	static func problem(_ value: Any?, for spec: SettingSpec) -> String? {
		switch spec.type {
		case "toggle":
			guard isBool(value) else { return "\(spec.label) takes a boolean." }
		case "number":
			guard let number = value as? NSNumber, !isBool(value), number.doubleValue.isFinite else {
				return "\(spec.label) takes a number."
			}
			if let min = spec.min, number.doubleValue < min { return "\(spec.label) is at least \(String(format: "%g", min))." }
			if let max = spec.max, number.doubleValue > max { return "\(spec.label) is at most \(String(format: "%g", max))." }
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

	/// Stores a value already checked with `problem(_:for:)` and announces it.
	static func set(_ key: String, _ value: Any) {
		registerDefaults()
		UserDefaults.standard.set(value, forKey: defaultsKey(key))
		announce(key)
	}

	/// Returns `key` to its default, or every setting when `key` is `nil`.
	static func reset(_ key: String?) {
		registerDefaults()
		let keys = key.map { [$0] } ?? specs.map(\.key)
		for key in keys {
			UserDefaults.standard.removeObject(forKey: defaultsKey(key))
			announce(key)
		}
	}

	private static func announce(_ key: String) {
		changed.send(key)
		Host.shared.emit("setting", ["key": key, "value": value(key) ?? NSNull()])
	}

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
			guard !SettingsStore.specs.isEmpty else {
				return reply(.error(code: "not-found", message: "The app declares no settings."))
			}
			SettingsWindow.show()
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}

	private func notFound(_ key: String) -> NativeReply {
		.error(code: "not-found", message: "The app declares no setting \(key).")
	}
}
