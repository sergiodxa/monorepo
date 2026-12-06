/**
 * The `clipboard` module: plain text, HTML and PNG images on the general pasteboard,
 * plus its change count so a caller can tell whether anything was copied since it last
 * looked. Images cross the bridge as base64 PNG.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class ClipboardModule: NativeModule {
	let name = "clipboard"

	private var pasteboard: NSPasteboard { .general }

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "readText":
			reply(.value(pasteboard.string(forType: .string)))
		case "writeText":
			guard let text = args.string("text") else { return reply(.invalid("writeText needs text.")) }
			reply(write(text, as: .string))
		case "readHTML":
			reply(.value(pasteboard.string(forType: .html)))
		case "writeHTML":
			guard let html = args.string("html") else { return reply(.invalid("writeHTML needs html.")) }
			pasteboard.clearContents()
			pasteboard.setString(html, forType: .html)
			if let text = args.string("text") { pasteboard.setString(text, forType: .string) }
			reply(.done)
		case "readImage":
			reply(.value(readImage()))
		case "writeImage":
			guard let base64 = args.string("png"), let data = Data(base64Encoded: base64),
				NSImage(data: data) != nil
			else { return reply(.invalid("writeImage needs a base64 PNG.")) }
			pasteboard.clearContents()
			reply(pasteboard.setData(data, forType: .png) ? .done : .error(code: "failed", message: "The pasteboard refused the image."))
		case "clear":
			pasteboard.clearContents()
			reply(.done)
		case "changeCount":
			reply(.value(NSNumber(value: pasteboard.changeCount)))
		default:
			reply(.unknown(name, method))
		}
	}

	private func write(_ value: String, as type: NSPasteboard.PasteboardType) -> NativeReply {
		pasteboard.clearContents()
		return pasteboard.setString(value, forType: type)
			? .done : .error(code: "failed", message: "The pasteboard refused the text.")
	}

	/// The pasteboard's image as base64 PNG, converting TIFF or any other image type
	/// macOS can read, or `nil` when it holds no image.
	private func readImage() -> String? {
		if let png = pasteboard.data(forType: .png) { return png.base64EncodedString() }
		guard let image = NSImage(pasteboard: pasteboard),
			let tiff = image.tiffRepresentation,
			let bitmap = NSBitmapImageRep(data: tiff),
			let png = bitmap.representation(using: .png, properties: [:])
		else { return nil }
		return png.base64EncodedString()
	}
}
