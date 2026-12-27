/**
 * The great statues of the church, each one turned to the aisle from the side where it stands and lit
 * from the same side as all the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { Drawing } from "../item";
import type { Pixels } from "../sprite";

import { paintGrid } from "../imprint";

import { carveAmaterasu } from "./amaterasu";
import { carveAthena } from "./athena";
import { carveCernunnos } from "./cernunnos";
import { Figure } from "./figure";
import { carveHades } from "./hades";
import { carveHecate } from "./hecate";
import { carveHephaestus } from "./hephaestus";
import { carveHermes } from "./hermes";
import { carveIllapa } from "./illapa";
import { carveKagutsuchi } from "./kagutsuchi";
import { carveLoki } from "./loki";
import { carveMorrigan } from "./morrigan";
import { carveNeith } from "./neith";
import { carveOdin } from "./odin";
import { carveOgun } from "./ogun";
import { carvePachamama } from "./pachamama";
import { carvePollux } from "./pollux";
import { carveShu } from "./shu";
import { carveSkadi } from "./skadi";
import { carveThor } from "./thor";
import { carveTyr } from "./tyr";

/** How to carve the great statue of each god, which takes a few milliseconds every time. */
export const GREAT_STATUES: Readonly<Record<GodId, () => Drawing>> = {
	tyr: () => carveTyr(new Figure("right")).drawing(),
	neith: () => carveNeith(new Figure("right")).drawing(),
	kagutsuchi: () => carveKagutsuchi(new Figure("right")).drawing(),
	athena: () => carveAthena(new Figure("right")).drawing(),
	thor: () => carveThor(new Figure("right")).drawing(),
	hermes: () => carveHermes(new Figure("left")).drawing(),
	pollux: () => carvePollux(new Figure("left")).drawing(),
	skadi: () => carveSkadi(new Figure("left")).drawing(),
	illapa: () => carveIllapa(new Figure("left")).drawing(),
	hecate: () => carveHecate(new Figure("left")).drawing(),
	shu: () => carveShu(new Figure("right")).drawing(),
	pachamama: () => carvePachamama(new Figure("left")).drawing(),
	amaterasu: () => carveAmaterasu(new Figure("right")).drawing(),
	morrigan: () => carveMorrigan(new Figure("left")).drawing(),
	hades: () => carveHades(new Figure("left")).drawing(),
	ogun: () => carveOgun(new Figure("right")).drawing(),
	cernunnos: () => carveCernunnos(new Figure("right")).drawing(),
	odin: () => carveOdin(new Figure("left")).drawing(),
	loki: () => carveLoki(new Figure("right")).drawing(),
	hephaestus: () => carveHephaestus(new Figure("left")).drawing(),
};

/** Carves and paints the great statue of a god, on any thread. */
export function paintStatue(god: GodId): Pixels {
	return paintGrid(GREAT_STATUES[god]());
}
