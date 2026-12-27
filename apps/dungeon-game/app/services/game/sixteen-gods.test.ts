/**
 * A playthrough stored while there were sixteen gods, with floor cities it already knows: whatever gods come
 * later, the churches of its cities, the god of its character and the places of its people stay as they were.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import type { Place } from "./guildmates/whereabouts";

import { Game } from "./engine";
import { FEATS } from "./growth/balance";
import { missionStatus } from "./growth/missions";
import { calendarOf, whereabouts } from "./guildmates/whereabouts";
import { readSave } from "./save";
import { GODS } from "./types";
import { createCity } from "./world/places";
import { godOfCity } from "./world/strata";

/** The playthrough as the game stored it, on day 21 and with floor 47 as its deepest. */
const SIXTEEN_GODS =
	'{"version":1,"seed":90210,"look":{"hair":"tousled","hairColor":"brown","skin":"light","eyes":"brown","cloth":"blue-bronze","paint":"scarlet-gold","face":"classic","beard":"none","mark":"none","earrings":false,"pointedEars":false,"streak":false},"progress":{"god":"ogun","registered":false,"reputation":30,"jobs":{"taken":null,"closed":[]},"day":21,"time":8,"attributes":{"strength":0,"endurance":0,"dexterity":0,"agility":0,"magic":0},"pending":{"strength":0,"endurance":0,"dexterity":0,"agility":0,"magic":0},"crystals":0,"coins":0,"gear":{"right":null,"left":null,"head":null,"body":{"id":"start-body","rarity":"common","level":1,"properties":[],"unique":null,"isGift":true,"material":"leather","condition":1,"type":"armor","slot":"body"},"feet":null,"accessory":null},"belt":{"potions":0,"stones":0,"selected":"potion"},"bag":{"size":"basic","items":[]},"chest":{"items":[],"coins":0},"bags":[],"rivals":{"made":0,"waiting":[]},"market":{"bought":[],"found":[],"lost":[]},"opened":[],"made":0,"deepest":47,"passages":[],"world":{"charted":0,"run":"","hardcore":false,"over":false,"gods":16,"maps":[],"cities":[15,30,45],"blessing":null,"bosses":[],"trophies":[],"grave":null,"story":{"fragments":[],"truths":[],"guardian":"unmet","opened":null,"visits":0}},"economy":{"savings":0,"loans":[],"guildDebt":0,"home":"room","isRested":false,"blessing":null,"artisans":{"smith":{"received":0,"order":null},"armorer":{"received":0,"order":null},"jeweler":{"received":0,"order":null}},"stirrings":[],"letters":[]},"hasGlow":false,"magic":{"slots":[null,null,null],"gifted":false,"chests":{"dry":0,"found":[]}},"growth":{"layers":[],"skills":[],"choices":[],"record":{"deeds":{"magic":0,"melee":0,"bow":0,"hurt":0,"surrounded":0,"dodged":0,"guarded":0,"unseen":0,"deep":0,"stronger":0,"fought":0},"feats":{"tyr":0,"neith":0,"kagutsuchi":0,"athena":0,"thor":0,"hermes":0,"pollux":0,"skadi":0,"illapa":0,"hecate":0,"shu":0,"pachamama":0,"amaterasu":0,"morrigan":0,"hades":0,"ogun":5},"fights":0,"fled":0,"isWhole":true},"secrets":[],"mission":{"state":"open","tries":0},"asked":[]},"cheats":{"used":false,"life":false,"mana":false,"rare":false},"knowsGems":false,"findings":[],"guildmates":{"stories":[],"mornings":0,"lost":null}},"trip":null}';

/** The floors with a city, and the god its church had when the playthrough was stored. */
const CHURCHES = [
	[15, "amaterasu"],
	[30, "hermes"],
	[45, "thor"],
	[60, "amaterasu"],
	[75, "amaterasu"],
	[90, "athena"],
	[105, "illapa"],
	[120, "hermes"],
	[135, "pachamama"],
	[150, "amaterasu"],
] as const;

/** Where each adventurer of the Guild was on some days, by their number. */
const PLACES = [
	[
		21,
		"1 guild, 2 street, 3 street, 4 street, 5 street, 6 street, 7 street, 8 below 50, 9 street, 10 below 40, 11 below 50, 12 guild, 13 below 40, 14 guild, 15 street, 16 guild",
	],
	[
		22,
		"1 street, 2 street, 3 street, 4 guild, 5 street, 6 guild, 7 street, 8 church, 9 street, 10 church, 11 street, 12 below 50, 13 below 40, 14 guild, 15 below 40, 16 guild",
	],
	[
		23,
		"1 street, 2 guild, 3 street, 4 guild, 5 below 40, 6 street, 7 street, 8 below 50, 9 below 40, 10 street, 11 street, 12 guild, 13 street, 14 guild, 15 street, 16 below 50",
	],
	[
		24,
		"1 street, 2 street, 3 street, 4 street, 5 street, 6 street, 7 guild, 8 guild, 9 street, 10 guild, 11 guild, 12 street, 13 below 40, 14 below 50, 15 street, 16 below 40",
	],
	[
		25,
		"1 street, 2 street, 3 below 45, 4 guild, 5 street, 6 street, 7 below 45, 8 guild, 9 street, 10 below 45, 11 guild, 12 street, 13 street, 14 below 50, 15 street, 16 guild",
	],
] as const;

/** Reads the playthrough and opens it. */
async function open(): Promise<Game> {
	let read = await readSave(SIXTEEN_GODS);
	if (!isSuccess(read)) throw read.error;
	return new Game(read.data.seed, read.data.progress);
}

/** Everybody's place on a day in one line. */
function told(places: ReadonlyMap<string, Place>): string {
	return [...places]
		.map(([id, place]) => ({ id: Number(id.replace("adventurer-", "")), place }))
		.sort((a, b) => a.id - b.id)
		.map(({ id, place }) => `${id} ${place.kind}${place.kind === "below" ? ` ${place.floor}` : ""}`)
		.join(", ");
}

test("the churches of its cities keep their gods, in the plan and in the city itself", async () => {
	let { progress, seed } = await open();
	expect(progress.world.gods).toBe(16);
	for (let [floor, god] of CHURCHES) {
		expect(godOfCity(seed, floor, progress.world), `floor ${floor}`).toBe(god);
		let { fixtures } = createCity(seed, floor, progress.world);
		expect(fixtures.find(({ kind }) => kind === "shrine")?.god).toBe(god);
	}
});

test("the character keeps their god and what they did, with nothing done for the new ones", async () => {
	let { progress } = await open();
	expect(progress.god).toBe("ogun");
	expect(progress.growth.record.feats).toEqual({
		...Object.fromEntries(GODS.map((god) => [god, 0])),
		ogun: 5,
	});
});

test("its people are where they were each day", async () => {
	let { progress, seed } = await open();
	for (let [day, places] of PLACES) {
		expect(
			told(whereabouts({ ...calendarOf(seed, { ...progress, day }), posted: [] })),
			`day ${day}`,
		).toBe(places);
	}
});

test("the god goes on asking for the same feat, with what was done of it", async () => {
	let { attributes, growth } = (await open()).progress;
	expect(growth.asked).toEqual([]);
	expect(missionStatus(growth, attributes, "ogun")).toMatchObject({
		feat: "reaped",
		feats: 5,
		needed: FEATS.ogun.reaped,
	});
});

test("it says the same once stored again", async () => {
	let stored = await readSave(SIXTEEN_GODS);
	if (!isSuccess(stored)) throw stored.error;
	let again = await readSave(JSON.stringify(stored.data));
	expect(isSuccess(again) && again.data).toEqual(stored.data);
});
