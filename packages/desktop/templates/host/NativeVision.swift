/**
 * The `vision` module: text, barcodes, faces and labels found in an image by the Vision
 * framework on the Mac, and the main subject lifted out as a transparent PNG. Images
 * arrive as base64 bytes or a path; boxes are fractions of the image, origin at the top left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import CoreImage
import Vision

final class VisionModule: NativeModule {
	let name = "vision"

	private static let methods: Set<String> = [
		"detectText", "detectBarcodes", "detectFaces", "classify", "analyze", "liftSubject",
	]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard Self.methods.contains(method) else { return reply(.unknown(name, method)) }
		let job = VisionJob()
		NativeCancellation.track(args) { job.cancel() }
		DispatchQueue.global(qos: .userInitiated).async {
			guard let loaded = NativeImage.loadSized(args) else {
				return reply(.invalid("\(method) needs an image as bytes or a path to an image file."))
			}
			do {
				let answer = try Self.run(method, image: loaded, args: args, job: job)
				reply(job.isCancelled ? .aborted("vision.\(method) was aborted.") : answer)
			} catch {
				reply(
					job.isCancelled
						? .aborted("vision.\(method) was aborted.")
						: .error(code: "failed", message: error.localizedDescription))
			}
		}
	}

	nonisolated private static func run(
		_ method: String, image: NativeImage.Loaded, args: NativeArgs, job: VisionJob
	) throws -> NativeReply {
		let handler = VNImageRequestHandler(cgImage: image.image, options: [:])
		switch method {
		case "detectText":
			let request = textRequest(args)
			try job.perform([request], on: handler)
			return detection(image, ["lines": lines(request)])
		case "detectBarcodes":
			let request = VNDetectBarcodesRequest()
			try job.perform([request], on: handler)
			return detection(image, ["barcodes": barcodes(request)])
		case "detectFaces":
			let request = VNDetectFaceRectanglesRequest()
			try job.perform([request], on: handler)
			return detection(image, ["faces": faces(request)])
		case "classify":
			let request = VNClassifyImageRequest()
			try job.perform([request], on: handler)
			return .value(labels(request, args))
		case "analyze":
			return try analyze(image, handler: handler, args: args, job: job)
		case "liftSubject":
			return try liftSubject(handler: handler, crop: args.bool("crop") ?? true, job: job)
		default:
			return .unknown("vision", method)
		}
	}

	/// Every detection `args` names (`text`, `barcodes`, `faces`, `labels`, each with its
	/// options as an object) run in one `perform`, so the image is read once for all of them.
	nonisolated private static func analyze(
		_ image: NativeImage.Loaded, handler: VNImageRequestHandler, args: NativeArgs, job: VisionJob
	) throws -> NativeReply {
		let textOptions = args.object("text")
		let labelOptions = args.object("labels")
		let text = textOptions.map(textRequest)
		let barcodeRequest = args.object("barcodes") != nil ? VNDetectBarcodesRequest() : nil
		let faceRequest = args.object("faces") != nil ? VNDetectFaceRectanglesRequest() : nil
		let labelRequest = labelOptions != nil ? VNClassifyImageRequest() : nil
		let requests: [VNRequest] = [text, barcodeRequest, faceRequest, labelRequest].compactMap { $0 }
		guard !requests.isEmpty else {
			return .invalid("analyze needs at least one of text, barcodes, faces or labels.")
		}
		try job.perform(requests, on: handler)
		var parts: [String: Any] = [:]
		if let text { parts["text"] = lines(text) }
		if let barcodeRequest { parts["barcodes"] = barcodes(barcodeRequest) }
		if let faceRequest { parts["faces"] = faces(faceRequest) }
		if let labelRequest, let labelOptions { parts["labels"] = labels(labelRequest, labelOptions) }
		return detection(image, parts)
	}

	/// A text request set up from `detectText`'s options.
	nonisolated private static func textRequest(_ options: NativeArgs) -> VNRecognizeTextRequest {
		let request = VNRecognizeTextRequest()
		request.recognitionLevel = options.string("accuracy") == "fast" ? .fast : .accurate
		request.usesLanguageCorrection = options.bool("languageCorrection") ?? true
		if let words = options.strings("customWords") { request.customWords = words }
		if let languages = options.strings("languages"), !languages.isEmpty {
			request.recognitionLanguages = languages
		} else {
			request.automaticallyDetectsLanguage = true
		}
		return request
	}

	nonisolated private static func lines(_ request: VNRecognizeTextRequest) -> [[String: Any]] {
		(request.results ?? []).compactMap { observation -> [String: Any]? in
			guard let candidate = observation.topCandidates(1).first else { return nil }
			return [
				"text": candidate.string,
				"confidence": Double(candidate.confidence),
				"box": box(observation.boundingBox),
			]
		}
	}

	nonisolated private static func barcodes(_ request: VNDetectBarcodesRequest) -> [[String: Any]] {
		(request.results ?? []).map { observation -> [String: Any] in
			[
				"value": (observation.payloadStringValue as Any?) ?? NSNull(),
				"format": format(observation.symbology),
				"box": box(observation.boundingBox),
				"corners": [
					observation.topLeft, observation.topRight, observation.bottomRight,
					observation.bottomLeft,
				].map(point),
			]
		}
	}

	nonisolated private static func faces(_ request: VNDetectFaceRectanglesRequest) -> [[String: Any]] {
		(request.results ?? []).map { observation -> [String: Any] in
			[
				"box": box(observation.boundingBox),
				"roll": (observation.roll?.doubleValue as Any?) ?? NSNull(),
				"yaw": (observation.yaw?.doubleValue as Any?) ?? NSNull(),
				"pitch": (observation.pitch?.doubleValue as Any?) ?? NSNull(),
			]
		}
	}

	/// The labels at or above `minimumConfidence` (default 0.1), most confident first, at
	/// most `limit` (default 10) of them.
	nonisolated private static func labels(
		_ request: VNClassifyImageRequest, _ options: NativeArgs
	) -> [[String: Any]] {
		let minimum = options.number("minimumConfidence") ?? 0.1
		let limit = max(1, options.int("limit") ?? 10)
		return (request.results ?? [])
			.filter { Double($0.confidence) >= minimum }
			.sorted { $0.confidence > $1.confidence }
			.prefix(limit)
			.map { ["label": $0.identifier, "confidence": Double($0.confidence)] }
	}

	/// The subjects on a transparent background with the box they fill in the image, or
	/// `null` when the image has none. The box comes from the full-size mask, so a cropped
	/// PNG drawn at it lines up with the original.
	nonisolated private static func liftSubject(
		handler: VNImageRequestHandler, crop: Bool, job: VisionJob
	) throws -> NativeReply {
		let request = VNGenerateForegroundInstanceMaskRequest()
		try job.perform([request], on: handler)
		guard let result = request.results?.first, !result.allInstances.isEmpty else {
			return .value(NSNull())
		}
		let mask = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
		let width = CVPixelBufferGetWidth(mask)
		let height = CVPixelBufferGetHeight(mask)
		guard let extent = extent(of: mask) else { return .value(NSNull()) }
		let buffer = try result.generateMaskedImage(
			ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: false)
		let ciImage = CIImage(cvPixelBuffer: buffer)
		guard let full = CIContext().createCGImage(ciImage, from: ciImage.extent),
			let lifted = crop ? full.cropping(to: extent) : full,
			let png = NativeImage.png(lifted)
		else { return .error(code: "failed", message: "The subject could not be encoded.") }
		return .value([
			"png": png,
			"box": [
				"x": Double(extent.minX) / Double(width),
				"y": Double(extent.minY) / Double(height),
				"width": Double(extent.width) / Double(width),
				"height": Double(extent.height) / Double(height),
			],
		])
	}

	/// The pixels a mask covers, top-left origin, or `nil` when it covers none. A mask in a
	/// format other than one float per pixel counts as covering the whole image.
	nonisolated private static func extent(of mask: CVPixelBuffer) -> CGRect? {
		let width = CVPixelBufferGetWidth(mask)
		let height = CVPixelBufferGetHeight(mask)
		guard CVPixelBufferGetPixelFormatType(mask) == kCVPixelFormatType_OneComponent32Float else {
			return CGRect(x: 0, y: 0, width: width, height: height)
		}
		CVPixelBufferLockBaseAddress(mask, .readOnly)
		defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
		guard let base = CVPixelBufferGetBaseAddress(mask) else { return nil }
		let rowBytes = CVPixelBufferGetBytesPerRow(mask)
		var minX = width
		var minY = height
		var maxX = -1
		var maxY = -1
		for y in 0..<height {
			let row = base.advanced(by: y * rowBytes).assumingMemoryBound(to: Float32.self)
			for x in 0..<width where row[x] > 0 {
				minX = min(minX, x)
				maxX = max(maxX, x)
				minY = min(minY, y)
				maxY = max(maxY, y)
			}
		}
		guard maxX >= 0 else { return nil }
		return CGRect(x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1)
	}

	/// What a detection answers: its lists beside the source image's upright pixel size.
	nonisolated private static func detection(_ image: NativeImage.Loaded, _ parts: [String: Any]) -> NativeReply {
		.value(parts.merging(["width": image.width, "height": image.height]) { part, _ in part })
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

	/// Vision's normalized point, origin at the bottom left, with the origin at the top left.
	nonisolated static func point(_ point: CGPoint) -> [String: Double] {
		["x": Double(point.x), "y": Double(1 - point.y)]
	}

	/// The kebab-case name TypeScript's `BarcodeFormat` lists; a symbology a later macOS adds
	/// arrives as its lowercased name.
	nonisolated private static func format(_ symbology: VNBarcodeSymbology) -> String {
		let names: [VNBarcodeSymbology: String] = [
			.aztec: "aztec", .codabar: "codabar", .code39: "code39", .code39Checksum: "code39-checksum",
			.code39FullASCII: "code39-full-ascii", .code39FullASCIIChecksum: "code39-full-ascii-checksum",
			.code93: "code93", .code93i: "code93i", .code128: "code128", .dataMatrix: "data-matrix",
			.ean8: "ean8", .ean13: "ean13", .gs1DataBar: "gs1-databar",
			.gs1DataBarExpanded: "gs1-databar-expanded", .gs1DataBarLimited: "gs1-databar-limited",
			.i2of5: "i2of5", .i2of5Checksum: "i2of5-checksum", .itf14: "itf14",
			.microPDF417: "micro-pdf417", .microQR: "micro-qr", .pdf417: "pdf417", .qr: "qr", .upce: "upce",
		]
		if let name = names[symbology] { return name }
		if #available(macOS 15, *), symbology == .msiPlessey { return "msi-plessey" }
		return symbology.rawValue.replacingOccurrences(of: "VNBarcodeSymbology", with: "").lowercased()
	}
}

/// The Vision requests one call is running, so an aborted signal cancels them mid-flight and
/// requests started after the abort never run.
final class VisionJob: @unchecked Sendable {
	private let lock = NSLock()
	private var requests: [VNRequest] = []
	private var cancelled = false

	var isCancelled: Bool {
		lock.lock()
		defer { lock.unlock() }
		return cancelled
	}

	/// Runs `requests` together on `handler` as the job's current work; throws
	/// `CancellationError` when the call was aborted before they start.
	func perform(_ requests: [VNRequest], on handler: VNImageRequestHandler) throws {
		lock.lock()
		self.requests = requests
		let skip = cancelled
		lock.unlock()
		if skip { throw CancellationError() }
		try handler.perform(requests)
	}

	/// Marks the job aborted and cancels the requests in flight.
	func cancel() {
		lock.lock()
		cancelled = true
		let current = requests
		lock.unlock()
		current.forEach { $0.cancel() }
	}
}
