/**
 * The `clipboard` module: plain text, HTML, PNG images and file paths on the general
 * pasteboard. One `write` puts every format a copy offers on the pasteboard together,
 * and `formats` names what is there without reading it. Images cross as base64 PNG.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class ClipboardModule: NativeModule {
	let name = "clipboard"

	private var pasteboard: NSPasteboard { .general }

	/// The eight bytes every PNG file starts with.
	private static let pngSignature = Data([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "readText":
			reply(.value(pasteboard.string(forType: .string)))
		case "readHTML":
			reply(.value(pasteboard.string(forType: .html)))
		case "readImage":
			reply(.value(readImage()))
		case "readFiles":
			reply(.value(readFiles().map(\.path)))
		case "formats":
			reply(.value(formats()))
		case "write":
			reply(write(args))
		case "clear":
			pasteboard.clearContents()
			reply(.done)
		case "changeCount":
			reply(.value(NSNumber(value: pasteboard.changeCount)))
		default:
			reply(.unknown(name, method))
		}
	}

	/// Validates every format before clearing the pasteboard, so a refused write leaves
	/// the previous contents in place. Text, HTML and the image share one item; each
	/// file is an item of its own, as Finder writes them.
	private func write(_ args: NativeArgs) -> NativeReply {
		let text = args.string("text")
		let html = args.string("html")
		var png: Data?
		if let image = args.string("image") {
			guard let data = Data(base64Encoded: image), data.starts(with: Self.pngSignature),
				NSImage(data: data) != nil
			else { return .invalid("The image must be a base64 PNG.") }
			png = data
		}
		var files: [URL] = []
		if let paths = args.strings("files") {
			files = paths.map { URL(fileURLWithPath: ($0 as NSString).expandingTildeInPath) }
			if let missing = files.first(where: { !FileManager.default.fileExists(atPath: $0.path) }) {
				return .error(code: "not-found", message: "No file at \(missing.path).")
			}
		}
		if text == nil, html == nil, png == nil, files.isEmpty {
			return .invalid("write needs text, html, image or files.")
		}
		var objects: [NSPasteboardWriting] = []
		if text != nil || html != nil || png != nil {
			let item = NSPasteboardItem()
			if let text { item.setString(text, forType: .string) }
			if let html { item.setString(html, forType: .html) }
			if let png { item.setData(png, forType: .png) }
			objects.append(item)
		}
		objects.append(contentsOf: files.map { $0 as NSURL })
		pasteboard.clearContents()
		return pasteboard.writeObjects(objects)
			? .done : .error(code: "failed", message: "The pasteboard refused the contents.")
	}

	/// The formats on the pasteboard, in a fixed order, read from its types alone.
	private func formats() -> [String] {
		var found: [String] = []
		let types = pasteboard.types ?? []
		if types.contains(.string) { found.append("text") }
		if types.contains(.html) { found.append("html") }
		if NSImage.canInit(with: pasteboard) { found.append("image") }
		if pasteboard.canReadObject(forClasses: [NSURL.self], options: fileURLsOnly) {
			found.append("files")
		}
		return found
	}

	private var fileURLsOnly: [NSPasteboard.ReadingOptionKey: Any] {
		[.urlReadingFileURLsOnly: true]
	}

	/// The file URLs on the pasteboard, empty when it holds none.
	private func readFiles() -> [URL] {
		pasteboard.readObjects(forClasses: [NSURL.self], options: fileURLsOnly) as? [URL] ?? []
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
