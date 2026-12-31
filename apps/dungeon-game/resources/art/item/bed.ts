/**
 * The bed of the character's room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The bed, made and seen from its foot, with two pixels for each unit. */
export const BED = Bitmap.parse(
	[
		"oooooooooooooooooooooooooooooooooooooooooooo",
		"onnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnno",
		"onkkKokkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkonkkKo",
		"onkkKokkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkonkkKo",
		"onkkKokkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkonkkKo",
		"onkkKoKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKonkkKo",
		"onkkKoKKxxxxxxxxxxxxxxxxxxxxxxxxxxxxKKonkkKo",
		"onkkKoKxwwwwwwwwwwwwwwwwwwwwwwwwwwwwxKonkkKo",
		"onkkWWxwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwxWWkkKo",
		"onkowwxwwwwwwwwwwwwwvvvvvwwwwwwwwwwvvxWWokKo",
		"onkowwxwwwwwwwwwwwvvvwwwvvwwwwwwwwwvvxWWokKo",
		"onkowwxwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvxWWokKo",
		"onkowwxwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvxWWokKo",
		"onkowwxwvvvvvvvvvvvvvvvvvvvvvvvvvvvvvxWWokKo",
		"onkowwwxvWWWWWWWWWWWWWWWWWWWWWWWWWWvxwWWokKo",
		"onkowwwwxxxxxxxxxxxxxxxxxxxxxxxxxxxxwwWWokKo",
		"onkoxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxokKo",
		"onkowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvvokKo",
		"onkowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvvokKo",
		"onkowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvvokKo",
		"onkoWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWokKo",
		"onkoLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLokKo",
		"onkollllllllllllllllllllllllllllllllllllokKo",
		"onkoqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqokKo",
		"onkolgrrrrrrrrrrgrrrrrrrrrrgrrrrrrrrrrqqokKo",
		"onkolrqrrrrrrrrqrqrrrrrrrrqrqrrrrrrrrqqqokKo",
		"onkolrrqrrrrrrqrrrqrrrrrrqrrrqrrrrrrqrqqokKo",
		"onkolrrrqrrrrqrrrrrqrrrrqrrrrrqrrrrqrrqqokKo",
		"onkolrrrrqrrqrrrrrrrqrrqrrrrrrrqrrqrrrqqokKo",
		"onkolrrrrrqqrrrrrrrrrqqrrrrrrrrrqqrrrrqqokKo",
		"onkolrrrrrqqrrrrrrrrrqqrrrrrrrrrqqrrrrqqokKo",
		"onkolrrrrqrrqrrrrrrrqrrqrrrrrrrqrrqrrrqqokKo",
		"onkolrrrqrrrrqrrrrrqrrrrqrrrrrqrrrrqrrqqokKo",
		"onkolrrqrrrrrrqrrrqrrrrrrqrrrqrrrrrrqrqqokKo",
		"onkolrqrrrrrrrrqrqrrrrrrrrqrqrrrrrrrrqqqokKo",
		"onkolgrrrrrrrrrrgrrrrrrrrrrgrrrrrrrrrrqqokKo",
		"onkolrqrrrrrrrrqrqrrrrrrrrqrqrrrrrrrrqqqokKo",
		"onkolrrqrrrrrrqrrrqrrrrrrqrrrqrrrrrrqrqqokKo",
		"onkolrrrqrrrrqrrrrrqrrrrqrrrrrqrrrrqrrqqokKo",
		"onkolrrrrqrrqrrrrrrrqrrqrrrrrrrqrrqrrrqqokKo",
		"onkolrrrrrqqrrrrrrrrrqqrrrrrrrrrqqrrrrqqokKo",
		"onkoggggggggggggggggggggggggggggggggggggokKo",
		"onkoqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqokKo",
		"onkoRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRokKo",
		"ooooRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRoooo",
		"onnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnno",
		"okkkkkkkkkkkkkkkkkkkkkkkKKKKKKKKKKkkkkkkkkko",
		"okkkkKKKKKKKKkkkkkkkkkkkkkkkkkkkkkkkkkkkkkko",
		"oKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKo",
		"oooooooooooooooooooooooooooooooooooooooooooo",
	],
	{
		palettes: {
			default: {
				o: "#28182a",
				n: "#d89858",
				k: "#b07840",
				K: "#784828",
				w: "#fbf8f0",
				v: "#dcdfea",
				W: "#b8bfd4",
				x: "#8f96b4",
				L: "#f8b8a0",
				l: "#d85c4c",
				r: "#b83c3c",
				q: "#942e38",
				R: "#702433",
				g: "#eebf58",
			},
		},
	},
);
