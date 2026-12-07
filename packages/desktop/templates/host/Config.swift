/**
 * The app's declaration from `defineApp()`, which `sdxc-desktop build --config` writes
 * to `Resources/app.json`. Menus, the Settings window, the menu bar item and widgets are
 * built from it; an app built without a config gets the defaults below.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

struct CommandSpec: Decodable {
	let label: String
	let shortcut: String?
	let href: String?
}

/// One menu entry. `type` picks which other fields are set.
struct MenuItemSpec: Decodable {
	let type: String
	let command: String?
	let label: String?
	let href: String?
	let shortcut: String?
	let role: String?
	let items: [MenuItemSpec]?
}

struct MenuSpec: Decodable {
	let label: String
	let items: [MenuItemSpec]
}

struct StatusItemSpec: Decodable {
	let title: String?
	let symbol: String?
	let items: [MenuItemSpec]
}

struct SettingOption: Decodable {
	let value: String
	let label: String
}

/// A setting's default keeps its JSON type: Bool, Double or String.
enum SettingDefault: Decodable {
	case bool(Bool)
	case number(Double)
	case string(String)

	init(from decoder: Decoder) throws {
		let container = try decoder.singleValueContainer()
		if let value = try? container.decode(Bool.self) {
			self = .bool(value)
		} else if let value = try? container.decode(Double.self) {
			self = .number(value)
		} else {
			self = .string(try container.decode(String.self))
		}
	}

	var value: Any {
		switch self {
		case .bool(let value): value
		case .number(let value): value
		case .string(let value): value
		}
	}
}

struct SettingSpec: Decodable {
	let type: String
	let label: String
	let `default`: SettingDefault
	let description: String?
	let placeholder: String?
	let options: [SettingOption]?
	let min: Double?
	let max: Double?
	let step: Double?
}

/// One of the app's paths in the Settings window: a tab at the top level, else a row.
struct SettingsPageSpec: Decodable {
	let href: String
	let label: String?
	let symbol: String?
	let height: Double?
}

/// An entry of the config's `settings`, by its `type`: a control, a section or tab of more
/// entries in declared order, or a page.
indirect enum SettingEntry: Decodable {
	case setting(SettingSpec)
	case section(label: String, entries: Ordered<SettingEntry>)
	case tab(label: String, symbol: String?, entries: Ordered<SettingEntry>)
	case page(SettingsPageSpec)

	private enum Keys: String, CodingKey { case type, label, symbol, settings }

	init(from decoder: Decoder) throws {
		let container = try decoder.container(keyedBy: Keys.self)
		switch try container.decode(String.self, forKey: .type) {
		case "section":
			self = .section(
				label: try container.decode(String.self, forKey: .label),
				entries: try container.decode(Ordered<SettingEntry>.self, forKey: .settings)
			)
		case "tab":
			self = .tab(
				label: try container.decode(String.self, forKey: .label),
				symbol: try container.decodeIfPresent(String.self, forKey: .symbol),
				entries: try container.decode(Ordered<SettingEntry>.self, forKey: .settings)
			)
		case "page":
			self = .page(try SettingsPageSpec(from: decoder))
		default:
			self = .setting(try SettingSpec(from: decoder))
		}
	}
}

struct WidgetSpec: Decodable {
	let title: String
	let description: String
	let families: [String]
	let view: WidgetViewSpec?
}

/// The parts of a widget's `view` the host checks data against: the Swift file of the app's
/// own view, or the image keys a view tree may name.
struct WidgetViewSpec: Decodable {
	let swift: String?
	let images: [String: String]?
}

struct FileTypeSpec: Decodable {
	let name: String
	let extensions: [String]
	let role: String?
}

struct WindowSpec: Decodable {
	let width: Double?
	let height: Double?
	let minWidth: Double?
	let minHeight: Double?
	/// `default`, `hiddenInset` or `hidden`.
	let titleBar: String?
	/// `sidebar`, `window`, `under-window` or `hud`.
	let vibrancy: String?
	/// `automatic`, `preferred` or `disallowed`.
	let tabbing: String?
	/// A path, or a command id, the tab bar's "+" opens.
	let newTab: String?
	/// Whether the windows open at quit reopen at launch.
	let restore: Bool?
	/// The window's native sections and path rules, compiled by the build.
	let navigation: NavigationSpec?
}

/// A section of the window, in the config's order.
struct NavigationTabSpec: Decodable {
	let key: String
	let label: String
	let symbol: String
	let href: String
}

/// A path rule: `pattern` is a regular expression over the pathname, `open` a target name.
struct NavigationRuleSpec: Decodable {
	let pattern: String
	let open: String
	let width: Double?
	let height: Double?
}

/// `window.navigation` as the build writes it; `unloadAfter` is milliseconds, `0` for never.
struct NavigationSpec: Decodable {
	/// `sidebar` or `tabs`.
	let style: String
	let unloadAfter: Double
	let tabs: [NavigationTabSpec]
	let paths: [NavigationRuleSpec]
}

struct ServerSpec: Decodable {
	/// The loopback port to try first, before the ones derived from the bundle identifier.
	let port: Int?
	/// Whether the server view's `fetch()` to other origins goes through URLSession; on unless `false`.
	let nativeFetch: Bool?
}

/// A JSON object keeps its keys in document order, which `[String: T]` loses; menus
/// and the Settings window show entries in the order the config declares them.
struct Ordered<Value: Decodable>: Decodable {
	let entries: [(key: String, value: Value)]

	private struct Key: CodingKey {
		let stringValue: String
		var intValue: Int? { nil }
		init?(stringValue: String) { self.stringValue = stringValue }
		init?(intValue: Int) { nil }
	}

	init(from decoder: Decoder) throws {
		let container = try decoder.container(keyedBy: Key.self)
		entries = try container.allKeys.map { key in
			(key.stringValue, try container.decode(Value.self, forKey: key))
		}
	}

	subscript(key: String) -> Value? {
		entries.first { $0.key == key }?.value
	}
}

struct AppConfig: Decodable {
	let name: String
	let identifier: String
	let version: String?
	let window: WindowSpec?
	let server: ServerSpec?
	/// `"bun"` runs the router in the helper executable; anything else in the hidden WebKit view.
	let runtime: String?
	let commands: Ordered<CommandSpec>?
	let menus: [MenuSpec]?
	let dockMenu: [MenuItemSpec]?
	let contextMenus: [String: [MenuItemSpec]]?
	let statusItem: StatusItemSpec?
	let settings: Ordered<SettingEntry>?
	let widgets: Ordered<WidgetSpec>?
	let urlSchemes: [String]?
	let fileTypes: [FileTypeSpec]?
	let services: [String: ServiceSpec]?
	let updateFeed: String?
	/// The `NSUserActivity` types `handoff.createActivity` accepts.
	let activities: [String]?
}

/// The bundle's config, or `nil` for an app built without `--config`. A config that
/// fails to decode is logged and treated as missing, so the window still opens.
let appConfig: AppConfig? = {
	guard let file = Bundle.main.url(forResource: "app", withExtension: "json"),
		let data = try? Data(contentsOf: file)
	else { return nil }
	do {
		return try JSONDecoder().decode(AppConfig.self, from: data)
	} catch {
		Log.write("app.json: \(error)")
		return nil
	}
}()
