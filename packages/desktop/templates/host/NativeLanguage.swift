/**
 * The `language` module: language detection, tokens, named entities, sentiment and sentence
 * embeddings from NaturalLanguage, and translation between installed languages with the
 * Translation framework. Everything runs on the Mac; offsets count UTF-16 code units.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import NaturalLanguage

#if canImport(Translation)
import Translation
#endif

final class LanguageModule: NativeModule {
	let name = "language"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "translate": return translate(args, reply)
		case "availableLanguages": return availableLanguages(reply)
		case "translationStatus": return translationStatus(args, reply)
		case "detect", "tokenize", "entities", "sentiment", "embedding", "similarity": break
		default: return reply(.unknown(name, method))
		}
		guard let text = args.string("text") else { return reply(.invalid("\(method) needs text.")) }
		DispatchQueue.global(qos: .userInitiated).async {
			reply(Self.run(method, text: text, args: args))
		}
	}

	nonisolated private static func run(_ method: String, text: String, args: NativeArgs) -> NativeReply {
		switch method {
		case "detect":
			let recognizer = NLLanguageRecognizer()
			recognizer.processString(text)
			let hypotheses = recognizer.languageHypotheses(withMaximum: max(1, args.int("limit") ?? 5))
				.sorted { $0.value > $1.value }
			guard let best = hypotheses.first else {
				return .value(["language": NSNull(), "confidence": 0, "alternatives": []])
			}
			return .value([
				"language": best.key.rawValue,
				"confidence": best.value,
				"alternatives": hypotheses.dropFirst().map { ["language": $0.key.rawValue, "confidence": $0.value] },
			])
		case "tokenize":
			let unit: NLTokenUnit
			switch args.string("unit") ?? "word" {
			case "word": unit = .word
			case "sentence": unit = .sentence
			case "paragraph": unit = .paragraph
			default: return .invalid("unit is word, sentence or paragraph.")
			}
			let tokenizer = NLTokenizer(unit: unit)
			tokenizer.string = text
			return .value(
				tokenizer.tokens(for: text.startIndex..<text.endIndex).map { range in
					span(text, range)
				})
		case "entities":
			let tagger = NLTagger(tagSchemes: [.nameType])
			tagger.string = text
			let kinds: [NLTag: String] = [.personalName: "person", .placeName: "place", .organizationName: "organization"]
			var found: [[String: Any]] = []
			tagger.enumerateTags(
				in: text.startIndex..<text.endIndex, unit: .word, scheme: .nameType,
				options: [.omitPunctuation, .omitWhitespace, .joinNames]
			) { tag, range in
				if let tag, let kind = kinds[tag] {
					var entity = span(text, range)
					entity["type"] = kind
					found.append(entity)
				}
				return true
			}
			return .value(found)
		case "sentiment":
			let tagger = NLTagger(tagSchemes: [.sentimentScore])
			tagger.string = text
			var total = 0.0
			var weight = 0.0
			tagger.enumerateTags(in: text.startIndex..<text.endIndex, unit: .paragraph, scheme: .sentimentScore, options: []) {
				tag, range in
				if let score = tag.flatMap({ Double($0.rawValue) }) {
					let length = Double(text[range].count)
					total += score * length
					weight += length
				}
				return true
			}
			return .value(weight == 0 ? 0 : total / weight)
		case "embedding":
			guard let embedding = sentenceEmbedding(args.string("language"), sample: text) else {
				return .error(code: "unsupported", message: "This Mac has no sentence embedding for that language.")
			}
			guard let vector = embedding.vector(for: text) else {
				return .error(code: "failed", message: "The text has no embedding.")
			}
			return .value(vector)
		case "similarity":
			guard let other = args.string("other") else { return .invalid("similarity needs two texts.") }
			guard let embedding = sentenceEmbedding(args.string("language"), sample: text) else {
				return .error(code: "unsupported", message: "This Mac has no sentence embedding for that language.")
			}
			return .value(1 - embedding.distance(between: text, and: other, distanceType: .cosine))
		default:
			return .unknown("language", method)
		}
	}

	/// The sentence embedding for `language`, or for the language `sample` is written in.
	nonisolated private static func sentenceEmbedding(_ language: String?, sample: String) -> NLEmbedding? {
		let resolved = language.map(NLLanguage.init(rawValue:)) ?? NLLanguageRecognizer.dominantLanguage(for: sample) ?? .english
		return NLEmbedding.sentenceEmbedding(for: resolved)
	}

	/// A token's text and its UTF-16 offsets, which index a JavaScript string directly.
	nonisolated private static func span(_ text: String, _ range: Range<String.Index>) -> [String: Any] {
		let utf16 = NSRange(range, in: text)
		return ["text": String(text[range]), "start": utf16.location, "end": utf16.location + utf16.length]
	}

	private func translate(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let text = args.string("text"), !text.isEmpty else { return reply(.invalid("translate needs text.")) }
		guard let target = args.string("to"), !target.isEmpty else {
			return reply(.invalid("translate needs a target language in to."))
		}
		#if canImport(Translation) && compiler(>=6.2)
		if #available(macOS 26.0, *) {
			let sourceTag = args.string("from") ?? NLLanguageRecognizer.dominantLanguage(for: text)?.rawValue
			guard let sourceTag else {
				return reply(.error(code: "invalid", message: "The source language could not be detected; pass from."))
			}
			let source = Locale.Language(identifier: sourceTag)
			let destination = Locale.Language(identifier: target)
			Task {
				let status = await LanguageAvailability().status(from: source, to: destination)
				switch status {
				case .unsupported:
					return reply(.error(code: "unsupported", message: "Translation from \(sourceTag) to \(target) is not supported."))
				case .supported:
					return reply(
						.error(
							code: "not-installed",
							message: "Download \(sourceTag) and \(target) in System Settings › General › Language & Region › Translation Languages."
						))
				default:
					break
				}
				do {
					let session = TranslationSession(installedSource: source, target: destination)
					let response = try await session.translate(text)
					reply(
						.value([
							"text": response.targetText,
							"from": response.sourceLanguage.minimalIdentifier,
							"to": response.targetLanguage.minimalIdentifier,
						]))
				} catch is CancellationError {
					reply(.error(code: "cancelled", message: "The translation was cancelled."))
				} catch {
					reply(.error(code: "failed", message: error.localizedDescription))
				}
			}
			return
		}
		#endif
		reply(.error(code: "unsupported", message: "Translation without a window needs macOS 26 or later."))
	}

	private func translationStatus(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let from = args.string("from"), let to = args.string("to") else {
			return reply(.invalid("translationStatus needs from and to."))
		}
		#if canImport(Translation)
		if #available(macOS 15.0, *) {
			Task {
				let status = await LanguageAvailability().status(
					from: Locale.Language(identifier: from), to: Locale.Language(identifier: to))
				switch status {
				case .installed: reply(.value("installed"))
				case .supported: reply(.value("supported"))
				default: reply(.value("unsupported"))
				}
			}
			return
		}
		#endif
		reply(.value("unsupported"))
	}

	private func availableLanguages(_ reply: @escaping (NativeReply) -> Void) {
		#if canImport(Translation)
		if #available(macOS 15.0, *) {
			Task {
				let languages = await LanguageAvailability().supportedLanguages
				reply(.value(Array(Set(languages.map(\.minimalIdentifier))).sorted()))
			}
			return
		}
		#endif
		reply(.value([String]()))
	}
}
