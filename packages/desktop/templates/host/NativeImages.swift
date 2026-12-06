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
	/// A decoded image and its source's upright size in pixels. The size differs from the
	/// image's own when a source over 8192 pixels was scaled to fit, so a fraction of the
	/// image maps back to the source's pixels.
	struct Loaded {
		let image: CGImage
		let width: Int
		let height: Int
	}

	/// The image in `args`: `image` as base64 bytes of any format ImageIO reads, or `path`
	/// as a file, with a leading `~` expanded. `nil` when neither decodes.
	nonisolated static func load(_ args: NativeArgs) -> CGImage? {
		loadSized(args)?.image
	}

	/// The image in `args`, as `load` reads it, with its source's upright pixel size.
	nonisolated static func loadSized(_ args: NativeArgs) -> Loaded? {
		if let base64 = args.string("image") {
			let trimmed = base64.split(separator: ",", maxSplits: 1).last.map(String.init) ?? base64
			guard let data = Data(base64Encoded: trimmed, options: .ignoreUnknownCharacters) else { return nil }
			return decodeSized(data)
		}
		if let path = args.string("path"), let data = try? Data(contentsOf: expandedFileURL(path)) {
			return decodeSized(data)
		}
		return nil
	}

	/// The first frame of `data`, upright, as ImageIO decodes it.
	nonisolated static func decode(_ data: Data) -> CGImage? {
		decodeSized(data)?.image
	}

	/// The first frame of `data`, upright and at most 8192 pixels on its long side, with the
	/// frame's full upright size: EXIF orientations 5 to 8 swap its stored width and height.
	nonisolated static func decodeSized(_ data: Data) -> Loaded? {
		guard let source = CGImageSourceCreateWithData(data as CFData, nil) else { return nil }
		let options: [CFString: Any] = [
			kCGImageSourceCreateThumbnailFromImageAlways: true,
			kCGImageSourceCreateThumbnailWithTransform: true,
			kCGImageSourceThumbnailMaxPixelSize: 8192,
		]
		guard
			let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
				?? CGImageSourceCreateImageAtIndex(source, 0, nil)
		else { return nil }
		let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any] ?? [:]
		guard let width = (properties[kCGImagePropertyPixelWidth] as? NSNumber)?.intValue,
			let height = (properties[kCGImagePropertyPixelHeight] as? NSNumber)?.intValue
		else { return Loaded(image: image, width: image.width, height: image.height) }
		let orientation = (properties[kCGImagePropertyOrientation] as? NSNumber)?.intValue ?? 1
		return orientation >= 5
			? Loaded(image: image, width: height, height: width)
			: Loaded(image: image, width: width, height: height)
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
