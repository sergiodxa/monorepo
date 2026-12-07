/**
 * The `nowPlaying` module: what the app is playing, shown in Control Center's Now Playing
 * and on the media keys' target, with metadata, playback state and position kept apart as
 * the web's media session does. A chosen action arrives as a `media-command` event.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import AppKit
import MediaPlayer

final class NowPlayingModule: NativeModule {
	let name = "nowPlaying"

	/// The item's keys from `setMetadata`, kept while state and position change.
	private var metadata: [String: Any] = [:]
	/// `none` reads as stopped.
	private var state: MPNowPlayingPlaybackState = .stopped
	/// The position at `since`, from which the current one advances at `rate` while playing.
	private var position: (duration: Double?, elapsed: Double, rate: Double, since: Date)?
	/// The actions `setActionHandler` turned on, each with the handler target it added.
	private var targets: [String: (MPRemoteCommand, Any)] = [:]
	/// The play/pause key's target, present while `play` or `pause` is on.
	private var toggle: Any?

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "setMetadata":
			reply(setMetadata(args))
		case "setPlaybackState":
			guard let state = args.string("state").flatMap(Self.state) else {
				return reply(.invalid("setPlaybackState takes none, paused or playing."))
			}
			anchor()
			self.state = state
			publish()
			reply(.done)
		case "setPositionState":
			reply(setPositionState(args))
		case "setActionHandler":
			reply(setActionHandler(args))
		case "clear":
			clear()
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}

	/// Replaces the item's keys; artwork arrives as base64 bytes read on the JavaScript side.
	private func setMetadata(_ args: NativeArgs) -> NativeReply {
		var info: [String: Any] = [MPMediaItemPropertyTitle: args.string("title") ?? ""]
		if let artist = args.string("artist") { info[MPMediaItemPropertyArtist] = artist }
		if let album = args.string("album") { info[MPMediaItemPropertyAlbumTitle] = album }
		let type: MPNowPlayingInfoMediaType = args.string("mediaType") == "video" ? .video : .audio
		info[MPNowPlayingInfoPropertyMediaType] = type.rawValue
		if args.string("artwork") != nil {
			guard let data = args.data("artwork"), let image = NSImage(data: data) else {
				return .invalid("artwork must be a PNG, JPEG or other image macOS reads.")
			}
			info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: image.size) { _ in image }
		}
		anchor()
		metadata = info
		publish()
		return .done
	}

	/// Sets the progress bar, or hides it given no keys, refusing what the web's media session refuses.
	private func setPositionState(_ args: NativeArgs) -> NativeReply {
		let duration = args.number("duration")
		let elapsed = args.number("position")
		let rate = args.number("playbackRate")
		guard duration != nil || elapsed != nil || rate != nil else {
			position = nil
			publish()
			return .done
		}
		let at = elapsed ?? 0
		if let duration, duration < 0 { return .invalid("duration must not be negative.") }
		if at < 0 || at > (duration ?? .infinity) { return .invalid("position must be within 0…duration.") }
		if rate == 0 { return .invalid("playbackRate must not be zero.") }
		position = (duration, at, rate ?? 1, Date())
		publish()
		return .done
	}

	/// Turns `action` on with its options, or off when `enabled` is false.
	private func setActionHandler(_ args: NativeArgs) -> NativeReply {
		guard let action = args.string("action"), let command = Self.command(action) else {
			return .invalid("Unknown media session action: \(args.string("action") ?? "none").")
		}
		guard args.bool("enabled") ?? true else {
			disable(action)
			return .done
		}
		if let offset = args.number("seekOffset"), let skip = command as? MPSkipIntervalCommand {
			skip.preferredIntervals = [NSNumber(value: offset)]
		}
		if let rates = args["playbackRates"] as? [NSNumber], let change = command as? MPChangePlaybackRateCommand {
			change.supportedPlaybackRates = rates
		}
		if targets[action] == nil {
			command.isEnabled = true
			let target = command.addTarget { event in
				let seekTime = (event as? MPChangePlaybackPositionCommandEvent)?.positionTime
				let seekOffset = (event as? MPSkipIntervalCommandEvent)?.interval
				let playbackRate = (event as? MPChangePlaybackRateCommandEvent).map { Double($0.playbackRate) }
				Task { @MainActor in
					var detail: [String: Any] = ["action": action]
					if let seekTime { detail["seekTime"] = seekTime }
					if let seekOffset { detail["seekOffset"] = seekOffset }
					if let playbackRate { detail["playbackRate"] = playbackRate }
					Host.shared.emit("media-command", detail)
				}
				return .success
			}
			targets[action] = (command, target)
		}
		updateToggle()
		return .done
	}

	/// Removes the handler target of `action` and turns its command off.
	private func disable(_ action: String) {
		guard let (command, target) = targets.removeValue(forKey: action) else { return }
		command.removeTarget(target)
		command.isEnabled = false
		updateToggle()
	}

	/// Keeps the play/pause key on while `play` or `pause` is, sending `pause` while playing and `play` otherwise.
	private func updateToggle() {
		let command = MPRemoteCommandCenter.shared().togglePlayPauseCommand
		let wanted = targets["play"] != nil || targets["pause"] != nil
		if wanted, toggle == nil {
			command.isEnabled = true
			toggle = command.addTarget { [weak self] _ in
				Task { @MainActor in
					guard let self else { return }
					Host.shared.emit("media-command", ["action": self.toggleAction()])
				}
				return .success
			}
		} else if !wanted, let target = toggle {
			command.removeTarget(target)
			command.isEnabled = false
			toggle = nil
		}
	}

	/// The action the play/pause key stands for now, falling back to whichever of the two is on.
	private func toggleAction() -> String {
		let preferred = state == .playing ? "pause" : "play"
		if targets[preferred] != nil { return preferred }
		return preferred == "play" ? "pause" : "play"
	}

	/// Removes the app from Now Playing and turns every action off.
	private func clear() {
		for action in Array(targets.keys) { disable(action) }
		metadata = [:]
		position = nil
		state = .stopped
		let center = MPNowPlayingInfoCenter.default()
		center.nowPlayingInfo = nil
		center.playbackState = .stopped
	}

	/// Moves the stored position to now, so a change of state or rate starts from where playback is.
	private func anchor() {
		guard let current = position else { return }
		let now = Date()
		var elapsed = current.elapsed
		if state == .playing { elapsed += now.timeIntervalSince(current.since) * current.rate }
		if let duration = current.duration { elapsed = min(elapsed, duration) }
		position = (current.duration, max(0, elapsed), current.rate, now)
	}

	/// Writes metadata, position and state to Now Playing; a paused item reports rate `0` so the bar stays still.
	private func publish() {
		var info = metadata
		if let position {
			if let duration = position.duration { info[MPMediaItemPropertyPlaybackDuration] = duration }
			info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = position.elapsed
			info[MPNowPlayingInfoPropertyDefaultPlaybackRate] = position.rate
		}
		info[MPNowPlayingInfoPropertyPlaybackRate] = state == .playing ? (position?.rate ?? 1) : 0
		let center = MPNowPlayingInfoCenter.default()
		center.nowPlayingInfo = info
		center.playbackState = state
	}

	/// The playback state each name stands for.
	private static func state(_ name: String) -> MPNowPlayingPlaybackState? {
		switch name {
		case "none": return .stopped
		case "paused": return .paused
		case "playing": return .playing
		default: return nil
		}
	}

	/// The remote command each action stands for.
	private static func command(_ action: String) -> MPRemoteCommand? {
		let center = MPRemoteCommandCenter.shared()
		switch action {
		case "play": return center.playCommand
		case "pause": return center.pauseCommand
		case "stop": return center.stopCommand
		case "previoustrack": return center.previousTrackCommand
		case "nexttrack": return center.nextTrackCommand
		case "seekto": return center.changePlaybackPositionCommand
		case "seekforward": return center.skipForwardCommand
		case "seekbackward": return center.skipBackwardCommand
		case "changeplaybackrate": return center.changePlaybackRateCommand
		default: return nil
		}
	}
}
