/**
 * The great statues: the one of each god, who looks over the choice of a way to fight, and the one of
 * nobody in particular that stands in the church.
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
import { carveFaceless } from "./faceless";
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

/** A great statue: the god it is of, or the one without a face. */
export type StatueId = GodId | "faceless";

/** How to carve each great statue, which takes a few milliseconds every time. */
export const GREAT_STATUES: Readonly<Record<StatueId, () => Drawing>> = {
	faceless: () => carveFaceless(new Figure()).drawing(),
	tyr: () => carveTyr(new Figure()).drawing(),
	neith: () => carveNeith(new Figure()).drawing(),
	kagutsuchi: () => carveKagutsuchi(new Figure()).drawing(),
	athena: () => carveAthena(new Figure()).drawing(),
	thor: () => carveThor(new Figure()).drawing(),
	hermes: () => carveHermes(new Figure()).drawing(),
	pollux: () => carvePollux(new Figure()).drawing(),
	skadi: () => carveSkadi(new Figure()).drawing(),
	illapa: () => carveIllapa(new Figure()).drawing(),
	hecate: () => carveHecate(new Figure()).drawing(),
	shu: () => carveShu(new Figure()).drawing(),
	pachamama: () => carvePachamama(new Figure()).drawing(),
	amaterasu: () => carveAmaterasu(new Figure()).drawing(),
	morrigan: () => carveMorrigan(new Figure()).drawing(),
	hades: () => carveHades(new Figure()).drawing(),
	ogun: () => carveOgun(new Figure()).drawing(),
	cernunnos: () => carveCernunnos(new Figure()).drawing(),
	odin: () => carveOdin(new Figure()).drawing(),
	loki: () => carveLoki(new Figure()).drawing(),
	hephaestus: () => carveHephaestus(new Figure()).drawing(),
};

/** Carves and paints a great statue, on any thread. */
export function paintStatue(id: StatueId): Pixels {
	return paintGrid(GREAT_STATUES[id]());
}
