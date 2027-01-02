/**
 * The game library: what Noor plays, on what, for how long and how it ended, with a save log
 * of dated notes per game. Playtime is in hours, or plays for a board game, as Noor counts it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ObjectRef } from "./collections";

/** Where a game stands: on the go, done, set aside, or the kind that is never done. */
export type GameStatus = "playing" | "finished" | "shelved" | "forever";

/** What each status is called on a label, and what it means in this library. */
export const GAME_STATUSES: Record<GameStatus, { label: string; meaning: string }> = {
	playing: { label: "Playing", meaning: "In the console right now" },
	finished: { label: "Finished", meaning: "Credits seen, satisfied" },
	shelved: { label: "Shelved", meaning: "Set aside, not abandoned" },
	forever: { label: "Forever", meaning: "Never finished, always returned to" },
};

/** One game in the library. */
export interface Game {
	slug: string;
	title: string;
	platform: string;
	year: number;
	genre: string;
	status: GameStatus;
	/** Hours played, or plays for a tabletop game. */
	played: number;
	unit: "hours" | "plays";
	added: string;
	/** Box colours: background, ink and highlight. */
	colors: readonly [string, string, string];
	seed: number;
	/** The one line Noor would say about it at a party. */
	verdict: string;
	notes: readonly string[];
	log: readonly { date: string; note: string }[];
	related?: readonly ObjectRef[];
}

/** Every game, most recently touched first. */
export const GAMES: readonly Game[] = [
	{
		slug: "the-lighthouse-keepers-almanac",
		title: "The Lighthouse Keeper's Almanac",
		platform: "PC",
		year: 2025,
		genre: "Cosy management",
		status: "playing",
		played: 64,
		unit: "hours",
		added: "2026-09-14",
		colors: ["#1f3a52", "#f6efe0", "#f2b33d"],
		seed: 7,
		verdict: "Keep a light burning through a year of weather, one log entry a night.",
		notes: [
			"You trim the wick, wind the clockwork, log the ships and write one line in the almanac before you sleep. That's it, and it is the calmest I have felt in a game.",
			"The weather system is the star. Fog comes in off the sea in real banks, and you learn to hear it before you see it, because the foghorn's echo changes.",
		],
		log: [
			{
				date: "2026-11-21",
				note: "Winter. Lost the light for an hour in a gale and logged it honestly.",
			},
			{ date: "2026-10-30", note: "Finally repaired the clockwork without the manual." },
			{ date: "2026-09-14", note: "Started. Named the keeper after my grandmother." },
		],
	},
	{
		slug: "rail-and-rivet",
		title: "Rail & Rivet",
		platform: "PC",
		year: 2014,
		genre: "Train simulation",
		status: "forever",
		played: 412,
		unit: "hours",
		added: "2019-01-06",
		colors: ["#2d2a26", "#e9e2d0", "#c2452f"],
		seed: 13,
		verdict: "Build a railway across a valley and then just watch the trains.",
		notes: [
			"Four hundred hours and I have never 'won'. I build a branch line, run it for a season, and start again in a new valley.",
			"The sound design is why I stay: every engine class has a different rail-joint rhythm, and I can tell them apart with my eyes closed.",
		],
		log: [
			{
				date: "2026-08-02",
				note: "A new valley: a single-track line with a passing loop at the mill.",
			},
			{ date: "2024-12-26", note: "Boxing Day tradition: the snow map, the slow freight." },
		],
	},
	{
		slug: "moth-garden",
		title: "Moth Garden",
		platform: "Switch",
		year: 2021,
		genre: "Puzzle",
		status: "finished",
		played: 22,
		unit: "hours",
		added: "2022-03-18",
		colors: ["#f0e6f4", "#2b1d3a", "#9d6bd1"],
		seed: 19,
		verdict: "Plant a night garden whose flowers lure exactly the right moths.",
		notes: [
			"Every level is a garden at dusk, and every moth wants a scent, a colour and a height. It is a logic puzzle dressed as a nature book.",
			"The final garden took me a week of bus rides. I drew it out on paper in the end, which the game seems to expect.",
		],
		log: [
			{ date: "2022-04-09", note: "Finished. The hawk-moth level made me shout on a bus." },
			{ date: "2022-03-18", note: "Started on the train to a tuning in Zwolle." },
		],
	},
	{
		slug: "cartographers-tea",
		title: "Cartographer's Tea",
		platform: "Tabletop",
		year: 2018,
		genre: "Tile-laying",
		status: "forever",
		played: 71,
		unit: "plays",
		added: "2019-09-21",
		colors: ["#efe2c2", "#3a2a1a", "#3f7d6e"],
		seed: 29,
		verdict: "Draw a coastline together, one tile at a time, and argue over the teapot.",
		notes: [
			"A board game for two to four where you build a shared map of an island and score for the routes your merchants can sail. The teapot token goes to whoever is losing, and it is very powerful.",
			"My Sunday game with my sister. She is ahead, thirty-eight to thirty-three, and she will tell you so.",
		],
		log: [
			{ date: "2026-11-16", note: "Play 71. She won with an all-river map. Again." },
			{ date: "2025-06-01", note: "Play 50. Bought the expansion with the lighthouses." },
		],
	},
	{
		slug: "bell-foundry",
		title: "Bell Foundry",
		platform: "PlayStation 2",
		year: 2004,
		genre: "Crafting",
		status: "finished",
		played: 31,
		unit: "hours",
		added: "2020-11-28",
		colors: ["#3b2c1c", "#f5e4c4", "#d98d2b"],
		seed: 31,
		verdict: "Cast bells for a whole town, then tune them by ear. Yes, really.",
		notes: [
			"I found this in a charity shop and could not believe it existed: a game about casting church bells, with a tuning stage where you shave metal off the inside until the partials line up.",
			"The tuning is mostly right. The hum note is a little forgiving. I wrote to the studio in 2021; they wrote back, which made my year.",
		],
		log: [
			{ date: "2021-01-17", note: "Finished. The cathedral peal of eight, all in tune." },
			{ date: "2020-11-28", note: "Bought for three euros. Played until two in the morning." },
		],
		related: [
			{
				collection: "keys",
				slug: "the-church-tower-copy",
				because: "A bell-tower key, found the winter I played this.",
			},
		],
	},
	{
		slug: "undertow-radio",
		title: "Undertow Radio",
		platform: "Steam Deck",
		year: 2023,
		genre: "Narrative",
		status: "shelved",
		played: 9,
		unit: "hours",
		added: "2023-07-04",
		colors: ["#0f2a2e", "#d8f0ea", "#53c2a5"],
		seed: 37,
		verdict: "A pirate radio station on a sinking fort, told through what you choose to broadcast.",
		notes: [
			"Beautifully written and I stopped halfway, because the station's last DJ is leaving and I was not ready to be the one who stays.",
			"Shelved, not abandoned. I will finish it in a winter when I feel braver.",
		],
		log: [{ date: "2023-07-20", note: "Stopped at the storm broadcast. Not yet." }],
	},
	{
		slug: "paper-knight-dx",
		title: "Paper Knight DX",
		platform: "Game Boy Color",
		year: 1999,
		genre: "Adventure",
		status: "finished",
		played: 18,
		unit: "hours",
		added: "2019-02-02",
		colors: ["#e6ecd0", "#2a3a1c", "#d4483a"],
		seed: 43,
		verdict: "A folded-paper knight in a world that is also folded paper. My first finished game.",
		notes: [
			"I was nine. The save battery died in 2004 and I replaced it myself in 2019 with a soldering iron borrowed from the piano workshop.",
			"Still holds up: every dungeon is a different fold, and the last one unfolds the whole map.",
		],
		log: [{ date: "2019-02-02", note: "New battery. Finished it again in a weekend." }],
	},
];
