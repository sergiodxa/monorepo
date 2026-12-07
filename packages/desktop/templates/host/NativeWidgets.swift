/**
 * The `widgets` module: stores, reads and drops what each configured widget shows, redraws
 * it, and lists the sizes placed. The data goes to a JSON file per kind under Application
 * Support, the one folder the sandboxed widget extension's entitlements let it read.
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
		guard ["set", "get", "delete", "placed"].contains(method) else { return reply(.unknown(name, method)) }
		guard let kind = args.string("kind") else { return reply(.invalid("\(method) needs a widget.")) }
		guard kinds.contains(kind) else { return reply(notFound(kind)) }
		switch method {
		case "set":
			guard let data = args["data"], !(data is NSNull) else { return reply(.invalid("set needs the widget's data.")) }
			let content: Any
			switch checked(data, for: appConfig?.widgets?[kind]?.view) {
			case .success(let clean): content = clean
			case .failure(let problem): return reply(.invalid(problem.message))
			}
			do {
				let file = dataFile(kind)
				try FileManager.default.createDirectory(
					at: file.deletingLastPathComponent(),
					withIntermediateDirectories: true
				)
				try JSONSerialization.data(withJSONObject: content, options: .fragmentsAllowed).write(to: file, options: .atomic)
			} catch {
				return reply(.error(code: "failed", message: error.localizedDescription))
			}
			WidgetCenter.shared.reloadTimelines(ofKind: kind)
			reply(.done)
		case "get":
			let stored = (try? Data(contentsOf: dataFile(kind))).flatMap {
				try? JSONSerialization.jsonObject(with: $0, options: .fragmentsAllowed)
			}
			reply(.value(stored))
		case "delete":
			let file = dataFile(kind)
			if FileManager.default.fileExists(atPath: file.path) {
				do {
					try FileManager.default.removeItem(at: file)
				} catch {
					return reply(.error(code: "failed", message: error.localizedDescription))
				}
			}
			WidgetCenter.shared.reloadTimelines(ofKind: kind)
			reply(.done)
		case "placed":
			WidgetCenter.shared.getCurrentConfigurations { result in
				let families = (try? result.get())?.filter { $0.kind == kind }.map(\.family) ?? []
				DispatchQueue.main.async {
					reply(.value(Self.familyNames.filter { family, _ in families.contains(family) }.map(\.1)))
				}
			}
		default:
			reply(.unknown(name, method))
		}
	}

	/// The families `config.widgets` names, smallest first, as `placed` lists them.
	private static let familyNames: [(WidgetFamily, String)] = [
		(.systemSmall, "small"),
		(.systemMedium, "medium"),
		(.systemLarge, "large"),
	]

	private func notFound(_ kind: String) -> NativeReply {
		.error(code: "not-found", message: "The config declares no widget \(kind).")
	}

	/// `data` as the widget stores it: as given for the app's own view, which decodes it; a
	/// checked view tree, one per size or for all; or the built-in fields. A problem fails the
	/// call, so the widget keeps showing what it showed.
	private func checked(_ data: Any, for view: WidgetViewSpec?) -> Result<Any, ViewTreeProblem> {
		if view?.swift != nil {
			guard JSONSerialization.isValidJSONObject([data]) else { return .failure(ViewTreeProblem("The widget's data must be JSON.")) }
			return .success(data)
		}
		guard let object = data as? [String: Any] else {
			return .failure(ViewTreeProblem("Widget data is an object of fields or a view tree."))
		}
		let check = ViewTreeCheck(images: Set(view?.images?.keys.map { $0 } ?? []))
		if object["type"] != nil {
			return check.problem(object, at: "data").map { .failure($0) } ?? .success(object)
		}
		let sizes = ["small", "medium", "large"].filter { object[$0] != nil }
		if !sizes.isEmpty {
			for size in sizes {
				if let problem = check.problem(object[size] as Any, at: size) { return .failure(problem) }
			}
			return .success(object)
		}
		guard let content = sanitize(object) else {
			return .failure(ViewTreeProblem("Widget data fields are strings, rows are { title, detail? }, and href starts with /."))
		}
		return .success(content)
	}

	/// The fields the extension decodes, or `nil` when one has the wrong type or `href` is no
	/// app path.
	private func sanitize(_ data: [String: Any]) -> [String: Any]? {
		var content: [String: Any] = [:]
		for field in textFields where data[field] != nil && !(data[field] is NSNull) {
			guard let text = data[field] as? String else { return nil }
			if field == "href", !text.hasPrefix("/") { return nil }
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
