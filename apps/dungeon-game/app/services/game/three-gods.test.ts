/**
 * A playthrough stored while there were only three gods, with floor cities it already knows: whatever
 * gods come later, the churches of its cities and the god of its character stay the ones they were.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import { Game, newProgress } from "./engine";
import { FEATS } from "./growth/balance";
import { missionStatus } from "./growth/missions";
import { readSave } from "./save";
import { GODS } from "./types";
import { createCity } from "./world/places";
import { godOfCity } from "./world/strata";

/** The playthrough as the game stored it, on day 9 and with floor 32 as its deepest. */
const THREE_GODS =
	'{"version":1,"seed":481516,"look":{"hair":"tousled","hairColor":"brown","skin":"light","eyes":"brown","cloth":"blue-bronze","paint":"blue-bronze"},"progress":{"god":"neith","reputation":30,"jobs":{"taken":null,"closed":[],"depth":0},"day":9,"time":8,"attributes":{"strength":0,"endurance":0,"dexterity":0,"agility":0,"magic":0},"pending":{"strength":0,"endurance":0,"dexterity":0,"agility":0,"magic":0},"crystals":0,"coins":0,"gear":{"right":{"id":"start-weapon","rarity":"common","level":1,"properties":[],"unique":null,"material":"iron","condition":1,"type":"weapon","weapon":"long-sword"},"left":{"id":"start-shield","rarity":"common","level":1,"properties":[],"unique":null,"material":"wood","condition":1,"type":"shield"},"head":null,"body":{"id":"start-body","rarity":"common","level":1,"properties":[],"unique":null,"material":"leather","condition":1,"type":"armor","slot":"body"},"feet":null,"accessory":null},"belt":{"potions":2,"stones":0,"selected":"potion"},"bag":{"size":"basic","items":[]},"chest":{"items":[],"coins":0},"bags":[],"market":{"bought":[],"found":[]},"opened":[],"made":0,"deepest":32,"passages":[],"world":{"charted":0,"run":"","hardcore":false,"over":false,"cities":[15,30],"blessing":null,"bosses":[],"grave":null,"story":{"fragments":[],"truths":[],"guardian":"unmet","opened":null,"visits":0}},"economy":{"savings":0,"loans":[],"guildDebt":0,"home":"room","isRested":false,"blessing":null,"artisans":{"smith":{"received":0,"order":null},"armorer":{"received":0,"order":null},"jeweler":{"received":0,"order":null}},"stirrings":[],"letters":[]},"magic":{"slots":[null,null,null],"gifted":false},"growth":{"layers":[],"skills":[],"record":{"deeds":{"magic":0,"melee":0,"bow":0,"hurt":0,"surrounded":0,"dodged":0,"guarded":0,"unseen":0,"deep":0,"stronger":0,"fought":0},"feats":{"tyr":0,"neith":3,"kagutsuchi":0},"fights":0,"fled":0,"isWhole":true},"secrets":[],"mission":{"state":"open","tries":0}},"visited":[1,5,14,15,16,30,32]}}';

/** The floors with a city, and the god its church had when the playthrough was stored. */
const CHURCHES = [
	[15, "tyr"],
	[30, "kagutsuchi"],
	[45, "neith"],
	[60, "kagutsuchi"],
	[90, "neith"],
	[105, "tyr"],
	[120, "neith"],
] as const;

/** Reads the playthrough and opens it. */
async function open(): Promise<Game> {
	let read = await readSave(THREE_GODS);
	if (!isSuccess(read)) throw read.error;
	return new Game(read.data.seed, read.data.progress);
}

test("the churches of its cities keep their gods, in the plan and in the city itself", async () => {
	let { progress, seed } = await open();
	for (let [floor, god] of CHURCHES) {
		expect(godOfCity(seed, floor, progress.world), `floor ${floor}`).toBe(god);
		let { fixtures } = createCity(seed, floor, progress.world);
		expect(fixtures.find(({ kind }) => kind === "shrine")?.god).toBe(god);
	}
});

test("the character keeps their god and what they did for each, with nothing done for the new ones", async () => {
	let { progress } = await open();
	expect(progress.god).toBe("neith");
	expect(progress.growth.record.feats).toEqual({
		...Object.fromEntries(GODS.map((god) => [god, 0])),
		neith: 3,
	});
});

test("the god goes on asking for the same feat, with what was done of it", async () => {
	let { attributes, growth } = (await open()).progress;
	expect(growth.asked).toEqual([]);
	expect(missionStatus(growth, attributes, "neith")).toMatchObject({
		feat: "unseen",
		feats: 3,
		needed: FEATS.neith.unseen,
	});
});

test("it says the same once stored again", async () => {
	let stored = await readSave(THREE_GODS);
	if (!isSuccess(stored)) throw stored.error;
	let again = await readSave(JSON.stringify(stored.data));
	expect(isSuccess(again) && again.data).toEqual(stored.data);
	expect(stored.data.progress.world.gods).toBe(3);
});

test("a playthrough that begins now counts with every god", () => {
	expect(newProgress().world.gods).toBe(GODS.length);
});
