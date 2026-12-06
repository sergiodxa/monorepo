/**
 * The `music` module: Apple Music through MusicKit. It asks for access, searches the
 * catalog, reads the user's library, and plays songs in the app's own player. Compiled
 * when the config declares `capabilities: ["musickit"]` and `permissions.appleMusic`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_MUSICKIT
import Foundation
import MusicKit

final class MusicModule: NativeModule {
	let name = "music"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "authorization":
			reply(.value(Self.status(MusicAuthorization.currentStatus)))
		case "authorize":
			guard Privacy.declared("appleMusic") else { return reply(Privacy.undeclared("appleMusic")) }
			Task { @MainActor in reply(.value(Self.status(await MusicAuthorization.request()))) }
		case "subscription":
			authorized(reply) {
				let subscription = try await MusicSubscription.current
				return [
					"canPlayCatalogContent": subscription.canPlayCatalogContent,
					"canBecomeSubscriber": subscription.canBecomeSubscriber,
					"hasCloudLibraryEnabled": subscription.hasCloudLibraryEnabled,
				]
			}
		case "search":
			guard let query = args.string("query"), !query.isEmpty else {
				return reply(.invalid("search needs a query."))
			}
			let types = args.strings("types") ?? ["songs"]
			let limit = args.int("limit") ?? 10
			authorized(reply) { try await Self.search(query, types: types, limit: limit) }
		case "librarySongs":
			let limit = args.int("limit") ?? 50
			authorized(reply) {
				var request = MusicLibraryRequest<Song>()
				request.limit = limit
				return try await request.response().items.map(Self.song)
			}
		case "libraryPlaylists":
			let limit = args.int("limit") ?? 50
			authorized(reply) {
				var request = MusicLibraryRequest<Playlist>()
				request.limit = limit
				return try await request.response().items.map(Self.playlist)
			}
		case "play":
			let ids = args.strings("ids") ?? []
			authorized(reply) {
				let player = ApplicationMusicPlayer.shared
				if !ids.isEmpty {
					let request = MusicCatalogResourceRequest<Song>(matching: \.id, memberOf: ids.map { MusicItemID($0) })
					let songs = try await request.response().items
					guard !songs.isEmpty else { throw MusicModuleError.notFound }
					player.queue = ApplicationMusicPlayer.Queue(for: songs)
				}
				try await player.play()
				return nil
			}
		case "pause":
			ApplicationMusicPlayer.shared.pause()
			reply(.done)
		case "next":
			authorized(reply) {
				try await ApplicationMusicPlayer.shared.skipToNextEntry()
				return nil
			}
		case "previous":
			authorized(reply) {
				try await ApplicationMusicPlayer.shared.skipToPreviousEntry()
				return nil
			}
		case "nowPlaying":
			reply(.value(Self.nowPlaying()))
		default:
			reply(.unknown(name, method))
		}
	}

	/// Runs `work` once the user allowed Apple Music, mapping its errors to stable codes.
	private func authorized(_ reply: @escaping (NativeReply) -> Void, _ work: @escaping @MainActor () async throws -> Any?) {
		guard MusicAuthorization.currentStatus == .authorized else {
			return reply(.error(code: "denied", message: "Call music.authorize() and let the app use Apple Music first."))
		}
		Task { @MainActor in
			do {
				reply(.value(try await work()))
			} catch MusicModuleError.notFound {
				reply(.error(code: "not-found", message: "No catalog song has those ids."))
			} catch {
				reply(.error(code: "failed", message: String(describing: error)))
			}
		}
	}

	/// The catalog's results for `query`, by kind, each kind present only when asked for.
	private static func search(_ query: String, types: [String], limit: Int) async throws -> [String: Any] {
		var kinds: [any MusicCatalogSearchable.Type] = []
		if types.contains("songs") { kinds.append(Song.self) }
		if types.contains("albums") { kinds.append(Album.self) }
		if types.contains("artists") { kinds.append(Artist.self) }
		if types.contains("playlists") { kinds.append(Playlist.self) }
		if kinds.isEmpty { kinds = [Song.self] }
		var request = MusicCatalogSearchRequest(term: query, types: kinds)
		request.limit = min(max(limit, 1), 25)
		let response = try await request.response()
		return [
			"songs": response.songs.map(song),
			"albums": response.albums.map(album),
			"artists": response.artists.map(artist),
			"playlists": response.playlists.map(playlist),
		]
	}

	/// The app player's state and current entry.
	private static func nowPlaying() -> [String: Any] {
		let player = ApplicationMusicPlayer.shared
		let state: String
		switch player.state.playbackStatus {
		case .playing: state = "playing"
		case .paused: state = "paused"
		case .stopped: state = "stopped"
		case .interrupted: state = "interrupted"
		case .seekingForward, .seekingBackward: state = "seeking"
		@unknown default: state = "stopped"
		}
		var entry: Any = NSNull()
		if let current = player.queue.currentEntry {
			var item: [String: Any] = [
				"title": current.title,
				"subtitle": current.subtitle ?? NSNull(),
				"artworkURL": current.artwork?.url(width: 600, height: 600)?.absoluteString ?? NSNull(),
			]
			if case .song(let song) = current.item { item["song"] = Self.song(song) }
			entry = item
		}
		return ["state": state, "playbackTime": player.playbackTime, "entry": entry]
	}

	static func status(_ status: MusicAuthorization.Status) -> String {
		switch status {
		case .authorized: return "authorized"
		case .denied: return "denied"
		case .restricted: return "restricted"
		case .notDetermined: return "not-determined"
		@unknown default: return "denied"
		}
	}

	static func song(_ song: Song) -> [String: Any] {
		[
			"id": song.id.rawValue,
			"title": song.title,
			"artist": song.artistName,
			"album": song.albumTitle ?? NSNull(),
			"duration": song.duration ?? NSNull(),
			"isrc": song.isrc ?? NSNull(),
			"artworkURL": song.artwork?.url(width: 600, height: 600)?.absoluteString ?? NSNull(),
			"url": song.url?.absoluteString ?? NSNull(),
		]
	}

	static func album(_ album: Album) -> [String: Any] {
		[
			"id": album.id.rawValue,
			"title": album.title,
			"artist": album.artistName,
			"trackCount": album.trackCount,
			"artworkURL": album.artwork?.url(width: 600, height: 600)?.absoluteString ?? NSNull(),
			"url": album.url?.absoluteString ?? NSNull(),
		]
	}

	static func artist(_ artist: Artist) -> [String: Any] {
		["id": artist.id.rawValue, "name": artist.name, "url": artist.url?.absoluteString ?? NSNull()]
	}

	static func playlist(_ playlist: Playlist) -> [String: Any] {
		[
			"id": playlist.id.rawValue,
			"name": playlist.name,
			"curator": playlist.curatorName ?? NSNull(),
			"artworkURL": playlist.artwork?.url(width: 600, height: 600)?.absoluteString ?? NSNull(),
			"url": playlist.url?.absoluteString ?? NSNull(),
		]
	}
}

/// A failure the module reports with its own code.
enum MusicModuleError: Error {
	case notFound
}
#else
/// Answers `undeclared` for every call, since the config declares no `musickit` capability.
final class MusicModule: NativeModule {
	let name = "music"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		reply(Capabilities.undeclared("musickit"))
	}
}
#endif
