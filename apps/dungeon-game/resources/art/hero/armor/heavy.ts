/**
 * The steel armor on a body, from every side: large plates that rise beside the chin, a ridged breastplate and
 * plates over the hips.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../part";

/** Large shoulder plates that rise beside the chin, a ridged breastplate and plates over the hips. */
export const HEAVY_PLATES = sidesOf({
	down: [
		13,
		[
			"ooo..........ooo",
			"ouuoo......oovvo",
			"ouuuvoouvoouvvVo",
			"ouvvVouuvvovvVVo",
			"....oouuvvoo....",
			"................",
			"....uuvoovvV....",
			"....uvVooVvV....",
		],
	],
	side: [
		13,
		[
			"................",
			".....oooooo.....",
			"....ouuuvvVo....",
			"....ouuvvvVo....",
			"....ouvvVVVo....",
			"................",
			"....ouuvvVo.....",
			"................",
		],
	],
	up: [
		13,
		[
			"ooo..........ooo",
			"ouuoo......oovvo",
			"ouuuvouuvvouvvVo",
			"ouvvVouuvvovvVVo",
			"....oouvvVoo....",
			"................",
			"....uuvoovvV....",
			"....uvVooVvV....",
		],
	],
});
