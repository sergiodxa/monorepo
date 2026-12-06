/**
 * The built-in layout's styles and the colors view trees use: system color names, hex
 * strings, sRGB channels and `{ light, dark }` pairs, read from JSON into SwiftUI colors,
 * and the images the build bundled, read from the extension's resources by key.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import AppKit
import SwiftUI

/// The styles `config.widgets.<kind>.view` gives the built-in layout; a widget without
/// styles keeps the system's tertiary fill, the primary text color and the system accent.
struct WidgetStyleSpec {
	let symbol: String?
	let tint: Color?
	let background: Any?
	/// Image keys and where the build put each file, from the extension's resources.
	let images: [String: String]

	init(json: String) {
		let style = (json.data(using: .utf8).flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]) ?? [:]
		symbol = style["symbol"] as? String
		tint = widgetColor(style["tint"])
		background = style["background"]
		images = style["images"] as? [String: String] ?? [:]
	}

	/// A color, a top-to-bottom gradient, a bundled image filling the widget, or the default fill.
	@ViewBuilder
	var backgroundView: some View {
		if let color = widgetColor(background) {
			color
		} else if let spec = background as? [String: Any], let stops = spec["gradient"] as? [Any] {
			LinearGradient(colors: stops.compactMap(widgetColor), startPoint: .top, endPoint: .bottom)
		} else if let spec = background as? [String: Any], let key = spec["image"] as? String,
			let image = widgetImage(key, in: images)
		{
			Image(nsImage: image).resizable().scaledToFill()
		} else {
			Rectangle().fill(.fill.tertiary)
		}
	}
}

/// The system colors by the names the config and view trees use.
private let systemColors: [String: Color] = [
	"primary": .primary, "secondary": .secondary, "red": .red, "orange": .orange, "yellow": .yellow,
	"green": .green, "mint": .mint, "teal": .teal, "cyan": .cyan, "blue": .blue, "indigo": .indigo,
	"purple": .purple, "pink": .pink, "brown": .brown, "gray": .gray, "white": .white, "black": .black,
]

/// `value` as a color, or `nil` when it is none of the forms a widget color takes; a
/// `{ light, dark }` pair follows the appearance the widget is drawn in.
func widgetColor(_ value: Any?) -> Color? {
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

/// The bundled image `key` names, or `nil` for a key the widget's `images` does not declare.
func widgetImage(_ key: String, in images: [String: String]) -> NSImage? {
	guard let path = images[key], let resources = Bundle.main.resourceURL else { return nil }
	return NSImage(contentsOf: resources.appendingPathComponent(path))
}
