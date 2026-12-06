/**
 * The `shazam` module: recognizes a song against the Shazam catalog from the microphone, an
 * audio file or audio bytes (`recognize`), or continuously as `shazam` events (`listen`), each
 * cancelled by its caller's id, and saves songs to the user's Shazam library (`addToLibrary`).
 * Compiled when the config declares `capabilities: ["shazamkit"]`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_SHAZAMKIT
import AVFoundation
import ShazamKit

/// One running `recognize` call: answers once, whether a result, the deadline or `cancel` comes first.
@MainActor
private final class Recognition {
	private var reply: ((NativeReply) -> Void)?
	/// Stops the work behind the answer; set once that work starts.
	var onCancel: () -> Void = {}

	init(_ reply: @escaping (NativeReply) -> Void) {
		self.reply = reply
	}

	func answer(_ result: NativeReply) {
		guard let reply else { return }
		self.reply = nil
		reply(result)
	}

	func cancel() {
		onCancel()
		answer(.error(code: "cancelled", message: "The recognition was aborted."))
	}
}

final class ShazamModule: NativeModule {
	let name = "shazam"

	/// Running `recognize` calls by the caller's id, so `cancel` can end one.
	private var recognitions: [String: Recognition] = [:]
	/// Running `listen` sessions by the caller's id, each stopped by its closure.
	private var listening: [String: () -> Void] = [:]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "recognize":
			guard let id = args.string("id") else { return reply(.invalid("recognize needs an id.")) }
			recognize(id, args, reply)
		case "listen":
			guard let id = args.string("id") else { return reply(.invalid("listen needs an id.")) }
			withMicrophone(reply) { [self] in
				listen(id)
				reply(.done)
			}
		case "cancel":
			guard let id = args.string("id") else { return reply(.invalid("cancel needs an id.")) }
			recognitions[id]?.cancel()
			listening.removeValue(forKey: id)?()
			reply(.done)
		case "addToLibrary":
			guard let song = args.object("song") else { return reply(.invalid("addToLibrary needs a song.")) }
			Self.addToLibrary(song, reply)
		default:
			reply(.unknown(name, method))
		}
	}

	/// Starts the recognition `args` names: the file at `path`, the base64 `audio`, or the microphone.
	private func recognize(_ id: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let recognition = Recognition { [weak self] result in
			self?.recognitions[id] = nil
			reply(result)
		}
		recognitions[id] = recognition
		if let path = args.string("path") {
			let url = URL(fileURLWithPath: (path as NSString).expandingTildeInPath)
			guard FileManager.default.fileExists(atPath: url.path) else {
				return recognition.answer(.error(code: "not-found", message: "There is no file at \(path)."))
			}
			Self.match(url, recognition)
		} else if let audio = args.string("audio") {
			guard let data = Data(base64Encoded: audio), let url = Self.temporaryFile(data) else {
				return recognition.answer(.invalid("recognize needs audio as base64."))
			}
			Self.match(url, recognition) { try? FileManager.default.removeItem(at: url) }
		} else {
			let seconds = max(1, args.number("seconds") ?? 15)
			withMicrophone(recognition.answer) { Self.listenOnce(seconds: seconds, recognition) }
		}
	}

	/// Runs `start` once the app may record, answering `undeclared` or `denied` otherwise.
	private func withMicrophone(_ reply: @escaping (NativeReply) -> Void, _ start: @escaping @MainActor () -> Void) {
		guard Privacy.declared("microphone") else { return reply(Privacy.undeclared("microphone")) }
		switch AVCaptureDevice.authorizationStatus(for: .audio) {
		case .authorized:
			start()
		case .notDetermined:
			AVCaptureDevice.requestAccess(for: .audio) { granted in
				Task { @MainActor in
					granted ? start() : reply(.error(code: "denied", message: "The app may not use the microphone."))
				}
			}
		default:
			reply(.error(code: "denied", message: "The app may not use the microphone."))
		}
	}

	/// Listens up to `seconds` and answers the first match, or `null` when none came in time.
	/// The deadline answers on its own too, so a session that ignores `cancel` still settles.
	private static func listenOnce(seconds: Double, _ recognition: Recognition) {
		let session = SHManagedSession()
		let task = Task { @MainActor in
			switch await session.result() {
			case .match(let match):
				recognition.answer(.value(Self.song(match)))
			case .noMatch:
				recognition.answer(.value(nil))
			case .error(let error, _):
				recognition.answer(Task.isCancelled ? .value(nil) : .error(code: "failed", message: error.localizedDescription))
			}
		}
		recognition.onCancel = {
			task.cancel()
			session.cancel()
		}
		DispatchQueue.main.asyncAfter(deadline: .now() + seconds) {
			MainActor.assumeIsolated {
				task.cancel()
				session.cancel()
				recognition.answer(.value(nil))
			}
		}
	}

	/// Starts a session that emits a `shazam` event, tagged with `id`, for every song it recognizes.
	private func listen(_ id: String) {
		listening.removeValue(forKey: id)?()
		let session = SHManagedSession()
		let task = Task { @MainActor in
			for await result in session.results {
				if case .match(let match) = result, let song = Self.song(match) {
					Host.shared.emit("shazam", ["id": id, "song": song])
				}
			}
		}
		listening[id] = {
			session.cancel()
			task.cancel()
		}
	}

	/// Generates the file's signature and answers its match, or `null`, then runs `done`.
	private static func match(_ url: URL, _ recognition: Recognition, done: @escaping @MainActor () -> Void = {}) {
		let task = Task { @MainActor in
			defer { done() }
			do {
				let signature = try await SHSignatureGenerator.signature(from: AVURLAsset(url: url))
				switch await SHSession().result(from: signature) {
				case .match(let match):
					recognition.answer(.value(Self.song(match)))
				case .noMatch:
					recognition.answer(.value(nil))
				case .error(let error, _):
					recognition.answer(.error(code: "failed", message: error.localizedDescription))
				}
			} catch {
				recognition.answer(.error(code: "unreadable", message: error.localizedDescription))
			}
		}
		recognition.onCancel = { task.cancel() }
	}

	/// Writes `data` to a temporary file named for its format, which AVFoundation reads by extension.
	private static func temporaryFile(_ data: Data) -> URL? {
		let url = FileManager.default.temporaryDirectory
			.appendingPathComponent(UUID().uuidString)
			.appendingPathExtension(audioExtension(data))
		do {
			try data.write(to: url)
			return url
		} catch {
			return nil
		}
	}

	/// The file extension `data`'s leading bytes identify; unknown audio is tried as M4A.
	private static func audioExtension(_ data: Data) -> String {
		let bytes = [UInt8](data.prefix(12))
		func tag(_ text: String, at offset: Int = 0) -> Bool {
			let expected = [UInt8](text.utf8)
			return bytes.count >= offset + expected.count && Array(bytes[offset..<offset + expected.count]) == expected
		}
		if tag("RIFF") { return "wav" }
		if tag("FORM") { return "aiff" }
		if tag("caff") { return "caf" }
		if tag("fLaC") { return "flac" }
		if tag("ID3") || (bytes.count >= 2 && bytes[0] == 0xFF && bytes[1] & 0xE0 == 0xE0) { return "mp3" }
		return "m4a"
	}

	/// Saves `song` to the user's Shazam library, keyed by its Shazam id.
	private static func addToLibrary(_ song: [String: Any], _ reply: @escaping (NativeReply) -> Void) {
		guard let shazamID = song["shazamID"] as? String else {
			return reply(.invalid("Only a song with a shazamID can be saved."))
		}
		var properties: [SHMediaItemProperty: Any] = [.shazamID: shazamID]
		if let title = song["title"] as? String { properties[.title] = title }
		if let artist = song["artist"] as? String { properties[.artist] = artist }
		if let isrc = song["isrc"] as? String { properties[.ISRC] = isrc }
		if let id = song["appleMusicID"] as? String { properties[.appleMusicID] = id }
		if let genres = song["genres"] as? [String] { properties[.genres] = genres }
		if let explicit = song["explicit"] as? Bool { properties[.explicitContent] = explicit }
		for (key, field) in [(SHMediaItemProperty.artworkURL, "artworkURL"), (.appleMusicURL, "appleMusicURL"), (.webURL, "webURL")] {
			if let text = song[field] as? String, let url = URL(string: text) { properties[key] = url }
		}
		Task { @MainActor in
			do {
				try await SHLibrary.default.addItems([SHMediaItem(properties: properties)])
				reply(.done)
			} catch {
				reply(.error(code: "failed", message: error.localizedDescription))
			}
		}
	}

	/// The best matched song as plain JSON, absent fields as `null`; `nil` for a match with no song.
	static func song(_ match: SHMatch) -> [String: Any]? {
		guard let item = match.mediaItems.first else { return nil }
		return [
			"title": item.title ?? NSNull(),
			"artist": item.artist ?? NSNull(),
			"album": item.songs.first?.albumTitle ?? NSNull(),
			"genres": item.genres,
			"artworkURL": item.artworkURL?.absoluteString ?? NSNull(),
			"appleMusicURL": item.appleMusicURL?.absoluteString ?? NSNull(),
			"appleMusicID": item.appleMusicID ?? NSNull(),
			"webURL": item.webURL?.absoluteString ?? NSNull(),
			"isrc": item.isrc ?? NSNull(),
			"shazamID": item.shazamID ?? NSNull(),
			"explicit": item.explicitContent,
			"matchOffset": item.matchOffset,
		]
	}
}
#else
/// Answers `undeclared` for every call, since the config declares no `shazamkit` capability.
final class ShazamModule: NativeModule {
	let name = "shazam"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		reply(Capabilities.undeclared("shazamkit"))
	}
}
#endif
