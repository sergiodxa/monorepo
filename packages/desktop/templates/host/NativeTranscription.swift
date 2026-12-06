/**
 * `speech.transcribe`: the words in an audio file, from the Speech framework, recognized on
 * the Mac when it has the language's model. It links only for an app that declares
 * `permissions.speechRecognition`, and the first call asks the user.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_SPEECH_RECOGNITION
import Speech

enum Transcription {
	/// Recognition tasks in flight, kept alive until their final result.
	@MainActor private static var tasks: [ObjectIdentifier: SFSpeechRecognitionTask] = [:]

	@MainActor
	static func transcribe(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard Privacy.declared("speechRecognition") else { return reply(Privacy.undeclared("speechRecognition")) }
		guard let path = args.string("path") else { return reply(.invalid("transcribe needs a path.")) }
		let url = expandedFileURL(path)
		guard FileManager.default.fileExists(atPath: url.path) else {
			return reply(.error(code: "not-found", message: "There is no file at \(path)."))
		}
		let locale = args.string("language").map(Locale.init(identifier:)) ?? Locale.current
		guard let recognizer = SFSpeechRecognizer(locale: locale) else {
			return reply(.error(code: "unsupported", message: "Speech recognition does not support \(locale.identifier)."))
		}
		authorize { granted in
			guard granted else {
				return reply(.error(code: "denied", message: "The app may not use speech recognition."))
			}
			guard recognizer.isAvailable else {
				return reply(.error(code: "unavailable", message: "Speech recognition is unavailable right now."))
			}
			let request = SFSpeechURLRecognitionRequest(url: url)
			request.shouldReportPartialResults = false
			request.addsPunctuation = true
			let onDevice = recognizer.supportsOnDeviceRecognition && (args.bool("onDevice") ?? true)
			request.requiresOnDeviceRecognition = onDevice
			var task: SFSpeechRecognitionTask?
			task = recognizer.recognitionTask(with: request) { result, error in
				guard error != nil || result?.isFinal == true else { return }
				let answer: NativeReply
				if let result {
					let segments = result.bestTranscription.segments.map { segment -> [String: Any] in
						[
							"text": segment.substring,
							"start": segment.timestamp,
							"duration": segment.duration,
							"confidence": Double(segment.confidence),
						]
					}
					answer = .value([
						"text": result.bestTranscription.formattedString,
						"segments": segments,
						"language": locale.identifier,
						"onDevice": onDevice,
					])
				} else {
					answer = .error(code: "failed", message: error?.localizedDescription ?? "Nothing was recognized.")
				}
				DispatchQueue.main.async {
					if let task { tasks.removeValue(forKey: ObjectIdentifier(task)) }
					reply(answer)
				}
			}
			if let task { tasks[ObjectIdentifier(task)] = task }
		}
	}

	/// Answers whether speech recognition may run, asking the user the first time.
	@MainActor
	private static func authorize(_ done: @escaping @MainActor (Bool) -> Void) {
		switch SFSpeechRecognizer.authorizationStatus() {
		case .authorized: done(true)
		case .notDetermined:
			SFSpeechRecognizer.requestAuthorization { status in
				DispatchQueue.main.async { done(status == .authorized) }
			}
		default: done(false)
		}
	}
}
#else
enum Transcription {
	/// Answers `undeclared`, since the config declares no `permissions.speechRecognition`
	/// and the app links no framework for it.
	@MainActor
	static func transcribe(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		reply(Privacy.undeclared("speechRecognition"))
	}
}
#endif
