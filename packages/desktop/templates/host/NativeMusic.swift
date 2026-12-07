/**
 * The `music` module: Apple Music through MusicKit. It searches the catalog, reads the
 * user's library, and drives the app's own player and its queue, sending `music` events
 * while a page watches it. Compiled when the config declares `capabilities: ["musickit"]`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_MUSICKIT
import Combine
import Foundation
import MusicKit

final class MusicModule: NativeModule {
	let name = "music"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "search":
			guard let term = args.string("term"), !term.isEmpty else { return reply(.invalid("search needs a term.")) }
			let limit = args.int("limit") ?? 25
			let offset = args.int("offset") ?? 0
			guard (1...25).contains(limit), offset >= 0 else {
				return reply(.invalid("search takes a limit from 1 to 25 and an offset of 0 or more."))
			}
			let kinds = args.strings("kinds") ?? ["song"]
			run(args, reply) { try await Self.search(term, kinds: kinds, limit: limit, offset: offset) }
		case "library":
			guard let kind = args.string("kind"), MusicRef.kinds.contains(kind) else {
				return reply(.invalid("library takes a kind: song, album, artist or playlist."))
			}
			let limit = args.int("limit") ?? 25
			let offset = args.int("offset") ?? 0
			guard limit > 0, offset >= 0 else { return reply(.invalid("library takes a positive limit and an offset of 0 or more.")) }
			run(args, reply) { try await Self.library(kind, limit: limit, offset: offset) }
		case "get":
			guard let ref = args.object("item").flatMap(MusicRef.init) else { return reply(.invalid("get needs an item.")) }
			run(args, reply) { try await Self.item(ref) }
		case "tracks":
			guard let ref = args.object("item").flatMap(MusicRef.init), ref.kind == "album" || ref.kind == "playlist" else {
				return reply(.invalid("tracks needs an album or playlist."))
			}
			run(args, reply) { try await Self.tracks(ref).map { Self.song($0, ref.source) } }
		case "subscription":
			run(args, reply) {
				let subscription = try await MusicSubscription.current
				return [
					"canPlayCatalogContent": subscription.canPlayCatalogContent,
					"canBecomeSubscriber": subscription.canBecomeSubscriber,
					"hasCloudLibraryEnabled": subscription.hasCloudLibraryEnabled,
				]
			}
		case "play", "enqueue":
			guard let refs = Self.refs(args), !refs.isEmpty else { return reply(.invalid("\(method) needs items to play.")) }
			let next = args.string("position") == "next"
			run(args, reply) {
				let entries = try await Self.playable(refs).map { MusicPlayer.Queue.Entry($0) }
				for ref in refs where ref.kind == "song" { Self.queuedSources[ref.id] = ref.source }
				let player = ApplicationMusicPlayer.shared
				if method == "enqueue" {
					try await player.queue.insert(entries, position: next ? .afterCurrentEntry : .tail)
				} else {
					player.queue = ApplicationMusicPlayer.Queue(entries)
					try await player.play()
				}
				return nil
			}
		case "resume":
			player(args, reply) { try await $0.play() }
		case "pause":
			player(args, reply) { $0.pause() }
		case "stop":
			player(args, reply) { $0.stop() }
		case "seek":
			guard let seconds = args.number("seconds"), seconds >= 0 else { return reply(.invalid("seek needs seconds of 0 or more.")) }
			player(args, reply) { $0.playbackTime = seconds }
		case "next":
			player(args, reply) { try await $0.skipToNextEntry() }
		case "previous":
			player(args, reply) { try await $0.skipToPreviousEntry() }
		case "set":
			let rate = args.number("rate")
			if let rate, !(0.5...2).contains(rate) { return reply(.invalid("rate goes from 0.5 to 2.")) }
			let repeatMode = args.string("repeat")
			if let repeatMode, !["off", "one", "all"].contains(repeatMode) { return reply(.invalid("repeat is off, one or all.")) }
			let shuffle = args.bool("shuffle")
			player(args, reply) { player in
				if let shuffle { player.state.shuffleMode = shuffle ? .songs : .off }
				if let repeatMode { player.state.repeatMode = repeatMode == "one" ? .one : repeatMode == "all" ? .all : MusicPlayer.RepeatMode.none }
				if let rate { player.state.playbackRate = Float(rate) }
			}
		case "state":
			reply(.value(Self.state()))
		case "watch":
			MainActor.assumeIsolated {
				MusicWatch.shared.start(args)
				reply(.value(Self.state()))
			}
		case "queue":
			reply(.value(ApplicationMusicPlayer.shared.queue.entries.map(Self.entry)))
		case "dequeue", "skipTo":
			guard let id = args.string("id") else { return reply(.invalid("\(method) needs an entry id.")) }
			player(args, reply) { player in
				guard let index = player.queue.entries.firstIndex(where: { $0.id == id }) else {
					throw MusicModuleError.notFound("No queue entry has id \(id).")
				}
				if method == "skipTo" {
					player.queue.currentEntry = player.queue.entries[index]
				} else {
					player.queue.entries.remove(at: index)
				}
			}
		case "clear":
			player(args, reply) { player in
				player.stop()
				player.queue = []
			}
		default:
			reply(.unknown(name, method))
		}
	}

	/// Runs `work` once the user allowed Apple Music, asking first while undecided, and
	/// cancels it when the call's signal aborts.
	private func run(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void, _ work: @escaping @MainActor () async throws -> Any?) {
		let task = Task { @MainActor in
			if MusicAuthorization.currentStatus == .notDetermined {
				guard Privacy.declared("appleMusic") else { return reply(Privacy.undeclared("appleMusic")) }
				_ = await MusicAuthorization.request()
			}
			guard MusicAuthorization.currentStatus == .authorized else {
				return reply(.error(code: "denied", message: "The user has not let the app use Apple Music."))
			}
			do {
				reply(.value(try await work()))
			} catch {
				reply(Self.failure(error))
			}
		}
		MainActor.assumeIsolated { NativeCancellation.track(args) { task.cancel() } }
	}

	/// Runs `work` on the app's player, which acts on the queue the app already set.
	private func player(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void, _ work: @escaping @MainActor (ApplicationMusicPlayer) async throws -> Void) {
		run(args, reply) {
			try await work(ApplicationMusicPlayer.shared)
			return nil
		}
	}

	/// The stable code for a MusicKit, network or module failure.
	private static func failure(_ error: Error) -> NativeReply {
		switch error {
		case MusicModuleError.notFound(let message):
			return .error(code: "not-found", message: message)
		case MusicModuleError.subscriptionRequired:
			return .error(code: "subscription-required", message: "Playing the Apple Music catalog needs a subscription.")
		case is CancellationError:
			return .aborted("The music call was aborted.")
		case let error as URLError where [.notConnectedToInternet, .networkConnectionLost, .dataNotAllowed].contains(error.code):
			return .error(code: "offline", message: error.localizedDescription)
		case let error as MusicDataRequest.Error where error.status == 404:
			return .error(code: "not-found", message: error.detailText)
		case let error as MusicTokenRequestError:
			switch error {
			case .permissionDenied: return .error(code: "denied", message: error.localizedDescription)
			case .userNotSignedIn, .userTokenRevoked:
				return .error(code: "subscription-required", message: "Sign in to Apple Music to use the catalog.")
			default: return .error(code: "failed", message: error.localizedDescription)
			}
		case let error as MusicSubscription.Error where error == .permissionDenied:
			return .error(code: "denied", message: error.localizedDescription)
		default:
			return .error(code: "failed", message: String(describing: error))
		}
	}

	/// The refs of an `items` argument, or `nil` when one is malformed.
	private static func refs(_ args: NativeArgs) -> [MusicRef]? {
		guard let objects = args.objects("items") else { return nil }
		let refs = objects.compactMap(MusicRef.init)
		guard refs.count == objects.count, refs.allSatisfy({ $0.kind != "artist" }) else { return nil }
		return refs
	}

	/// The items `refs` name, in their order, after checking catalog items can play.
	@MainActor
	private static func playable(_ refs: [MusicRef]) async throws -> [any PlayableMusicItem] {
		if refs.contains(where: { $0.source == "catalog" }), try await !MusicSubscription.current.canPlayCatalogContent {
			throw MusicModuleError.subscriptionRequired
		}
		var found: [MusicRef: any PlayableMusicItem] = [:]
		for (group, members) in Dictionary(grouping: refs, by: { "\($0.kind) \($0.source)" }) {
			let ids = members.map(\.musicID)
			let source = members[0].source
			let items: [any PlayableMusicItem]
			switch group.split(separator: " ")[0] {
			case "song": items = try await songs(ids, source)
			case "album": items = try await albums(ids, source)
			default: items = try await playlists(ids, source)
			}
			for item in items {
				found[MusicRef(kind: members[0].kind, id: item.id.rawValue, source: source)] = item
			}
		}
		let missing = refs.filter { found[$0] == nil }.map(\.id)
		guard missing.isEmpty else { throw MusicModuleError.notFound("Nothing has the ids \(missing.joined(separator: ", ")).") }
		return refs.compactMap { found[$0] }
	}

	/// The catalog's results for `term`, by kind.
	private static func search(_ term: String, kinds: [String], limit: Int, offset: Int) async throws -> [String: Any] {
		var types: [any MusicCatalogSearchable.Type] = []
		if kinds.contains("song") { types.append(Song.self) }
		if kinds.contains("album") { types.append(Album.self) }
		if kinds.contains("artist") { types.append(Artist.self) }
		if kinds.contains("playlist") { types.append(Playlist.self) }
		if types.isEmpty { types = [Song.self] }
		var request = MusicCatalogSearchRequest(term: term, types: types)
		request.limit = limit
		request.offset = offset
		let response = try await request.response()
		return [
			"songs": response.songs.map { song($0, "catalog") },
			"albums": response.albums.map { album($0, "catalog") },
			"artists": response.artists.map { artist($0, "catalog") },
			"playlists": response.playlists.map { playlist($0, "catalog") },
		]
	}

	/// A page of the library's items of `kind`.
	private static func library(_ kind: String, limit: Int, offset: Int) async throws -> [[String: Any]] {
		switch kind {
		case "song": return try await page(MusicLibraryRequest<Song>(), limit, offset).map { song($0, "library") }
		case "album": return try await page(MusicLibraryRequest<Album>(), limit, offset).map { album($0, "library") }
		case "artist": return try await page(MusicLibraryRequest<Artist>(), limit, offset).map { artist($0, "library") }
		default: return try await page(MusicLibraryRequest<Playlist>(), limit, offset).map { playlist($0, "library") }
		}
	}

	private static func page<Item>(_ request: MusicLibraryRequest<Item>, _ limit: Int, _ offset: Int) async throws -> [Item] {
		var request = request
		request.limit = limit
		request.offset = offset
		return Array(try await request.response().items)
	}

	/// The one item `ref` names.
	private static func item(_ ref: MusicRef) async throws -> [String: Any] {
		let ids = [ref.musicID]
		let item: [String: Any]?
		switch ref.kind {
		case "song": item = try await songs(ids, ref.source).first.map { song($0, ref.source) }
		case "album": item = try await albums(ids, ref.source).first.map { album($0, ref.source) }
		case "artist": item = try await artists(ids, ref.source).first.map { artist($0, ref.source) }
		default: item = try await playlists(ids, ref.source).first.map { playlist($0, ref.source) }
		}
		guard let item else { throw MusicModuleError.notFound("No \(ref.kind) has id \(ref.id).") }
		return item
	}

	/// The songs of the album or playlist `ref` names, in order.
	private static func tracks(_ ref: MusicRef) async throws -> [Song] {
		let tracks: MusicItemCollection<Track>?
		if ref.kind == "album" {
			guard let album = try await albums([ref.musicID], ref.source).first else { throw MusicModuleError.notFound("No album has id \(ref.id).") }
			tracks = try await album.with([.tracks]).tracks
		} else {
			guard let playlist = try await playlists([ref.musicID], ref.source).first else { throw MusicModuleError.notFound("No playlist has id \(ref.id).") }
			tracks = try await playlist.with([.tracks]).tracks
		}
		return (tracks ?? []).compactMap { track in
			if case .song(let song) = track { return song }
			return nil
		}
	}

	private static func songs(_ ids: [MusicItemID], _ source: String) async throws -> [Song] {
		if source == "library" {
			var request = MusicLibraryRequest<Song>()
			request.filter(matching: \.id, memberOf: ids)
			return Array(try await request.response().items)
		}
		return Array(try await MusicCatalogResourceRequest<Song>(matching: \.id, memberOf: ids).response().items)
	}

	private static func albums(_ ids: [MusicItemID], _ source: String) async throws -> [Album] {
		if source == "library" {
			var request = MusicLibraryRequest<Album>()
			request.filter(matching: \.id, memberOf: ids)
			return Array(try await request.response().items)
		}
		return Array(try await MusicCatalogResourceRequest<Album>(matching: \.id, memberOf: ids).response().items)
	}

	private static func artists(_ ids: [MusicItemID], _ source: String) async throws -> [Artist] {
		if source == "library" {
			var request = MusicLibraryRequest<Artist>()
			request.filter(matching: \.id, memberOf: ids)
			return Array(try await request.response().items)
		}
		return Array(try await MusicCatalogResourceRequest<Artist>(matching: \.id, memberOf: ids).response().items)
	}

	private static func playlists(_ ids: [MusicItemID], _ source: String) async throws -> [Playlist] {
		if source == "library" {
			var request = MusicLibraryRequest<Playlist>()
			request.filter(matching: \.id, memberOf: ids)
			return Array(try await request.response().items)
		}
		return Array(try await MusicCatalogResourceRequest<Playlist>(matching: \.id, memberOf: ids).response().items)
	}

	/// The app player's status, settings and current entry.
	static func state() -> [String: Any] {
		let player = ApplicationMusicPlayer.shared
		let status: String
		switch player.state.playbackStatus {
		case .playing: status = "playing"
		case .paused: status = "paused"
		case .stopped: status = "stopped"
		case .interrupted: status = "interrupted"
		case .seekingForward, .seekingBackward: status = "seeking"
		@unknown default: status = "stopped"
		}
		let current = player.queue.currentEntry
		var duration: Any = NSNull()
		if let current, case .song(let song) = current.item, let seconds = song.duration { duration = seconds }
		let repeatMode: String
		switch player.state.repeatMode {
		case .one: repeatMode = "one"
		case .all: repeatMode = "all"
		default: repeatMode = "off"
		}
		return [
			"status": status,
			"currentTime": player.playbackTime,
			"duration": duration,
			"rate": Double(player.state.playbackRate),
			"shuffle": player.state.shuffleMode == .songs,
			"repeat": repeatMode,
			"current": current.map(entry) ?? NSNull(),
		]
	}

	static func entry(_ entry: MusicPlayer.Queue.Entry) -> [String: Any] {
		var song: Any = NSNull()
		if case .song(let item) = entry.item { song = Self.song(item, queuedSources[item.id.rawValue] ?? "catalog") }
		return [
			"id": entry.id,
			"title": entry.title,
			"subtitle": entry.subtitle ?? NSNull(),
			"artworkURL": artworkURL(entry.artwork),
			"song": song,
		]
	}

	/// An `https` URL for `artwork`; library art macOS keeps local has none a page can load.
	static func artworkURL(_ artwork: Artwork?) -> Any {
		guard let url = artwork?.url(width: 600, height: 600), url.scheme == "https" else { return NSNull() }
		return url.absoluteString
	}

	/// The source of each song the app queued by id, so a queue entry names the id it was queued with.
	nonisolated(unsafe) static var queuedSources: [String: String] = [:]

	static func song(_ song: Song, _ source: String) -> [String: Any] {
		[
			"kind": "song",
			"id": song.id.rawValue,
			"source": source,
			"title": song.title,
			"artist": song.artistName,
			"album": song.albumTitle ?? NSNull(),
			"duration": song.duration ?? NSNull(),
			"isrc": song.isrc ?? NSNull(),
			"artworkURL": artworkURL(song.artwork),
			"url": song.url?.absoluteString ?? NSNull(),
		]
	}

	static func album(_ album: Album, _ source: String) -> [String: Any] {
		var releaseDate: Any = NSNull()
		if let date = album.releaseDate {
			let formatter = ISO8601DateFormatter()
			formatter.formatOptions = [.withFullDate]
			releaseDate = formatter.string(from: date)
		}
		return [
			"kind": "album",
			"id": album.id.rawValue,
			"source": source,
			"title": album.title,
			"artist": album.artistName,
			"trackCount": album.trackCount,
			"releaseDate": releaseDate,
			"artworkURL": artworkURL(album.artwork),
			"url": album.url?.absoluteString ?? NSNull(),
		]
	}

	static func artist(_ artist: Artist, _ source: String) -> [String: Any] {
		[
			"kind": "artist",
			"id": artist.id.rawValue,
			"source": source,
			"name": artist.name,
			"artworkURL": artworkURL(artist.artwork),
			"url": artist.url?.absoluteString ?? NSNull(),
		]
	}

	static func playlist(_ playlist: Playlist, _ source: String) -> [String: Any] {
		[
			"kind": "playlist",
			"id": playlist.id.rawValue,
			"source": source,
			"name": playlist.name,
			"curator": playlist.curatorName ?? NSNull(),
			"description": (playlist.standardDescription ?? playlist.shortDescription).map { $0 as Any } ?? NSNull(),
			"artworkURL": artworkURL(playlist.artwork),
			"url": playlist.url?.absoluteString ?? NSNull(),
		]
	}
}

/// An item a call names: its kind, its id, and whether that id is a catalog or library one.
struct MusicRef: Hashable {
	static let kinds: Set<String> = ["song", "album", "artist", "playlist"]

	let kind: String
	let id: String
	let source: String

	var musicID: MusicItemID { MusicItemID(id) }

	init(kind: String, id: String, source: String) {
		self.kind = kind
		self.id = id
		self.source = source
	}

	init?(_ object: [String: Any]) {
		guard let kind = object.string("kind"), Self.kinds.contains(kind), let id = object.string("id"), !id.isEmpty else { return nil }
		let source = object.string("source") ?? "catalog"
		guard source == "catalog" || source == "library" else { return nil }
		self.init(kind: kind, id: id, source: source)
	}
}

/// Sends a `music` event with the player's state on each change while any page watches.
/// A change notification arrives before the change, so each read waits one turn.
@MainActor
final class MusicWatch {
	static let shared = MusicWatch()

	private var watchers: Set<String> = []
	private var observers: Set<AnyCancellable> = []
	private var queueObserver: AnyCancellable?
	private var observedQueue: ObjectIdentifier?
	private var scheduled = false

	/// Watches until the call's signal aborts; a call without one watches for the app's life.
	func start(_ args: NativeArgs) {
		let id = args.string("callId") ?? UUID().uuidString
		watchers.insert(id)
		NativeCancellation.track(args, ongoing: true) { MainActor.assumeIsolated { self.stop(id) } }
		guard observers.isEmpty else { return }
		ApplicationMusicPlayer.shared.state.objectWillChange
			.sink { [weak self] in self?.schedule() }
			.store(in: &observers)
		observeQueue()
	}

	private func stop(_ id: String) {
		watchers.remove(id)
		guard watchers.isEmpty else { return }
		observers.removeAll()
		queueObserver = nil
		observedQueue = nil
	}

	/// Follows the player's current queue, which `play` replaces with a new one.
	private func observeQueue() {
		let queue = ApplicationMusicPlayer.shared.queue
		guard observedQueue != ObjectIdentifier(queue) else { return }
		observedQueue = ObjectIdentifier(queue)
		queueObserver = queue.objectWillChange.sink { [weak self] in self?.schedule() }
	}

	private func schedule() {
		guard !scheduled else { return }
		scheduled = true
		DispatchQueue.main.async {
			MainActor.assumeIsolated {
				self.scheduled = false
				guard !self.watchers.isEmpty else { return }
				self.observeQueue()
				Host.shared.emit("music", MusicModule.state())
			}
		}
	}
}

/// A failure the module reports with its own code.
enum MusicModuleError: Error {
	case notFound(String)
	case subscriptionRequired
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
