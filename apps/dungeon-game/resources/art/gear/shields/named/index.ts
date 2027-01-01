/**
 * The shields with a name that have a drawing of their own, by their id. A line here shows one in a hand, in the menus,
 * on the floor and in the wiki; a shield without a line keeps the drawing of its material.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { UniqueId } from "~/app/services/game/types";

import { AEOLUS_SHIELD, AEOLUS_SHIELD_ICON } from "./aeolus";
import { ANCILE_SHIELD, ANCILE_SHIELD_ICON } from "./ancile";
import { ATLAS_SHIELD, ATLAS_SHIELD_ICON } from "./atlas";
import { AUGUSTUS_SHIELD, AUGUSTUS_SHIELD_ICON } from "./augustus";
import { BRONTES_SHIELD, BRONTES_SHIELD_ICON } from "./brontes";
import { BRYNHILD_SHIELD, BRYNHILD_SHIELD_ICON } from "./brynhild";
import { CHARGE_SHIELD, CHARGE_SHIELD_ICON } from "./charge";
import { CHIRON_SHIELD, CHIRON_SHIELD_ICON } from "./chiron";
import { DUBAN_SHIELD, DUBAN_SHIELD_ICON } from "./duban";
import { HEBE_SHIELD, HEBE_SHIELD_ICON } from "./hebe";
import { HIPPOLYTA_SHIELD, HIPPOLYTA_SHIELD_ICON } from "./hippolyta";
import { HYDRA_SHIELD, HYDRA_SHIELD_ICON } from "./hydra";
import { LAKE_SHIELD, LAKE_SHIELD_ICON } from "./lake";
import { LEONIDAS_SHIELD, LEONIDAS_SHIELD_ICON } from "./leonidas";
import { MIRROR_SHIELD, MIRROR_SHIELD_ICON } from "./mirror";
import { NEREUS_SHIELD, NEREUS_SHIELD_ICON } from "./nereus";
import { OCHAIN_SHIELD, OCHAIN_SHIELD_ICON } from "./ochain";
import { PANACEA_SHIELD, PANACEA_SHIELD_ICON } from "./panacea";
import { PROPHECY_SHIELD, PROPHECY_SHIELD_ICON } from "./prophecy";
import { SALAMANDER_SHIELD, SALAMANDER_SHIELD_ICON } from "./salamander";
import { SNOWFLAKE_SHIELD, SNOWFLAKE_SHIELD_ICON } from "./snowflake";
import { STYMPHALUS_SHIELD, STYMPHALUS_SHIELD_ICON } from "./stymphalus";
import { TROY_SHIELD, TROY_SHIELD_ICON } from "./troy";
import { WORLD_SHIELD, WORLD_SHIELD_ICON } from "./world";

/** The two drawings of a shield: as a hand holds it, from the front, and as an icon. */
interface ShieldDrawings {
	held: Bitmap<any, any>;
	icon: Bitmap<any, any>;
}

/** Both drawings of each shield. */
export const NAMED_SHIELDS = {
	ancile: { held: ANCILE_SHIELD, icon: ANCILE_SHIELD_ICON },
	mirror: { held: MIRROR_SHIELD, icon: MIRROR_SHIELD_ICON },
	world: { held: WORLD_SHIELD, icon: WORLD_SHIELD_ICON },
	prophecy: { held: PROPHECY_SHIELD, icon: PROPHECY_SHIELD_ICON },
	charge: { held: CHARGE_SHIELD, icon: CHARGE_SHIELD_ICON },
	chiron: { held: CHIRON_SHIELD, icon: CHIRON_SHIELD_ICON },
	augustus: { held: AUGUSTUS_SHIELD, icon: AUGUSTUS_SHIELD_ICON },
	lake: { held: LAKE_SHIELD, icon: LAKE_SHIELD_ICON },
	panacea: { held: PANACEA_SHIELD, icon: PANACEA_SHIELD_ICON },
	hebe: { held: HEBE_SHIELD, icon: HEBE_SHIELD_ICON },
	ochain: { held: OCHAIN_SHIELD, icon: OCHAIN_SHIELD_ICON },
	brynhild: { held: BRYNHILD_SHIELD, icon: BRYNHILD_SHIELD_ICON },
	leonidas: { held: LEONIDAS_SHIELD, icon: LEONIDAS_SHIELD_ICON },
	atlas: { held: ATLAS_SHIELD, icon: ATLAS_SHIELD_ICON },
	stymphalus: { held: STYMPHALUS_SHIELD, icon: STYMPHALUS_SHIELD_ICON },
	hippolyta: { held: HIPPOLYTA_SHIELD, icon: HIPPOLYTA_SHIELD_ICON },
	hydra: { held: HYDRA_SHIELD, icon: HYDRA_SHIELD_ICON },
	salamander: { held: SALAMANDER_SHIELD, icon: SALAMANDER_SHIELD_ICON },
	snowflake: { held: SNOWFLAKE_SHIELD, icon: SNOWFLAKE_SHIELD_ICON },
	brontes: { held: BRONTES_SHIELD, icon: BRONTES_SHIELD_ICON },
	nereus: { held: NEREUS_SHIELD, icon: NEREUS_SHIELD_ICON },
	aeolus: { held: AEOLUS_SHIELD, icon: AEOLUS_SHIELD_ICON },
	troy: { held: TROY_SHIELD, icon: TROY_SHIELD_ICON },
	duban: { held: DUBAN_SHIELD, icon: DUBAN_SHIELD_ICON },
} as const satisfies Partial<Record<UniqueId, ShieldDrawings>>;

/** One of the two drawings of every shield, by the same ids. */
export function shieldDrawings(
	which: keyof ShieldDrawings,
): Record<keyof typeof NAMED_SHIELDS, Bitmap<any, any>> {
	let drawings = Object.entries<ShieldDrawings>(NAMED_SHIELDS).map(([id, shield]) => [
		id,
		shield[which],
	]);
	return Object.fromEntries(drawings) as Record<keyof typeof NAMED_SHIELDS, Bitmap<any, any>>;
}
