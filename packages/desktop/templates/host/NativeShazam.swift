/**
 * The `shazam` module: recognizes a song against the Shazam catalog, from the microphone
 * once (`recognize`) or continuously as `shazam` events (`listen`/`stop`), or from an audio
 * file (`match`). Compiled when the config declares `capabilities: ["shazamkit"]`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_SHAZAMKIT
import AVFoundation
import ShazamKit

final class ShazamModule: NativeModule {
	let name = "shazam"

	/// The session `listen` runs until `stop`, with the task reading its results.
	private var listening: (session: SHManagedSession, task: Task<Void, Never>)?

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "recognize":
			let seconds = max(1, args.number("seconds") ?? 15)
			withMicrophone(reply) { Self.recognize(seconds: seconds, reply) }
		case "listen":
			withMicrophone(reply) { [self] in
				listen()
				reply(.done)
			}
		case "stop":
			stopListening()
			reply(.done)
		case "match":
			guard let path = args.string("path") else { return reply(.invalid("match needs a path.")) }
			let url = URL(fileURLWithPath: (path as NSString).expandingTildeInPath)
			guard FileManager.default.fileExists(atPath: url.path) else {
				return reply(.error(code: "not-found", message: "There is no file at \(path)."))
			}
			Self.match(url, reply)
		default:
			reply(.unknown(name, method))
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
	private static func recognize(seconds: Double, _ reply: @escaping (NativeReply) -> Void) {
		let session = SHManagedSession()
		var answered = false
		let once: @MainActor (NativeReply) -> Void = { result in
			guard !answered else { return }
			answered = true
			reply(result)
		}
		let task = Task { @MainActor in
			switch await session.result() {
			case .match(let match):
				once(.value(Self.item(match)))
			case .noMatch:
				once(.value(nil))
			case .error(let error, _):
				once(Task.isCancelled ? .value(nil) : .error(code: "failed", message: error.localizedDescription))
			}
		}
		DispatchQueue.main.asyncAfter(deadline: .now() + seconds) {
			MainActor.assumeIsolated {
				task.cancel()
				session.cancel()
				once(.value(nil))
			}
		}
	}

	/// Starts a session that emits a `shazam` event for every song it recognizes.
	private func listen() {
		stopListening()
		let session = SHManagedSession()
		let task = Task { @MainActor in
			for await result in session.results {
				if case .match(let match) = result {
					Host.shared.emit("shazam", Self.item(match))
				}
			}
		}
		listening = (session, task)
	}

	private func stopListening() {
		guard let listening else { return }
		listening.session.cancel()
		listening.task.cancel()
		self.listening = nil
	}

	/// Generates the file's signature and answers its match, or `null`.
	private static func match(_ url: URL, _ reply: @escaping (NativeReply) -> Void) {
		Task { @MainActor in
			do {
				let signature = try await SHSignatureGenerator.signature(from: AVURLAsset(url: url))
				switch await SHSession().result(from: signature) {
				case .match(let match):
					reply(.value(Self.item(match)))
				case .noMatch:
					reply(.value(nil))
				case .error(let error, _):
					reply(.error(code: "failed", message: error.localizedDescription))
				}
			} catch {
				reply(.error(code: "unreadable", message: error.localizedDescription))
			}
		}
	}

	/// The best matched song as plain JSON, absent fields as `null`.
	static func item(_ match: SHMatch) -> [String: Any] {
		guard let item = match.mediaItems.first else { return [:] }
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
