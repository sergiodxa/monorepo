/**
 * Draws the view trees `widgets.set()` stores for the built-in layout: stacks, text, images,
 * spacers, dividers, gauges and dates, each with the shared modifiers. The host checks a tree
 * when it is set, so a node of an unknown type here draws nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import SwiftUI
import WidgetKit

/// The families from smallest to largest, by the names a per-size tree uses.
private let familyOrder: [(WidgetFamily, String)] = [
	(.systemSmall, "small"),
	(.systemMedium, "medium"),
	(.systemLarge, "large"),
]

/// The tree `stored` holds for `family`: one tree for every size, or the size's own, else the
/// nearest smaller size's, else the nearest larger's; `nil` when `stored` holds fields.
func treeFor(_ family: WidgetFamily, in stored: [String: Any]) -> [String: Any]? {
	if stored["type"] is String { return stored }
	let trees = familyOrder.map { (family: $0.0, tree: stored[$0.1] as? [String: Any]) }
	guard trees.contains(where: { $0.tree != nil }) else { return nil }
	let index = trees.firstIndex { $0.family == family } ?? 0
	if let own = trees[index].tree { return own }
	if let smaller = trees[..<index].reversed().first(where: { $0.tree != nil })?.tree { return smaller }
	return trees[(index + 1)...].first { $0.tree != nil }?.tree
}

/// One node and its children, with the modifiers every node takes applied outermost.
struct WidgetNodeView: View {
	@Environment(\.widgetFamily) private var family
	let node: [String: Any]
	let images: [String: String]

	var body: some View {
		modified(content)
	}

	private var content: AnyView {
		switch node["type"] as? String {
		case "vstack":
			AnyView(VStack(alignment: horizontal(node["align"]), spacing: number(node["spacing"])) { children })
		case "hstack":
			AnyView(HStack(alignment: vertical(node["align"]), spacing: number(node["spacing"])) { children })
		case "zstack":
			AnyView(ZStack(alignment: alignment(node["align"])) { children })
		case "text":
			AnyView(styled(Text(node["text"] as? String ?? "")))
		case "date":
			AnyView(styled(dateText))
		case "image":
			AnyView(image)
		case "spacer":
			AnyView(Spacer(minLength: number(node["min"])))
		case "divider":
			AnyView(Divider())
		case "gauge":
			AnyView(gauge)
		default:
			AnyView(EmptyView())
		}
	}

	@ViewBuilder
	private var children: some View {
		let nodes = node["children"] as? [[String: Any]] ?? []
		ForEach(Array(nodes.enumerated()), id: \.offset) { _, child in
			WidgetNodeView(node: child, images: images)
		}
	}

	private var dateText: Text {
		let date = Date(timeIntervalSince1970: (number(node["date"]) ?? 0) / 1000)
		switch node["style"] as? String {
		case "timer": return Text(date, style: .timer)
		case "time": return Text(date, style: .time)
		case "date": return Text(date, style: .date)
		default: return Text(date, style: .relative)
		}
	}

	@ViewBuilder
	private var image: some View {
		let size = number(node["size"])
		if let symbol = node["symbol"] as? String {
			Image(systemName: symbol).font(size.map { .system(size: $0) } ?? .body)
		} else if let key = node["image"] as? String, let picture = widgetImage(key, in: images) {
			Image(nsImage: picture).resizable().scaledToFit().frame(height: size)
		}
	}

	@ViewBuilder
	private var gauge: some View {
		let value = min(max(number(node["value"]) ?? 0, 0), 1)
		let label = node["label"] as? String
		if node["style"] as? String == "ring" {
			Gauge(value: value) { Text(label ?? "") }.gaugeStyle(.accessoryCircularCapacity)
		} else {
			VStack(alignment: .leading, spacing: 3) {
				if let label { Text(label).font(.caption) }
				Capsule()
					.fill(.quaternary)
					.overlay(alignment: .leading) {
						GeometryReader { bounds in
							Capsule().fill(.tint).frame(width: bounds.size.width * value)
						}
					}
					.frame(height: 6)
			}
		}
	}

	/// Sets text in the node's font, weight, design, line limit and alignment.
	private func styled(_ text: Text) -> some View {
		let weight = weightOf(node["weight"])
		let design = designOf(node["design"])
		let font: Font = if let size = number(node["size"]) {
			.system(size: size, weight: weight ?? .regular, design: design ?? .default)
		} else {
			.system(textStyle(node["font"]), design: design ?? .default).weight(weight ?? .regular)
		}
		return text
			.font(font)
			.lineLimit((node["lineLimit"] as? NSNumber)?.intValue)
			.multilineTextAlignment(textAlignment(node["align"]))
			.minimumScaleFactor(0.5)
	}

	/// Padding, frame, color, background, opacity and link, in that order, so a background
	/// fills the padded frame and a link covers all of it.
	private func modified(_ view: AnyView) -> some View {
		let frame = node["frame"] as? [String: Any] ?? [:]
		let color = widgetColor(node["color"])
		return view
			.padding(number(node["padding"]).map { CGFloat($0) } ?? 0)
			.frame(width: number(frame["width"]), height: number(frame["height"]))
			.frame(
				maxWidth: dimension(frame["maxWidth"]),
				maxHeight: dimension(frame["maxHeight"]),
				alignment: alignment(frame["align"])
			)
			.modifier(NodeColor(color: color))
			.background(widgetColor(node["background"]) ?? .clear)
			.opacity(number(node["opacity"]) ?? 1)
			.modifier(NodeLink(url: family == .systemSmall ? nil : widgetLink(node["href"] as? String)))
	}
}

/// Paints a node and its children with its `color`, which also tints its gauges; a node
/// without one keeps the color and tint it inherits.
private struct NodeColor: ViewModifier {
	let color: Color?

	func body(content: Content) -> some View {
		if let color { content.foregroundStyle(color).tint(color) } else { content }
	}
}

/// Wraps a node in a `Link` when it has an app path to open.
private struct NodeLink: ViewModifier {
	let url: URL?

	func body(content: Content) -> some View {
		if let url { Link(destination: url) { content } } else { content }
	}
}

private func number(_ value: Any?) -> CGFloat? {
	(value as? NSNumber).map { CGFloat(truncating: $0) }
}

/// A frame bound: points, or `"infinity"` for all the room there is.
private func dimension(_ value: Any?) -> CGFloat? {
	value as? String == "infinity" ? .infinity : number(value)
}

private func horizontal(_ value: Any?) -> HorizontalAlignment {
	switch value as? String {
	case "leading": .leading
	case "trailing": .trailing
	default: .center
	}
}

private func vertical(_ value: Any?) -> VerticalAlignment {
	switch value as? String {
	case "top": .top
	case "bottom": .bottom
	default: .center
	}
}

private func alignment(_ value: Any?) -> Alignment {
	switch value as? String {
	case "top": .top
	case "bottom": .bottom
	case "leading": .leading
	case "trailing": .trailing
	case "top-leading": .topLeading
	case "top-trailing": .topTrailing
	case "bottom-leading": .bottomLeading
	case "bottom-trailing": .bottomTrailing
	default: .center
	}
}

private func textAlignment(_ value: Any?) -> TextAlignment {
	switch value as? String {
	case "center": .center
	case "trailing": .trailing
	default: .leading
	}
}

private func textStyle(_ value: Any?) -> Font.TextStyle {
	switch value as? String {
	case "largeTitle": .largeTitle
	case "title": .title
	case "title2": .title2
	case "title3": .title3
	case "headline": .headline
	case "subheadline": .subheadline
	case "callout": .callout
	case "footnote": .footnote
	case "caption": .caption
	case "caption2": .caption2
	default: .body
	}
}

private func weightOf(_ value: Any?) -> Font.Weight? {
	switch value as? String {
	case "ultraLight": .ultraLight
	case "thin": .thin
	case "light": .light
	case "regular": .regular
	case "medium": .medium
	case "semibold": .semibold
	case "bold": .bold
	case "heavy": .heavy
	case "black": .black
	default: nil
	}
}

private func designOf(_ value: Any?) -> Font.Design? {
	switch value as? String {
	case "rounded": .rounded
	case "monospaced": .monospaced
	case "serif": .serif
	case "default": .default
	default: nil
	}
}
