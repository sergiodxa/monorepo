/**
 * What can be heard of a sound can be measured: it starts and ends in silence, never clips, and is as
 * loud as its part in the game asks for next to the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { SoundName } from "./sounds";

import {
	loudnessOf,
	renderSound,
	SAMPLE_RATE,
	SOUND_NAMES,
	SOUND_SETS,
	soundNamed,
	VARIANTS,
} from "./sounds";

/** Every sound of the game. */
const ALL: SoundName[] = [...SOUND_NAMES, ...Object.values(SOUND_SETS).flat()];

/** The weapons with a chain of their own. */
const WEAPONS = [
	"dagger",
	"short-sword",
	"heavy-sword",
	"hammer",
	"spear",
	"trident",
	"sling",
	"chakram",
	"cestus",
	"staff",
] as const;

/** The spells of each element, from basic to superior. */
const ELEMENTS = [
	["fireball", "wall-of-flames", "meteor"],
	["shard", "blizzard", "ice-prison"],
	["spark", "chain-lightning", "storm"],
	["rock", "spikes", "earthquake"],
	["blast-rune", "binding-rune", "runic-circle"],
	["energy-orb", "energy-beam", "overflow"],
	["nail", "chains", "magnet"],
] as const;

/** The foes with a voice. */
const FOES = [
	"wolf",
	"goblin",
	"spider",
	"treant",
	"wasp",
	"eel",
	"crab",
	"siren",
	"golem",
	"salamander",
	"imp",
	"wisp",
	"wight",
	"bell",
	"geode",
	"prism",
	"dial",
	"marble",
	"crook",
] as const;

/** The bosses. */
const BOSSES = ["minotaur", "arachne", "hydra", "talos", "fenrir"] as const;

/** Every variant once rendered, so the tests that hear the same one share the work. */
const RENDERED = new Map<string, Float32Array>();

/** The samples of a variant. */
function samplesOf(name: SoundName, variant = 0): Float32Array {
	let key = `${name}:${variant}`;
	let samples = RENDERED.get(key) ?? renderSound(name, variant);
	RENDERED.set(key, samples);
	return samples;
}

/** How loud a sound is, in decibels under full scale. */
function decibels(name: SoundName, variant = 0): number {
	return 20 * Math.log10(loudnessOf(samplesOf(name, variant)));
}

describe.each(ALL)("%s", (name) => {
	let variants = Array.from({ length: VARIANTS }, (_, variant) => samplesOf(name, variant));

	test("starts and ends in silence, and never clips", () => {
		for (let samples of variants) {
			expect(Math.abs(samples[0]!)).toBeLessThan(0.02);
			expect(Math.abs(samples.at(-1)!)).toBe(0);
			let peak = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
			expect(peak).toBeGreaterThan(0.02);
			expect(peak).toBeLessThan(0.98);
		}
	});

	test("lasts no longer than what it goes with", () => {
		for (let samples of variants) expect(samples.length / SAMPLE_RATE).toBeLessThan(5);
	});
});

test("every name is there once", () => {
	expect(new Set(ALL).size).toBe(ALL.length);
});

test.each(Object.entries(SOUND_SETS))(
	"the variants of %s differ, as loud as each other",
	(_, names) => {
		for (let name of names) {
			let [one, ...others] = [0, 1, 2].map((variant) => samplesOf(name, variant));
			for (let other of others) expect(other, name).not.toEqual(one);
			let levels = [0, 1, 2].map((variant) => decibels(name, variant));
			expect(Math.max(...levels) - Math.min(...levels), name).toBeLessThan(1);
		}
	},
);

test("a sound with an echo lets it fade instead of cutting it", () => {
	for (let name of ["prayer", "rest", "defeat"] as const) {
		let samples = samplesOf(name);
		let end = samples.slice(-Math.round(SAMPLE_RATE * 0.002));
		let last = end.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
		expect(last, name).toBeLessThan(0.03);
	}
});

test.each(WEAPONS)("%s is louder as it lands, and most of all as it finishes", (weapon) => {
	let swing = decibels(`swing-${weapon}`);
	let hit = decibels(`hit-${weapon}`);

	expect(hit).toBeGreaterThan(swing);
	expect(decibels(`finish-${weapon}`)).toBeGreaterThan(hit + 0.5);
});

test("weapons are close to each other, and the heavy ones hit harder", () => {
	let hits = WEAPONS.map((weapon) => decibels(`hit-${weapon}`));

	expect(Math.max(...hits) - Math.min(...hits)).toBeLessThan(4);
	expect(decibels("hit-hammer")).toBeGreaterThan(decibels("hit-dagger") + 2);
});

test.each(ELEMENTS)("%s, %s and %s grow with their rank, and stay quiet on the way", (...ranks) => {
	let impacts = ranks.map((spell) => decibels(`${spell}-impact`));

	expect(impacts[2]).toBe(Math.max(...impacts));
	for (let [index, spell] of ranks.entries()) {
		expect(decibels(`${spell}-flight`)).toBeLessThan(impacts[index]! - 2);
	}
});

test("a chant climbs from its first moment to its last word", () => {
	let samples = samplesOf("chant");
	let half = 0.8 * SAMPLE_RATE;

	expect(loudnessOf(samples.slice(half, half * 2))).toBeGreaterThan(
		loudnessOf(samples.slice(0, half)) * 1.2,
	);
});

test("foes are as loud as each other, and their attacks louder than their signals", () => {
	for (let kind of ["signal", "attack"] as const) {
		let levels = FOES.map((foe) => decibels(`${foe}-${kind}`));
		expect(Math.max(...levels) - Math.min(...levels), kind).toBeLessThan(4);
	}
	for (let foe of FOES) {
		expect(decibels(`${foe}-attack`), foe).toBeGreaterThan(decibels(`${foe}-signal`));
	}
});

test("a boss's roar and phases stand out, and its tiredness lets go", () => {
	for (let boss of BOSSES) {
		expect(decibels(`${boss}-roar`), boss).toBeGreaterThan(-12);
		expect(decibels(`${boss}-phase`), boss).toBeGreaterThan(-12);
		expect(decibels(`${boss}-tired`), boss).toBeLessThan(decibels(`${boss}-roar`) - 2);
	}
});

test("rarer loot is louder and longer", () => {
	let ranks = ["common", "uncommon", "rare", "epic", "legendary", "mythic"] as const;
	for (let [index, rank] of ranks.slice(1).entries()) {
		let before = ranks[index]!;
		expect(decibels(`loot-${rank}`)).toBeGreaterThan(decibels(`loot-${before}`) + 0.5);
		expect(samplesOf(`loot-${rank}`).length).toBeGreaterThan(samplesOf(`loot-${before}`).length);
	}
});

test("only a sound of the game is found by its name", () => {
	expect(ALL.map(soundNamed)).toEqual(ALL);
	expect(["moo", "toString", "__proto__", null].map(soundNamed)).toEqual(Array(4).fill(null));
});
