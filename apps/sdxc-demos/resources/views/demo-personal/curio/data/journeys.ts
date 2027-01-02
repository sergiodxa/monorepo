/**
 * The travel journals: one per trip, a page per day with the place, the weather and what
 * happened, each day pinned at its real longitude and latitude so the route map and the
 * cabinet's plotting chart can place it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ObjectRef } from "./collections";

/** One day of a journal, written in pencil and typed up on the way home. */
export interface JournalDay {
	place: string;
	lat: number;
	lng: number;
	weather: string;
	title: string;
	entry: readonly string[];
	/** What went in the envelope at the back of the notebook that day. */
	kept?: string;
}

/** One trip's journal. */
export interface Journey {
	slug: string;
	title: string;
	region: string;
	country: string;
	start: string;
	added: string;
	/** The stamp colour on the luggage tag. */
	color: string;
	intro: string;
	days: readonly JournalDay[];
	related?: readonly ObjectRef[];
}

/** Where every journey starts and ends: Noor's flat in Rotterdam. */
export const HOME = { place: "Rotterdam", lat: 51.92, lng: 4.48 } as const;

/** Every journal, most recent trip first. */
export const JOURNEYS: readonly Journey[] = [
	{
		slug: "hokkaido-in-snow",
		title: "Hokkaido in snow",
		region: "Sapporo to Furano",
		country: "Japan",
		start: "2026-02-08",
		added: "2026-03-01",
		color: "#3d6fb6",
		intro:
			"Five days in February with a rail pass, a borrowed down coat and one goal: to hear what a town sounds like under a metre of snow.",
		days: [
			{
				place: "Sapporo",
				lat: 43.06,
				lng: 141.35,
				weather: "−6°, dry snow",
				title: "Ice that rings",
				entry: [
					"The snow festival was packing up. Workers were taking the sculptures down with chainsaws, and a block of ice hitting the pavement rang, a dull C, every single time.",
					"Dinner: soup curry at a counter with six seats. The cook asked where I was from and then played me a Dutch song on his phone.",
				],
				kept: "A chopstick sleeve with the counter's name stamped in red.",
			},
			{
				place: "Otaru",
				lat: 43.19,
				lng: 141.0,
				weather: "−3°, heavy flakes",
				title: "The music box museum",
				entry: [
					"An entire building of music boxes, hundreds of them, and a craftsman tuning a comb with a tiny file. I stood behind him for twenty minutes. He knew exactly what I was.",
					"Walked the canal at dusk when they light the snow lanterns. No traffic, no voices: the quietest town I have ever been in.",
				],
				kept: "A twelve-note comb, out of tune, which he gave me with a wink.",
			},
			{
				place: "Biei",
				lat: 43.59,
				lng: 142.47,
				weather: "−11°, blue sky",
				title: "White fields, one tree",
				entry: [
					"Hired a bicycle with fat tyres, which was a mistake, and pushed it up every hill. The fields are completely white and every farm has one tree that people come to photograph.",
					"I photographed the fence instead. Then the tree. I am not made of stone.",
				],
			},
			{
				place: "Furano",
				lat: 43.34,
				lng: 142.38,
				weather: "−9°, snow at night",
				title: "Snow eats sound",
				entry: [
					"Recorded ten minutes of a street at night with the little recorder. Played it back in the hotel: a car door, a crow, and almost nothing else. The snow absorbs everything above a murmur.",
					"Hadewych's forest track was right. I sent her the recording.",
				],
				kept: "A rail ticket stub, Furano to Asahikawa.",
			},
			{
				place: "Asahikawa",
				lat: 43.77,
				lng: 142.36,
				weather: "−14°, clear",
				title: "The coldest I have been",
				entry: [
					"Minus fourteen at the station at seven in the morning. My eyelashes froze. A schoolgirl offered me a hand warmer and would not take it back.",
				],
			},
		],
		related: [
			{
				collection: "records",
				slug: "field-recordings-for-a-tuning-fork",
				because: "The forest in snow, which I went to hear for myself.",
			},
		],
	},
	{
		slug: "lisbon-by-tram",
		title: "Lisbon by tram",
		region: "Lisbon and Sintra",
		country: "Portugal",
		start: "2025-10-18",
		added: "2025-10-30",
		color: "#d4682f",
		intro:
			"A week in October with my Portuguese notebook, too many custard tarts and a rule that I would only ask for things in Portuguese, however badly.",
		days: [
			{
				place: "Alfama",
				lat: 38.711,
				lng: -9.13,
				weather: "22°, bright",
				title: "Lost on purpose",
				entry: [
					"The streets fold back on themselves. I stopped using the map after an hour and followed the sound of a guitar to a doorway where an old man was practising.",
					"First successful sentence in Portuguese: asking for a glass of water. Got a coffee. Counted it as a win.",
				],
				kept: "A sugar packet with a proverb on it I could not translate yet.",
			},
			{
				place: "Tram 28",
				lat: 38.714,
				lng: -9.142,
				weather: "20°, light rain",
				title: "The bell on the downbeat",
				entry: [
					"Rode the 28 end to end twice. The bell is a clean high G, slightly sharp. It is exactly the bell on the first track of the record I bought on the last day, which I did not know yet.",
				],
			},
			{
				place: "Sintra",
				lat: 38.8,
				lng: -9.38,
				weather: "17°, cloud in the trees",
				title: "A palace in a cloud",
				entry: [
					"The hills were inside a cloud all day. Palaces appeared out of it in pieces: a yellow tower, a tiled wall, a door. It looked like a set being built while I walked through it.",
				],
				kept: "A brass padlock key from a stall at the station. See the key drawer.",
			},
			{
				place: "Cascais",
				lat: 38.697,
				lng: -9.421,
				weather: "23°, wind",
				title: "Swimming in October",
				entry: [
					"The Atlantic was cold enough to make me shout. A fisherman mending a net told me, slowly and kindly, that I swim like a Dutch person. I understood every word.",
				],
			},
			{
				place: "Bairro Alto",
				lat: 38.713,
				lng: -9.145,
				weather: "19°, warm night",
				title: "The record shop",
				entry: [
					"Last day. A record shop the size of a wardrobe, and the owner put on an album with a tram bell as its downbeat. I bought it before the first track ended.",
				],
				kept: "The receipt, handwritten, folded into the sleeve.",
			},
		],
		related: [
			{
				collection: "records",
				slug: "saudade-for-machines",
				because: "The record from the shop on the last day.",
			},
			{
				collection: "keys",
				slug: "the-padlock-from-sintra",
				because: "Bought at the station stall.",
			},
		],
	},
	{
		slug: "faroe-in-fog",
		title: "Faroe in fog",
		region: "Streymoy, Eysturoy and Mykines",
		country: "Faroe Islands",
		start: "2024-05-22",
		added: "2024-06-12",
		color: "#3f7a5e",
		intro:
			"Six days on the islands with a hire car, a ferry timetable that the weather ignored, and the half-frame camera in my coat pocket.",
		days: [
			{
				place: "Tórshavn",
				lat: 62.01,
				lng: -6.77,
				weather: "9°, drizzle",
				title: "Turf roofs, wet sheep",
				entry: [
					"The old town is a handful of red buildings on a rock with grass growing on their roofs. A sheep was standing on one. Nobody else seemed surprised.",
				],
			},
			{
				place: "Gjógv",
				lat: 62.32,
				lng: -6.94,
				weather: "7°, thick fog",
				title: "Thirty metres of road",
				entry: [
					"Drove the mountain road in fog so dense I could see two road markers at a time. Arrived at a village in a gorge and the fog lifted for exactly four minutes.",
					"I used those four minutes for one frame. It is the best picture in the album.",
				],
				kept: "A pressed sprig of thrift from the gorge.",
			},
			{
				place: "Saksun",
				lat: 62.25,
				lng: -7.17,
				weather: "11°, sun then hail",
				title: "Walking the lagoon",
				entry: [
					"At low tide you can walk the lagoon to the sea. Sun, then hail, then sun again, all in the forty minutes it took. I learned to stop packing for one kind of weather.",
				],
			},
			{
				place: "Mykines",
				lat: 62.1,
				lng: -7.65,
				weather: "8°, swell",
				title: "The ferry that waited",
				entry: [
					"The ferry only sails if the swell allows it. We waited two hours on the quay. Then it went, and the island was all puffins and wind.",
				],
				kept: "The ferry ticket, stamped twice because they forgot the first time.",
			},
			{
				place: "Kirkjubøur",
				lat: 61.95,
				lng: -6.79,
				weather: "10°, grey",
				title: "An unfinished cathedral",
				entry: [
					"A cathedral that was never finished, open to the sky for seven hundred years. I hummed an A inside it out of habit. Without a roof, it gave nothing back.",
				],
			},
			{
				place: "Vágar",
				lat: 62.06,
				lng: -7.27,
				weather: "12°, clearing",
				title: "The waterfall into the sea",
				entry: [
					"Last afternoon: a waterfall that drops straight off the cliff into the ocean. The fog finally lifted for good as we drove to the airport, which is how islands say goodbye.",
				],
			},
		],
		related: [
			{
				collection: "photographs",
				slug: "faroe-weather",
				because: "The pictures from these six days.",
			},
		],
	},
];
