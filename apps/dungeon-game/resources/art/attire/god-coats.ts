/**
 * What the set of each god puts on the body and on the feet: the coats, robes, mantles and armor, and the boots, shoes
 * and sandals that go with them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { FeetAttire } from "./attire";
import type { CoatShape } from "./coats";

import { AMATERASU_COAT } from "./god-coats/amaterasu";
import { ATHENA_COAT } from "./god-coats/athena";
import { CERNUNNOS_COAT } from "./god-coats/cernunnos";
import { HADES_COAT } from "./god-coats/hades";
import { HECATE_COAT } from "./god-coats/hecate";
import { HEPHAESTUS_COAT } from "./god-coats/hephaestus";
import { HERMES_COAT } from "./god-coats/hermes";
import { ILLAPA_COAT } from "./god-coats/illapa";
import { KAGUTSUCHI_COAT } from "./god-coats/kagutsuchi";
import { LOKI_COAT } from "./god-coats/loki";
import { MORRIGAN_COAT } from "./god-coats/morrigan";
import { NEITH_COAT } from "./god-coats/neith";
import { ODIN_COAT } from "./god-coats/odin";
import { OGUN_COAT } from "./god-coats/ogun";
import { PACHAMAMA_COAT } from "./god-coats/pachamama";
import { POLLUX_COAT } from "./god-coats/pollux";
import { POSEIDON_COAT } from "./god-coats/poseidon";
import { SHU_COAT } from "./god-coats/shu";
import { SKADI_COAT } from "./god-coats/skadi";
import { THOR_COAT } from "./god-coats/thor";
import { TYR_COAT } from "./god-coats/tyr";

/** What each god's set puts on the body. */
export const GOD_COATS: Readonly<Record<GodId, CoatShape>> = {
	tyr: TYR_COAT,
	neith: NEITH_COAT,
	kagutsuchi: KAGUTSUCHI_COAT,
	athena: ATHENA_COAT,
	thor: THOR_COAT,
	hermes: HERMES_COAT,
	pollux: POLLUX_COAT,
	skadi: SKADI_COAT,
	illapa: ILLAPA_COAT,
	hecate: HECATE_COAT,
	shu: SHU_COAT,
	pachamama: PACHAMAMA_COAT,
	amaterasu: AMATERASU_COAT,
	morrigan: MORRIGAN_COAT,
	hades: HADES_COAT,
	ogun: OGUN_COAT,
	cernunnos: CERNUNNOS_COAT,
	odin: ODIN_COAT,
	loki: LOKI_COAT,
	hephaestus: HEPHAESTUS_COAT,
	poseidon: POSEIDON_COAT,
};

/** What each god's set puts on the feet. */
export const GOD_SHOES: Readonly<Record<GodId, FeetAttire>> = {
	tyr: { tones: ["#a4b0c8", "#707c98", "#444c64"], edge: "#4878e0" },
	neith: { tones: ["#d8a868", "#a87448", "#6c4830"], edge: "#58c888" },
	kagutsuchi: { tones: ["#5c4c54", "#3c2e36", "#241a22"], edge: "#ff7030" },
	athena: { tones: ["#ecc070", "#b88040", "#744828"], edge: "#fff4d8" },
	thor: { tones: ["#9c7458", "#6c4c40", "#40302c"], edge: "#f0e0c8" },
	hermes: { tones: ["#e8b060", "#b07838", "#704828"], edge: "#ffe890", wings: "#ffffff" },
	pollux: { tones: ["#e06050", "#a03844", "#642434"], edge: "#ffd860" },
	skadi: { tones: ["#a88870", "#745848", "#48382f"], edge: "#ffffff" },
	illapa: { tones: ["#ffd850", "#d09030", "#805020"], edge: "#78c8ff" },
	hecate: { tones: ["#50388c", "#34205c", "#1e1238"], edge: "#d0c0ff" },
	shu: { tones: ["#e4f0ff", "#a8c4e8", "#6c88b8"], edge: "#ffe070" },
	pachamama: { tones: ["#a87848", "#74503a", "#483028"], edge: "#48d0b0" },
	amaterasu: { tones: ["#f8e8d0", "#d8a868", "#986838"], edge: "#f04848" },
	morrigan: { tones: ["#5c5884", "#38345c", "#201c38"], edge: "#c8c8dc" },
	hades: { tones: ["#4c7470", "#2c4848", "#182c30"], edge: "#70ffd0" },
	ogun: { tones: ["#74848e", "#4c5a66", "#2e3844"], edge: "#60d070" },
	cernunnos: { tones: ["#6c9450", "#486c40", "#2c442c"], edge: "#c8f090" },
	odin: { tones: ["#7c6c64", "#544844", "#342c2c"], edge: "#7088b8" },
	loki: { tones: ["#a854b8", "#6c3480", "#401c50"], edge: "#80e078" },
	hephaestus: { tones: ["#585c6c", "#3a3c4c", "#22242e"], edge: "#ffb040" },
	poseidon: { tones: ["#40b8c8", "#207898", "#184868"], edge: "#ffffff" },
};
