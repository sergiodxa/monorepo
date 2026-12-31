/**
 * The statues of the gods, for the altars of the church and the pedestal at home: figures of one stone
 * and one size on the same base, each told apart by its outline, and a stone still to be carved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { Statue } from "./statues/statue";

import { AMATERASU } from "./statues/amaterasu";
import { ATHENA } from "./statues/athena";
import { CERNUNNOS } from "./statues/cernunnos";
import { HADES } from "./statues/hades";
import { HECATE } from "./statues/hecate";
import { HEPHAESTUS } from "./statues/hephaestus";
import { HERMES } from "./statues/hermes";
import { ILLAPA } from "./statues/illapa";
import { KAGUTSUCHI } from "./statues/kagutsuchi";
import { LOKI } from "./statues/loki";
import { MORRIGAN } from "./statues/morrigan";
import { NEITH } from "./statues/neith";
import { ODIN } from "./statues/odin";
import { OGUN } from "./statues/ogun";
import { PACHAMAMA } from "./statues/pachamama";
import { POLLUX } from "./statues/pollux";
import { POSEIDON } from "./statues/poseidon";
import { SHU } from "./statues/shu";
import { SKADI } from "./statues/skadi";
import { THOR } from "./statues/thor";
import { TYR } from "./statues/tyr";

export { GUARDIAN } from "./statues/guardian";
export { UNCARVED } from "./statues/uncarved";

/** The statue of each god. */
export const GOD_STATUES: Readonly<Record<GodId, Statue>> = {
	tyr: TYR,
	neith: NEITH,
	kagutsuchi: KAGUTSUCHI,
	athena: ATHENA,
	thor: THOR,
	hermes: HERMES,
	pollux: POLLUX,
	skadi: SKADI,
	illapa: ILLAPA,
	hecate: HECATE,
	shu: SHU,
	pachamama: PACHAMAMA,
	amaterasu: AMATERASU,
	morrigan: MORRIGAN,
	hades: HADES,
	ogun: OGUN,
	cernunnos: CERNUNNOS,
	odin: ODIN,
	loki: LOKI,
	hephaestus: HEPHAESTUS,
	poseidon: POSEIDON,
};
