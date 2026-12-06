/**
 * The `widgets` module: stores what each configured widget shows and asks WidgetKit to
 * redraw it. The data goes to a JSON file per kind under Application Support, the one
 * folder the sandboxed widget extension's entitlements let it read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WidgetKit

final class WidgetsModule: NativeModule {
	let name = "widgets"

	/// The kinds `config.widgets` declares, in order; an app built without widgets has none.
	private var kinds: [String] { appConfig?.widgets?.entries.map(\.key) ?? [] }

	/// The text fields a widget lays out; anything else in the data is dropped.
	private let textFields = ["title", "subtitle", "value", "caption", "href"]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "update":
			guard let kind = args.string("kind"), let data = args.object("data") else {
				return reply(.invalid("update needs a kind and data."))
			}
			guard kinds.contains(kind) else { return reply(notFound(kind)) }
			guard let content = sanitize(data) else {
				return reply(.invalid("Widget data fields are strings, and rows are { title, detail? }."))
			}
			do {
				let file = dataFile(kind)
				try FileManager.default.createDirectory(
					at: file.deletingLastPathComponent(),
					withIntermediateDirectories: true
				)
				try JSONSerialization.data(withJSONObject: content).write(to: file, options: .atomic)
			} catch {
				return reply(.error(code: "failed", message: error.localizedDescription))
			}
			WidgetCenter.shared.reloadTimelines(ofKind: kind)
			reply(.done)
		case "reload":
			if let kind = args.string("kind") {
				guard kinds.contains(kind) else { return reply(notFound(kind)) }
				WidgetCenter.shared.reloadTimelines(ofKind: kind)
			} else {
				WidgetCenter.shared.reloadAllTimelines()
			}
			reply(.done)
		case "kinds":
			reply(.value(kinds))
		case "current":
			guard let kind = args.string("kind") else { return reply(.invalid("current needs a kind.")) }
			guard kinds.contains(kind) else { return reply(notFound(kind)) }
			let stored = (try? Data(contentsOf: dataFile(kind))).flatMap {
				try? JSONSerialization.jsonObject(with: $0) as? [String: Any]
			}
			reply(.value(stored))
		default:
			reply(.unknown(name, method))
		}
	}

	private func notFound(_ kind: String) -> NativeReply {
		.error(code: "not-found", message: "The config declares no widget \(kind).")
	}

	/// The fields the extension decodes, or `nil` when one has the wrong type, so a typo
	/// fails the call instead of leaving the widget blank.
	private func sanitize(_ data: [String: Any]) -> [String: Any]? {
		var content: [String: Any] = [:]
		for field in textFields where data[field] != nil && !(data[field] is NSNull) {
			guard let text = data[field] as? String else { return nil }
			content[field] = text
		}
		if let value = data["rows"], !(value is NSNull) {
			guard let rows = value as? [[String: Any]] else { return nil }
			var clean: [[String: Any]] = []
			for row in rows {
				guard let title = row["title"] as? String else { return nil }
				var entry: [String: Any] = ["title": title]
				if let detail = row["detail"], !(detail is NSNull) {
					guard let text = detail as? String else { return nil }
					entry["detail"] = text
				}
				clean.append(entry)
			}
			content["rows"] = clean
		}
		return content
	}

	/// `~/Library/Application Support/<bundle id>/Widgets/<kind>.json`, from the user's real
	/// home so the path matches the extension's even if the host runs sandboxed.
	private func dataFile(_ kind: String) -> URL {
		let home = getpwuid(getuid()).flatMap { String(validatingUTF8: $0.pointee.pw_dir) } ?? NSHomeDirectory()
		let identifier = Bundle.main.bundleIdentifier ?? appConfig?.identifier ?? appName
		return URL(fileURLWithPath: home)
			.appendingPathComponent("Library/Application Support", isDirectory: true)
			.appendingPathComponent(identifier, isDirectory: true)
			.appendingPathComponent("Widgets", isDirectory: true)
			.appendingPathComponent("\(kind).json")
	}
}
