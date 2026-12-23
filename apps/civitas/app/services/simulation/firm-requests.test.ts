/**
 * Tests for firms' requests: a private university asks a large city whose families could fill
 * its seats, the player picks its site or says no, a no keeps the firm away for years, and an
 * offer nobody answers lapses without penalty.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { AgreementOf } from "./agreements";
import type { World } from "./world";

import { MONTH, YEAR } from "./calendar";
import { checkSite, executeCommand } from "./commands";
import { PRIVATE_UNIVERSITY_FROM, reviewFirmRequests } from "./firm-requests";
import { emptyQualified } from "./qualifications";

/** A city of `residents` aged 25–44, by `classes` shares, with this year's secondary graduates. */
function city(residents: number, classes = [0, 0.1, 0.2, 0.2, 0.3, 0.1, 0.05, 0.05]): World {
	let world = createSmallWorld({ width: 64, height: 48 }).world;
	let cohorts = [0, 0, 0, residents, 0, 0, 0];
	world.data.population[world.municipality] = {
		cohorts,
		qualified: emptyQualified(cohorts.length),
		classes: classes.map((share) => Math.round(share * residents)),
	};
	world.data.stats.education.exams.graduates = { secondary: residents * 0.02 };
	return world;
}

/** The firm requests the world holds. */
function requests(world: World): Array<AgreementOf<"firm-request">> {
	return Object.values(world.data.agreements).filter(
		(agreement): agreement is AgreementOf<"firm-request"> => agreement.kind === "firm-request",
	);
}

/** The first top-left tile where a private university fits. */
function freeSite(world: World): { x: number; y: number } {
	for (let y = 0; y < world.data.config.height; y++) {
		for (let x = 0; x < world.data.config.width; x++) {
			let government = world.data.governments[world.data.player.government] ?? null;
			let footprint = { x, y, width: 6, height: 4 };
			if (isSuccess(checkSite(world, government, footprint, { maxSlope: 2 }))) return { x, y };
		}
	}
	return expect.fail("no site fits a private university");
}

/** Answers the open request as the player. */
function respond(world: World, accept: boolean, site?: { x: number; y: number }) {
	let [request] = requests(world);
	return executeCommand(world, {
		type: "respond-agreement",
		actor: world.data.player.government,
		agreement: request?.id ?? "none",
		accept,
		...(site === undefined ? {} : { site }),
	});
}

describe("a private university's request", () => {
	test("comes to a city past its size whose families could fill its seats", () => {
		let small = city(PRIVATE_UNIVERSITY_FROM - 1);
		let poor = city(PRIVATE_UNIVERSITY_FROM, [0.4, 0.4, 0.2, 0, 0, 0, 0, 0]);
		let ready = city(PRIVATE_UNIVERSITY_FROM);

		reviewFirmRequests(small);
		reviewFirmRequests(poor);
		reviewFirmRequests(ready);

		expect(requests(small)).toEqual([]);
		expect(requests(poor)).toEqual([]);
		expect(requests(ready)).toHaveLength(1);
		expect(requests(ready)[0]).toMatchObject({
			status: "proposed",
			counterparty: ready.data.player.government,
			terms: { building: "privateUniversity", seats: 2_000, jobs: 150 },
		});
		expect(requests(ready)[0]?.terms.paying).toBeGreaterThan(0);
	});

	test("raises the university, owned by the city's businesses, where the player picks", () => {
		let world = city(PRIVATE_UNIVERSITY_FROM);
		reviewFirmRequests(world);
		let site = freeSite(world);
		let balance = world.data.accounts[world.data.city.municipality]?.balance;

		let unsited = respond(world, true);
		let accepted = respond(world, true, site);
		reviewFirmRequests(world);

		expect(isFailure(unsited) && unsited.error.code).toBe("invalid-agreement");
		expect(isSuccess(accepted)).toBe(true);
		let built = world.buildings().find((building) => building.type === "privateUniversity");
		expect(built).toMatchObject({ ...site, owner: world.data.city.businesses });
		expect(requests(world)).toHaveLength(1);
		expect(requests(world)[0]).toMatchObject({ status: "ended", endReason: "completed" });
		expect(world.data.accounts[world.data.city.municipality]?.balance).toBe(balance);
	});

	test("stays away three years after a no", () => {
		let world = city(PRIVATE_UNIVERSITY_FROM);
		reviewFirmRequests(world);

		respond(world, false);
		world.data.time += 3 * YEAR - MONTH;
		reviewFirmRequests(world);
		let waiting = requests(world).length;
		world.data.time += MONTH;
		reviewFirmRequests(world);

		expect(waiting).toBe(1);
		expect(requests(world)).toHaveLength(2);
	});

	test("lapses unanswered after six months and asks again a year later", () => {
		let world = city(PRIVATE_UNIVERSITY_FROM);
		reviewFirmRequests(world);

		world.data.time += 6 * MONTH;
		reviewFirmRequests(world);
		let lapsed = requests(world)[0];
		world.data.time += YEAR;
		reviewFirmRequests(world);

		expect(lapsed).toMatchObject({ status: "ended", endReason: "lapsed" });
		expect(requests(world)).toHaveLength(2);
	});
});
