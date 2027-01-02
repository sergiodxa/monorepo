/**
 * The record shelf: every album Noor keeps spine out, with its sleeve's design, its sides and
 * the tracks she has something to say about. Durations are in seconds, as a sleeve prints them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ObjectRef } from "./collections";

/** The sleeve layouts the art module can print. */
export type SleeveStyle = "rings" | "stripes" | "grid" | "sun" | "wave" | "dots";

/** One track on a side, with Noor's note where she wrote one. */
export interface Track {
	title: string;
	seconds: number;
	note?: string;
}

/** One record on the shelf. */
export interface Disc {
	slug: string;
	title: string;
	artist: string;
	year: number;
	genre: string;
	format: "LP" | '7"' | "Cassette";
	label: string;
	added: string;
	/** Paper, ink and accent colours for the sleeve and the spine. */
	colors: readonly [string, string, string];
	sleeve: SleeveStyle;
	seed: number;
	/** How the record came to the shelf. */
	provenance: string;
	liner: readonly string[];
	sides: readonly { name: string; tracks: readonly Track[] }[];
	related?: readonly ObjectRef[];
}

/** Every record, in the order they stand on the shelf. */
export const RECORDS: readonly Disc[] = [
	{
		slug: "low-ceilings",
		title: "Low Ceilings",
		artist: "Marisol Okwu Trio",
		year: 1979,
		genre: "Jazz",
		format: "LP",
		label: "Kelderwerk",
		added: "2021-02-14",
		colors: ["#efe6d2", "#1f1c18", "#c8452d"],
		sleeve: "rings",
		seed: 11,
		provenance: "Bought from a piano teacher who was moving to a flat with no room for vinyl.",
		liner: [
			"Recorded in a cellar club with a ceiling so low the bassist played sitting down. You can hear the room: the piano is a little flat in the upper register, and nobody fixed it, and I love that nobody fixed it.",
			"This is the record I put on when a tuning has gone badly, to remind myself that music survives a piano that is not perfect.",
		],
		sides: [
			{
				name: "A",
				tracks: [
					{
						title: "Stairwell",
						seconds: 412,
						note: "The brushes start before the piano. Someone coughs at 0:09, and it stays in.",
					},
					{ title: "Low Ceilings", seconds: 538 },
					{
						title: "A Lamp for Ada",
						seconds: 296,
						note: "The flat A5 is clearest here, in the left-hand chords around 2:40.",
					},
				],
			},
			{
				name: "B",
				tracks: [
					{ title: "Coat Check", seconds: 365 },
					{
						title: "Okwu's Blues",
						seconds: 611,
						note: "Ten minutes and it feels like four. The bass solo is the best thing on the shelf.",
					},
					{ title: "Last Set, Lights Up", seconds: 244 },
				],
			},
		],
		related: [
			{
				collection: "writing",
				slug: "on-tuning-a-piano-nobody-plays",
				because: "The essay where I admit to liking the flat A.",
			},
		],
	},
	{
		slug: "glass-harbour",
		title: "Glass Harbour",
		artist: "Tidewater Choir",
		year: 2019,
		genre: "Ambient",
		format: "LP",
		label: "Low Water Editions",
		added: "2022-08-30",
		colors: ["#d8e6ea", "#1b3442", "#5aa6b8"],
		sleeve: "wave",
		seed: 23,
		provenance: "A birthday present from my sister, who said it sounded like my walks to work.",
		liner: [
			"Eleven singers, one long room by the water, no instruments. The choir hums a single chord and then lets the ships' horns outside decide where it goes next.",
			"I tested it once: the horn in the second track is a B-flat, and the choir moves to meet it within four seconds.",
		],
		sides: [
			{
				name: "A",
				tracks: [
					{
						title: "Slack Water",
						seconds: 820,
						note: "Put it on and do the dishes. It takes the whole sink.",
					},
					{
						title: "Horn in B-flat",
						seconds: 704,
						note: "The horn arrives at 3:12. Listen to the altos give way.",
					},
				],
			},
			{
				name: "B",
				tracks: [
					{ title: "Pilot Boat", seconds: 655 },
					{ title: "The Long Mooring", seconds: 912 },
				],
			},
		],
		related: [
			{
				collection: "photographs",
				slug: "harbour-mornings",
				because: "The pictures I took on the walks she meant.",
			},
			{
				collection: "workbench",
				slug: "harbour-horns",
				because: "Where I started measuring horns properly.",
			},
		],
	},
	{
		slug: "kettle-logic",
		title: "Kettle Logic",
		artist: "The Brass Hinges",
		year: 1983,
		genre: "Post-punk",
		format: "LP",
		label: "Scaffold Records",
		added: "2020-05-03",
		colors: ["#f4d23c", "#151515", "#e2422b"],
		sleeve: "grid",
		seed: 37,
		provenance:
			"Found in a crate of nothing else at a flea market in Utrecht, one euro, no sleeve. The sleeve came three years later.",
		liner: [
			"A four-piece from a port town who made one album and then, by every account, opened a hardware shop together. Every song is about a household object having a bad day.",
			"Angular, funny and much tighter than it pretends. The drummer counts in on every track, and I count along.",
		],
		sides: [
			{
				name: "A",
				tracks: [
					{
						title: "Kettle Logic",
						seconds: 182,
						note: "Two chords and a whistle. The whistle is an actual kettle.",
					},
					{ title: "Hinge", seconds: 205 },
					{ title: "Dial Tone", seconds: 167 },
					{
						title: "Fuse Box Romance",
						seconds: 231,
						note: "The only love song, sung to a fuse box. It works.",
					},
				],
			},
			{
				name: "B",
				tracks: [
					{
						title: "Spare Key",
						seconds: 198,
						note: "Yes, this is partly why I collect keys. Partly.",
					},
					{ title: "Washer", seconds: 176 },
					{ title: "Closing Time at the Hardware Shop", seconds: 289 },
				],
			},
		],
		related: [
			{
				collection: "keys",
				slug: "the-spare-from-the-flea-market",
				because: "Found at the same market, the same morning.",
			},
		],
	},
	{
		slug: "saudade-for-machines",
		title: "Saudade for Machines",
		artist: "Leonor Prata",
		year: 2022,
		genre: "Electronic",
		format: "LP",
		label: "Rua Escura",
		added: "2025-10-28",
		colors: ["#22324a", "#f3e9d9", "#e88a3c"],
		sleeve: "sun",
		seed: 41,
		provenance:
			"Bought at a record shop in Lisbon's Alfama on the last day of the trip, carried home on my lap.",
		liner: [
			"Fado's longing, sung over drum machines and a tram recorded outside the studio window. Prata sings in Portuguese; I understood about one word in twenty when I bought it and about one in six now.",
			"It is also my Portuguese homework. I transcribe a verse a week.",
		],
		sides: [
			{
				name: "A",
				tracks: [
					{
						title: "Elétrico 28",
						seconds: 274,
						note: "The tram bell is the downbeat. I heard the real one the next morning and laughed out loud.",
					},
					{ title: "Saudade para Máquinas", seconds: 315 },
					{ title: "Azulejo", seconds: 248 },
				],
			},
			{
				name: "B",
				tracks: [
					{
						title: "Miradouro",
						seconds: 302,
						note: "My transcription project. Verse two took me a month.",
					},
					{ title: "Fim de Linha", seconds: 356 },
				],
			},
		],
		related: [
			{
				collection: "journeys",
				slug: "lisbon-by-tram",
				because: "Bought on the last day of this trip.",
			},
			{ collection: "learning", slug: "portuguese", because: "My weekly transcription homework." },
		],
	},
	{
		slug: "orchard-radio",
		title: "Orchard Radio",
		artist: "Pim & the Pylons",
		year: 2008,
		genre: "Indie pop",
		format: '7"',
		label: "Appelflap",
		added: "2019-04-12",
		colors: ["#f6d7d1", "#3b2430", "#5b9e5a"],
		sleeve: "dots",
		seed: 53,
		provenance: "The first record I ever bought with my own money, at a gig in a school gym.",
		liner: [
			"Two songs, six minutes, and a whole summer. The band played one more gig and then the singer moved to Groningen to study dentistry.",
		],
		sides: [
			{
				name: "A",
				tracks: [
					{
						title: "Orchard Radio",
						seconds: 198,
						note: "The key change at 2:01 is the best thing that happened to me at fifteen.",
					},
				],
			},
			{
				name: "B",
				tracks: [{ title: "Bicycle Bell", seconds: 176 }],
			},
		],
		related: [
			{
				collection: "writing",
				slug: "letter-to-the-next-owner-of-my-bike",
				because: "The B-side is about the same kind of bike.",
			},
		],
	},
	{
		slug: "field-recordings-for-a-tuning-fork",
		title: "Field Recordings for a Tuning Fork",
		artist: "Hadewych Lint",
		year: 2016,
		genre: "Field recordings",
		format: "Cassette",
		label: "Self-released",
		added: "2023-01-19",
		colors: ["#e9eee6", "#2b3a2f", "#b88a2a"],
		sleeve: "stripes",
		seed: 67,
		provenance:
			"Hadewych tunes harpsichords. We met at a trade fair and swapped a tape for a tuning hammer.",
		liner: [
			"One tuning fork, struck at A440 in twelve places: a stairwell, a cathedral, a car park, a bathtub, a forest in snow. Each place answers the fork differently.",
			"It is the most useful record I own. I play the stairwell track to apprentices and ask them what the walls are doing.",
		],
		sides: [
			{
				name: "A",
				tracks: [
					{
						title: "Stairwell, Fourth Floor",
						seconds: 140,
						note: "The ring lasts nineteen seconds. Count it.",
					},
					{ title: "Cathedral Nave", seconds: 235 },
					{
						title: "Underground Car Park",
						seconds: 162,
						note: "The fork beats against the ventilation hum. Listen for the wobble.",
					},
				],
			},
			{
				name: "B",
				tracks: [
					{ title: "Bathtub, Full", seconds: 118 },
					{
						title: "Forest in Snow",
						seconds: 207,
						note: "Almost nothing comes back. Snow eats sound.",
					},
					{ title: "Empty Concert Hall", seconds: 251 },
				],
			},
		],
		related: [
			{
				collection: "workbench",
				slug: "tuning-log",
				because: "The program I use to log what a room does to a piano.",
			},
		],
	},
	{
		slug: "ten-thousand-lanterns",
		title: "Ten Thousand Lanterns",
		artist: "Ensemble Nachtzug",
		year: 2011,
		genre: "Minimalism",
		format: "LP",
		label: "Spoor",
		added: "2024-03-02",
		colors: ["#1c1a2b", "#f0e7c8", "#d9b44a"],
		sleeve: "dots",
		seed: 79,
		provenance: "Ordered after hearing it in the waiting room of the overnight train to Vienna.",
		liner: [
			"Two marimbas, a celesta and a string quartet, each repeating a pattern of a slightly different length, so the music drifts slowly out of step and back in. The full cycle takes forty-one minutes.",
			"I play it on the overnight train now, which is either very fitting or very obvious.",
		],
		sides: [
			{
				name: "A",
				tracks: [
					{
						title: "Lanterns I–V",
						seconds: 1244,
						note: "The marimbas come back into step at 17:30. Wait for it.",
					},
				],
			},
			{
				name: "B",
				tracks: [{ title: "Lanterns VI–X", seconds: 1218 }],
			},
		],
	},
];
