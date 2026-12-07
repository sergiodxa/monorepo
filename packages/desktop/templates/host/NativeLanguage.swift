/**
 * The `language` module: the user's preferred languages, language detection, words with lemmas and parts of speech, paragraphs,
 * named entities, sentiment and sentence embeddings from NaturalLanguage, and translation between
 * installed languages with the Translation framework. Offsets count UTF-16 code units.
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

	/// Sends `language` with the new list whenever the user reorders their preferred languages,
	/// so text the app shows outside a page can follow without a relaunch.
	init() {
		NotificationCenter.default.addObserver(forName: NSLocale.currentLocaleDidChangeNotification, object: nil, queue: .main) {
			_ in
			MainActor.assumeIsolated { Host.shared.emit("language", ["languages": Locale.preferredLanguages]) }
		}
	}

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "preferredLanguages": return reply(.value(Locale.preferredLanguages))
		case "translate": return translate(args, reply)
		case "translationAvailability": return translationAvailability(args, reply)
		case "translationLanguages": return translationLanguages(reply)
		case "embedding": return embedding(args, reply)
		case "similarity": return similarity(args, reply)
		case "detect", "words", "paragraphs", "entities", "sentiment": break
		default: return reply(.unknown(name, method))
		}
		guard let text = args.string("text") else { return reply(.invalid("\(method) needs text.")) }
		DispatchQueue.global(qos: .userInitiated).async {
			reply(Self.run(method, text: text, args: args))
		}
	}

	nonisolated private static func run(_ method: String, text: String, args: NativeArgs) -> NativeReply {
		switch method {
		case "detect": return detect(text, args)
		case "words": return words(text, language: args.string("language"))
		case "paragraphs": return paragraphs(text)
		case "entities": return entities(text)
		case "sentiment": return sentiment(text)
		default: return .unknown("language", method)
		}
	}

	/// Every hypothesis above zero, most likely first, within `languages` when given and
	/// weighed by `hints`, so a short text can still land on the expected language.
	nonisolated private static func detect(_ text: String, _ args: NativeArgs) -> NativeReply {
		let recognizer = NLLanguageRecognizer()
		if let languages = args.strings("languages") {
			recognizer.languageConstraints = languages.map(NLLanguage.init(rawValue:))
		}
		if let hints = args.object("hints") {
			var weights: [NLLanguage: Double] = [:]
			for (tag, weight) in hints {
				if let weight = weight as? NSNumber { weights[NLLanguage(rawValue: tag)] = weight.doubleValue }
			}
			recognizer.languageHints = weights
		}
		recognizer.processString(text)
		let guesses = recognizer.languageHypotheses(withMaximum: max(1, args.int("limit") ?? 5))
			.filter { $0.key != .undetermined && $0.value > 0 }
			.sorted { $0.value > $1.value }
		return .value(guesses.map { ["language": $0.key.rawValue, "confidence": $0.value] })
	}

	nonisolated private static let partsOfSpeech: [NLTag: String] = [
		.noun: "noun", .verb: "verb", .adjective: "adjective", .adverb: "adverb", .pronoun: "pronoun",
		.determiner: "determiner", .particle: "particle", .preposition: "preposition", .number: "number",
		.conjunction: "conjunction", .interjection: "interjection", .classifier: "classifier", .idiom: "idiom",
	]

	/// Each word with its lemma, `nil` when the lexicon lacks it, and its lexical class.
	nonisolated private static func words(_ text: String, language: String?) -> NativeReply {
		let tagger = NLTagger(tagSchemes: [.lexicalClass, .lemma])
		tagger.string = text
		let whole = text.startIndex..<text.endIndex
		if let language { tagger.setLanguage(NLLanguage(rawValue: language), range: whole) }
		var found: [[String: Any]] = []
		tagger.enumerateTags(in: whole, unit: .word, scheme: .lexicalClass, options: [.omitPunctuation, .omitWhitespace]) {
			tag, range in
			var word = span(text, range)
			word["lemma"] = tagger.tag(at: range.lowerBound, unit: .word, scheme: .lemma).0?.rawValue ?? NSNull()
			word["partOfSpeech"] = tag.flatMap { partsOfSpeech[$0] } ?? "other"
			found.append(word)
			return true
		}
		return .value(found)
	}

	/// Each paragraph without its trailing line or paragraph separators; blank ones dropped.
	nonisolated private static func paragraphs(_ text: String) -> NativeReply {
		let tokenizer = NLTokenizer(unit: .paragraph)
		tokenizer.string = text
		let found = tokenizer.tokens(for: text.startIndex..<text.endIndex).compactMap { range -> [String: Any]? in
			var end = range.upperBound
			while end > range.lowerBound, text[text.index(before: end)].isNewline { end = text.index(before: end) }
			return end > range.lowerBound ? span(text, range.lowerBound..<end) : nil
		}
		return .value(found)
	}

	nonisolated private static func entities(_ text: String) -> NativeReply {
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
	}

	/// Each paragraph's score weighed by its length, so one short line cannot outvote the rest.
	nonisolated private static func sentiment(_ text: String) -> NativeReply {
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
	}

	/// One vector per text from a single model, each as little-endian float32 bytes in base64,
	/// which the page reads straight into a `Float32Array`.
	private func embedding(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let texts = args.strings("texts"), !texts.isEmpty else { return reply(.invalid("embedding needs text.")) }
		let task = Task.detached(priority: .userInitiated) {
			let model: NLEmbedding
			switch Self.sentenceEmbedding(args.string("language"), sample: texts.joined(separator: "\n")) {
			case .success(let found): model = found
			case .failure(let failure): return reply(failure.reply)
			}
			var vectors: [String] = []
			for text in texts {
				if Task.isCancelled { return reply(.error(code: "aborted", message: "The call was aborted.")) }
				guard let vector = model.vector(for: text) else {
					return reply(.error(code: "failed", message: "The text has no embedding."))
				}
				vectors.append(Self.float32Base64(vector))
			}
			reply(.value(vectors))
		}
		NativeCancellation.track(args) { task.cancel() }
	}

	/// The cosine similarity of `text` to each of `others`, all embedded in one language.
	private func similarity(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let text = args.string("text"), let others = args.strings("others") else {
			return reply(.invalid("similarity needs a text and others to compare it with."))
		}
		let task = Task.detached(priority: .userInitiated) {
			let model: NLEmbedding
			switch Self.sentenceEmbedding(args.string("language"), sample: ([text] + others).joined(separator: "\n")) {
			case .success(let found): model = found
			case .failure(let failure): return reply(failure.reply)
			}
			var scores: [Double] = []
			for other in others {
				if Task.isCancelled { return reply(.error(code: "aborted", message: "The call was aborted.")) }
				scores.append(1 - model.distance(between: text, and: other, distanceType: .cosine))
			}
			reply(.value(scores))
		}
		NativeCancellation.track(args) { task.cancel() }
	}

	/// Why a sentence embedding could not be picked, as the reply the call answers.
	struct EmbeddingFailure: Error {
		let reply: NativeReply
	}

	/// The sentence embedding for `language`, or for the language `sample` is written in; a
	/// sample with no detectable language fails with `invalid` so the caller passes one.
	nonisolated private static func sentenceEmbedding(_ language: String?, sample: String) -> Result<NLEmbedding, EmbeddingFailure> {
		guard let resolved = language.map(NLLanguage.init(rawValue:)) ?? detectedLanguage(sample) else {
			return .failure(EmbeddingFailure(reply: .invalid("The text's language could not be detected; pass language.")))
		}
		guard let embedding = NLEmbedding.sentenceEmbedding(for: resolved) else {
			return .failure(
				EmbeddingFailure(
					reply: .error(code: "unsupported", message: "This Mac has no sentence embedding for \(resolved.rawValue).")))
		}
		return .success(embedding)
	}

	/// The dominant language of `text`, `nil` when NaturalLanguage cannot tell.
	nonisolated private static func detectedLanguage(_ text: String) -> NLLanguage? {
		guard let language = NLLanguageRecognizer.dominantLanguage(for: text), language != .undetermined else { return nil }
		return language
	}

	nonisolated private static func float32Base64(_ vector: [Double]) -> String {
		var floats = vector.map { Float($0).bitPattern.littleEndian }
		return Data(bytes: &floats, count: floats.count * MemoryLayout<UInt32>.size).base64EncodedString()
	}

	/// A token's text and its UTF-16 offsets, which index a JavaScript string directly.
	nonisolated private static func span(_ text: String, _ range: Range<String.Index>) -> [String: Any] {
		let utf16 = NSRange(range, in: text)
		return ["text": String(text[range]), "start": utf16.location, "end": utf16.location + utf16.length]
	}

	/// Every text translated in one session, answered in the order given; without `from` the
	/// source is the dominant language of all texts together.
	private func translate(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let texts = args.strings("texts"), !texts.isEmpty, !texts.contains(where: \.isEmpty) else {
			return reply(.invalid("translate needs text."))
		}
		guard let target = args.string("to"), !target.isEmpty else {
			return reply(.invalid("translate needs a target language in to."))
		}
		#if canImport(Translation) && compiler(>=6.2)
		if #available(macOS 26.0, *) {
			guard let sourceTag = args.string("from") ?? Self.detectedLanguage(texts.joined(separator: "\n"))?.rawValue else {
				return reply(.invalid("The source language could not be detected; pass from."))
			}
			let source = Locale.Language(identifier: sourceTag)
			let destination = Locale.Language(identifier: target)
			let task = Task {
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
					let requests = texts.enumerated().map {
						TranslationSession.Request(sourceText: $0.element, clientIdentifier: String($0.offset))
					}
					let responses = try await session.translations(from: requests)
						.sorted { Int($0.clientIdentifier ?? "") ?? 0 < Int($1.clientIdentifier ?? "") ?? 0 }
					reply(
						.value(
							responses.map {
								[
									"text": $0.targetText,
									"from": $0.sourceLanguage.minimalIdentifier,
									"to": $0.targetLanguage.minimalIdentifier,
								]
							}))
				} catch is CancellationError {
					reply(.error(code: "aborted", message: "The translation was aborted."))
				} catch {
					reply(.error(code: "failed", message: error.localizedDescription))
				}
			}
			NativeCancellation.track(args) { task.cancel() }
			return
		}
		#endif
		reply(.error(code: "unsupported", message: "Translation without a window needs macOS 26 or later."))
	}

	/// The pair's availability in the page's terms: installed is `available`, supported is
	/// `downloadable`, and anything else, macOS 14 included, is `unavailable`.
	private func translationAvailability(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let to = args.string("to") else { return reply(.invalid("translationAvailability needs to.")) }
		guard let from = args.string("from") ?? args.string("sample").flatMap({ Self.detectedLanguage($0)?.rawValue }) else {
			return reply(.invalid("Pass from, or a sample text whose language can be detected."))
		}
		#if canImport(Translation)
		if #available(macOS 15.0, *) {
			Task {
				let status = await LanguageAvailability().status(
					from: Locale.Language(identifier: from), to: Locale.Language(identifier: to))
				switch status {
				case .installed: reply(.value("available"))
				case .supported: reply(.value("downloadable"))
				default: reply(.value("unavailable"))
				}
			}
			return
		}
		#endif
		reply(.value("unavailable"))
	}

	private func translationLanguages(_ reply: @escaping (NativeReply) -> Void) {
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
