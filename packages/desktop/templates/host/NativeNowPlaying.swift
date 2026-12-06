/**
 * The `nowPlaying` module: what the app is playing, shown in Control Center's Now Playing
 * and on the media keys' target, and the remote commands it takes. A chosen command (a
 * media key, Control Center, AirPods) arrives as a `media-command` event.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import AppKit
import MediaPlayer

final class NowPlayingModule: NativeModule {
	let name = "nowPlaying"

	/// The commands `enableCommands` takes, each with the handler target it added.
	private var targets: [String: (MPRemoteCommand, Any)] = [:]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "set":
			guard let title = args.string("title") else { return reply(.invalid("set needs a title.")) }
			reply(set(title: title, args))
		case "clear":
			let center = MPNowPlayingInfoCenter.default()
			center.nowPlayingInfo = nil
			center.playbackState = .stopped
			reply(.done)
		case "enableCommands":
			guard let names = args.strings("commands") else {
				return reply(.invalid("enableCommands needs a list of commands."))
			}
			let unknown = names.filter { Self.command($0) == nil }
			guard unknown.isEmpty else {
				return reply(.invalid("Unknown media commands: \(unknown.joined(separator: ", "))."))
			}
			enable(Set(names))
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}

	/// Replaces the Now Playing info; a positive `rate` reads as playing, else paused.
	private func set(title: String, _ args: NativeArgs) -> NativeReply {
		var info: [String: Any] = [
			MPMediaItemPropertyTitle: title,
			MPNowPlayingInfoPropertyMediaType: MPNowPlayingInfoMediaType.audio.rawValue,
		]
		if let artist = args.string("artist") { info[MPMediaItemPropertyArtist] = artist }
		if let album = args.string("album") { info[MPMediaItemPropertyAlbumTitle] = album }
		if let duration = args.number("duration") { info[MPMediaItemPropertyPlaybackDuration] = duration }
		if let elapsed = args.number("elapsed") { info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = elapsed }
		let rate = args.number("rate") ?? 1
		info[MPNowPlayingInfoPropertyPlaybackRate] = rate
		if let encoded = args.string("artwork") {
			guard let data = Data(base64Encoded: encoded), let image = NSImage(data: data) else {
				return .invalid("artwork must be a base64-encoded image.")
			}
			info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: image.size) { _ in image }
		}
		let center = MPNowPlayingInfoCenter.default()
		center.nowPlayingInfo = info
		center.playbackState = rate > 0 ? .playing : .paused
		return .done
	}

	/// Turns on exactly `names`, each emitting `media-command`, and turns the others off.
	private func enable(_ names: Set<String>) {
		for (name, (command, target)) in targets where !names.contains(name) {
			command.removeTarget(target)
			command.isEnabled = false
			targets[name] = nil
		}
		for name in names where targets[name] == nil {
			guard let command = Self.command(name) else { continue }
			command.isEnabled = true
			let target = command.addTarget { event in
				let position = (event as? MPChangePlaybackPositionCommandEvent)?.positionTime
				Task { @MainActor in
					var detail: [String: Any] = ["command": name]
					if let position { detail["position"] = position }
					Host.shared.emit("media-command", detail)
				}
				return .success
			}
			targets[name] = (command, target)
		}
	}

	/// The remote command each name stands for.
	private static func command(_ name: String) -> MPRemoteCommand? {
		let center = MPRemoteCommandCenter.shared()
		switch name {
		case "play": return center.playCommand
		case "pause": return center.pauseCommand
		case "toggle": return center.togglePlayPauseCommand
		case "next": return center.nextTrackCommand
		case "previous": return center.previousTrackCommand
		case "seek": return center.changePlaybackPositionCommand
		case "skip-forward": return center.skipForwardCommand
		case "skip-backward": return center.skipBackwardCommand
		default: return nil
		}
	}
}
