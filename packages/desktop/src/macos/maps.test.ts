/**
 * Tests for the maps wrappers: the arguments each sends, how places, routes and snapshots
 * come back, and that MapKit's failures keep their codes.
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

	test("complete, geocode and reverseGeocode send their input", async () => {
		let native = stubNative({
			"maps.complete": { value: [{ title: "Coffee", subtitle: "Search Nearby" }] },
			"maps.geocode": { value: [CAFE] },
			"maps.reverseGeocode": { value: [CAFE] },
		});
		STUB.native = native;
		await maps.complete("cof");
		await maps.geocode("66 Mint St, San Francisco");
		await maps.reverseGeocode({ latitude: 37.78, longitude: -122.39 });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ fragment: "cof" },
			{ address: "66 Mint St, San Francisco" },
			{ latitude: 37.78, longitude: -122.39 },
		]);
	});

	test("geocode keeps not-found", async () => {
		STUB.native = stubNative({ "maps.geocode": { error: { code: "not-found" } } });
		let result = await maps.geocode("nowhere at all");

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("directions answers the route with its polyline", async () => {
		let route: maps.Directions = {
			name: "Market St",
			distance: 1200,
			duration: 900,
			steps: [{ instructions: "Turn right onto Market St", distance: 400 }],
			polyline: [
				[37.78, -122.39],
				[37.79, -122.4],
			],
		};
		let native = stubNative({ "maps.directions": { value: route } });
		STUB.native = native;
		let result = await maps.directions({
			from: { latitude: 37.78, longitude: -122.39 },
			to: { latitude: 37.79, longitude: -122.4 },
			transport: "walking",
		});

		expect(isSuccess(result) && result.data).toEqual(route);
		expect(native.calls[0]?.args).toMatchObject({ transport: "walking" });
	});

	test("snapshot sends markers and appearance and answers base64", async () => {
		let native = stubNative({ "maps.snapshot": { value: "iVBORw0KGgo=" } });
		STUB.native = native;
		let result = await maps.snapshot({
			center: { latitude: 1, longitude: 2 },
			width: 300,
			height: 200,
			markers: [{ latitude: 1, longitude: 2, title: "Here", color: "blue" }],
			appearance: "dark",
		});

		expect(isSuccess(result) && result.data).toBe("iVBORw0KGgo=");
		expect(native.calls[0]?.args).toMatchObject({ appearance: "dark", width: 300 });
	});

	test("open takes a point or a query", async () => {
		let native = stubNative({ "maps.open": {} });
		STUB.native = native;
		await maps.open({ latitude: 1, longitude: 2, name: "Office" });
		await maps.open({ query: "Ferry Building" });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ latitude: 1, longitude: 2, name: "Office" },
			{ query: "Ferry Building" },
		]);
	});
});
