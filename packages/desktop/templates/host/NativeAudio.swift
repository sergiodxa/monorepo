/**
 * The `audio` module: microphone recordings to an M4A or WAV file with `AVAudioRecorder`,
 * with optional level readings while they run. Aborting the record call's signal ends the
 * recording and deletes its file. Needs `permissions.microphone`, else fails `undeclared`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import AVFoundation

final class AudioModule: NativeModule {
	let name = "audio"

	/// Recordings in progress by id.
	private var recordings: [String: AudioRecording] = [:]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "record":
			guard Privacy.declared("microphone") else { return reply(Privacy.undeclared("microphone")) }
			let format = args.string("format") ?? "m4a"
			guard format == "m4a" || format == "wav" else { return reply(.invalid("format is m4a or wav.")) }
			let request = AudioRequest()
			NativeCancellation.track(args, ongoing: true) { [weak self] in
				request.aborted = true
				if let recording = request.recording { self?.recordings.removeValue(forKey: recording.id)?.finish(aborted: true) }
			}
			Self.authorize { [weak self] granted in
				guard !request.aborted else { return reply(.aborted("The recording was aborted before it started.")) }
				guard granted else {
					NativeCancellation.end(args)
					return reply(.error(code: "denied", message: "The app may not use the microphone."))
				}
				guard let self else { return }
				request.recording = self.start(format: format, args: args, reply)
			}
		case "stop":
			guard let id = args.string("id") else { return reply(.invalid("stop needs an id.")) }
			guard let recording = recordings.removeValue(forKey: id) else {
				return reply(.error(code: "not-found", message: "There is no recording \(id)."))
			}
			reply(.value(recording.finish(aborted: false)))
		case "pause", "resume":
			guard let id = args.string("id") else { return reply(.invalid("\(method) needs an id.")) }
			guard let recording = recordings[id] else {
				return reply(.error(code: "not-found", message: "There is no recording \(id)."))
			}
			let changed = method == "pause" ? recording.pause() : recording.resume()
			guard changed else { return reply(.error(code: "failed", message: "The recording did not resume.")) }
			reply(.value(recording.snapshot()))
		case "recordings":
			reply(.value(recordings.values.map { $0.snapshot() }))
		default:
			reply(.unknown(name, method))
		}
	}

	/// Starts a recording and answers it, or replies with the failure and answers `nil`.
	private func start(format: String, args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) -> AudioRecording? {
		let id = UUID().uuidString
		let url: URL
		if let path = args.string("path") {
			url = expandedFileURL(path)
			if FileManager.default.fileExists(atPath: url.path), args.bool("overwrite") != true {
				NativeCancellation.end(args)
				reply(.error(code: "exists", message: "There is a file at \(url.path); pass overwrite to replace it."))
				return nil
			}
			try? FileManager.default.createDirectory(
				at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
		} else {
			let folder = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
				.appendingPathComponent("Recordings", isDirectory: true)
			try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
			url = folder.appendingPathComponent("\(id).\(format)")
		}
		let settings: [String: Any] =
			format == "wav"
			? [
				AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: 44_100, AVNumberOfChannelsKey: 1,
				AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false,
			]
			: [
				AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44_100, AVNumberOfChannelsKey: 1,
				AVEncoderAudioQualityKey: AVAudioQuality.high.rawValue,
			]
		do {
			let recorder = try AVAudioRecorder(url: url, settings: settings)
			let recording = AudioRecording(id: id, url: url, recorder: recorder, args: args) {
				[weak self] in self?.recordings.removeValue(forKey: id)
			}
			guard recorder.record() else {
				NativeCancellation.end(args)
				reply(.error(code: "failed", message: "The recording did not start."))
				return nil
			}
			recordings[id] = recording
			recording.scheduleLimit()
			reply(.value(recording.snapshot()))
			return recording
		} catch {
			NativeCancellation.end(args)
			reply(.error(code: "failed", message: error.localizedDescription))
			return nil
		}
	}

	/// Answers whether the microphone may be used, asking the user the first time.
	private static func authorize(_ done: @escaping @MainActor (Bool) -> Void) {
		switch AVCaptureDevice.authorizationStatus(for: .audio) {
		case .authorized: done(true)
		case .notDetermined:
			AVCaptureDevice.requestAccess(for: .audio) { granted in
				DispatchQueue.main.async { done(granted) }
			}
		default: done(false)
		}
	}
}

/// A `record` call while it runs: whether its signal aborted, and the recording once it started.
@MainActor
final class AudioRequest {
	var aborted = false
	var recording: AudioRecording?
}

/// One recording: its file, the level timer while `levels` is on, the `maxSeconds` limit
/// counted in recorded time across pauses, and the `audio` events sent when it pauses,
/// resumes and ends, whether `stop`, its signal, `maxSeconds` or a failure ended it.
@MainActor
final class AudioRecording: NSObject, AVAudioRecorderDelegate {
	let id: String
	let url: URL
	let recorder: AVAudioRecorder
	private var timer: Timer?
	private var limit: Timer?
	private var finished = false
	private var paused = false
	private var duration: TimeInterval = 0
	private let args: NativeArgs
	private let onEnd: () -> Void

	init(id: String, url: URL, recorder: AVAudioRecorder, args: NativeArgs, onEnd: @escaping () -> Void) {
		self.id = id
		self.url = url
		self.recorder = recorder
		self.args = args
		self.onEnd = onEnd
		super.init()
		recorder.delegate = self
		guard args.bool("levels") ?? false else { return }
		recorder.isMeteringEnabled = true
		timer = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in
			MainActor.assumeIsolated { self?.sendLevel() }
		}
	}

	/// Stops the recording and answers its path and length; an aborted one is deleted.
	@discardableResult
	func finish(aborted: Bool) -> [String: Any] {
		duration = max(duration, recorder.currentTime)
		recorder.stop()
		if aborted { try? FileManager.default.removeItem(at: url) }
		return end(state: aborted ? "aborted" : "finished")
	}

	/// The recording while it runs, in the shape `record`, `recordings`, `pause` and `resume` answer.
	func snapshot() -> [String: Any] {
		duration = max(duration, recorder.currentTime)
		return ["id": id, "path": url.path, "duration": duration, "state": paused ? "paused" : "recording"]
	}

	/// Pauses into the same file, sending a `paused` event; a paused recording stays as it is.
	func pause() -> Bool {
		guard !paused else { return true }
		duration = max(duration, recorder.currentTime)
		recorder.pause()
		limit?.invalidate()
		limit = nil
		paused = true
		Host.shared.emit("audio", snapshot())
		return true
	}

	/// Resumes a paused recording into the same file, sending a `recording` event; answers
	/// `false` when the recorder refused, and `true` for one already recording.
	func resume() -> Bool {
		guard paused else { return true }
		guard recorder.record() else { return false }
		paused = false
		scheduleLimit()
		Host.shared.emit("audio", snapshot())
		return true
	}

	/// Stops the recording once its recorded time reaches `maxSeconds`, counting from the
	/// time already recorded, so a pause leaves the remaining time for after `resume`.
	func scheduleLimit() {
		guard let maxSeconds = args.number("maxSeconds") else { return }
		let remaining = maxSeconds - duration
		guard remaining > 0 else { return recorder.stop() }
		limit = Timer.scheduledTimer(withTimeInterval: remaining, repeats: false) { [weak self] _ in
			MainActor.assumeIsolated { self?.recorder.stop() }
		}
	}

	private func sendLevel() {
		guard recorder.isRecording else { return }
		duration = recorder.currentTime
		recorder.updateMeters()
		let decibels = Double(recorder.averagePower(forChannel: 0))
		let level = max(0, min(1, (decibels + 60) / 60))
		Host.shared.emit("audio", ["id": id, "state": "level", "level": level, "duration": duration])
	}

	@discardableResult
	private func end(state: String, error: String? = nil) -> [String: Any] {
		var detail: [String: Any] = ["id": id, "state": state, "path": url.path, "duration": duration]
		guard !finished else { return detail }
		finished = true
		NativeCancellation.end(args)
		timer?.invalidate()
		timer = nil
		limit?.invalidate()
		limit = nil
		if let error { detail["error"] = ["code": "failed", "message": error] }
		Host.shared.emit("audio", detail)
		onEnd()
		return detail
	}

	nonisolated func audioRecorderDidFinishRecording(_ recorder: AVAudioRecorder, successfully flag: Bool) {
		MainActor.assumeIsolated {
			guard !finished else { return }
			duration = (try? AVAudioPlayer(contentsOf: url).duration) ?? max(duration, recorder.currentTime)
			if flag { end(state: "finished") } else { end(state: "failed", error: "The recording stopped before it finished.") }
		}
	}

	nonisolated func audioRecorderEncodeErrorDidOccur(_ recorder: AVAudioRecorder, error: Error?) {
		MainActor.assumeIsolated {
			_ = end(state: "failed", error: error?.localizedDescription ?? "The recording failed.")
		}
	}
}
