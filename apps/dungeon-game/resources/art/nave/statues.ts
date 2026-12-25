/**
 * The great statues of the church, each one turned to the aisle from the side where it stands and lit
 * from the same side as all the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { Drawing } from "../item";

import { carveAthena } from "./athena";
import { Figure } from "./figure";
import { carveHecate } from "./hecate";
import { carveHermes } from "./hermes";
import { carveIllapa } from "./illapa";
import { carveKagutsuchi } from "./kagutsuchi";
import { carveNeith } from "./neith";
import { carveOgun } from "./ogun";
import { carvePollux } from "./pollux";
import { carveSkadi } from "./skadi";
import { carveThor } from "./thor";
import { carveTyr } from "./tyr";

/** The great statue of each god. */
export const GREAT_STATUES: Readonly<Record<GodId, Drawing>> = {
	tyr: carveTyr(new Figure("right")).drawing(),
	neith: carveNeith(new Figure("right")).drawing(),
	kagutsuchi: carveKagutsuchi(new Figure("right")).drawing(),
	athena: carveAthena(new Figure("right")).drawing(),
	thor: carveThor(new Figure("right")).drawing(),
	hermes: carveHermes(new Figure("left")).drawing(),
	pollux: carvePollux(new Figure("left")).drawing(),
	skadi: carveSkadi(new Figure("left")).drawing(),
	illapa: carveIllapa(new Figure("left")).drawing(),
	hecate: carveHecate(new Figure("left")).drawing(),
	ogun: carveOgun(new Figure("right")).drawing(),
};
