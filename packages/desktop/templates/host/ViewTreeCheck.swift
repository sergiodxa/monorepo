/**
 * Checks view trees before the host stores or draws them: node kinds, colors, image keys,
 * app paths and depth, each problem named by its path in the tree, such as
 * `medium.children.1.text`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

/// Why a view tree or widget data was refused, sent back as an `invalid` error.
struct ViewTreeProblem: Error {
	let message: String

	init(_ message: String) { self.message = message }
}

/// Checks a view tree before it is stored or drawn, so only nodes the renderer knows, colors
/// it parses and images the build bundled get through.
struct ViewTreeCheck {
	let images: Set<String>
	/// Whether the tree may hold the input nodes a Settings page draws; a widget's may not.
	var inputs = false

	/// The deepest a tree nests, which keeps a runaway tree from exhausting the extension's memory.
	private static let maxDepth = 32

	private static let systemColors: Set<String> = [
		"primary", "secondary", "red", "orange", "yellow", "green", "mint", "teal", "cyan",
		"blue", "indigo", "purple", "pink", "brown", "gray", "white", "black",
	]

	/// The first problem in `node`, named by its path such as `medium.children.1.text`, or `nil`.
	func problem(_ node: Any, at path: String, depth: Int = 0) -> ViewTreeProblem? {
		guard depth < Self.maxDepth else { return ViewTreeProblem("\(path) nests deeper than \(Self.maxDepth) levels.") }
		guard let node = node as? [String: Any], let type = node["type"] as? String else {
			return ViewTreeProblem("\(path) must be a view tree node with a type.")
		}
		if let problem = modifierProblem(node, at: path) { return problem }
		switch type {
		case "vstack", "hstack", "zstack":
			guard let children = node["children"] as? [Any] else { return ViewTreeProblem("\(path).children must be a list of nodes.") }
			for (index, child) in children.enumerated() {
				if let problem = problem(child, at: "\(path).children.\(index)", depth: depth + 1) { return problem }
			}
			return nil
		case "text":
			return node["text"] is String ? nil : ViewTreeProblem("\(path).text must be a string.")
		case "date":
			guard node["date"] is NSNumber else { return ViewTreeProblem("\(path).date must be milliseconds since the epoch.") }
			return ["relative", "timer", "time", "date"].contains(node["style"] as? String ?? "")
				? nil : ViewTreeProblem("\(path).style must be relative, timer, time or date.")
		case "image":
			if node["symbol"] is String { return nil }
			guard let key = node["image"] as? String else { return ViewTreeProblem("\(path) needs a symbol or an image.") }
			return images.contains(key) ? nil : ViewTreeProblem("\(path).image names no image the widget bundles: \(key).")
		case "gauge":
			return node["value"] is NSNumber ? nil : ViewTreeProblem("\(path).value must be a number from 0 to 1.")
		case "spacer", "divider":
			return nil
		case "form" where inputs:
			guard (node["action"] as? String)?.hasPrefix("/") == true else { return ViewTreeProblem("\(path).action must be an app path starting with /.") }
			guard let children = node["children"] as? [Any] else { return ViewTreeProblem("\(path).children must be a list of nodes.") }
			for (index, child) in children.enumerated() {
				if let problem = problem(child, at: "\(path).children.\(index)", depth: depth + 1) { return problem }
			}
			return nil
		case "field" where inputs, "toggle" where inputs, "picker" where inputs:
			guard node["name"] is String else { return ViewTreeProblem("\(path).name must be a string.") }
			if type != "field", !(node["label"] is String) { return ViewTreeProblem("\(path).label must be a string.") }
			if type == "picker", !(node["options"] is [[String: Any]]) { return ViewTreeProblem("\(path).options must be a list of { value, label }.") }
			return nil
		case "button" where inputs:
			return node["label"] is String ? nil : ViewTreeProblem("\(path).label must be a string.")
		case "setting" where inputs:
			guard let key = node["key"] as? String else { return ViewTreeProblem("\(path).key must be a string.") }
			return MainActor.assumeIsolated { SettingsStore.spec(key) } == nil ? ViewTreeProblem("\(path).key names no declared setting: \(key).") : nil
		default:
			return ViewTreeProblem("\(path).type \(type) is not a view tree node.")
		}
	}

	private func modifierProblem(_ node: [String: Any], at path: String) -> ViewTreeProblem? {
		for key in ["color", "background"] where node[key] != nil && !isColor(node[key]) {
			return ViewTreeProblem("\(path).\(key) must be a system color, a hex color, sRGB channels or { light, dark }.")
		}
		if let href = node["href"], !((href as? String)?.hasPrefix("/") ?? false) {
			return ViewTreeProblem("\(path).href must be an app path starting with /.")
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
