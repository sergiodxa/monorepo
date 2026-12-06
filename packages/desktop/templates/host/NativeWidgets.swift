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
	private func checked(_ data: Any, for view: WidgetViewSpec?) -> Result<Any, WidgetDataProblem> {
		if view?.swift != nil {
			guard JSONSerialization.isValidJSONObject([data]) else { return .failure(WidgetDataProblem("The widget's data must be JSON.")) }
			return .success(data)
		}
		guard let object = data as? [String: Any] else {
			return .failure(WidgetDataProblem("Widget data is an object of fields or a view tree."))
		}
		let check = WidgetTreeCheck(images: Set(view?.images?.keys.map { $0 } ?? []))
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
			return .failure(WidgetDataProblem("Widget data fields are strings, rows are { title, detail? }, and href starts with /."))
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

/// Why `widgets.set()` refused the data, sent back as an `invalid` error.
struct WidgetDataProblem: Error {
	let message: String

	init(_ message: String) { self.message = message }
}

/// Checks a view tree before it is stored, so the extension only ever draws nodes it knows,
/// colors it parses and images the build bundled.
struct WidgetTreeCheck {
	let images: Set<String>

	/// The deepest a tree nests, which keeps a runaway tree from exhausting the extension's memory.
	private static let maxDepth = 32

	private static let systemColors: Set<String> = [
		"primary", "secondary", "red", "orange", "yellow", "green", "mint", "teal", "cyan",
		"blue", "indigo", "purple", "pink", "brown", "gray", "white", "black",
	]

	/// The first problem in `node`, named by its path such as `medium.children.1.text`, or `nil`.
	func problem(_ node: Any, at path: String, depth: Int = 0) -> WidgetDataProblem? {
		guard depth < Self.maxDepth else { return WidgetDataProblem("\(path) nests deeper than \(Self.maxDepth) levels.") }
		guard let node = node as? [String: Any], let type = node["type"] as? String else {
			return WidgetDataProblem("\(path) must be a view tree node with a type.")
		}
		if let problem = modifierProblem(node, at: path) { return problem }
		switch type {
		case "vstack", "hstack", "zstack":
			guard let children = node["children"] as? [Any] else { return WidgetDataProblem("\(path).children must be a list of nodes.") }
			for (index, child) in children.enumerated() {
				if let problem = problem(child, at: "\(path).children.\(index)", depth: depth + 1) { return problem }
			}
			return nil
		case "text":
			return node["text"] is String ? nil : WidgetDataProblem("\(path).text must be a string.")
		case "date":
			guard node["date"] is NSNumber else { return WidgetDataProblem("\(path).date must be milliseconds since the epoch.") }
			return ["relative", "timer", "time", "date"].contains(node["style"] as? String ?? "")
				? nil : WidgetDataProblem("\(path).style must be relative, timer, time or date.")
		case "image":
			if node["symbol"] is String { return nil }
			guard let key = node["image"] as? String else { return WidgetDataProblem("\(path) needs a symbol or an image.") }
			return images.contains(key) ? nil : WidgetDataProblem("\(path).image names no image the widget bundles: \(key).")
		case "gauge":
			return node["value"] is NSNumber ? nil : WidgetDataProblem("\(path).value must be a number from 0 to 1.")
		case "spacer", "divider":
			return nil
		default:
			return WidgetDataProblem("\(path).type \(type) is not a widget node.")
		}
	}

	private func modifierProblem(_ node: [String: Any], at path: String) -> WidgetDataProblem? {
		for key in ["color", "background"] where node[key] != nil && !isColor(node[key]) {
			return WidgetDataProblem("\(path).\(key) must be a system color, a hex color, sRGB channels or { light, dark }.")
		}
		if let href = node["href"], !((href as? String)?.hasPrefix("/") ?? false) {
			return WidgetDataProblem("\(path).href must be an app path starting with /.")
		}
		return nil
	}

	private func isColor(_ value: Any?) -> Bool {
		if isPaint(value) { return true }
		guard let pair = value as? [String: Any] else { return false }
		return isPaint(pair["light"]) && isPaint(pair["dark"])
	}

	private func isPaint(_ value: Any?) -> Bool {
		if let text = value as? String {
			return Self.systemColors.contains(text)
				|| text.range(of: "^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$", options: .regularExpression) != nil
		}
		guard let channels = value as? [String: Any] else { return false }
		return channels["r"] is NSNumber && channels["g"] is NSNumber && channels["b"] is NSNumber
	}
}
