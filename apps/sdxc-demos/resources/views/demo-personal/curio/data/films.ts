/**
 * The film recommendations: films Noor presses on friends, each with when to watch it and a
 * list of timecoded notes, the moments she wants a viewer to catch. Filtered by mood.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ObjectRef } from "./collections";

/** The moods the film drawer sorts by. */
export type Mood = "slow" | "warm" | "strange" | "tense" | "joyful";

/** What each mood is called on its filter. */
export const MOODS: Record<Mood, string> = {
	slow: "Slow",
	warm: "Warm",
	strange: "Strange",
	tense: "Tense",
	joyful: "Joyful",
};

/** The poster layouts the art module can print. */
export type PosterStyle = "horizon" | "window" | "spiral" | "split" | "stars" | "column";

/** One recommended film. */
export interface Film {
	slug: string;
	title: string;
	year: number;
	director: string;
	country: string;
	minutes: number;
	mood: Mood;
	added: string;
	poster: PosterStyle;
	/** Poster ground, ink and accent. */
	colors: readonly [string, string, string];
	/** When to watch it, the line on the ticket. */
	watchWhen: string;
	why: readonly string[];
	moments: readonly { at: string; note: string }[];
	related?: readonly ObjectRef[];
}

/** Every film, in the order Noor would recommend them. */
export const FILMS: readonly Film[] = [
	{
		slug: "the-quiet-ferry",
		title: "The Quiet Ferry",
		year: 1987,
		director: "Ilse Vandermeer",
		country: "Belgium",
		minutes: 104,
		mood: "slow",
		added: "2021-11-07",
		poster: "horizon",
		colors: ["#d5dde0", "#1d2b33", "#d65a3a"],
		watchWhen: "A rainy Sunday, phone in another room.",
		why: [
			"A ferry pilot works her last week before the bridge opens and the crossing closes. Nothing happens and everything does: she learns the names of the regulars, then has to say goodbye to them.",
			"The sound designer recorded a real ferry for a year. The engine note drops a semitone in the last scene, and I am convinced it is on purpose.",
		],
		moments: [
			{ at: "0:04:10", note: "The first crossing, in one shot. Count the gulls." },
			{ at: "0:41:30", note: "She tunes the radio between two stations and leaves it there." },
			{ at: "1:38:05", note: "The engine note drops. Listen with headphones." },
		],
		related: [
			{ collection: "records", slug: "glass-harbour", because: "Put this on after the credits." },
		],
	},
	{
		slug: "eleven-kitchens",
		title: "Eleven Kitchens",
		year: 2014,
		director: "Tomasz Weyland",
		country: "Poland",
		minutes: 96,
		mood: "warm",
		added: "2022-01-22",
		poster: "window",
		colors: ["#f3e3c4", "#3a2418", "#e0923a"],
		watchWhen: "With someone you would cook for.",
		why: [
			"One block of flats, eleven kitchens, one evening. The camera only ever stays in a kitchen and follows the smells through the walls.",
			"It made me ring my sister, which is the highest praise I have.",
		],
		moments: [
			{ at: "0:12:00", note: "The pierogi argument. Everyone is right." },
			{ at: "1:02:45", note: "The power cut, and eleven candles in eleven windows." },
		],
	},
	{
		slug: "the-cartographers-daughter",
		title: "The Cartographer's Daughter",
		year: 1974,
		director: "Arvo Linnamaa",
		country: "Finland",
		minutes: 118,
		mood: "strange",
		added: "2023-02-11",
		poster: "spiral",
		colors: ["#e7e0cf", "#20302b", "#4c8c7a"],
		watchWhen: "Late, when you are willing to not understand it.",
		why: [
			"A girl finishes her father's map of an island that changes shape every time it is surveyed. It is a fairy tale with theodolites.",
			"I have watched it six times and changed my mind about the ending five of them.",
		],
		moments: [
			{ at: "0:27:15", note: "The coastline redraws itself on the paper while she sleeps." },
			{ at: "1:51:40", note: "The last map. Pause it and look at the legend." },
		],
		related: [
			{
				collection: "games",
				slug: "cartographers-tea",
				because: "The board game that feels like it was made by her.",
			},
		],
	},
	{
		slug: "signal-lost-at-kilometre-40",
		title: "Signal Lost at Kilometre 40",
		year: 2002,
		director: "Dara Osei-Lindqvist",
		country: "Sweden",
		minutes: 91,
		mood: "tense",
		added: "2024-10-31",
		poster: "split",
		colors: ["#151a1f", "#e8ece9", "#e04a3a"],
		watchWhen: "Halloween, with the lights on.",
		why: [
			"A night-shift radio engineer hears a voice on a frequency nobody uses, from a transmitter that was dismantled in 1971. It is ninety-one minutes of a man listening, and it is terrifying.",
			"There is no monster. The fear is all in the hiss.",
		],
		moments: [
			{ at: "0:33:20", note: "The first time the voice says his name." },
			{ at: "1:14:00", note: "The tape runs out. Watch his hands." },
		],
		related: [
			{
				collection: "games",
				slug: "undertow-radio",
				because: "The game I shelved for the same reason I loved this.",
			},
		],
	},
	{
		slug: "paper-moons",
		title: "Paper Moons",
		year: 1961,
		director: "Celestine Aubrac",
		country: "France",
		minutes: 88,
		mood: "joyful",
		added: "2020-07-14",
		poster: "stars",
		colors: ["#1d2240", "#f7ecd0", "#f2c14a"],
		watchWhen: "Whenever anyone in the room needs cheering up.",
		why: [
			"A troupe of puppeteers stages an opera in a town that has banned singing. The songs are terrible on purpose and the dancing is wonderful.",
			"The piano in the rehearsal scene is badly out of tune and the actor plays around the broken notes. I recognise a professional.",
		],
		moments: [
			{ at: "0:19:30", note: "The rehearsal piano. Listen to her avoid the D." },
			{ at: "1:20:10", note: "The whole town sings. Try not to." },
		],
	},
	{
		slug: "the-long-hum",
		title: "The Long Hum",
		year: 2019,
		director: "Mirela Costache",
		country: "Romania",
		minutes: 79,
		mood: "slow",
		added: "2025-03-08",
		poster: "column",
		colors: ["#e9e3d7", "#2a2622", "#8a6a3b"],
		watchWhen: "Before you buy a piano, or after you sell one.",
		why: [
			"A documentary about the last month of a piano factory. Mostly hands: felting hammers, bending rims, a tuner at the end of the line who has tuned forty thousand pianos.",
			"Professionally, I have notes. Personally, I cried at the last piano.",
		],
		moments: [
			{ at: "0:08:40", note: "The rim bending. Twenty people, one breath." },
			{ at: "1:12:55", note: "The tuner's last unison. Hers is cleaner than mine." },
		],
		related: [
			{
				collection: "writing",
				slug: "on-tuning-a-piano-nobody-plays",
				because: "What I wrote the week I first saw it.",
			},
		],
	},
];
