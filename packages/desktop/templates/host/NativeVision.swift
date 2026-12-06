/**
 * The `vision` module: text, barcodes, faces and labels found in an image by the Vision
 * framework on the Mac, and the main subject lifted out as a transparent PNG. Images
 * arrive as base64 or a path; boxes are fractions of the image, origin at the top left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import CoreImage
import Vision

final class VisionModule: NativeModule {
	let name = "vision"

	private static let methods: Set<String> = [
		"recognizeText", "detectBarcodes", "detectFaces", "classify", "liftSubject",
	]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard Self.methods.contains(method) else { return reply(.unknown(name, method)) }
		DispatchQueue.global(qos: .userInitiated).async {
			guard let image = NativeImage.load(args) else {
				return reply(.invalid("\(method) needs an image as base64 or a path to an image file."))
			}
			do {
				reply(try Self.run(method, image: image, args: args))
			} catch {
				reply(.error(code: "failed", message: error.localizedDescription))
			}
		}
	}

	nonisolated private static func run(_ method: String, image: CGImage, args: NativeArgs) throws -> NativeReply {
		let handler = VNImageRequestHandler(cgImage: image, options: [:])
		switch method {
		case "recognizeText":
			let request = VNRecognizeTextRequest()
			request.recognitionLevel = args.string("level") == "fast" ? .fast : .accurate
			request.usesLanguageCorrection = true
			if let languages = args.strings("languages"), !languages.isEmpty {
				request.recognitionLanguages = languages
			} else {
				request.automaticallyDetectsLanguage = true
			}
			try handler.perform([request])
			return .value(
				(request.results ?? []).compactMap { observation -> [String: Any]? in
					guard let candidate = observation.topCandidates(1).first else { return nil }
					return [
						"text": candidate.string,
						"confidence": Double(candidate.confidence),
						"box": box(observation.boundingBox),
					]
				})
		case "detectBarcodes":
			let request = VNDetectBarcodesRequest()
			try handler.perform([request])
			return .value(
				(request.results ?? []).map { observation -> [String: Any] in
					[
						"payload": observation.payloadStringValue ?? NSNull(),
						"symbology": symbology(observation.symbology),
						"box": box(observation.boundingBox),
					]
				})
		case "detectFaces":
			let request = VNDetectFaceRectanglesRequest()
			try handler.perform([request])
			return .value(
				(request.results ?? []).map { observation -> [String: Any] in
					[
						"box": box(observation.boundingBox),
						"confidence": Double(observation.confidence),
						"roll": observation.roll?.doubleValue ?? NSNull(),
						"yaw": observation.yaw?.doubleValue ?? NSNull(),
					]
				})
		case "classify":
			let request = VNClassifyImageRequest()
			try handler.perform([request])
			let minimum = args.number("minimumConfidence") ?? 0.1
			let limit = max(1, args.int("limit") ?? 10)
			let labels = (request.results ?? [])
				.filter { Double($0.confidence) >= minimum }
				.sorted { $0.confidence > $1.confidence }
				.prefix(limit)
			return .value(labels.map { ["label": $0.identifier, "confidence": Double($0.confidence)] })
		case "liftSubject":
			let request = VNGenerateForegroundInstanceMaskRequest()
			try handler.perform([request])
			guard let result = request.results?.first, !result.allInstances.isEmpty else {
				return .error(code: "not-found", message: "The image has no subject to lift.")
			}
			let buffer = try result.generateMaskedImage(
				ofInstances: result.allInstances, from: handler,
				croppedToInstancesExtent: args.bool("crop") ?? true)
			let ciImage = CIImage(cvPixelBuffer: buffer)
			guard let cgImage = CIContext().createCGImage(ciImage, from: ciImage.extent),
				let png = NativeImage.png(cgImage)
			else { return .error(code: "failed", message: "The subject could not be encoded.") }
			return .value(png)
		default:
			return .unknown("vision", method)
		}
	}

	/// Vision's normalized rectangle, origin at the bottom left, as fractions of the image
	/// with the origin at the top left, the way a page lays it out.
	nonisolated static func box(_ rect: CGRect) -> [String: Double] {
		[
			"x": Double(rect.minX),
			"y": Double(1 - rect.maxY),
			"width": Double(rect.width),
			"height": Double(rect.height),
		]
	}

	/// `VNBarcodeSymbologyQR` as `qr`, `VNBarcodeSymbologyEAN13` as `ean13`.
	nonisolated private static func symbology(_ symbology: VNBarcodeSymbology) -> String {
		symbology.rawValue.replacingOccurrences(of: "VNBarcodeSymbology", with: "").lowercased()
	}
}
