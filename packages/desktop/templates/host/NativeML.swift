/**
 * The `ml` module: predictions from a Core ML model on disk, its inputs and outputs as
 * JSON. An `.mlmodel` or `.mlpackage` compiles once per launch and stays loaded, so the
 * next prediction with the same model costs only the prediction.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import CoreImage
import CoreML

final class MLModule: NativeModule {
	let name = "ml"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard method == "predict" || method == "describe" || method == "unload" else {
			return reply(.unknown(name, method))
		}
		guard let path = args.string("model") else { return reply(.invalid("\(method) needs a model path.")) }
		let url = expandedFileURL(path)
		if method == "unload" {
			MLModels.shared.unload(url)
			return reply(.done)
		}
		DispatchQueue.global(qos: .userInitiated).async {
			do {
				let model = try MLModels.shared.load(url)
				if method == "describe" { return reply(.value(Self.describe(model.modelDescription))) }
				guard let inputs = args.object("inputs") else { return reply(.invalid("predict needs inputs.")) }
				let features = try Self.features(inputs, model.modelDescription)
				let output = try model.prediction(from: features)
				var values: [String: Any] = [:]
				for name in output.featureNames {
					if let value = output.featureValue(for: name) { values[name] = Self.json(value) }
				}
				reply(.value(values))
			} catch let error as MLInputError {
				reply(.invalid(error.message))
			} catch {
				let notFound = (error as NSError).code == NSFileReadNoSuchFileError || !FileManager.default.fileExists(atPath: url.path)
				reply(.error(code: notFound ? "not-found" : "failed", message: error.localizedDescription))
			}
		}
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

	/// A feature as JSON: multi-arrays as `{ shape, data }`, images as base64 PNG,
	/// dictionaries as objects with string keys.
	nonisolated private static func json(_ value: MLFeatureValue) -> Any {
		switch value.type {
		case .double: return value.doubleValue
		case .int64: return value.int64Value
		case .string: return value.stringValue
		case .multiArray:
			guard let array = value.multiArrayValue else { return NSNull() }
			return [
				"shape": array.shape.map(\.intValue),
				"data": (0..<array.count).map { array[$0].doubleValue },
			]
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
				if let shape = feature.multiArrayConstraint?.shape { entry["shape"] = shape.map(\.intValue) }
				if let image = feature.imageConstraint {
					entry["width"] = image.pixelsWide
					entry["height"] = image.pixelsHigh
				}
				return entry
			}
		}
		let metadata = description.metadata
		return [
			"inputs": features(description.inputDescriptionsByName),
			"outputs": features(description.outputDescriptionsByName),
			"description": metadata[.description] as? String ?? NSNull(),
			"author": metadata[.author] as? String ?? NSNull(),
		]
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

/// Loaded models by source path, compiled into a temporary folder once per launch.
final class MLModels: @unchecked Sendable {
	static let shared = MLModels()

	private let lock = NSLock()
	private var models: [String: MLModel] = [:]

	func load(_ url: URL) throws -> MLModel {
		lock.lock()
		defer { lock.unlock() }
		if let model = models[url.path] { return model }
		let compiled = url.pathExtension == "mlmodelc" ? url : try MLModel.compileModel(at: url)
		let model = try MLModel(contentsOf: compiled)
		models[url.path] = model
		return model
	}

	func unload(_ url: URL) {
		lock.lock()
		defer { lock.unlock() }
		models.removeValue(forKey: url.path)
	}
}
