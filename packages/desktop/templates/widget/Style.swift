/**
 * The built-in layout's styles, read from JSON with the shared view tree colors, and the
 * images the build bundled, read from the extension's resources by key.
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
		tint = viewColor(style["tint"])
		background = style["background"]
		images = style["images"] as? [String: String] ?? [:]
	}

	/// A color, a top-to-bottom gradient, a bundled image filling the widget, or the default fill.
	@ViewBuilder
	var backgroundView: some View {
		if let color = viewColor(background) {
			color
		} else if let spec = background as? [String: Any], let stops = spec["gradient"] as? [Any] {
			LinearGradient(colors: stops.compactMap(viewColor), startPoint: .top, endPoint: .bottom)
		} else if let spec = background as? [String: Any], let key = spec["image"] as? String,
			let image = widgetImage(key, in: images)
		{
			Image(nsImage: image).resizable().scaledToFill()
		} else {
			Rectangle().fill(.fill.tertiary)
		}
	}
}

/// The bundled image `key` names, or `nil` for a key the widget's `images` does not declare.
func widgetImage(_ key: String, in images: [String: String]) -> NSImage? {
	guard let path = images[key], let resources = Bundle.main.resourceURL else { return nil }
	return NSImage(contentsOf: resources.appendingPathComponent(path))
}
