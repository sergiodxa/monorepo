/**
 * Images across the bridge: the `vision`, `ml`, `maps` and `pdf` modules read an image a
 * call names as base64 or a file path, and answer drawings as base64 PNG, so every module
 * decodes and encodes pictures the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import AppKit
import ImageIO

enum NativeImage {
	/// The image in `args`: `image` as base64 bytes of any format ImageIO reads, or `path`
	/// as a file, with a leading `~` expanded. `nil` when neither decodes.
	nonisolated static func load(_ args: NativeArgs) -> CGImage? {
		if let base64 = args.string("image") {
			let trimmed = base64.split(separator: ",", maxSplits: 1).last.map(String.init) ?? base64
			guard let data = Data(base64Encoded: trimmed, options: .ignoreUnknownCharacters) else { return nil }
			return decode(data)
		}
		if let path = args.string("path"), let data = try? Data(contentsOf: expandedFileURL(path)) {
			return decode(data)
		}
		return nil
	}

	/// The first frame of `data`, upright, as ImageIO decodes it.
	nonisolated static func decode(_ data: Data) -> CGImage? {
		guard let source = CGImageSourceCreateWithData(data as CFData, nil) else { return nil }
		let options: [CFString: Any] = [
			kCGImageSourceCreateThumbnailFromImageAlways: true,
			kCGImageSourceCreateThumbnailWithTransform: true,
			kCGImageSourceThumbnailMaxPixelSize: 8192,
		]
		return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
			?? CGImageSourceCreateImageAtIndex(source, 0, nil)
	}

	/// `image` as base64 PNG.
	nonisolated static func png(_ image: CGImage) -> String? {
		let bitmap = NSBitmapImageRep(cgImage: image)
		return bitmap.representation(using: .png, properties: [:])?.base64EncodedString()
	}

	/// Draws into a transparent bitmap of `width` × `height` points at `scale` pixels per
	/// point, origin at the bottom left, and answers it as base64 PNG.
	nonisolated static func render(
		width: Double, height: Double, scale: Double, _ draw: (CGContext) -> Void
	) -> String? {
		let pixelsWide = Int((width * scale).rounded())
		let pixelsHigh = Int((height * scale).rounded())
		guard pixelsWide > 0, pixelsHigh > 0,
			let context = CGContext(
				data: nil, width: pixelsWide, height: pixelsHigh, bitsPerComponent: 8, bytesPerRow: 0,
				space: CGColorSpace(name: CGColorSpace.sRGB)!,
				bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
			)
		else { return nil }
		context.scaleBy(x: CGFloat(scale), y: CGFloat(scale))
		draw(context)
		guard let image = context.makeImage() else { return nil }
		return png(image)
	}
}
