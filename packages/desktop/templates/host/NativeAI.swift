/**
 * The `ai` module: Apple's on-device language model through the Foundation Models
 * framework, for text, JSON matching a schema, streamed text and sessions that remember
 * their turns. Below macOS 26, or on a Mac without Apple Intelligence, calls fail plainly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

#if canImport(FoundationModels)
import FoundationModels
#endif

final class AIModule: NativeModule {
	let name = "ai"

	/// Sessions by id, as `LanguageModelSession`, kept until `closeSession`.
	private var sessions: [String: AnyObject] = [:]
	/// Running streams by id, so `cancel` can stop one.
	private var streams: [String: Task<Void, Never>] = [:]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		if method == "cancel" {
			guard let id = args.string("id") else { return reply(.invalid("cancel needs an id.")) }
			streams.removeValue(forKey: id)?.cancel()
			return reply(.done)
		}
		if method == "closeSession" {
			guard let id = args.string("id") else { return reply(.invalid("closeSession needs an id.")) }
			sessions.removeValue(forKey: id)
			return reply(.done)
		}
		#if canImport(FoundationModels)
		if #available(macOS 26.0, *) {
			return run(method, args, reply)
		}
		#endif
		if method == "availability" { return reply(.value(["available": false, "reason": "unsupported-os"])) }
		guard ["generate", "generateObject", "stream", "createSession"].contains(method) else {
			return reply(.unknown(name, method))
		}
		reply(.error(code: "unsupported", message: "On-device language models need macOS 26 or later."))
	}

	#if canImport(FoundationModels)
	@available(macOS 26.0, *)
	private func run(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let model = SystemLanguageModel.default
		switch method {
		case "availability":
			switch model.availability {
			case .available:
				return reply(.value(["available": true, "reason": NSNull()]))
			case .unavailable(let reason):
				return reply(.value(["available": false, "reason": Self.reason(reason)]))
			}
		case "createSession":
			guard case .available = model.availability else { return reply(Self.unavailable(model)) }
			let session = LanguageModelSession(model: model, instructions: args.string("instructions"))
			let id = UUID().uuidString
			sessions[id] = session
			return reply(.value(id))
		case "generate", "generateObject", "stream":
			break
		default:
			return reply(.unknown(name, method))
		}
		guard let prompt = args.string("prompt"), !prompt.isEmpty else {
			return reply(.invalid("\(method) needs a prompt."))
		}
		guard case .available = model.availability else { return reply(Self.unavailable(model)) }
		let session: LanguageModelSession
		if let id = args.string("session") {
			guard let stored = sessions[id] as? LanguageModelSession else {
				return reply(.error(code: "not-found", message: "There is no session \(id)."))
			}
			guard !stored.isResponding else {
				return reply(.error(code: "busy", message: "Session \(id) is still answering an earlier prompt."))
			}
			session = stored
		} else {
			session = LanguageModelSession(model: model, instructions: args.string("instructions"))
		}
		let options = GenerationOptions(
			temperature: args.number("temperature"),
			maximumResponseTokens: args.int("maximumTokens"))
		switch method {
		case "generate":
			Task {
				do {
					let response = try await session.respond(to: prompt, options: options)
					reply(.value(response.content))
				} catch {
					reply(Self.failure(error))
				}
			}
		case "generateObject":
			guard let json = args.object("schema") else { return reply(.invalid("generateObject needs a JSON Schema.")) }
			let schema: GenerationSchema
			do {
				schema = try GenerationSchema(root: try AISchema.dynamic(json, name: "Response"), dependencies: [])
			} catch {
				return reply(.invalid("The schema cannot guide generation: \(error.localizedDescription)"))
			}
			Task {
				do {
					let response = try await session.respond(to: prompt, schema: schema, includeSchemaInPrompt: true, options: options)
					let data = Data(response.content.jsonString.utf8)
					reply(.value(try JSONSerialization.jsonObject(with: data, options: [.fragmentsAllowed])))
				} catch {
					reply(Self.failure(error))
				}
			}
		default:
			let id = UUID().uuidString
			reply(.value(id))
			streams[id] = Task { [weak self] in
				var text = ""
				do {
					for try await snapshot in session.streamResponse(to: prompt, options: options) {
						let next = snapshot.content
						let delta = next.hasPrefix(text) ? String(next.dropFirst(text.count)) : next
						text = next
						if !delta.isEmpty { Host.shared.emit("ai", ["id": id, "delta": delta, "text": text, "done": false]) }
					}
					Host.shared.emit("ai", ["id": id, "text": text, "done": true])
				} catch {
					let failure = Task.isCancelled ? NativeReply.error(code: "cancelled", message: "The stream was cancelled.") : Self.failure(error)
					if case .error(let code, let message) = failure {
						Host.shared.emit("ai", ["id": id, "text": text, "done": true, "error": ["code": code, "message": message]])
					}
				}
				self?.streams.removeValue(forKey: id)
			}
		}
	}

	@available(macOS 26.0, *)
	private static func reason(_ reason: SystemLanguageModel.Availability.UnavailableReason) -> String {
		switch reason {
		case .deviceNotEligible: return "device-not-eligible"
		case .appleIntelligenceNotEnabled: return "apple-intelligence-not-enabled"
		case .modelNotReady: return "model-not-ready"
		@unknown default: return "unavailable"
		}
	}

	@available(macOS 26.0, *)
	private static func unavailable(_ model: SystemLanguageModel) -> NativeReply {
		guard case .unavailable(let reason) = model.availability else { return .error(code: "unavailable", message: "") }
		let code = Self.reason(reason)
		return .error(
			code: code == "device-not-eligible" ? "unsupported" : "not-ready",
			message: "The on-device model is unavailable: \(code)."
		)
	}

	/// The model's errors as the module's codes; the framework's own case name is kept in
	/// the message, so a guardrail or context-window failure stays recognizable.
	private static func failure(_ error: Error) -> NativeReply {
		if error is CancellationError { return .error(code: "cancelled", message: "The request was cancelled.") }
		let described = String(describing: error)
		if described.contains("guardrailViolation") || described.contains("refusal") {
			return .error(code: "refused", message: error.localizedDescription)
		}
		if described.contains("exceededContextWindowSize") {
			return .error(code: "too-long", message: error.localizedDescription)
		}
		if described.contains("unsupportedLanguageOrLocale") {
			return .error(code: "unsupported", message: error.localizedDescription)
		}
		return .error(code: "failed", message: error.localizedDescription)
	}
	#endif
}

#if canImport(FoundationModels)
/// A JSON Schema as a Foundation Models schema: objects with `properties` and `required`,
/// arrays with `items`, `minItems` and `maxItems`, strings with an optional `enum`, numbers,
/// integers and booleans. `description` guides the model at every level.
@available(macOS 26.0, *)
enum AISchema {
	struct Unsupported: LocalizedError {
		let errorDescription: String?
	}

	static func dynamic(_ json: [String: Any], name: String) throws -> DynamicGenerationSchema {
		let description = json.string("description")
		if let choices = json["enum"] as? [String] {
			return DynamicGenerationSchema(name: name, description: description, anyOf: choices)
		}
		switch json.string("type") {
		case "object",
			nil where json["properties"] != nil:
			let required = Set(json.strings("required") ?? [])
			let properties = (json.object("properties") ?? [:]).sorted { $0.key < $1.key }.map { key, value in
				let property = value as? [String: Any] ?? [:]
				return DynamicGenerationSchema.Property(
					name: key, description: property.string("description"),
					schema: (try? dynamic(property, name: "\(name)_\(key)")) ?? DynamicGenerationSchema(type: String.self),
					isOptional: !required.contains(key))
			}
			return DynamicGenerationSchema(name: name, description: description, properties: properties)
		case "array":
			let items = try dynamic(json.object("items") ?? ["type": "string"], name: "\(name)_item")
			return DynamicGenerationSchema(arrayOf: items, minimumElements: json.int("minItems"), maximumElements: json.int("maxItems"))
		case "string": return DynamicGenerationSchema(type: String.self)
		case "number": return DynamicGenerationSchema(type: Double.self)
		case "integer": return DynamicGenerationSchema(type: Int.self)
		case "boolean": return DynamicGenerationSchema(type: Bool.self)
		default:
			throw Unsupported(errorDescription: "\(name) has a type the on-device model cannot generate.")
		}
	}
}
#endif
