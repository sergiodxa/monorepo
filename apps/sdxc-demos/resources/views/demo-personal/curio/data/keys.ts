/**
 * The orphan keys: the cabinet's physical collection, each key catalogued like a specimen
 * with its material, length, where it was found and the lock it might once have opened. The
 * shape fields drive the drawing, so each key is drawn the same way every time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ObjectRef } from "./collections";

/** The metals the keys are made of, which the drawer filters by. */
export type Material = "brass" | "iron" | "steel" | "nickel" | "aluminium";

/** What each material is called on its filter and the colour it is drawn in. */
export const MATERIALS: Record<Material, { label: string; tone: string; shade: string }> = {
	brass: { label: "Brass", tone: "#c99a3c", shade: "#7d5a1c" },
	iron: { label: "Iron", tone: "#5d5650", shade: "#2c2824" },
	steel: { label: "Steel", tone: "#a7b0b6", shade: "#5b656c" },
	nickel: { label: "Nickel", tone: "#c9c6bd", shade: "#77736a" },
	aluminium: { label: "Aluminium", tone: "#7aa3c9", shade: "#3c6489" },
};

/** The shapes a key's bow, the part you hold, is drawn in. */
export type Bow = "ring" | "trefoil" | "oval" | "square" | "heart";

/** One key in the drawer. */
export interface OrphanKey {
	slug: string;
	name: string;
	material: Material;
	bow: Bow;
	/** Length in millimetres, measured bow to tip. */
	length: number;
	/** The cuts along the bit, each a depth from 0 to 1. */
	bits: readonly number[];
	/** Hollow-barrel keys are drawn with a pipe instead of a flat blade. */
	barrel?: boolean;
	found: string;
	era: string;
	added: string;
	/** What Noor thinks it opened, which is a guess and labelled so. */
	opened: string;
	story: readonly string[];
	/** The paper tag tied to it, if one came with it. */
	tag?: string;
	related?: readonly ObjectRef[];
}

/** Every key, in the order they lie in the drawer. */
export const KEYS: readonly OrphanKey[] = [
	{
		slug: "the-fallboard-key",
		name: "The fallboard key",
		material: "brass",
		bow: "trefoil",
		length: 48,
		bits: [0.6, 0.2],
		barrel: true,
		found: "Inside an upright piano, Delfshaven",
		era: "c. 1905",
		added: "2014-04-02",
		opened: "The lid over the keys of a German upright piano.",
		story: [
			"The first key in the drawer and the reason there is a drawer. I found it wedged behind the action of an upright I was tuning, its lock long since replaced. The owner said keep it.",
			"Piano fallboards used to lock so children could not play when they were supposed to be in bed. I like to think this one failed often.",
		],
		tag: "No. 1",
		related: [
			{
				collection: "writing",
				slug: "why-i-keep-keys",
				because: "The essay that starts with this key.",
			},
		],
	},
	{
		slug: "the-ferry-locker-key",
		name: "The ferry locker key",
		material: "aluminium",
		bow: "square",
		length: 52,
		bits: [0.3, 0.7, 0.4, 0.8, 0.2],
		found: "On the deck of the Maashaven water taxi",
		era: "1990s",
		added: "2025-12-04",
		opened: "Locker 31, somewhere. The number is stamped on the bow.",
		story: [
			"Picked up from the wet deck one morning on the way to work. The blue plastic cap says 31. I asked at the ferry office and nobody had lost a locker key in living memory.",
		],
		tag: "31",
		related: [
			{
				collection: "photographs",
				slug: "harbour-mornings",
				because: "The same crossing, the same winter.",
			},
		],
	},
	{
		slug: "grandmothers-bureau-key",
		name: "Grandmother's bureau key",
		material: "brass",
		bow: "heart",
		length: 41,
		bits: [0.5],
		barrel: true,
		found: "Her sewing tin, after the funeral",
		era: "c. 1930",
		added: "2016-09-18",
		opened: "A writing bureau that was sold in 1989, before I was born.",
		story: [
			"My grandmother kept the key for fifty years after the bureau went. When I asked my mother why, she said, 'She was not finished with it.'",
			"It is the only key in the drawer I would not lend to an exhibition.",
		],
	},
	{
		slug: "the-spare-from-the-flea-market",
		name: "The spare from the flea market",
		material: "steel",
		bow: "oval",
		length: 56,
		bits: [0.4, 0.9, 0.2, 0.6, 0.7, 0.3],
		found: "A biscuit tin of keys, Utrecht flea market",
		era: "1970s",
		added: "2020-05-03",
		opened: "A front door, by the cut. Whose, nobody will ever know.",
		story: [
			"A tin of perhaps three hundred keys for five euros. I took one, which the stallholder found hilarious. I picked it because it was the only one with a name scratched on it: 'reserve'.",
		],
		tag: "reserve",
		related: [
			{
				collection: "records",
				slug: "kettle-logic",
				because: "Found the same morning as the record.",
			},
		],
	},
	{
		slug: "the-padlock-from-sintra",
		name: "The padlock from Sintra",
		material: "brass",
		bow: "ring",
		length: 38,
		bits: [0.7, 0.3, 0.6],
		found: "A stall at Sintra station",
		era: "1950s",
		added: "2025-10-24",
		opened: "A small padlock, probably a trunk or a garden gate.",
		story: [
			"The stall sold old hardware by weight. I asked for 'uma chave' and the woman laughed and asked which of the hundred I meant. I pointed. Twenty cents.",
		],
		related: [
			{ collection: "journeys", slug: "lisbon-by-tram", because: "Bought on the Sintra day." },
		],
	},
	{
		slug: "the-church-tower-copy",
		name: "The church tower copy",
		material: "iron",
		bow: "ring",
		length: 118,
		bits: [0.8, 0.5, 0.9],
		barrel: true,
		found: "Given by a retired bell-ringer, Gouda",
		era: "19th century, copied 1962",
		added: "2021-01-30",
		opened: "The door to a bell tower's ringing chamber, now on a new lock.",
		story: [
			"The longest key I own. A retired bell-ringer heard I tuned pianos and asked if I would look at the chime in his kitchen clock. I did. He paid me with this.",
			"It is a copy, cut in 1962 so he did not have to borrow the sexton's. He used it for forty years.",
		],
		tag: "toren",
		related: [{ collection: "games", slug: "bell-foundry", because: "The winter of bells." }],
	},
	{
		slug: "hotel-room-214",
		name: "Hotel room 214",
		material: "nickel",
		bow: "oval",
		length: 64,
		bits: [0.5, 0.2, 0.8, 0.4],
		found: "Posted to me in an envelope with no letter",
		era: "1960s",
		added: "2023-06-15",
		opened: "Room 214 of a hotel whose name is worn off the fob.",
		story: [
			"It arrived in the post with my address typed and no return address. I have three suspects and none of them will confess.",
		],
		tag: "214",
	},
	{
		slug: "the-diary-key",
		name: "The diary key",
		material: "steel",
		bow: "ring",
		length: 22,
		bits: [0.6],
		found: "My own, from age eleven",
		era: "1999",
		added: "2014-05-01",
		opened: "A pink diary with a lock you could open with a hairpin.",
		story: [
			"The smallest key in the drawer. The diary is long gone. Its lock was never the point: the point was that the key was mine.",
		],
	},
	{
		slug: "the-bicycle-key-blue",
		name: "The bicycle key, blue",
		material: "aluminium",
		bow: "square",
		length: 44,
		bits: [0.3, 0.6, 0.3, 0.6],
		found: "Still in the lock of a stolen bicycle's frame",
		era: "2010s",
		added: "2022-11-02",
		opened: "The wheel lock of my old bicycle, which left without it.",
		story: [
			"My bicycle was stolen, which happens in this country about as often as rain. Its wheel lock was cut, and the thief left the key standing in the frame lock, which I found ten metres away. I kept the key. Someone else has the bike.",
		],
		related: [
			{
				collection: "writing",
				slug: "letter-to-the-next-owner-of-my-bike",
				because: "The letter I wrote afterwards.",
			},
		],
	},
];
