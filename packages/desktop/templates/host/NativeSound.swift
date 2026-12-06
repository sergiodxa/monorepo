/**
 * The `sound` module: plays the user's alert sound, a named system sound (Glass, Ping…) or
 * one shipped in the app bundle, the short cue Mac apps give when an action completes. Each
 * sound is held until it finishes, because AppKit stops a sound that is released while playing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class SoundModule: NSObject, NativeModule, NSSoundDelegate {
	let name = "sound"

	/// The folders `NSSound(named:)` searches after the app bundle, user sounds first.
	private static let folders = ["~/Library/Sounds", "/Library/Sounds", "/System/Library/Sounds"]

	/// The file extensions of the sound files `names()` lists.
	private static let extensions: Set<String> = ["aif", "aiff", "aifc", "caf", "wav", "wave", "mp3", "m4a", "snd", "au"]

	/// Sounds still playing, each with the id a signal stops it by, released as each finishes.
	private var playing: [ObjectIdentifier: (sound: NSSound, id: String?)] = [:]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "play": reply(play(args))
		case "stop": reply(stop(args))
		case "beep":
			NSSound.beep()
			reply(.done)
		case "names": reply(.value(Self.names()))
		default: reply(.unknown(name, method))
		}
	}

	/// Plays a copy of the named sound, so the same sound can overlap itself.
	private func play(_ args: NativeArgs) -> NativeReply {
		guard let soundName = args.string("name"), !soundName.isEmpty else {
			return .invalid("play needs a sound name.")
		}
		guard let sound = NSSound(named: NSSound.Name(soundName))?.copy() as? NSSound else {
			return .error(code: "not-found", message: "There is no sound named \(soundName).")
		}
		if let volume = args.number("volume") { sound.volume = Float(min(max(volume, 0), 1)) }
		sound.delegate = self
		playing[ObjectIdentifier(sound)] = (sound, args.string("id"))
		guard sound.play() else {
			playing.removeValue(forKey: ObjectIdentifier(sound))
			return .error(code: "failed", message: "The sound \(soundName) could not start.")
		}
		return .done
	}

	/// Stops the sound started with `id`; one that already finished answers done all the same.
	private func stop(_ args: NativeArgs) -> NativeReply {
		guard let id = args.string("id") else { return .invalid("stop needs a sound id.") }
		for (key, entry) in playing where entry.id == id {
			playing.removeValue(forKey: key)
			entry.sound.stop()
		}
		return .done
	}

	func sound(_ sound: NSSound, didFinishPlaying flag: Bool) {
		playing.removeValue(forKey: ObjectIdentifier(sound))
	}

	/// The sound files the app bundle ships and the sound folders hold, by name without
	/// extension, sorted and unique: the names `NSSound(named:)` resolves.
	private static func names() -> [String] {
		let manager = FileManager.default
		let installed = folders.flatMap { folder in
			(try? manager.contentsOfDirectory(atPath: (folder as NSString).expandingTildeInPath)) ?? []
		}
		let bundled = extensions.flatMap { ext in
			(Bundle.main.urls(forResourcesWithExtension: ext, subdirectory: nil) ?? []).map(\.lastPathComponent)
		}
		let names = (installed + bundled)
			.filter { !$0.hasPrefix(".") && extensions.contains(($0 as NSString).pathExtension.lowercased()) }
			.map { ($0 as NSString).deletingPathExtension }
		return Array(Set(names)).sorted()
	}
}
