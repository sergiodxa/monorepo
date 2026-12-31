/**
 * The iron armor on a body, from every side: a breastplate and small shoulder plates, over the clothes and under the
 * hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../part";

/** A breastplate and small shoulder plates. Leather keeps the shape of the clothes. */
export const LIGHT_PLATES = sidesOf({
	down: [14, [".oo..........oo.", "ouuvouuvvvVovvVo", "ouvVoouuvvooVVVo", "....oouvvVoo...."]],
	side: [14, ["................", "................", "....ouuvvoVo....", "....oVvVVoVo...."]],
	up: [14, [".oo..........oo.", "ouuvo......ovvVo", "ouvV........VVVo", "................"]],
});
