/**
 * Who eats whom, in each style where something lives. Those who work together never eat each other, and what is not alive
 * is out of every chain.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../types";

/** What each hunter eats, the nearest link of its chain only. */
export const FOOD: Readonly<Partial<Record<FoeSpecies, ReadonlyArray<FoeSpecies>>>> = {
	goblin: ["bat"],
	wolf: ["goblin"],
	"giant-rat": ["rat"],
	kobold: ["giant-rat"],
	ghoul: ["zombie", "crawling-hand"],
	"rock-worm": ["muki"],
	spider: ["wasp"],
	boar: ["mandrake"],
	"snap-plant": ["boar"],
	toad: ["burst-cap"],
	griffin: ["harpy"],
	"feathered-bear": ["harpy"],
	mantis: ["spiderling"],
	crab: ["jelly"],
	eel: ["crab"],
	octopus: ["fishman"],
	lizardman: ["octopus"],
	lamia: ["basilisk"],
	"hydra-spawn": ["puffer"],
	triton: ["hydra-spawn"],
	salamander: ["imp"],
	"ash-bird": ["magma-snail"],
	"lava-snake": ["ash-bird"],
	vampire: ["dark-mage"],
	werewolf: ["two-tailed-cat"],
	wendigo: ["werewolf"],
	"ice-giant": ["ice-wolf"],
	wyvern: ["black-whelp", "green-whelp", "blue-whelp", "red-whelp", "white-whelp"],
	"black-dragon": ["wyvern"],
	"green-dragon": ["wyvern"],
	"blue-dragon": ["wyvern"],
	"red-dragon": ["wyvern"],
	"white-dragon": ["wyvern"],
};

/** The ones that defend what their food eats, so nothing further down their chain is food for them. */
const DEFENDS: ReadonlySet<FoeSpecies> = new Set<FoeSpecies>([
	"black-dragon",
	"green-dragon",
	"blue-dragon",
	"red-dragon",
	"white-dragon",
]);

/** What a species eats of the nearest link of its chain; empty for one that hunts nothing. */
export function foodOf(species: FoeSpecies): ReadonlyArray<FoeSpecies> {
	return FOOD[species] ?? [];
}

/** Whether a species eats another one, however many links are between them. */
export function eats(hunter: FoeSpecies, food: FoeSpecies): boolean {
	let near = foodOf(hunter);
	if (near.includes(food)) return true;
	return !DEFENDS.has(hunter) && near.some((one) => eats(one, food));
}

/** Who eats a species, of the nearest link of its chain. */
export function huntersOf(species: FoeSpecies): FoeSpecies[] {
	return (Object.keys(FOOD) as FoeSpecies[]).filter((one) => foodOf(one).includes(species));
}

/** Whether a species is a link of some chain. */
export function isInChain(species: FoeSpecies): boolean {
	return foodOf(species).length > 0 || huntersOf(species).length > 0;
}
