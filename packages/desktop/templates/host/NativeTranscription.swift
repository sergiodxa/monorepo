/**
 * `speech.transcribe` and `speech.listen`: the words in an audio file, or dictated into the
 * microphone, from the Speech framework, recognized on the Mac when it has the language's
 * model. It links only for an app that declares `permissions.speechRecognition`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_SPEECH_RECOGNITION
import AVFoundation
import Speech

/// One `transcribe` or `listen` call by its caller's id: answers once, and `stop` ends the
/// recognition and the microphone behind it, whichever started.
@MainActor
private final class Recognition {
	private var reply: ((NativeReply) -> Void)?
	var task: SFSpeechRecognitionTask?
	var engine: AVAudioEngine?

	init(_ reply: @escaping (NativeReply) -> Void) {
		self.reply = reply
	}

	func answer(_ result: NativeReply) {
		guard let reply else { return }
		self.reply = nil
		reply(result)
	}

	func stop() {
		engine?.inputNode.removeTap(onBus: 0)
		engine?.stop()
		engine = nil
		task?.cancel()
		task = nil
	}
}

enum Transcription {
	/// Calls in flight by id, from the call until their answer or the end of dictation.
	@MainActor private static var recognitions: [String: Recognition] = [:]

	@MainActor
	static func transcribe(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard Privacy.declared("speechRecognition") else { return reply(Privacy.undeclared("speechRecognition")) }
		guard let id = args.string("id") else { return reply(.invalid("transcribe needs an id.")) }
		guard let path = args.string("path") else { return reply(.invalid("transcribe needs a path.")) }
		let url = expandedFileURL(path)
		guard FileManager.default.fileExists(atPath: url.path) else {
			return reply(.error(code: "not-found", message: "There is no file at \(path)."))
		}
		guard let recognizer = recognizer(args, reply) else { return }
		let recognition = Recognition(reply)
		recognitions[id] = recognition
		authorize(id, recognizer, recognition) {
			let request = SFSpeechURLRecognitionRequest(url: url)
			request.shouldReportPartialResults = false
			request.addsPunctuation = true
			let onDevice = configure(request, recognizer, args)
			let language = recognizer.locale.identifier(.bcp47)
			recognition.task = recognizer.recognitionTask(with: request) { result, error in
				guard error != nil || result?.isFinal == true else { return }
				let answer: NativeReply
				if let result {
					answer = .value([
						"text": result.bestTranscription.formattedString,
						"segments": result.bestTranscription.segments.map(json),
						"language": language,
						"onDevice": onDevice,
					])
				} else {
					answer = .error(code: "failed", message: error?.localizedDescription ?? "Nothing was recognized.")
				}
				DispatchQueue.main.async {
					recognitions.removeValue(forKey: id)
					recognition.answer(answer)
				}
			}
		}
	}

	/// Starts dictation and answers once the microphone is open; every revision of the
	/// transcript then arrives as a `speech-heard` event tagged with `id`, the last one `final`.
	@MainActor
	static func listen(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard Privacy.declared("speechRecognition") else { return reply(Privacy.undeclared("speechRecognition")) }
		guard Privacy.declared("microphone") else { return reply(Privacy.undeclared("microphone")) }
		guard let id = args.string("id") else { return reply(.invalid("listen needs an id.")) }
		guard let recognizer = recognizer(args, reply) else { return }
		let recognition = Recognition(reply)
		recognitions[id] = recognition
		authorize(id, recognizer, recognition) {
			withMicrophone(id, recognition) { dictate(id, recognizer, recognition, args) }
		}
	}

	/// Ends the call `id`: a transcription fails with `cancelled`, dictation closes the microphone.
	@MainActor
	static func cancel(_ id: String) {
		guard let recognition = recognitions.removeValue(forKey: id) else { return }
		recognition.stop()
		recognition.answer(.error(code: "cancelled", message: "The recognition was aborted."))
	}

	/// Opens the microphone into a recognition request and reports each revision until it is final.
	@MainActor
	private static func dictate(_ id: String, _ recognizer: SFSpeechRecognizer, _ recognition: Recognition, _ args: NativeArgs) {
		let engine = AVAudioEngine()
		let request = SFSpeechAudioBufferRecognitionRequest()
		request.shouldReportPartialResults = true
		request.addsPunctuation = true
		_ = configure(request, recognizer, args)
		let input = engine.inputNode
		input.installTap(onBus: 0, bufferSize: 1024, format: input.outputFormat(forBus: 0)) { buffer, _ in
			request.append(buffer)
		}
		engine.prepare()
		do {
			try engine.start()
		} catch {
			input.removeTap(onBus: 0)
			recognitions.removeValue(forKey: id)
			return recognition.answer(.error(code: "failed", message: error.localizedDescription))
		}
		recognition.engine = engine
		recognition.task = recognizer.recognitionTask(with: request) { result, error in
			let text = result?.bestTranscription.formattedString
			let final = result?.isFinal == true
			let failure = error?.localizedDescription
			DispatchQueue.main.async {
				guard recognitions[id] === recognition else { return }
				if let text {
					Host.shared.emit("speech-heard", ["id": id, "text": text, "final": final])
				} else if let failure {
					Host.shared.emit("speech-heard", ["id": id, "error": failure])
				}
				if final || text == nil {
					recognitions.removeValue(forKey: id)
					recognition.stop()
				}
			}
		}
		recognition.answer(.done)
	}

	/// The recognizer for `args`' language, or `nil` after answering `unsupported`.
	@MainActor
	private static func recognizer(_ args: NativeArgs, _ reply: (NativeReply) -> Void) -> SFSpeechRecognizer? {
		let locale = args.string("language").map(Locale.init(identifier:)) ?? Locale.current
		guard let recognizer = SFSpeechRecognizer(locale: locale) else {
			reply(.error(code: "unsupported", message: "Speech recognition does not support \(locale.identifier(.bcp47))."))
			return nil
		}
		return recognizer
	}

	/// Keeps recognition on the Mac when `preferOnDevice` allows and the model is there, and
	/// answers where it runs.
	private static func configure(_ request: SFSpeechRecognitionRequest, _ recognizer: SFSpeechRecognizer, _ args: NativeArgs) -> Bool {
		let onDevice = recognizer.supportsOnDeviceRecognition && (args.bool("preferOnDevice") ?? true)
		request.requiresOnDeviceRecognition = onDevice
		return onDevice
	}

	private static func json(_ segment: SFTranscriptionSegment) -> [String: Any] {
		[
			"text": segment.substring,
			"start": segment.timestamp,
			"duration": segment.duration,
			"confidence": Double(segment.confidence),
		]
	}

	/// Runs `start` once speech recognition may run and the call `id` is still wanted,
	/// answering `denied` or `unavailable` otherwise; the first call asks the user.
	@MainActor
	private static func authorize(
		_ id: String,
		_ recognizer: SFSpeechRecognizer,
		_ recognition: Recognition,
		_ start: @escaping @MainActor () -> Void
	) {
		let proceed: @MainActor (Bool) -> Void = { granted in
			guard recognitions[id] === recognition else { return }
			guard granted else {
				recognitions.removeValue(forKey: id)
				return recognition.answer(.error(code: "denied", message: "The app may not use speech recognition."))
			}
			guard recognizer.isAvailable else {
				recognitions.removeValue(forKey: id)
				return recognition.answer(.error(code: "unavailable", message: "Speech recognition is unavailable right now."))
			}
			start()
		}
		switch SFSpeechRecognizer.authorizationStatus() {
		case .authorized: proceed(true)
		case .notDetermined:
			SFSpeechRecognizer.requestAuthorization { status in
				DispatchQueue.main.async { proceed(status == .authorized) }
			}
		default: proceed(false)
		}
	}

	/// Runs `start` once the app may record and the call `id` is still wanted, answering `denied` otherwise.
	@MainActor
	private static func withMicrophone(_ id: String, _ recognition: Recognition, _ start: @escaping @MainActor () -> Void) {
		let proceed: @MainActor (Bool) -> Void = { granted in
			guard recognitions[id] === recognition else { return }
			guard granted else {
				recognitions.removeValue(forKey: id)
				return recognition.answer(.error(code: "denied", message: "The app may not use the microphone."))
			}
			start()
		}
		switch AVCaptureDevice.authorizationStatus(for: .audio) {
		case .authorized: proceed(true)
		case .notDetermined:
			AVCaptureDevice.requestAccess(for: .audio) { granted in
				DispatchQueue.main.async { proceed(granted) }
			}
		default: proceed(false)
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

	/// Answers `undeclared` for the same reason as `transcribe`.
	@MainActor
	static func listen(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		reply(Privacy.undeclared("speechRecognition"))
	}

	/// Has nothing to cancel, since nothing here starts.
	@MainActor
	static func cancel(_ id: String) {}
}
#endif
