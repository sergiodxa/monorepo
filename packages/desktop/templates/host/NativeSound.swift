/**
 * The `sound` module: plays a named system sound (Glass, Ping, Submarine…) or one shipped
 * in the app bundle, the short cue Mac apps give when an action completes. Each sound is
 * held until it finishes, because AppKit stops a sound that is released while playing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class SoundModule: NSObject, NativeModule, NSSoundDelegate {
	let name = "sound"

	/// The folders `NSSound(named:)` searches after the app bundle, user sounds first.
	private static let folders = ["~/Library/Sounds", "/Library/Sounds", "/System/Library/Sounds"]

	/// Sounds still playing, released as each finishes.
	private var playing: Set<NSSound> = []

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "play": reply(play(args))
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
		playing.insert(sound)
		sound.play()
		return .done
	}

	func sound(_ sound: NSSound, didFinishPlaying flag: Bool) {
		playing.remove(sound)
	}

	/// The sounds installed on this Mac by name, without extensions, sorted and unique.
	private static func names() -> [String] {
		let manager = FileManager.default
		let files = folders.flatMap { folder in
			(try? manager.contentsOfDirectory(atPath: (folder as NSString).expandingTildeInPath)) ?? []
		}
		let names = files.filter { !$0.hasPrefix(".") }.map { ($0 as NSString).deletingPathExtension }
		return Array(Set(names)).sorted()
	}
}
