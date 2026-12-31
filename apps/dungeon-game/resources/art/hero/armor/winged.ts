/**
 * The orichalcum armor on a body, from every side: pointed shoulder plates and a crimson band down the front, over
 * the clothes and under the hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../part";

/** Pointed shoulder plates like wings, and a crimson band from the chest to a point over the legs. */
export const WINGED_PLATES = sidesOf({
	down: [
		13,
		[
			"oo............oo",
			"ouoo........oovo",
			"ouvuouuzzvvouvVo",
			".ouvouvzzvVovVo.",
			"....oouzzVoo....",
			"................",
			"....uuVzzuvV....",
			"....oooZZooo....",
		],
	],
	side: [
		13,
		[
			"................",
			"..oo............",
			"..ouuovvvvo.....",
			"...ouuuvvzVo....",
			"....ouvvVzVo....",
			"................",
			"....ouvVzzVo....",
			"................",
		],
	],
	up: [
		13,
		[
			"oo............oo",
			"ouoo........oovo",
			"ouvuouuvvvvouvVo",
			".ouvouuvvvVovVo.",
			"....oouvvVoo....",
			"................",
			"....uuVvvuvV....",
			"....ooovVooo....",
		],
	],
});
