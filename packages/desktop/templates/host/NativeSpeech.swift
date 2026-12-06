/**
 * The `speech` module: reads text aloud with `AVSpeechSynthesizer`, lists the installed
 * voices, stops speaking, and transcribes audio files. Each `say` answers when its text was
 * spoken, or stopped, so a route can await the whole reading; later text waits its turn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import AVFoundation

final class SpeechModule: NativeModule {
	let name = "speech"

	private let synthesizer = AVSpeechSynthesizer()
	private let delegate = SpeechDelegate()

	init() {
		synthesizer.delegate = delegate
	}

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "say":
			guard let text = args.string("text"), !text.isEmpty else {
				return reply(.invalid("say needs some text."))
			}
			let utterance = AVSpeechUtterance(string: text)
			if let id = args.string("voice") {
				guard let voice = AVSpeechSynthesisVoice(identifier: id) else {
					return reply(.error(code: "not-found", message: "No voice has the id \(id)."))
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
			delegate.replies[ObjectIdentifier(utterance)] = reply
			synthesizer.speak(utterance)
		case "transcribe":
			Transcription.transcribe(args, reply)
		case "stop":
			synthesizer.stopSpeaking(at: .immediate)
			reply(.done)
		case "speaking":
			reply(.value(synthesizer.isSpeaking))
		case "voices":
			reply(
				.value(
					AVSpeechSynthesisVoice.speechVoices().map { voice -> [String: Any] in
						[
							"id": voice.identifier,
							"name": voice.name,
							"language": voice.language,
							"quality": Self.quality(voice.quality),
						]
					}
				)
			)
		default:
			reply(.unknown(name, method))
		}
	}

	private static func quality(_ quality: AVSpeechSynthesisVoiceQuality) -> String {
		switch quality {
		case .enhanced: return "enhanced"
		case .premium: return "premium"
		default: return "default"
		}
	}
}

/// Settles each `say` call: `{ finished: true }` when its text was spoken through,
/// `{ finished: false }` when `stop` cut it off or it never started.
final class SpeechDelegate: NSObject, AVSpeechSynthesizerDelegate, @unchecked Sendable {
	/// Replies by utterance, touched only on the main thread.
	var replies: [ObjectIdentifier: (NativeReply) -> Void] = [:]

	func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
		settle(utterance, finished: true)
	}

	func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
		settle(utterance, finished: false)
	}

	private func settle(_ utterance: AVSpeechUtterance, finished: Bool) {
		let id = ObjectIdentifier(utterance)
		DispatchQueue.main.async {
			self.replies.removeValue(forKey: id)?(.value(["finished": finished]))
		}
	}
}
