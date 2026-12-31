/**
 * What foes do to the floor: the moment a blow lands on a mark, by its kind, and the venom, the web and
 * the charge that stay there. Each is drawn for a circle of one size and grows with the mark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MarkKind } from "~/app/services/game/foes/mind";

import type { Animation } from "./effect";

import { beam } from "./blows/beam";
import { bite } from "./blows/bite";
import { burst } from "./blows/burst";
import { fire } from "./blows/fire";
import { ice } from "./blows/ice";
import { net } from "./blows/net";
import { puddle } from "./blows/puddle";
import { roots } from "./blows/roots";
import { rubble } from "./blows/rubble";
import { shade } from "./blows/shade";
import { shock } from "./blows/shock";
import { slam } from "./blows/slam";
import { snare } from "./blows/snare";
import { venom } from "./blows/venom";
import { wave } from "./blows/wave";
import { web } from "./blows/web";

/** Each kind of mark as it lands. Every kind has one, since the room plays it at that moment. */
export const BLOWS = {
	slam,
	rubble,
	roots,
	shock,
	fire,
	burst,
	venom,
	web,
	ice,
	wave,
	beam,
	snare,
	shade,
	bite,
} as const satisfies Readonly<Record<MarkKind, Animation>>;

/** What stays on the floor of the kinds that last. */
export const PATCHES = {
	venom: puddle,
	web: net,
} as const satisfies Readonly<Record<string, Animation>>;
