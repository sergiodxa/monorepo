/**
 * Draws view trees: stacks, text, images, spacers, dividers, gauges and dates, each with the
 * shared modifiers and colors. Widgets and the Settings window both compile it; a context
 * supplies bundled images, where links go, and any node kind only one of them draws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import AppKit
import SwiftUI

/// What a tree's surroundings supply: bundled images by key, the URL an `href` opens (`nil`
/// draws the node without a link), and a view for node kinds this file does not draw.
struct ViewTreeContext {
	var image: (String) -> NSImage? = { _ in nil }
	var link: (String) -> URL? = { _ in nil }
	var custom: ((_ node: [String: Any], _ context: ViewTreeContext) -> AnyView?)?
}

/// One node and its children, with the modifiers every node takes applied outermost.
struct ViewNodeView: View {
	let node: [String: Any]
	let context: ViewTreeContext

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
			context.custom?(node, context) ?? AnyView(EmptyView())
		}
	}

	@ViewBuilder
	private var children: some View {
		let nodes = node["children"] as? [[String: Any]] ?? []
		ForEach(Array(nodes.enumerated()), id: \.offset) { _, child in
			ViewNodeView(node: child, context: context)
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
		} else if let key = node["image"] as? String, let picture = context.image(key) {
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
	/// fills the padded frame and a link covers all of it; a button handles its own `href`.
	private func modified(_ view: AnyView) -> some View {
		let frame = node["frame"] as? [String: Any] ?? [:]
		let color = viewColor(node["color"])
		return view
			.padding(number(node["padding"]).map { CGFloat($0) } ?? 0)
			.frame(width: number(frame["width"]), height: number(frame["height"]))
			.frame(
				maxWidth: dimension(frame["maxWidth"]),
				maxHeight: dimension(frame["maxHeight"]),
				alignment: alignment(frame["align"])
			)
			.modifier(NodeColor(color: color))
			.background(viewColor(node["background"]) ?? .clear)
			.opacity(number(node["opacity"]) ?? 1)
			.modifier(NodeLink(url: node["type"] as? String == "button" ? nil : (node["href"] as? String).flatMap(context.link)))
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

/// The system colors by the names the config and view trees use.
private let systemColors: [String: Color] = [
	"primary": .primary, "secondary": .secondary, "red": .red, "orange": .orange, "yellow": .yellow,
	"green": .green, "mint": .mint, "teal": .teal, "cyan": .cyan, "blue": .blue, "indigo": .indigo,
	"purple": .purple, "pink": .pink, "brown": .brown, "gray": .gray, "white": .white, "black": .black,
]

/// `value` as a color, or `nil` when it is none of the forms a view tree color takes; a
/// `{ light, dark }` pair follows the appearance the view is drawn in.
func viewColor(_ value: Any?) -> Color? {
	if let name = value as? String {
		return systemColors[name] ?? hexColor(name).map { Color(nsColor: $0) }
	}
	guard let object = value as? [String: Any] else { return nil }
	if let light = paint(object["light"]), let dark = paint(object["dark"]) {
		return Color(nsColor: NSColor(name: nil) { appearance in
			appearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua ? dark : light
		})
	}
	return paint(object).map { Color(nsColor: $0) }
}

/// One color as an `NSColor`: a hex string or sRGB channels; system names resolve through
/// `NSColor` so a `{ light, dark }` pair may mix them with exact colors.
private func paint(_ value: Any?) -> NSColor? {
	if let name = value as? String {
		if let color = systemColors[name] { return NSColor(color) }
		return hexColor(name)
	}
	guard let channels = value as? [String: Any],
		let r = (channels["r"] as? NSNumber)?.doubleValue,
		let g = (channels["g"] as? NSNumber)?.doubleValue,
		let b = (channels["b"] as? NSNumber)?.doubleValue
	else { return nil }
	let alpha = (channels["alpha"] as? NSNumber)?.doubleValue ?? 1
	return NSColor(srgbRed: r, green: g, blue: b, alpha: alpha)
}

/// `#rgb`, `#rrggbb` or `#rrggbbaa` as an sRGB color.
private func hexColor(_ text: String) -> NSColor? {
	guard text.hasPrefix("#") else { return nil }
	var digits = String(text.dropFirst())
	if digits.count == 3 { digits = digits.map { "\($0)\($0)" }.joined() }
	guard digits.count == 6 || digits.count == 8, let value = UInt64(digits, radix: 16) else { return nil }
	let hasAlpha = digits.count == 8
	let channel = { (shift: UInt64) in CGFloat((value >> shift) & 0xFF) / 255 }
	return NSColor(
		srgbRed: channel(hasAlpha ? 24 : 16),
		green: channel(hasAlpha ? 16 : 8),
		blue: channel(hasAlpha ? 8 : 0),
		alpha: hasAlpha ? channel(0) : 1
	)
}
