/**
 * The `speech` module: reads text aloud with `AVSpeechSynthesizer` one reading at a time,
 * pauses and resumes it, sends `speech` events as it goes, lists the installed voices, and
 * hands transcription and dictation to `Transcription`. `cancel` ends any of them by id.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import AVFoundation

final class SpeechModule: NativeModule {
	let name = "speech"

	private let narrator = Narrator()

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "say":
			say(args, reply)
		case "cancel":
			guard let id = args.string("id") else { return reply(.invalid("cancel needs an id.")) }
			narrator.cancel(id)
			Transcription.cancel(id)
			reply(.done)
		case "pause":
			narrator.pause()
			reply(.done)
		case "resume":
			narrator.resume()
			reply(.done)
		case "speaking":
			reply(.value(narrator.speaking))
		case "voices":
			let fallback = AVSpeechSynthesisVoice(language: AVSpeechSynthesisVoice.currentLanguageCode())?.identifier
			reply(
				.value(
					AVSpeechSynthesisVoice.speechVoices().map { voice -> [String: Any] in
						[
							"id": voice.identifier,
							"name": voice.name,
							"language": voice.language,
							"quality": Self.quality(voice.quality),
							"default": voice.identifier == fallback,
						]
					}
				)
			)
		case "transcribe":
			Transcription.transcribe(args, reply)
		case "listen":
			Transcription.listen(args, reply)
		default:
			reply(.unknown(name, method))
		}
	}

	/// Queues the reading `args` describe under the caller's id.
	private func say(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let id = args.string("id") else { return reply(.invalid("say needs an id.")) }
		guard let text = args.string("text"), !text.isEmpty else {
			return reply(.invalid("say needs some text."))
		}
		let utterance = AVSpeechUtterance(string: text)
		if let voiceID = args.string("voice") {
			guard let voice = AVSpeechSynthesisVoice(identifier: voiceID) else {
				return reply(.error(code: "not-found", message: "No voice has the id \(voiceID)."))
			}
			utterance.voice = voice
		} else if let language = args.string("language") {
			utterance.voice = AVSpeechSynthesisVoice(language: language)
		}
		if let rate = args.number("rate") {
			let scaled = AVSpeechUtteranceDefaultSpeechRate * Float(rate)
			utterance.rate = min(AVSpeechUtteranceMaximumSpeechRate, max(AVSpeechUtteranceMinimumSpeechRate, scaled))
		}
		if let pitch = args.number("pitch") { utterance.pitchMultiplier = Float(min(2, max(0.5, pitch))) }
		if let volume = args.number("volume") { utterance.volume = Float(min(1, max(0, volume))) }
		narrator.enqueue(Reading(id: id, text: text, utterance: utterance, reply: reply))
	}

	private static func quality(_ quality: AVSpeechSynthesisVoiceQuality) -> String {
		switch quality {
		case .enhanced: return "enhanced"
		case .premium: return "premium"
		default: return "default"
		}
	}
}

/// One `say` call, waiting or being read.
struct Reading {
	let id: String
	let text: String
	let utterance: AVSpeechUtterance
	let reply: (NativeReply) -> Void
}

/// Reads one `Reading` at a time and keeps the rest itself, so every reading settles exactly
/// once: done when spoken through, `cancelled` when its id is cancelled, waiting or not.
@MainActor
final class Narrator: NSObject, AVSpeechSynthesizerDelegate {
	private let synthesizer = AVSpeechSynthesizer()
	private var waiting: [Reading] = []
	private var current: Reading?

	override init() {
		super.init()
		synthesizer.delegate = self
	}

	/// True from a reading's start to its end, paused included.
	var speaking: Bool { current != nil }

	func enqueue(_ reading: Reading) {
		waiting.append(reading)
		next()
	}

	/// Cuts the reading `id` off, or drops it from the queue; an unknown id is ignored.
	func cancel(_ id: String) {
		if let current, current.id == id {
			synthesizer.stopSpeaking(at: .immediate)
			settle(ObjectIdentifier(current.utterance), cancelled: true)
		} else if let index = waiting.firstIndex(where: { $0.id == id }) {
			waiting.remove(at: index).reply(Self.cancelled)
		}
	}

	func pause() {
		synthesizer.pauseSpeaking(at: .word)
	}

	func resume() {
		synthesizer.continueSpeaking()
	}

	private static let cancelled = NativeReply.error(code: "cancelled", message: "The reading was aborted.")

	private func next() {
		guard current == nil, !waiting.isEmpty else { return }
		let reading = waiting.removeFirst()
		current = reading
		synthesizer.speak(reading.utterance)
	}

	/// Answers the reading `utterance` belongs to, once, and starts the next; a late delegate
	/// call for a reading already settled finds another one current and does nothing.
	private func settle(_ utterance: ObjectIdentifier, cancelled: Bool) {
		guard let reading = current, ObjectIdentifier(reading.utterance) == utterance else { return }
		current = nil
		Host.shared.emit("speech", ["type": cancelled ? "cancel" : "end"])
		reading.reply(cancelled ? Self.cancelled : .done)
		next()
	}

	/// Sends a `speech` event for `utterance` while it is still the reading being spoken.
	private func emit(_ utterance: ObjectIdentifier, _ detail: [String: Any]) {
		guard let current, ObjectIdentifier(current.utterance) == utterance else { return }
		Host.shared.emit("speech", detail)
	}

	nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didStart utterance: AVSpeechUtterance) {
		let key = ObjectIdentifier(utterance)
		let text = utterance.speechString
		DispatchQueue.main.async { self.emit(key, ["type": "start", "text": text]) }
	}

	nonisolated func speechSynthesizer(
		_ synthesizer: AVSpeechSynthesizer,
		willSpeakRangeOfSpeechString characterRange: NSRange,
		utterance: AVSpeechUtterance
	) {
		let key = ObjectIdentifier(utterance)
		DispatchQueue.main.async {
			self.emit(key, ["type": "word", "start": characterRange.location, "length": characterRange.length])
		}
	}

	nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didPause utterance: AVSpeechUtterance) {
		let key = ObjectIdentifier(utterance)
		DispatchQueue.main.async { self.emit(key, ["type": "pause"]) }
	}

	nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didContinue utterance: AVSpeechUtterance) {
		let key = ObjectIdentifier(utterance)
		DispatchQueue.main.async { self.emit(key, ["type": "resume"]) }
	}

	nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
		let key = ObjectIdentifier(utterance)
		DispatchQueue.main.async { self.settle(key, cancelled: false) }
	}

	nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
		let key = ObjectIdentifier(utterance)
		DispatchQueue.main.async { self.settle(key, cancelled: true) }
	}
}
