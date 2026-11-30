/**
 * The workbench: small programs Noor wrote for herself, each with the itch it scratches, the
 * parts it is built from and a dated log, sorted by whether it is still in use.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ObjectRef } from "./collections";

/** Where a project stands on the bench. */
export type ProjectStatus = "in-use" | "tinkering" | "retired";

/** What each status is called on a parts tag. */
export const PROJECT_STATUSES: Record<ProjectStatus, string> = {
	"in-use": "In daily use",
	tinkering: "On the bench",
	retired: "Retired",
};

/** One project. */
export interface Project {
	slug: string;
	name: string;
	status: ProjectStatus;
	started: string;
	added: string;
	/** The itch it scratches, in one line. */
	itch: string;
	parts: readonly string[];
	description: readonly string[];
	log: readonly { date: string; note: string }[];
	/** The one thing it taught Noor. */
	lesson: string;
	related?: readonly ObjectRef[];
}

/** Every project, in-use first. */
export const PROJECTS: readonly Project[] = [
	{
		slug: "tuning-log",
		name: "Tuning Log",
		status: "in-use",
		started: "2019-03-01",
		added: "2019-06-10",
		itch: "Remember how far every piano drifted since my last visit.",
		parts: ["A phone web app", "SQLite", "A clip-on pickup", "Pitch detection by autocorrelation"],
		description: [
			"I clip a pickup to the plate, strike each unison, and the app records how many cents off it is. Next year it shows me last year's curve next to this year's, so I can see which pianos are settling and which are sliding.",
			"Two hundred and forty pianos are in it now. The quietest room is the widower's house. The worst is a school hall with the radiator under the piano.",
		],
		log: [
			{ date: "2026-09-01", note: "Added room temperature to every visit. It explains a lot." },
			{
				date: "2023-04-12",
				note: "Rewrote the pitch detection. Bass strings no longer read an octave high.",
			},
			{ date: "2019-06-10", note: "First real visit logged. A Petrof, eleven cents flat." },
		],
		lesson:
			"The data was never the hard part; making it fast enough to use with a tuning hammer in the other hand was.",
		related: [
			{
				collection: "writing",
				slug: "on-tuning-a-piano-nobody-plays",
				because: "The piano whose curve is flattest.",
			},
		],
	},
	{
		slug: "keyring",
		name: "Keyring",
		status: "in-use",
		started: "2021-06-01",
		added: "2021-08-15",
		itch: "Catalogue the cabinet so every object has a number and a story.",
		parts: ["A static site generator", "One text file per object", "Hand-drawn SVG"],
		description: [
			"The program that builds this site. Every object in the cabinet is a small text file with a catalogue number, a date and a story, and Keyring turns the drawer into pages.",
			"It started with the keys, hence the name, and grew a drawer at a time.",
		],
		log: [
			{ date: "2026-03-01", note: "Added the plotting chart for the journeys drawer." },
			{ date: "2024-01-02", note: "Search across every drawer at once." },
			{ date: "2021-08-15", note: "The keys drawer goes up, nine labels by hand." },
		],
		lesson:
			"A catalogue number is a promise. Never reuse one, even when something leaves the cabinet.",
	},
	{
		slug: "harbour-horns",
		name: "Harbour Horns",
		status: "tinkering",
		started: "2025-11-20",
		added: "2026-01-20",
		itch: "Find out which note every ship in the harbour blows.",
		parts: [
			"A cheap microphone on the balcony",
			"A small computer",
			"A pitch tracker",
			"A list of ships",
		],
		description: [
			"A microphone on my balcony listens for horns and logs the pitch, the time and how long it lasted. I match them by hand to the ships in the harbour that hour.",
			"Early result: most tugs are somewhere around A-flat, and the water taxi is a very confident F.",
		],
		log: [
			{ date: "2026-11-10", note: "Two hundred horns logged. Wind noise is the enemy." },
			{ date: "2026-01-20", note: "First horn caught: a tug, 412 Hz, two seconds." },
		],
		lesson: "Outdoor sound is mostly wind. Buy the fluffy microphone cover.",
		related: [
			{
				collection: "records",
				slug: "glass-harbour",
				because: "The record that started me wondering.",
			},
		],
	},
	{
		slug: "shelf-sort",
		name: "Shelf Sort",
		status: "retired",
		started: "2020-01-04",
		added: "2020-02-01",
		itch: "Arrange the record shelf by the colour of each spine.",
		parts: ["A phone photo of the shelf", "Colour clustering", "Stubbornness"],
		description: [
			"It photographed the shelf, found each spine and suggested an order so the colours ran like a rainbow. It worked, and the shelf looked beautiful, and I could never find anything.",
			"Retired after a week. The records are back in the order I bought them, which is the only order my memory understands.",
		],
		log: [
			{ date: "2020-02-08", note: "Retired. Put the shelf back by date of purchase." },
			{ date: "2020-02-01", note: "Rainbow achieved." },
		],
		lesson: "An order you can see and an order you can use are different orders.",
	},
];
