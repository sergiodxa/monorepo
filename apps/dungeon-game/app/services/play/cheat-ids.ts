/**
 * The ids of the dialogs of the cheats, which their menus, what they keep and the question before the
 * first one all name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The menu of the cheats. */
export const CHEATS_ID = "cheats-menu";

/** The question before the first cheat of a playthrough. */
export const MARK_ID = "cheats-mark";

/** The bookcase with every spell. */
export const CHEAT_SHELF_ID = "cheats-shelf";

/** The list of the equipment to make. */
export const CHEAT_FORGE_ID = "cheats-forge";

/** The windows that open over the others, one for each cheat that needs to know more. */
export const CHEAT_WINDOWS = {
	floor: "cheats-floor",
	growth: "cheats-growth",
	purse: "cheats-purse",
	god: "cheats-god",
	spell: "cheats-spell",
	piece: "cheats-piece",
} as const;
