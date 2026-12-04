/**
 * Tests for the Apple Music integration against an intercepted API: the developer token Apple
 * verifies, that only playlists marked public reach a snapshot, that no instant is invented for
 * listening Apple leaves undated, and that a refused token keeps the snapshots and asks to renew.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryCache } from "@sdxc/cache/memory";
import { Base64, Base64Url } from "@sdxc/crypto/encoding";
import { isFailure, isSuccess } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import type { AppleMusic } from "~/app/services/integrations/apple-music";

import {
	createDeveloperToken,
	readAppleMusic,
	readSettings,
	storeUserToken,
	syncAppleMusic,
	updateSettings,
} from "~/app/services/integrations/apple-music";

/** Apple Music API's origin, which every intercepted request goes to. */
const API = "https://api.music.apple.com";

let server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** A fresh P-256 key pair, with the private half as the PKCS#8 PEM a `.p8` file holds. */
async function keyPair() {
	let pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
		"sign",
		"verify",
	]);
	let pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
	let pem = `-----BEGIN PRIVATE KEY-----\n${Base64.encode(pkcs8)}\n-----END PRIVATE KEY-----`;
	return { publicKey: pair.publicKey, pem };
}

/** Credentials over a fresh key. */
async function credentials(): Promise<AppleMusic.Credentials> {
	let { pem } = await keyPair();
	return { teamId: "TEAM123456", keyId: "KEY1234567", privateKey: pem };
}

/** Decodes one base64url JSON segment of a token. */
function segment(text: string | undefined): unknown {
	let bytes = Base64Url.decode(text ?? "");
	if (isFailure(bytes)) throw bytes.error;
	return JSON.parse(new TextDecoder().decode(bytes.data));
}

/** A library playlist as Apple answers with it, published to the catalog or not. */
function libraryPlaylist(id: string, hasCatalog: boolean) {
	return {
		id,
		type: "library-playlists",
		attributes: {
			name: `Playlist ${id}`,
			description: { standard: `About ${id}` },
			artwork: { url: `https://is1-ssl.mzstatic.com/${id}/{w}x{h}bb.jpg` },
			hasCatalog,
		},
		relationships: hasCatalog
			? {
					catalog: {
						data: [
							{ id: `pl.${id}`, attributes: { url: `https://music.apple.com/playlist/${id}` } },
						],
					},
				}
			: { catalog: { data: [] } },
	};
}

/** A catalog song as Apple answers with it. */
function song(id: string) {
	return {
		id,
		type: "songs",
		attributes: {
			name: `Song ${id}`,
			artistName: "Artist",
			url: `https://music.apple.com/song/${id}`,
			artwork: { url: `https://is1-ssl.mzstatic.com/${id}/{w}x{h}{c}.{f}` },
			lastPlayedDate: "2025-12-01T12:00:00Z",
		},
	};
}

/** Answers every Apple Music endpoint a full sync reads, recording the paths requested. */
function answerAll() {
	let requested: string[] = [];
	server.use(
		http.get(`${API}/v1/me/library/playlists`, ({ request }) => {
			requested.push(new URL(request.url).pathname);
			return HttpResponse.json({
				data: [
					libraryPlaylist("p.public", true),
					libraryPlaylist("p.private", false),
					libraryPlaylist("p.local", false),
				],
			});
		}),
		http.get(`${API}/v1/me/library/playlists/:id/tracks`, ({ request }) => {
			requested.push(new URL(request.url).pathname);
			return HttpResponse.json({ data: [song("1"), song("2")], meta: { total: 40 } });
		}),
		http.get(`${API}/v1/me/recent/played`, ({ request }) => {
			requested.push(new URL(request.url).pathname);
			return HttpResponse.json({
				data: [{ id: "a.1", type: "albums", attributes: { name: "Album", artistName: "Band" } }],
			});
		}),
		http.get(`${API}/v1/me/recent/played/tracks`, ({ request }) => {
			requested.push(new URL(request.url).pathname);
			return HttpResponse.json({ data: [song("3")] });
		}),
		http.get(`${API}/v1/me/history/heavy-rotation`, ({ request }) => {
			requested.push(new URL(request.url).pathname);
			return HttpResponse.json({ data: [libraryPlaylist("p.rotation", false)] });
		}),
	);
	return requested;
}

describe("createDeveloperToken", () => {
	test("signs an ES256 token Apple can verify, with kid, iss and a capped lifetime", async () => {
		let { publicKey, pem } = await keyPair();
		let now = new Date("2025-12-01T12:00:00Z");
		let token = await createDeveloperToken(
			{ teamId: "TEAM123456", keyId: "KEY1234567", privateKey: pem },
			{ seconds: 999999999, now, origin: ["https://blog.example.com"] },
		);
		if (!isSuccess(token)) throw new Error("expected a token");

		let [header, claims, signature] = token.data.split(".");
		expect(segment(header)).toEqual({ alg: "ES256", kid: "KEY1234567" });
		expect(segment(claims)).toEqual({
			iss: "TEAM123456",
			iat: 1764590400,
			exp: 1764590400 + 15777000,
			origin: ["https://blog.example.com"],
		});

		let raw = Base64Url.decode(signature ?? "");
		if (isFailure(raw)) throw raw.error;
		let verified = await crypto.subtle.verify(
			{ name: "ECDSA", hash: "SHA-256" },
			publicKey,
			new Uint8Array(raw.data),
			new TextEncoder().encode(`${header}.${claims}`),
		);
		expect(verified).toBe(true);
	});

	test("reads a key whose line breaks were pasted as \\n", async () => {
		let { pem } = await keyPair();
		let token = await createDeveloperToken(
			{ teamId: "T", keyId: "K", privateKey: pem.replaceAll("\n", "\\n") },
			{ seconds: 60 },
		);
		expect(isSuccess(token)).toBe(true);
	});

	test("fails on a value that is not a key", async () => {
		let token = await createDeveloperToken(
			{ teamId: "T", keyId: "K", privateKey: "not a key" },
			{ seconds: 60 },
		);
		expect(isFailure(token)).toBe(true);
	});
});

describe("syncAppleMusic", () => {
	test("does nothing until the owner has authorized", async () => {
		let cache = new MemoryCache();
		let synced = await syncAppleMusic(cache, new MemoryCache(), await credentials());

		expect(isSuccess(synced) && synced.data).toBeNull();
		expect(await readAppleMusic(cache)).toBeNull();
	});

	test("snapshots only the public playlists, with a share URL only for catalog ones", async () => {
		let cache = new MemoryCache();
		let auth = new MemoryCache();
		await storeUserToken(auth, "user-token");
		await updateSettings(auth, { publicPlaylists: ["p.public", "p.local"] });
		let requested = answerAll();

		let synced = await syncAppleMusic(cache, auth, await credentials());
		expect(isSuccess(synced)).toBe(true);

		let read = await readAppleMusic(cache);
		expect(read?.playlists.map((playlist) => [playlist.id, playlist.url])).toEqual([
			["p.public", "https://music.apple.com/playlist/p.public"],
			["p.local", null],
		]);
		expect(read?.playlists[0]).toMatchObject({
			name: "Playlist p.public",
			description: "About p.public",
			artwork: "https://is1-ssl.mzstatic.com/p.public/600x600bb.jpg",
			trackCount: 40,
		});
		expect(read?.playlists[0]?.tracks[0]).toEqual({
			id: "1",
			kind: "songs",
			name: "Song 1",
			artistName: "Artist",
			artwork: "https://is1-ssl.mzstatic.com/1/600x600bb.jpg",
			url: "https://music.apple.com/song/1",
		});
		expect(read?.recentlyPlayed.map((item) => item.name)).toEqual(["Album"]);
		expect(read?.recentTracks.map((item) => item.name)).toEqual(["Song 3"]);
		expect(read?.heavyRotation.map((item) => [item.name, item.url])).toEqual([
			["Playlist p.rotation", null],
		]);
		expect(JSON.stringify(read)).not.toContain("lastPlayedDate");
		expect(JSON.stringify(read)).not.toContain("user-token");
		expect(requested).not.toContain("/v1/me/library/playlists/p.private/tracks");
	});

	test("asks to authorize again on a 401 and keeps the stored snapshots", async () => {
		let cache = new MemoryCache();
		let auth = new MemoryCache();
		await storeUserToken(auth, "user-token");
		answerAll();
		await syncAppleMusic(cache, auth, await credentials());
		let before = await readAppleMusic(cache);

		server.use(
			http.get(`${API}/v1/me/recent/played`, () => new HttpResponse(null, { status: 401 })),
		);
		let synced = await syncAppleMusic(cache, auth, await credentials());

		expect(isFailure(synced)).toBe(true);
		expect((await readSettings(auth)).needsReauthorization).toBe(true);
		expect(await readAppleMusic(cache)).toEqual(before);

		await storeUserToken(auth, "renewed-token");
		expect((await readSettings(auth)).needsReauthorization).toBe(false);
	});

	test("stops at a 429 and keeps the stored snapshots", async () => {
		let cache = new MemoryCache();
		let auth = new MemoryCache();
		await storeUserToken(auth, "user-token");
		answerAll();
		await syncAppleMusic(cache, auth, await credentials());
		let before = await readAppleMusic(cache);

		server.use(
			http.get(
				`${API}/v1/me/recent/played/tracks`,
				() => new HttpResponse(null, { status: 429, headers: { "retry-after": "30" } }),
			),
		);
		let synced = await syncAppleMusic(cache, auth, await credentials());

		expect(isFailure(synced)).toBe(true);
		expect((await readSettings(auth)).needsReauthorization).toBe(false);
		expect(await readAppleMusic(cache)).toEqual(before);
	});
});
