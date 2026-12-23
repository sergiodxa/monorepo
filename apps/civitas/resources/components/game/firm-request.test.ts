/**
 * A firm's request on the page: the card finds the request the city must answer, says what it
 * brings, and the site tool turns the footprint under the pointer into the answer that builds it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Simulation } from "~/app/services/simulation/engine";

import { executeCommand } from "~/app/services/simulation/commands";
import {
	PRIVATE_UNIVERSITY_FROM,
	reviewFirmRequests,
} from "~/app/services/simulation/firm-requests";
import { emptyQualified } from "~/app/services/simulation/qualifications";
import { createSmallWorld } from "~/app/test/simulation";

import { firmRequestLines, openFirmRequest, siteAnswer } from "./firm-request";
import { localeFor } from "./language";
import { commandFor } from "./tools";
import { createView } from "./view";

/** A city large and well-off enough that a firm asks to open a private university in it. */
function askedCity(): Simulation {
	let simulation = createSmallWorld({ width: 64, height: 48 });
	let world = simulation.world;
	let residents = PRIVATE_UNIVERSITY_FROM;
	let cohorts = [0, 0, 0, residents, 0, 0, 0];
	world.data.population[world.municipality] = {
		cohorts,
		qualified: emptyQualified(cohorts.length),
		classes: [0, 0.1, 0.2, 0.2, 0.3, 0.1, 0.05, 0.05].map((share) => Math.round(share * residents)),
	};
	world.data.stats.education.exams.graduates = { secondary: residents * 0.02 };
	reviewFirmRequests(world);
	return simulation;
}

describe("a firm's request", () => {
	test("is the one the player's government must answer, and says what the firm brings", () => {
		let view = createView(askedCity().snapshot());
		let request = openFirmRequest(view)!;

		expect(request.terms.building).toBe("privateUniversity");
		let lines = firmRequestLines(localeFor("es"), request);
		expect(lines[0]).toContain("2000");
		expect(lines[0]).toContain("Medicina");
		expect(lines[1]).toContain("150");
	});

	test("turns the university's footprint under the pointer into the answer that builds it", () => {
		let view = createView(askedCity().snapshot());
		let request = openFirmRequest(view)!;
		let placement = commandFor(
			"build:privateUniversity",
			view.player,
			{ x: 20, y: 20 },
			{ x: 20, y: 20 },
		);

		let answer = siteAnswer(request, placement);

		expect(answer).toEqual({
			type: "respond-agreement",
			actor: view.player,
			agreement: request.id,
			accept: true,
			site: { x: 18, y: 19 },
		});
		expect(
			siteAnswer(request, commandFor("road", view.player, { x: 1, y: 1 }, { x: 2, y: 1 })),
		).toBeNull();
	});

	test("stops asking once the player answers", () => {
		let simulation = askedCity();
		let world = simulation.world;
		let request = openFirmRequest(createView(simulation.snapshot()))!;

		let declined = executeCommand(world, {
			type: "respond-agreement",
			actor: world.data.player.government,
			agreement: request.id,
			accept: false,
		});

		expect(isSuccess(declined)).toBe(true);
		expect(openFirmRequest(createView(simulation.snapshot()))).toBeNull();
	});
});
