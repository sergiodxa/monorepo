/**
 * The simulation host answers protocol messages and paces time through an injected clock, so
 * these tests drive it frame by frame in Node with no Worker.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";
import { describe, expect, test, vi } from "vitest";

import { decodeSave } from "~/app/services/engines/save-bytes";

import type { Clock } from "./host";
import type { WorkerMessage } from "./protocol";
import type { WorldState } from "./types";

import { HOUR } from "./calendar";
import { shoreSiteNear } from "./commands";
import { Simulation } from "./engine";
import { MAX_TICKS_PER_FRAME, SimulationHost } from "./host";
import { PRESETS } from "./settings";
import { TRAVEL_WORK } from "./zones";

/** A clock whose time and frames the test moves by hand. */
class FakeClock implements Clock {
	time = 0;
	#pending: Array<() => void> = [];

	now() {
		return this.time;
	}

	schedule(callback: () => void) {
		this.#pending.push(callback);
		return () => {
			this.#pending = this.#pending.filter((pending) => pending !== callback);
		};
	}

	/** Moves the time forward by `ms` and runs the frames that were waiting. */
	tick(ms: number) {
		this.time += ms;
		let due = this.#pending;
		this.#pending = [];
		for (let callback of due) callback();
	}

	get scheduled() {
		return this.#pending.length;
	}
}

/** A host on a fake clock, with every message it posted. */
function setup() {
	let clock = new FakeClock();
	let messages: WorkerMessage[] = [];
	let host = new SimulationHost((message) => messages.push(message), clock);
	host.handle({ type: "init", config: { seed: "host-test", width: 128, height: 96 } });
	return { clock, messages, host };
}

/** The latest `time` change the host posted. */
function lastTime(messages: WorkerMessage[]): number | undefined {
	let time: number | undefined;
	for (let message of messages) {
		if (message.type !== "changes") continue;
		for (let change of message.changes) if (change.type === "time") time = change.time;
	}
	return time;
}

describe("SimulationHost", () => {
	test("answers power-terms with every power type's terms at today's prices", () => {
		let { messages, host } = setup();

		host.handle({ type: "power-terms", id: 7 });

		let answer = messages.at(-1);
		expect(answer?.type).toBe("power-terms");
		if (answer?.type !== "power-terms") return;
		expect(answer.id).toBe(7);
		expect(answer.terms.generator?.costPerKWh).toBeGreaterThan(0);
		expect(answer.terms.house).toBeUndefined();
	});

	test("answers running-costs with each public building's upkeep and staff pay", () => {
		let { messages, host } = setup();

		host.handle({ type: "running-costs", id: 8 });

		let answer = messages.at(-1);
		expect(answer?.type).toBe("running-costs");
		if (answer?.type !== "running-costs") return;
		let school = answer.costs.school;
		expect(school?.staff).toBeGreaterThan(0);
		expect(school?.wages).toBeGreaterThan(school?.upkeep ?? 0);
		expect(school?.payer).toBeUndefined();
		expect(answer.costs.house).toBeUndefined();
		expect(answer.costs.privateUniversity).toBeUndefined();
	});

	test("sends the dredges under way with every snapshot, none in a new city", () => {
		let { messages } = setup();

		let snapshot = messages.find((message) => message.type === "snapshot");
		expect(snapshot).toMatchObject({ riverDredging: [] });
	});

	test("answers dredge-outlook with the same id, null where no river quality is kept yet", () => {
		let { messages, host } = setup();

		host.handle({ type: "dredge-outlook", id: 11, from: 0, to: 20 });

		expect(messages.at(-1)).toEqual({ type: "dredge-outlook", id: 11, outlook: null });
	});

	test("answers wells with the sites the town could drill, cheapest per m³ over ten years first", () => {
		let { messages, host } = setup();

		host.handle({ type: "wells", id: 9 });

		let answer = messages.at(-1);
		expect(answer?.type).toBe("wells");
		if (answer?.type !== "wells") return;
		expect(answer.id).toBe(9);
		expect(answer.offers.length).toBeGreaterThan(0);
		let perCubicMetre = answer.offers.map(
			(offer) => offer.tenYears / (offer.capacity * offer.yield),
		);
		expect(perCubicMetre).toEqual([...perCubicMetre].sort((a, b) => a - b));
	});

	test("answers init with a snapshot of a new world, then says it is warming and ready", () => {
		let { messages } = setup();

		expect(messages.map((message) => message.type)).toEqual(["snapshot", "warming", "warmed"]);
	});

	test("founds a developed scenario when init names one", () => {
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());
		host.handle({
			type: "init",
			config: { seed: "host-test", width: 128, height: 96 },
			scenario: "buenos-aires",
		});

		let [snapshot] = messages;
		expect(snapshot?.type).toBe("snapshot");
		if (snapshot?.type !== "snapshot") return;
		expect(Object.keys(snapshot.state.buildings).length).toBeGreaterThan(0);
		expect(snapshot.state.time).toBeGreaterThan(0);
	});

	test("sends the parcels on offer after the snapshot of a map with limits, and again after a purchase", () => {
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());
		host.handle({
			type: "init",
			config: { seed: "host-test", width: 512, height: 512, settings: PRESETS.realistic },
			scenario: "buenos-aires",
		});

		expect(messages.map((message) => message.type)).toEqual([
			"snapshot",
			"warming",
			"warmed",
			"parcels",
		]);
		let offered = messages[3];
		if (offered?.type !== "parcels") throw new Error("No parcels sent");
		let first = offered.offers[0];
		expect(first).toBeDefined();
		expect(offered.index.fill).toBe(0);

		host.handle({
			type: "command",
			id: 1,
			command: { type: "buy-land", actor: "g-ar-caba", parcel: first?.id ?? "" },
		});
		let result = messages.find((message) => message.type === "result");
		expect(result?.type === "result" && (result.ok ? "ok" : result.error?.code)).toBe("ok");
		let again = messages.filter((message) => message.type === "parcels");
		expect(again).toHaveLength(2);
		let latest = again[1];
		if (latest?.type !== "parcels") throw new Error("No parcels sent");
		expect(latest.offers.some((offer) => offer.id === first?.id)).toBe(false);

		host.handle({ type: "parcels", id: 2 });
		let answer = messages.at(-1);
		expect(answer?.type === "parcels" && answer.id).toBe(2);
	});

	test("reports an unknown scenario as a failure instead of a snapshot", () => {
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());
		host.handle({ type: "init", scenario: "atlantis" });

		expect(messages.map((message) => message.type)).toEqual(["failed"]);
	});

	test("answers a flood-risk request with depths for every tile", () => {
		let { messages, host } = setup();

		host.handle({ type: "flood-risk", id: 7 });
		let reply = messages.at(-1);

		expect(reply?.type).toBe("flood-risk");
		if (reply?.type !== "flood-risk") return;
		expect(reply.id).toBe(7);
		expect(reply.risk.tenYear).toHaveLength(reply.risk.width * reply.risk.height);
	});

	test("ignores messages before init", () => {
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());

		host.handle({ type: "save", id: 1 });

		expect(messages).toEqual([]);
	});

	test("resumes a save exactly where it was taken", () => {
		let { host, messages } = setup();
		host.handle({ type: "step", ticks: 5 });
		host.handle({ type: "save", id: 7 });
		let saved = messages.find((message) => message.type === "saved");
		if (saved?.type !== "saved") throw new Error("no save");

		let resumed: WorkerMessage[] = [];
		let other = new SimulationHost((message) => resumed.push(message), new FakeClock());
		other.handle({ type: "init", save: saved.state });

		expect(saved.id).toBe(7);
		expect(resumed[0]).toEqual({
			type: "snapshot",
			state: saved.state,
			labels: {},
			blockGreen: expect.any(Array),
			riverDredging: [],
		});
		expect(saved.state.time).toBe(5 * HOUR);
	});

	test("posts a restored city before warming it, then plays as a game warmed at once", () => {
		let whole = TRAVEL_WORK.whole;
		TRAVEL_WORK.whole = 0;
		let warm = vi.spyOn(Simulation.prototype, "warm");
		let warmedBefore: Partial<Record<string, number>> = {};
		try {
			let { host, messages } = setup();
			host.handle({ type: "step", ticks: 30 });
			host.handle({ type: "save", id: 1 });
			let saved = messages.find((message) => message.type === "saved");
			if (saved?.type !== "saved") throw new Error("no save");
			let resumed: WorkerMessage[] = [];
			warm.mockClear();
			let other = new SimulationHost((message) => {
				warmedBefore[message.type] ??= warm.mock.calls.length;
				resumed.push(message);
			}, new FakeClock());

			other.handle({ type: "init", save: saved.state });
			other.handle({ type: "step", ticks: 30 });
			other.handle({ type: "save", id: 2 });
			let reference = Simulation.restore(saved.state);
			reference.advance(30);

			expect(warmedBefore.snapshot).toBe(0);
			expect(warmedBefore.warming).toBe(0);
			expect(warmedBefore.warmed).toBe(1);
			expect(warmedBefore.saved).toBe(1);
			let resaved = resumed.find((message) => message.type === "saved");
			expect(resaved?.type === "saved" && JSON.stringify(resaved.state)).toBe(
				JSON.stringify(reference.snapshot()),
			);
		} finally {
			warm.mockRestore();
			TRAVEL_WORK.whole = whole;
		}
	});

	test("applies an accepted command and posts its result, then its changes", () => {
		let { host, messages } = setup();
		messages.length = 0;

		host.handle({
			type: "command",
			id: 3,
			command: {
				type: "build-road",
				actor: "g-ar-caba",
				from: { x: 40, y: 48 },
				to: { x: 40, y: 40 },
			},
		});

		expect(messages[0]).toMatchObject({ type: "result", id: 3, ok: true });
		expect(messages[1]?.type).toBe("changes");
	});

	test("reports a rejected command with its code and posts no changes", () => {
		let { host, messages } = setup();
		messages.length = 0;

		host.handle({
			type: "command",
			id: 4,
			command: { type: "demolish", actor: "g-ar-caba", x: 100, y: 5 },
		});

		expect(messages).toEqual([
			{
				type: "result",
				id: 4,
				ok: false,
				error: {
					code: "nothing-to-demolish",
					reason: { id: "command.nothing-to-demolish", params: { x: 100, y: 5 } },
				},
			},
		]);
	});

	test("refuses a command for a government the player does not control", () => {
		let { host, messages } = setup();
		messages.length = 0;
		let command = { type: "set-tax-rate", actor: "g-ar", tax: "income", rate: 0.2 } as const;

		host.handle({ type: "command", id: 5, command });
		host.handle({ type: "preview", id: 6, command });

		expect(messages).toEqual(
			[5, 6].map((id) => ({
				type: "result",
				id,
				ok: false,
				error: {
					code: "not-controlled",
					reason: { id: "command.not-controlled", params: { government: "g-ar-caba" } },
				},
			})),
		);
	});

	test("lets a sandbox game act as any government", () => {
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());
		host.handle({
			type: "init",
			config: { seed: "host-test", width: 128, height: 96, settings: PRESETS.sandbox },
		});
		messages.length = 0;

		host.handle({
			type: "command",
			id: 7,
			command: { type: "enact-policy", actor: "g-ar", policy: "utility-tariffs/flat" },
		});

		expect(messages[0]).toMatchObject({ type: "result", id: 7, ok: true });
	});

	test("previews a command with its tiles and leaves the world unchanged", () => {
		let { host, messages } = setup();
		messages.length = 0;

		host.handle({
			type: "preview",
			id: 5,
			command: {
				type: "build-road",
				actor: "g-ar-caba",
				from: { x: 40, y: 47 },
				to: { x: 42, y: 47 },
			},
		});

		expect(messages).toEqual([
			{ type: "result", id: 5, ok: true, cost: expect.any(Number), tiles: expect.any(Array) },
		]);
		let result = messages[0];
		expect(result?.type === "result" && result.tiles).toHaveLength(3);
	});

	test("previews shaping ground with its slope, what moves and the earth it moves", () => {
		let { host, messages } = setup();
		messages.length = 0;

		host.handle({
			type: "preview",
			id: 6,
			command: {
				type: "shape-ground",
				actor: "g-ar-caba",
				area: { x: 20, y: 20, width: 3, height: 3 },
				mode: "raise",
			},
		});

		let result = messages[0];
		if (result?.type !== "result" || !result.ok) throw new Error("expected an accepted preview");
		expect(result.shape?.raised.length).toBeGreaterThanOrEqual(9);
		expect(result.shape?.lowered).toEqual([]);
		expect(result.shape?.fill).toBeGreaterThan(0);
	});

	test("refuses shaping ground the city cannot pay for, saying what it would move", () => {
		let { host, messages } = setup();
		messages.length = 0;

		host.handle({
			type: "preview",
			id: 7,
			command: {
				type: "shape-ground",
				actor: "g-ar-caba",
				area: { x: 0, y: 0, width: 120, height: 90 },
				mode: "raise",
			},
		});

		let result = messages[0];
		if (result?.type !== "result" || result.ok) throw new Error("expected a refusal");
		expect(result.error?.code).toBe("insufficient-funds");
		expect(result.shape?.raised.length).toBeGreaterThan(0);
	});

	test("stays still at speed 0", () => {
		let { clock, messages } = setup();

		clock.tick(10_000);

		expect(messages).toHaveLength(3);
		expect(clock.scheduled).toBe(0);
	});

	test("runs one hour per 250 ms at speed 1", () => {
		let { clock, host, messages } = setup();
		host.handle({ type: "set-speed", speed: 1 });

		clock.tick(1_000);

		expect(lastTime(messages)).toBe(4 * HOUR);
	});

	test("runs 16 times faster at speed 3", () => {
		let { clock, host, messages } = setup();
		host.handle({ type: "set-speed", speed: 3 });

		clock.tick(250);

		expect(lastTime(messages)).toBe(16 * HOUR);
	});

	test("carries fractional ticks between frames", () => {
		let { clock, host, messages } = setup();
		host.handle({ type: "set-speed", speed: 1 });

		for (let frame = 0; frame < 10; frame++) clock.tick(100);

		expect(lastTime(messages)).toBe(4 * HOUR);
	});

	test("caps how far one late frame catches up", () => {
		let { clock, host, messages } = setup();
		host.handle({ type: "set-speed", speed: 4 });

		clock.tick(60_000);

		expect(lastTime(messages)).toBe(MAX_TICKS_PER_FRAME * HOUR);
	});

	test("stops the clock when paused", () => {
		let { clock, host, messages } = setup();
		host.handle({ type: "set-speed", speed: 2 });
		clock.tick(250);
		host.handle({ type: "set-speed", speed: 0 });

		clock.tick(10_000);

		expect(lastTime(messages)).toBe(4 * HOUR);
		expect(host.speed).toBe(0);
	});

	test("steps while paused", () => {
		let { host, messages } = setup();

		host.handle({ type: "step", ticks: 3 });

		expect(lastTime(messages)).toBe(3 * HOUR);
	});
});

describe("SimulationHost failures", () => {
	/** The state a host saved after `ticks` ticks. */
	function savedAfter(ticks: number): WorldState {
		let { host, messages } = setup();
		host.handle({ type: "step", ticks });
		host.handle({ type: "save", id: 1 });
		let saved = messages.find((message) => message.type === "saved");
		if (saved?.type !== "saved") return expect.fail("no save");
		return saved.state;
	}

	test("pauses when a tick throws, reports it, and sends no world after it", () => {
		let { clock, host, messages } = setup();
		host.handle({ type: "set-speed", speed: 2 });
		clock.tick(250);
		let simulation = host.simulation;
		if (simulation === null) return expect.fail("no simulation");
		vi.spyOn(simulation, "advance").mockImplementation(() => {
			throw new TypeError("Cannot convert undefined or null to object");
		});

		clock.tick(250);
		let failedAt = messages.length;
		host.handle({ type: "save", id: 9 });
		host.handle({ type: "set-speed", speed: 3 });
		clock.tick(10_000);

		expect(messages[failedAt - 1]).toMatchObject({
			type: "failed",
			failure: { code: "crashed", time: 4 * HOUR },
		});
		expect(messages.slice(failedAt - 1, failedAt).at(0)).toHaveProperty(
			"failure.detail",
			expect.stringContaining("TypeError: Cannot convert undefined or null to object"),
		);
		expect(messages).toHaveLength(failedAt);
		expect(host.speed).toBe(0);
		expect(clock.scheduled).toBe(0);
	});

	test("reports a step that throws the same way", () => {
		let { host, messages } = setup();
		let simulation = host.simulation;
		if (simulation === null) return expect.fail("no simulation");
		vi.spyOn(simulation, "advance").mockImplementation(() => {
			throw new Error("broken system");
		});

		host.handle({ type: "step", ticks: 1 });

		expect(messages.at(-1)).toMatchObject({ type: "failed", failure: { code: "crashed" } });
	});

	test("repairs a save that lacks what its version promises", () => {
		let { aggregates: _aggregates, ...rest } = savedAfter(3);
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());

		host.handle({ type: "init", save: rest as WorldState });
		host.handle({ type: "step", ticks: 30 });

		expect(messages[0]).toMatchObject({ type: "snapshot", state: { aggregates: {} } });
		expect(messages.some((message) => message.type === "failed")).toBe(false);
	});

	test("refuses a save whose buildings are malformed instead of restoring it", () => {
		let save = { ...savedAfter(3), buildings: "broken" } as unknown as WorldState;
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());

		host.handle({ type: "init", save });
		host.handle({ type: "save", id: 2 });

		expect(messages).toEqual([
			{
				type: "failed",
				failure: expect.objectContaining({ code: "invalid-save", check: "shape" }),
			},
		]);
	});

	test("refuses a save it cannot repair, and starts again on the next init", () => {
		let { buildings: _buildings, ...rest } = savedAfter(3);
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());

		host.handle({ type: "init", save: rest as WorldState });
		host.handle({ type: "step", ticks: 1 });
		host.handle({ type: "init", config: { seed: "after", width: 128, height: 96 } });

		expect(messages[0]).toMatchObject({
			type: "failed",
			failure: { code: "invalid-save", time: 3 * HOUR, check: "shape" },
		});
		expect(messages[1]).toMatchObject({ type: "snapshot" });
		expect(messages.slice(1).map((message) => message.type)).toEqual([
			"snapshot",
			"warming",
			"warmed",
		]);
	});
});

describe("binary saves", () => {
	/** The binary save a host on engine `engine` posts after `ticks` ticks, with what it posted. */
	async function bytesAfter(ticks: number, engine = "2026.12.20") {
		let messages: WorkerMessage[] = [];
		let transfers: Transferable[][] = [];
		let host = new SimulationHost(
			(message, transfer) => {
				messages.push(message);
				if (transfer !== undefined) transfers.push(transfer);
			},
			new FakeClock(),
			engine,
		);
		host.handle({ type: "init", config: { seed: "host-bytes", width: 128, height: 96 } });
		host.handle({ type: "step", ticks });
		host.handle({ type: "save", id: 1 });
		host.handle({ type: "save-bytes", id: 2 });
		await vi.waitFor(() => {
			if (!messages.some((message) => message.type === "saved-bytes")) throw new Error("waiting");
		});
		let saved = messages.find((message) => message.type === "saved");
		let bytes = messages.find((message) => message.type === "saved-bytes");
		if (saved?.type !== "saved" || bytes?.type !== "saved-bytes") return expect.fail("no saves");
		return { state: saved.state, bytes: bytes.bytes, transfers };
	}

	test("answers save-bytes with the world as a binary save naming its engine", async () => {
		let { state, bytes, transfers } = await bytesAfter(3);
		expect(transfers).toEqual([[bytes.buffer]]);
		let file = await decodeSave(bytes);
		expect(file?.engine).toBe("2026.12.20");
		expect(file?.state).toEqual(state);
	});

	test("resumes a binary save, answering what arrived while it decoded", async () => {
		let { state, bytes } = await bytesAfter(3);
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());

		host.handle({ type: "init", saveBytes: bytes });
		host.handle({ type: "save", id: 9 });
		await vi.waitFor(() => {
			if (!messages.some((message) => message.type === "saved")) throw new Error("waiting");
		});

		expect(messages.map((message) => message.type)).toEqual([
			"snapshot",
			"warming",
			"warmed",
			"saved",
		]);
		expect(messages[3]).toEqual({ type: "saved", id: 9, state });
	});

	test("refuses bytes that are not a save, and starts again on the next init", async () => {
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());

		host.handle({ type: "init", saveBytes: new Uint8Array([1, 2, 3]) });
		host.handle({ type: "step", ticks: 1 });
		await vi.waitFor(() => {
			if (messages.length === 0) throw new Error("waiting");
		});
		host.handle({ type: "init", config: { seed: "after", width: 128, height: 96 } });

		expect(messages[0]).toMatchObject({
			type: "failed",
			failure: { code: "invalid-save", check: "unreadable" },
		});
		expect(messages.slice(1).map((message) => message.type)).toEqual([
			"snapshot",
			"warming",
			"warmed",
		]);
	});

	test("a newer init wins over a binary save still decoding", async () => {
		let { bytes } = await bytesAfter(3);
		let messages: WorkerMessage[] = [];
		let host = new SimulationHost((message) => messages.push(message), new FakeClock());

		host.handle({ type: "init", saveBytes: bytes });
		host.handle({ type: "init", config: { seed: "newer", width: 128, height: 96 } });
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(messages.map((message) => message.type)).toEqual(["snapshot", "warming", "warmed"]);
		expect(host.simulation?.world.data.config.seed).toBe("newer");
	});
});

describe("shore snapping", () => {
	test("previews an outfall a tile off the shore at the nearest spot on it, and says where", () => {
		let { host, messages } = setup();
		let twin = Simulation.create({ seed: "host-test", width: 128, height: 96 });
		let off = iife(() => {
			for (let y = 0; y < 96; y++) {
				for (let x = 0; x < 128; x++) {
					let spot = shoreSiteNear(twin.world, twin.player, "sewageOutfall", { x, y });
					if (spot !== null && (spot.x !== x || spot.y !== y)) return { at: { x, y }, spot };
				}
			}
			return null;
		});
		if (off === null) throw new Error("no shore in the test map");
		let command = {
			type: "place-building",
			actor: twin.player,
			building: "sewageOutfall",
			...off.at,
		} as const;
		messages.length = 0;

		host.handle({ type: "preview", id: 7, command, snap: true });
		host.handle({ type: "preview", id: 8, command: { ...command, building: "house" }, snap: true });

		let [outfall, house] = messages.filter((message) => message.type === "result");
		expect(outfall).toMatchObject({ id: 7, snapped: off.spot });
		expect(house).not.toHaveProperty("snapped");
	});
});
