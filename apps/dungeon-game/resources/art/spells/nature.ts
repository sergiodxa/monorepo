/**
 * What nature shows: grass and leaves that turn around an animal as it comes, the leaves it goes away in,
 * and what its blows leave on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { coming } from "./nature/coming";
import { GIFT } from "./nature/gift";
import { leaving } from "./nature/leaving";
import { slam } from "./nature/slam";

/** The spell of the wolf. */
const WOLF = { rise: coming(20), falls: leaving(18) } as const;

/** The spell of the hawk. */
const HAWK = { rise: coming(17), falls: leaving(15) } as const;

/** The spell of the bear. */
const BEAR = { rise: coming(26), falls: leaving(26), slam: slam(38) } as const;

/** The spell of the white stag, whose light on the others lasts for as long as it is near them. */
const STAG = { rise: coming(26), falls: leaving(26), gift: GIFT } as const;

/** What every spell of nature shows. */
export const NATURE_ANIMATIONS = {
	wolf: WOLF,
	hawk: HAWK,
	bear: BEAR,
	"white-stag": STAG,
} as const;
