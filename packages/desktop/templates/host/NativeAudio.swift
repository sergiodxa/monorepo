/**
 * The `audio` module: microphone recordings to an M4A or WAV file with `AVAudioRecorder`,
 * with optional level readings while they run. The first recording asks for the microphone
 * when the app declared `permissions.microphone`, and fails with `undeclared` otherwise.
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
			Self.authorize { [weak self] granted in
				guard granted else {
					return reply(.error(code: "denied", message: "The app may not use the microphone."))
				}
				self?.start(format: format, args: args, reply)
			}
		case "stop", "cancel":
			guard let id = args.string("id") else { return reply(.invalid("\(method) needs an id.")) }
			guard let recording = recordings.removeValue(forKey: id) else {
				return reply(.error(code: "not-found", message: "There is no recording \(id)."))
			}
			let result = recording.finish(cancelled: method == "cancel")
			reply(method == "cancel" ? .done : .value(result))
		case "recordings":
			reply(.value(recordings.map { id, recording in ["id": id, "path": recording.url.path, "duration": recording.recorder.currentTime] }))
		default:
			reply(.unknown(name, method))
		}
	}

	private func start(format: String, args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let id = UUID().uuidString
		let url: URL
		if let path = args.string("path") {
			url = expandedFileURL(path)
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
			let recording = AudioRecording(id: id, url: url, recorder: recorder, levels: args.bool("levels") ?? false) {
				[weak self] in self?.recordings.removeValue(forKey: id)
			}
			let started = args.number("maxSeconds").map { recorder.record(forDuration: $0) } ?? recorder.record()
			guard started else { return reply(.error(code: "failed", message: "The recording did not start.")) }
			recordings[id] = recording
			reply(.value(["id": id, "path": url.path]))
		} catch {
			reply(.error(code: "failed", message: error.localizedDescription))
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

/// One recording: its file, the level timer while `levels` is on, and the `audio` event
/// sent when it ends, whether `stop`, `maxSeconds` or a failure ended it.
@MainActor
final class AudioRecording: NSObject, AVAudioRecorderDelegate {
	let id: String
	let url: URL
	let recorder: AVAudioRecorder
	private var timer: Timer?
	private var finished = false
	private var duration: TimeInterval = 0
	private let onEnd: () -> Void

	init(id: String, url: URL, recorder: AVAudioRecorder, levels: Bool, onEnd: @escaping () -> Void) {
		self.id = id
		self.url = url
		self.recorder = recorder
		self.onEnd = onEnd
		super.init()
		recorder.delegate = self
		guard levels else { return }
		recorder.isMeteringEnabled = true
		timer = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in
			MainActor.assumeIsolated { self?.sendLevel() }
		}
	}

	/// Stops the recording and answers its path and length; a cancelled one is deleted.
	func finish(cancelled: Bool) -> [String: Any] {
		duration = max(duration, recorder.currentTime)
		recorder.stop()
		if cancelled { try? FileManager.default.removeItem(at: url) }
		return end(state: cancelled ? "cancelled" : "finished")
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
		timer?.invalidate()
		timer = nil
		if let error { detail["error"] = error }
		Host.shared.emit("audio", detail)
		onEnd()
		return detail
	}

	nonisolated func audioRecorderDidFinishRecording(_ recorder: AVAudioRecorder, successfully flag: Bool) {
		MainActor.assumeIsolated {
			if duration == 0 { duration = (try? AVAudioPlayer(contentsOf: url).duration) ?? 0 }
			end(state: flag ? "finished" : "failed")
		}
	}

	nonisolated func audioRecorderEncodeErrorDidOccur(_ recorder: AVAudioRecorder, error: Error?) {
		MainActor.assumeIsolated {
			_ = end(state: "failed", error: error?.localizedDescription ?? "The recording failed.")
		}
	}
}
