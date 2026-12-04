/**
 * The author's Apple Music listening, read from Apple's API with a developer token signed from
 * the `APPLE_MUSIC_*` secrets and the Music User Token the author grants on the CMS. The user
 * token and the owner's choices stay in `AUTH`; only public playlists reach a `CACHE` snapshot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cache } from "@sdxc/cache";
import type { Result } from "@sdxc/result";
import type { InferOutput } from "remix/data-schema";

import { Base64, Base64Url } from "@sdxc/crypto/encoding";
import { currentLog } from "@sdxc/logger";
import { failure, isFailure, isSuccess, success } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { env } from "cloudflare:workers";
import * as s from "remix/data-schema";

import { newestSyncedAt, readSnapshot, writeSnapshot } from "~/app/services/integrations/snapshot";

/** The provider name Apple Music snapshots and status are keyed under. */
export const APPLE_MUSIC_PROVIDER = "apple-music";

/** Apple Music API's origin. */
const API_ORIGIN = "https://api.music.apple.com";

/** The `AUTH` key the Music User Token is kept under. */
export const USER_TOKEN_KEY = "apple-music:user-token";

/** The `AUTH` key the owner's settings are kept under. */
export const SETTINGS_KEY = "apple-music:settings";

/** Apple's ceiling on a developer token's lifetime: six months, in seconds. */
const MAX_TOKEN_SECONDS = 15777000;

/** How long the token a sync signs lives; one run needs it for seconds. */
const SYNC_TOKEN_SECONDS = 60 * 60;

/** How many public playlists one sync reads, which bounds its request count. */
const PLAYLIST_LIMIT = 12;

/** How many tracks a playlist snapshot lists. */
const PLAYLIST_TRACKS = 12;

/** The edge, in pixels, artwork URL templates are resolved to. */
const ARTWORK_SIZE = 600;

/** Recorded when Apple refuses the user token, which the CMS then asks to renew. */
const REAUTHORIZE_EVENT = "integrations.apple_music.reauthorize";

/** Recorded when Apple refuses a sync for exceeding its rate limit. */
const RATE_LIMITED_EVENT = "integrations.apple_music.rate_limited";

/** The snapshot names Apple Music data is stored under. */
export const APPLE_MUSIC_SNAPSHOTS = {
	playlists: "playlists",
	recentlyPlayed: "recently-played",
	recentTracks: "recent-tracks",
	heavyRotation: "heavy-rotation",
} as const;

/** The normalized Apple Music types the room pages render. */
export namespace AppleMusic {
	/** A song, album, playlist or station. Apple gives no instant for any of them. */
	export interface Item {
		id: string;
		/** Apple's resource type, such as `songs`, `albums`, `library-playlists` or `stations`. */
		kind: string;
		name: string;
		/** The artist or curator, when Apple names one. */
		artistName: string | null;
		/** The artwork resolved to a fixed size, when there is any. */
		artwork: string | null;
		/** The public Apple Music page, present only for catalog items. */
		url: string | null;
	}

	/** One playlist the owner marked public. */
	export interface Playlist {
		id: string;
		name: string;
		description: string | null;
		artwork: string | null;
		/** How many tracks it holds, `null` when Apple did not say. */
		trackCount: number | null;
		/** The first tracks, in playlist order. */
		tracks: Item[];
		/** The share URL, present only when the playlist is published to the catalog. */
		url: string | null;
	}

	/** Every Apple Music snapshot, read together for a page. */
	export interface Snapshots {
		playlists: Playlist[];
		recentlyPlayed: Item[];
		recentTracks: Item[];
		heavyRotation: Item[];
		/** The ISO instant of the newest snapshot read. */
		syncedAt: string;
	}

	/** The signing material for developer tokens. */
	export interface Credentials {
		teamId: string;
		keyId: string;
		/** The MusicKit key's `.p8` contents, a PKCS#8 PEM. */
		privateKey: string;
	}

	/** The owner's choices and the state of the grant, kept in `AUTH`. */
	export interface Settings {
		/** Library playlist ids the owner marked public. */
		publicPlaylists: string[];
		/** True once Apple refused the user token, until the owner authorizes again. */
		needsReauthorization: boolean;
		/** The ISO instant the current user token was stored. */
		authorizedAt: string | null;
	}

	/** A library playlist as the CMS lists it for choosing. */
	export interface LibraryPlaylist {
		id: string;
		name: string;
		/** Whether Apple can give it a public share URL. */
		hasCatalog: boolean;
	}
}

/** The settings before the owner chose anything. */
export const DEFAULT_SETTINGS: AppleMusic.Settings = {
	publicPlaylists: [],
	needsReauthorization: false,
	authorizedAt: null,
};

/** Stored settings, read back as untrusted input. */
const SETTINGS_SCHEMA: s.Schema<unknown, AppleMusic.Settings> = s.object({
	publicPlaylists: s.array(s.string()),
	needsReauthorization: s.boolean(),
	authorizedAt: s.nullable(s.string()),
});

/** Apple's artwork object, whose URL is a template with `{w}` and `{h}`. */
const ARTWORK_SCHEMA = s.optional(s.nullable(s.object({ url: s.string() })));

/** A playlist description, in its long and short forms. */
const DESCRIPTION_SCHEMA = s.object({
	standard: s.optional(s.nullable(s.string())),
	short: s.optional(s.nullable(s.string())),
});

/** A resource's attributes, of which the snapshots use these. */
const ATTRIBUTES_SCHEMA = s.object({
	name: s.optional(s.nullable(s.string())),
	artistName: s.optional(s.nullable(s.string())),
	curatorName: s.optional(s.nullable(s.string())),
	url: s.optional(s.nullable(s.string())),
	artwork: ARTWORK_SCHEMA,
	hasCatalog: s.optional(s.nullable(s.boolean())),
	description: s.optional(s.nullable(DESCRIPTION_SCHEMA)),
});

/** A library item's catalog twin, whose `url` is the public share link. */
const CATALOG_TWIN_SCHEMA = s.object({
	id: s.string(),
	attributes: s.optional(s.nullable(s.object({ url: s.optional(s.nullable(s.string())) }))),
});

/** The `catalog` relationship `include=catalog` adds to a library item. */
const CATALOG_SCHEMA = s.object({
	data: s.optional(s.nullable(s.array(CATALOG_TWIN_SCHEMA))),
});

/** One resource of any type, with the attributes the snapshots use. */
const RESOURCE_SCHEMA = s.object({
	id: s.string(),
	type: s.string(),
	attributes: s.optional(s.nullable(ATTRIBUTES_SCHEMA)),
	relationships: s.optional(
		s.nullable(s.object({ catalog: s.optional(s.nullable(CATALOG_SCHEMA)) })),
	),
});

/** Apple's resource collection envelope. */
const COLLECTION_SCHEMA = s.object({
	data: s.array(RESOURCE_SCHEMA),
	meta: s.optional(s.nullable(s.object({ total: s.optional(s.nullable(s.number())) }))),
});

/** A resource as Apple answers with it. */
type Resource = InferOutput<typeof RESOURCE_SCHEMA>;

/** A stored item. */
const STORED_ITEM: s.Schema<unknown, AppleMusic.Item> = s.object({
	id: s.string(),
	kind: s.string(),
	name: s.string(),
	artistName: s.nullable(s.string()),
	artwork: s.nullable(s.string()),
	url: s.nullable(s.string()),
});

/** A stored playlist. */
const STORED_PLAYLIST: s.Schema<unknown, AppleMusic.Playlist> = s.object({
	id: s.string(),
	name: s.string(),
	description: s.nullable(s.string()),
	artwork: s.nullable(s.string()),
	trackCount: s.nullable(s.number()),
	tracks: s.array(STORED_ITEM),
	url: s.nullable(s.string()),
});

/** Why a request to Apple failed, and whether the user token or the rate limit is the reason. */
export class AppleMusicError extends Error {
	/** `unauthorized` for a 401 or 403, `rate-limited` for a 429, `other` for anything else. */
	readonly reason: "unauthorized" | "rate-limited" | "other";
	/** The `Retry-After` Apple sent with a 429, when it sent one. */
	readonly retryAfter: string | null;

	/**
	 * @param message What went wrong.
	 * @param reason Which kind of failure it is.
	 * @param retryAfter The `Retry-After` header of a 429.
	 */
	constructor(
		message: string,
		reason: AppleMusicError["reason"] = "other",
		retryAfter: string | null = null,
	) {
		super(message);
		this.name = "AppleMusicError";
		this.reason = reason;
		this.retryAfter = retryAfter;
	}
}

/** Everything one sync stores, keyed like {@link APPLE_MUSIC_SNAPSHOTS}. */
export type AppleMusicData = Omit<AppleMusic.Snapshots, "syncedAt">;

/** The tokens every request to Apple carries. */
export interface AppleMusicTokens {
	developerToken: string;
	userToken: string;
}

/**
 * The configured developer credentials.
 *
 * @returns The three `APPLE_MUSIC_*` secrets, or `null` when any is unset, which turns Apple Music off.
 */
export function appleMusicCredentials(): AppleMusic.Credentials | null {
	let teamId = env.APPLE_MUSIC_TEAM_ID?.trim();
	let keyId = env.APPLE_MUSIC_KEY_ID?.trim();
	let privateKey = env.APPLE_MUSIC_PRIVATE_KEY?.trim();
	if (!teamId || !keyId || !privateKey) return null;
	return { teamId, keyId, privateKey };
}

/**
 * The DER bytes of a PKCS#8 PEM. A key pasted into a secret with its line breaks written as
 * `\n` reads the same as one with real line breaks.
 */
function pemBytes(pem: string): Result<Uint8Array<ArrayBuffer>, Error> {
	let body = pem
		.replaceAll("\\n", "\n")
		.replace(/-----BEGIN [A-Z ]+-----/, "")
		.replace(/-----END [A-Z ]+-----/, "")
		.replaceAll(/\s+/g, "");
	let decoded = Base64.decode(body);
	if (isFailure(decoded)) return failure(new Error("APPLE_MUSIC_PRIVATE_KEY is not a PEM key"));
	return success(new Uint8Array(decoded.data));
}

/**
 * Signs an ES256 developer token: `kid` in the header, the team as `iss`, and an `exp` no later
 * than Apple accepts. `origin` limits a token handed to a browser to the pages that may use it.
 *
 * @param credentials The team, key id and private key.
 * @param options How long the token lives (capped at Apple's six months), when it is issued, and the origins that may use it.
 * @returns The compact token, or why the key could not sign.
 */
export async function createDeveloperToken(
	credentials: AppleMusic.Credentials,
	options: { seconds: number; now?: Date; origin?: string[] },
): Promise<Result<string, Error>> {
	let der = pemBytes(credentials.privateKey);
	if (isFailure(der)) return der;

	let key = await crypto.subtle
		.importKey("pkcs8", der.data, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"])
		.catch((error: unknown) => (error instanceof Error ? error : new Error(String(error))));
	if (key instanceof Error)
		return failure(new Error(`The MusicKit key did not import: ${key.message}`));

	let issuedAt = Math.floor((options.now ?? new Date()).getTime() / 1000);
	let lifetime = Math.min(Math.max(options.seconds, 1), MAX_TOKEN_SECONDS);
	let header = { alg: "ES256", kid: credentials.keyId };
	let claims: Record<string, unknown> = {
		iss: credentials.teamId,
		iat: issuedAt,
		exp: issuedAt + lifetime,
	};
	if (options.origin) claims.origin = options.origin;

	let input = `${Base64Url.encode(JSON.stringify(header))}.${Base64Url.encode(JSON.stringify(claims))}`;
	let signature = await crypto.subtle.sign(
		{ name: "ECDSA", hash: "SHA-256" },
		key,
		new TextEncoder().encode(input),
	);

	return success(`${input}.${Base64Url.encode(new Uint8Array(signature))}`);
}

/**
 * Resolves an artwork URL template to a square of {@link ARTWORK_SIZE} pixels.
 *
 * @param template Apple's URL, with `{w}`, `{h}` and sometimes `{c}` and `{f}` placeholders.
 */
export function artworkUrl(template: string | null | undefined): string | null {
	if (!template) return null;
	return template
		.replaceAll("{w}", String(ARTWORK_SIZE))
		.replaceAll("{h}", String(ARTWORK_SIZE))
		.replaceAll("{c}", "bb")
		.replaceAll("{f}", "jpg");
}

/**
 * The public URL of a resource: its own `url` for a catalog item, or its catalog twin's for a
 * library item Apple has published. A private library item has none.
 */
function publicUrl(resource: Resource): string | null {
	let own = resource.attributes?.url;
	if (own) return own;
	if (resource.attributes?.hasCatalog === false) return null;
	return resource.relationships?.catalog?.data?.[0]?.attributes?.url ?? null;
}

/**
 * One resource as an item, or `null` for one without a name.
 *
 * @param resource A resource Apple answered with.
 */
export function normalizeItem(resource: Resource): AppleMusic.Item | null {
	let name = resource.attributes?.name;
	if (!name) return null;
	return {
		id: resource.id,
		kind: resource.type,
		name,
		artistName: resource.attributes?.artistName ?? resource.attributes?.curatorName ?? null,
		artwork: artworkUrl(resource.attributes?.artwork?.url),
		url: publicUrl(resource),
	};
}

/** The named items among `resources`, in order. */
function itemsOf(resources: Resource[]): AppleMusic.Item[] {
	return resources.flatMap((resource) => {
		let item = normalizeItem(resource);
		return item ? [item] : [];
	});
}

/**
 * Sends one GET to Apple Music with both tokens and validates the collection it answers with.
 *
 * @returns The collection, or why it could not be read.
 */
async function get(
	path: string,
	tokens: AppleMusicTokens,
): Promise<Result<InferOutput<typeof COLLECTION_SCHEMA>, AppleMusicError>> {
	let response = await fetch(new URL(path, API_ORIGIN), {
		headers: {
			accept: "application/json",
			authorization: `Bearer ${tokens.developerToken}`,
			"music-user-token": tokens.userToken,
		},
	}).catch(
		(error: unknown) => new AppleMusicError(error instanceof Error ? error.message : String(error)),
	);

	if (response instanceof AppleMusicError) return failure(response);
	if (response.status === 401 || response.status === 403) {
		return failure(new AppleMusicError(`Apple Music answered ${response.status}`, "unauthorized"));
	}
	if (response.status === 429) {
		let retryAfter = response.headers.get("retry-after");
		return failure(
			new AppleMusicError("Apple Music answered 429 Too Many Requests", "rate-limited", retryAfter),
		);
	}
	if (!response.ok) return failure(new AppleMusicError(`Apple Music answered ${response.status}`));

	let payload: unknown = await response.json().catch(() => null);
	let parsed = await validate({ payload }, s.object({ payload: COLLECTION_SCHEMA }));
	if (isFailure(parsed)) {
		return failure(new AppleMusicError(`Apple Music answered ${path} in an unexpected shape`));
	}
	return success(parsed.data.payload);
}

/**
 * The owner's library playlists, which the CMS lists for choosing the public ones.
 *
 * @param tokens The developer and user tokens.
 * @returns Up to 100 playlists, or why Apple could not be read.
 */
export async function fetchLibraryPlaylists(
	tokens: AppleMusicTokens,
): Promise<Result<AppleMusic.LibraryPlaylist[], AppleMusicError>> {
	let listed = await get("/v1/me/library/playlists?limit=100", tokens);
	if (isFailure(listed)) return listed;
	return success(
		listed.data.data.map((playlist) => ({
			id: playlist.id,
			name: playlist.attributes?.name ?? playlist.id,
			hasCatalog: playlist.attributes?.hasCatalog ?? false,
		})),
	);
}

/**
 * Reads the playlists marked public, with their first tracks, and the three listening shelves,
 * one request after another. Any failure stops the read.
 *
 * @param tokens The developer and user tokens.
 * @param publicPlaylists The library playlist ids the owner marked public.
 * @returns The normalized data, or why Apple could not be read.
 */
export async function fetchAppleMusic(
	tokens: AppleMusicTokens,
	publicPlaylists: string[],
): Promise<Result<AppleMusicData, AppleMusicError>> {
	let playlists: AppleMusic.Playlist[] = [];

	if (publicPlaylists.length > 0) {
		let library = await get("/v1/me/library/playlists?limit=100&include=catalog", tokens);
		if (isFailure(library)) return library;

		let chosen = new Set(publicPlaylists);
		let marked = library.data.data.filter((playlist) => chosen.has(playlist.id));

		for (let playlist of marked.slice(0, PLAYLIST_LIMIT)) {
			let tracks = await get(
				`/v1/me/library/playlists/${encodeURIComponent(playlist.id)}/tracks?limit=${PLAYLIST_TRACKS}`,
				tokens,
			);
			if (isFailure(tracks)) return tracks;

			let description = playlist.attributes?.description;
			playlists.push({
				id: playlist.id,
				name: playlist.attributes?.name ?? playlist.id,
				description: description?.standard ?? description?.short ?? null,
				artwork: artworkUrl(playlist.attributes?.artwork?.url),
				trackCount: tracks.data.meta?.total ?? null,
				tracks: itemsOf(tracks.data.data),
				url: playlist.attributes?.hasCatalog ? publicUrl(playlist) : null,
			});
		}
	}

	let recentlyPlayed = await get("/v1/me/recent/played?limit=10", tokens);
	if (isFailure(recentlyPlayed)) return recentlyPlayed;

	let recentTracks = await get("/v1/me/recent/played/tracks?types=songs&limit=30", tokens);
	if (isFailure(recentTracks)) return recentTracks;

	let heavyRotation = await get("/v1/me/history/heavy-rotation?limit=10", tokens);
	if (isFailure(heavyRotation)) return heavyRotation;

	return success({
		playlists,
		recentlyPlayed: itemsOf(recentlyPlayed.data.data),
		recentTracks: itemsOf(recentTracks.data.data),
		heavyRotation: itemsOf(heavyRotation.data.data),
	});
}

/**
 * The owner's stored settings.
 *
 * @param auth The `AUTH` namespace.
 * @returns The settings, or {@link DEFAULT_SETTINGS} when none are stored or they cannot be read.
 */
export async function readSettings(auth: Cache): Promise<AppleMusic.Settings> {
	let stored = await auth.read(SETTINGS_KEY);
	if (!isSuccess(stored) || stored.data === null) return DEFAULT_SETTINGS;
	let parsed = s.parseSafe(SETTINGS_SCHEMA, stored.data);
	return parsed.success ? parsed.value : DEFAULT_SETTINGS;
}

/**
 * Merges `patch` into the stored settings.
 *
 * @param auth The `AUTH` namespace.
 * @param patch The fields to change.
 * @returns The settings now stored, or why they could not be written.
 */
export async function updateSettings(
	auth: Cache,
	patch: Partial<AppleMusic.Settings>,
): Promise<Result<AppleMusic.Settings, Error>> {
	let settings = { ...(await readSettings(auth)), ...patch };
	let written = await auth.write(SETTINGS_KEY, settings);
	if (isFailure(written)) return failure(written.error);
	return success(settings);
}

/**
 * The stored Music User Token.
 *
 * @param auth The `AUTH` namespace.
 * @returns The token, or `null` when the owner never authorized.
 */
export async function readUserToken(auth: Cache): Promise<string | null> {
	let stored = await auth.read(USER_TOKEN_KEY);
	if (!isSuccess(stored)) return null;
	let parsed = s.parseSafe(
		s.string().refine((token) => token.length > 0),
		stored.data,
	);
	return parsed.success ? parsed.value : null;
}

/**
 * Stores a newly granted Music User Token and clears the request to authorize again.
 *
 * @param auth The `AUTH` namespace.
 * @param token The token MusicKit JS handed back.
 * @returns Nothing, or why it could not be stored.
 */
export async function storeUserToken(auth: Cache, token: string): Promise<Result<void, Error>> {
	let written = await auth.write(USER_TOKEN_KEY, token);
	if (isFailure(written)) return failure(written.error);

	let settings = await updateSettings(auth, {
		needsReauthorization: false,
		authorizedAt: new Date().toISOString(),
	});
	return isFailure(settings) ? settings : success(undefined);
}

/**
 * Reads Apple Music and replaces every snapshot. A refused user token is recorded so the CMS
 * asks for a new grant, and like any other failure leaves the snapshots in place.
 *
 * @param cache The `CACHE` namespace the snapshots live in.
 * @param auth The `AUTH` namespace holding the user token and settings.
 * @param credentials The developer credentials.
 * @returns The data now stored, `null` when the owner has not authorized yet, or why nothing was stored.
 */
export async function syncAppleMusic(
	cache: Cache,
	auth: Cache,
	credentials: AppleMusic.Credentials,
): Promise<Result<AppleMusicData | null, Error>> {
	let userToken = await readUserToken(auth);
	if (userToken === null) return success(null);

	let developerToken = await createDeveloperToken(credentials, { seconds: SYNC_TOKEN_SECONDS });
	if (isFailure(developerToken)) return developerToken;

	let settings = await readSettings(auth);
	let fetched = await fetchAppleMusic(
		{ developerToken: developerToken.data, userToken },
		settings.publicPlaylists,
	);

	if (isFailure(fetched)) {
		if (fetched.error.reason === "unauthorized") {
			currentLog()?.warn(REAUTHORIZE_EVENT, { error: fetched.error.message });
			await updateSettings(auth, { needsReauthorization: true });
		}
		if (fetched.error.reason === "rate-limited") {
			currentLog()?.warn(RATE_LIMITED_EVENT, { retryAfter: fetched.error.retryAfter });
		}
		return fetched;
	}

	let syncedAt = new Date();
	let data = fetched.data;
	let slices: Array<[string, unknown]> = [
		[APPLE_MUSIC_SNAPSHOTS.playlists, data.playlists],
		[APPLE_MUSIC_SNAPSHOTS.recentlyPlayed, data.recentlyPlayed],
		[APPLE_MUSIC_SNAPSHOTS.recentTracks, data.recentTracks],
		[APPLE_MUSIC_SNAPSHOTS.heavyRotation, data.heavyRotation],
	];
	for (let [name, slice] of slices) {
		let written = await writeSnapshot(cache, APPLE_MUSIC_PROVIDER, name, slice, syncedAt);
		if (isFailure(written)) return written;
	}

	return success(data);
}

/**
 * Every Apple Music snapshot, for a page.
 *
 * @param cache The `CACHE` namespace.
 * @returns The snapshots, a missing one read as an empty list, or `null` when none is stored.
 */
export async function readAppleMusic(cache: Cache): Promise<AppleMusic.Snapshots | null> {
	let items = s.array(STORED_ITEM);
	let [playlists, recentlyPlayed, recentTracks, heavyRotation] = await Promise.all([
		readSnapshot(
			cache,
			APPLE_MUSIC_PROVIDER,
			APPLE_MUSIC_SNAPSHOTS.playlists,
			s.array(STORED_PLAYLIST),
		),
		readSnapshot(cache, APPLE_MUSIC_PROVIDER, APPLE_MUSIC_SNAPSHOTS.recentlyPlayed, items),
		readSnapshot(cache, APPLE_MUSIC_PROVIDER, APPLE_MUSIC_SNAPSHOTS.recentTracks, items),
		readSnapshot(cache, APPLE_MUSIC_PROVIDER, APPLE_MUSIC_SNAPSHOTS.heavyRotation, items),
	]);

	let syncedAt = newestSyncedAt([playlists, recentlyPlayed, recentTracks, heavyRotation]);
	if (syncedAt === null) return null;

	return {
		playlists: playlists?.data ?? [],
		recentlyPlayed: recentlyPlayed?.data ?? [],
		recentTracks: recentTracks?.data ?? [],
		heavyRotation: heavyRotation?.data ?? [],
		syncedAt,
	};
}
