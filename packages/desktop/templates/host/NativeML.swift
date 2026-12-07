/**
 * The `ml` module: Core ML models loaded by id, their inputs and outputs as JSON. A source
 * model compiles once per launch and file version, shared by every load of it, and each
 * load keeps its own configured model until `close`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import CoreImage
import CoreML

final class MLModule: NativeModule {
	let name = "ml"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "load": load(args, reply)
		case "predict": predict(args, reply)
		case "close":
			guard let id = args.string("id") else { return reply(.invalid("close needs a model id.")) }
			Task {
				await MLModels.shared.close(id)
				reply(.done)
			}
		default: reply(.unknown(name, method))
		}
	}

	/// Compiles and loads the model at `path` with its configuration, answering its id with
	/// the features, metadata and classifier labels a caller builds inputs from.
	private func load(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let path = args.string("path") else { return reply(.invalid("load needs a model path.")) }
		guard let url = Self.modelURL(path) else {
			return reply(.invalid("\(path) resolves outside the app's public folder."))
		}
		let configuration = MLModelConfiguration()
		if let name = args.string("computeUnits") {
			guard let units = Self.computeUnits(name) else {
				return reply(.invalid("computeUnits is all, cpuOnly, cpuAndGPU or cpuAndNeuralEngine."))
			}
			configuration.computeUnits = units
		}
		if let low = args.bool("allowLowPrecisionGpu") { configuration.allowLowPrecisionAccumulationOnGPU = low }
		let task = Task {
			guard FileManager.default.fileExists(atPath: url.path) else {
				return reply(.error(code: "not-found", message: "There is no model at \(url.path)."))
			}
			do {
				let compiled = try await MLModels.shared.compiled(url)
				let model = try await MLModel.load(contentsOf: compiled, configuration: configuration)
				try Task.checkCancellation()
				var value = Self.describe(model.modelDescription)
				value["id"] = await MLModels.shared.add(model)
				reply(.value(value))
			} catch {
				reply(Self.failure(error))
			}
		}
		NativeCancellation.track(args) { task.cancel() }
	}

	/// Runs the model `id` on `inputs`, converted to the types its description expects.
	private func predict(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let id = args.string("id") else { return reply(.invalid("predict needs a model id.")) }
		guard let inputs = args.object("inputs") else { return reply(.invalid("predict needs inputs.")) }
		let task = Task {
			guard let model = await MLModels.shared.model(id) else {
				return reply(.error(code: "not-found", message: "The model is closed."))
			}
			do {
				let features = try Self.features(inputs, model.modelDescription)
				let output = try await model.prediction(from: features)
				var values: [String: Any] = [:]
				for name in output.featureNames {
					if let value = output.featureValue(for: name) { values[name] = Self.json(value) }
				}
				reply(.value(values))
			} catch {
				reply(Self.failure(error))
			}
		}
		NativeCancellation.track(args) { task.cancel() }
	}

	/// An absolute or `~` path as given; a relative one inside `Resources/assets`, where the
	/// build copies the app's public folder, or `nil` when it climbs out of it.
	nonisolated private static func modelURL(_ path: String) -> URL? {
		if path.hasPrefix("/") || path.hasPrefix("~") { return expandedFileURL(path) }
		guard let resources = Bundle.main.resourceURL else { return nil }
		let base = resources.appendingPathComponent("assets", isDirectory: true).standardizedFileURL
		let file = base.appendingPathComponent(path).standardizedFileURL
		return file.path.hasPrefix(base.path + "/") ? file : nil
	}

	nonisolated private static func computeUnits(_ name: String) -> MLComputeUnits? {
		switch name {
		case "all": return .all
		case "cpuOnly": return .cpuOnly
		case "cpuAndGPU": return .cpuAndGPU
		case "cpuAndNeuralEngine": return .cpuAndNeuralEngine
		default: return nil
		}
	}

	/// An input Core ML cannot take as `invalid`, a cancelled call as `aborted`, and any
	/// other error, such as a model that fails to compile, as `failed`.
	nonisolated private static func failure(_ error: Error) -> NativeReply {
		if let input = error as? MLInputError { return .invalid(input.message) }
		if error is CancellationError { return .error(code: "aborted", message: "The call was aborted.") }
		return .error(code: "failed", message: error.localizedDescription)
	}

	/// Each input as a feature of the type the model expects: numbers, strings, multi-arrays
	/// from a flat or nested number array or `{ shape, data }`, images from base64 or a path,
	/// and dictionaries from an object.
	nonisolated private static func features(_ inputs: [String: Any], _ description: MLModelDescription) throws -> MLFeatureProvider {
		var values: [String: MLFeatureValue] = [:]
		for (name, feature) in description.inputDescriptionsByName {
			guard let input = inputs[name] else {
				if feature.isOptional { continue }
				throw MLInputError(message: "The model needs the input \(name).")
			}
			values[name] = try value(input, for: feature, name: name)
		}
		return try MLDictionaryFeatureProvider(dictionary: values)
	}

	nonisolated private static func value(_ input: Any, for feature: MLFeatureDescription, name: String) throws -> MLFeatureValue {
		switch feature.type {
		case .double:
			guard let number = input as? NSNumber else { throw MLInputError(message: "\(name) is a number.") }
			return MLFeatureValue(double: number.doubleValue)
		case .int64:
			guard let number = input as? NSNumber else { throw MLInputError(message: "\(name) is an integer.") }
			return MLFeatureValue(int64: number.int64Value)
		case .string:
			guard let text = input as? String else { throw MLInputError(message: "\(name) is a string.") }
			return MLFeatureValue(string: text)
		case .multiArray:
			let object = input as? [String: Any]
			let numbers = flatten(object?["data"] ?? input)
			let shape =
				(object?["shape"] as? [NSNumber])
				?? feature.multiArrayConstraint?.shape
				?? [NSNumber(value: numbers.count)]
			let count = shape.reduce(1) { $0 * $1.intValue }
			guard count == numbers.count else {
				throw MLInputError(message: "\(name) needs \(count) numbers for shape \(shape), got \(numbers.count).")
			}
			let dataType = feature.multiArrayConstraint?.dataType ?? .double
			let array = try MLMultiArray(shape: shape, dataType: dataType)
			for (index, number) in numbers.enumerated() { array[index] = NSNumber(value: number) }
			return MLFeatureValue(multiArray: array)
		case .image:
			let source: NativeArgs = (input as? [String: Any]) ?? ["image": input]
			guard let image = NativeImage.load(source), let constraint = feature.imageConstraint else {
				throw MLInputError(message: "\(name) is an image as base64 or { path }.")
			}
			return try MLFeatureValue(cgImage: image, constraint: constraint, options: nil)
		case .dictionary:
			guard let object = input as? [String: NSNumber] else {
				throw MLInputError(message: "\(name) is an object of numbers.")
			}
			return try MLFeatureValue(dictionary: object)
		default:
			throw MLInputError(message: "\(name) has a feature type this module does not convert.")
		}
	}

	/// A nested number array read in row-major order.
	nonisolated private static func flatten(_ value: Any) -> [Double] {
		if let number = value as? NSNumber { return [number.doubleValue] }
		if let array = value as? [Any] { return array.flatMap(flatten) }
		return []
	}

	/// A multi-array's elements in row-major order as little-endian 32-bit floats, base64
	/// encoded, which the page reads straight into a `Float32Array`.
	nonisolated private static func float32Base64(_ array: MLMultiArray) -> String {
		var floats = (0..<array.count).map { array[$0].floatValue.bitPattern.littleEndian }
		return Data(bytes: &floats, count: floats.count * MemoryLayout<UInt32>.size).base64EncodedString()
	}

	/// A feature as JSON: multi-arrays as `{ shape, float32 }`, images as base64 PNG,
	/// dictionaries as objects with string keys.
	nonisolated private static func json(_ value: MLFeatureValue) -> Any {
		switch value.type {
		case .double: return value.doubleValue
		case .int64: return value.int64Value
		case .string: return value.stringValue
		case .multiArray:
			guard let array = value.multiArrayValue else { return NSNull() }
			return ["shape": array.shape.map(\.intValue), "float32": float32Base64(array)]
		case .dictionary:
			var object: [String: Any] = [:]
			for (key, number) in value.dictionaryValue { object["\(key)"] = number.doubleValue }
			return object
		case .image:
			guard let buffer = value.imageBufferValue else { return NSNull() }
			let image = CIImage(cvPixelBuffer: buffer)
			guard let cgImage = CIContext().createCGImage(image, from: image.extent) else { return NSNull() }
			return NativeImage.png(cgImage) ?? NSNull()
		default:
			return NSNull()
		}
	}

	nonisolated private static func describe(_ description: MLModelDescription) -> [String: Any] {
		func features(_ list: [String: MLFeatureDescription]) -> [[String: Any]] {
			list.values.sorted { $0.name < $1.name }.map { feature in
				var entry: [String: Any] = ["name": feature.name, "type": typeName(feature.type), "optional": feature.isOptional]
				if let array = feature.multiArrayConstraint {
					entry["shape"] = array.shape.map(\.intValue)
					if let dataType = dataTypeName(array.dataType) { entry["dataType"] = dataType }
				}
				if let image = feature.imageConstraint {
					entry["width"] = image.pixelsWide
					entry["height"] = image.pixelsHigh
				}
				return entry
			}
		}
		let metadata = description.metadata
		func text(_ key: MLModelMetadataKey) -> Any { metadata[key] as? String ?? NSNull() }
		var classifier: Any = NSNull()
		if let labels = description.classLabels, !labels.isEmpty {
			classifier = [
				"labels": labels.map { label -> Any in (label as? NSNumber)?.intValue ?? "\(label)" },
				"predictedFeature": description.predictedFeatureName ?? NSNull(),
				"probabilitiesFeature": description.predictedProbabilitiesName ?? NSNull(),
			] as [String: Any]
		}
		return [
			"inputs": features(description.inputDescriptionsByName),
			"outputs": features(description.outputDescriptionsByName),
			"metadata": [
				"description": text(.description),
				"author": text(.author),
				"version": text(.versionString),
				"license": text(.license),
			],
			"classifier": classifier,
		]
	}

	nonisolated private static func dataTypeName(_ type: MLMultiArrayDataType) -> String? {
		switch type {
		case .float16: return "float16"
		case .float32: return "float32"
		case .double: return "double"
		case .int32: return "int32"
		default: return nil
		}
	}

	nonisolated private static func typeName(_ type: MLFeatureType) -> String {
		switch type {
		case .double: return "double"
		case .int64: return "int64"
		case .string: return "string"
		case .multiArray: return "multiArray"
		case .image: return "image"
		case .dictionary: return "dictionary"
		case .sequence: return "sequence"
		default: return "unknown"
		}
	}
}

/// An input the model cannot take, answered as `invalid`.
struct MLInputError: Error {
	let message: String
}

/// Compiled models by source file version, and loaded models by id. Each compile runs once
/// while every load of the same file waits on it, and other models load meanwhile.
actor MLModels {
	static let shared = MLModels()

	private var compiling: [String: Task<URL, Error>] = [:]
	private var models: [String: MLModel] = [:]
	private var counter = 0

	/// The compiled model for `url`; a `.mlmodelc` is already compiled. Editing the source
	/// file changes its modification date, so the next load compiles the new version.
	func compiled(_ url: URL) async throws -> URL {
		if url.pathExtension == "mlmodelc" { return url }
		let modified = (try? url.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate
		let key = "\(url.path)@\(modified?.timeIntervalSince1970 ?? 0)"
		if let task = compiling[key] { return try await task.value }
		let task = Task { try await MLModel.compileModel(at: url) }
		compiling[key] = task
		do {
			return try await task.value
		} catch {
			compiling[key] = nil
			throw error
		}
	}

	func add(_ model: MLModel) -> String {
		counter += 1
		let id = "ml\(counter)"
		models[id] = model
		return id
	}

	func model(_ id: String) -> MLModel? { models[id] }

	func close(_ id: String) { models.removeValue(forKey: id) }
}
