/**
 * Tests for the maps wrappers: the arguments each sends, how places, routes and snapshots
 * come back, that MapKit's failures keep their codes, and that a signal cancels a call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as maps from "./maps.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A place as the host answers one. */
const CAFE: maps.Place = {
	name: "Blue Bottle",
	latitude: 37.78,
	longitude: -122.39,
	address: "66 Mint St, San Francisco, CA 94103, United States",
	category: "cafe",
};

describe("maps", () => {
	test("search sends the query with its region and answers places", async () => {
		let native = stubNative({ "maps.search": { value: [CAFE] } });
		STUB.native = native;
		let result = await maps.search("coffee", {
			near: { latitude: 37.78, longitude: -122.4 },
			radius: 800,
			limit: 3,
		});

		expect(isSuccess(result) && result.data).toEqual([CAFE]);
		expect(native.calls[0]).toEqual({
			module: "maps",
			method: "search",
			args: {
				query: "coffee",
				near: { latitude: 37.78, longitude: -122.4 },
				radius: 800,
				limit: 3,
			},
		});
	});

	test("complete and geocode send their input and answer lists", async () => {
		let native = stubNative({
			"maps.complete": { value: [{ title: "Coffee", subtitle: "Search Nearby" }] },
			"maps.geocode": { value: [] },
		});
		STUB.native = native;
		await maps.complete("cof", { near: { latitude: 1, longitude: 2 } });
		let none = await maps.geocode("nowhere at all");

		expect(isSuccess(none) && none.data).toEqual([]);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ fragment: "cof", near: { latitude: 1, longitude: 2 } },
			{ address: "nowhere at all" },
		]);
	});

	test("resolve sends a completion's title and subtitle and answers one place", async () => {
		let native = stubNative({ "maps.resolve": { value: CAFE } });
		STUB.native = native;
		let result = await maps.resolve({ title: "Blue Bottle", subtitle: "66 Mint St" });

		expect(isSuccess(result) && result.data).toEqual(CAFE);
		expect(native.calls[0]?.args).toEqual({ title: "Blue Bottle", subtitle: "66 Mint St" });
	});

	test("reverseGeocode sends only the point of a place and answers one place", async () => {
		let native = stubNative({ "maps.reverseGeocode": { value: CAFE } });
		STUB.native = native;
		let result = await maps.reverseGeocode(CAFE);

		expect(isSuccess(result) && result.data).toEqual(CAFE);
		expect(native.calls[0]?.args).toEqual({ latitude: 37.78, longitude: -122.39 });
	});

	test("reverseGeocode keeps not-found", async () => {
		STUB.native = stubNative({ "maps.reverseGeocode": { error: { code: "not-found" } } });
		let result = await maps.reverseGeocode({ latitude: 0, longitude: -160 });

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("directions sends alternatives and answers routes with polylines", async () => {
		let route: maps.Route = {
			name: "Market St",
			distance: 1200,
			duration: 900,
			steps: [{ instructions: "Turn right onto Market St", distance: 400 }],
			polyline: [
				[37.78, -122.39],
				[37.79, -122.4],
			],
		};
		let native = stubNative({ "maps.directions": { value: [route] } });
		STUB.native = native;
		let result = await maps.directions(
			{
				from: { latitude: 37.78, longitude: -122.39 },
				to: { latitude: 37.79, longitude: -122.4 },
				transport: "walking",
			},
			{ alternatives: true },
		);

		expect(isSuccess(result) && result.data).toEqual([route]);
		expect(native.calls[0]?.args).toMatchObject({ transport: "walking", alternatives: true });
	});

	test("snapshot sends markers and appearance and answers base64", async () => {
		let native = stubNative({ "maps.snapshot": { value: "iVBORw0KGgo=" } });
		STUB.native = native;
		let result = await maps.snapshot({
			width: 300,
			height: 200,
			markers: [
				{ latitude: 1, longitude: 2, title: "Here", color: "blue" },
				{ latitude: 1.1, longitude: 2.1 },
			],
			appearance: "dark",
		});

		expect(isSuccess(result) && result.data).toBe("iVBORw0KGgo=");
		expect(native.calls[0]?.args).toMatchObject({ appearance: "dark", width: 300 });
		expect(native.calls[0]?.args).not.toHaveProperty("center");
	});

	test("open takes a point or a query, with directions", async () => {
		let native = stubNative({ "maps.open": {} });
		STUB.native = native;
		await maps.open({ latitude: 1, longitude: 2, name: "Office" });
		await maps.open({ query: "Ferry Building", directions: "transit" });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ latitude: 1, longitude: 2, name: "Office" },
			{ query: "Ferry Building", directions: "transit" },
		]);
	});

	test("an aborted signal fails with aborted before reaching Swift", async () => {
		let native = stubNative({ "maps.search": { value: [] } });
		STUB.native = native;
		let controller = new AbortController();
		controller.abort();
		let result = await maps.search("coffee", { signal: controller.signal });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("aborting mid-call cancels it by its callId and keeps the signal off the arguments", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"maps.directions": () => new Promise(() => controller.abort()),
			"maps.cancel": { value: null },
		});
		STUB.native = native;
		let result = await maps.directions(
			{ from: { latitude: 1, longitude: 2 }, to: { latitude: 3, longitude: 4 } },
			{ signal: controller.signal },
		);

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls[0]?.args).not.toHaveProperty("signal");
		expect(native.calls[1]?.method).toBe("cancel");
		expect(native.calls[1]?.args.callId).toBe(native.calls[0]?.args.callId);
	});
});
