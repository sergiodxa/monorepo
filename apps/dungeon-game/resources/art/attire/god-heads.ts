/**
 * What the set of each god puts on the head: a band, a hat, a crown or a hood, always low over the hair so the
 * haircut shows under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { CrownShape } from "./crown";

import { AMATERASU_HEAD } from "./god-heads/amaterasu";
import { ATHENA_HEAD } from "./god-heads/athena";
import { CERNUNNOS_HEAD } from "./god-heads/cernunnos";
import { HADES_HEAD } from "./god-heads/hades";
import { HECATE_HEAD } from "./god-heads/hecate";
import { HEPHAESTUS_HEAD } from "./god-heads/hephaestus";
import { HERMES_HEAD } from "./god-heads/hermes";
import { ILLAPA_HEAD } from "./god-heads/illapa";
import { KAGUTSUCHI_HEAD } from "./god-heads/kagutsuchi";
import { LOKI_HEAD } from "./god-heads/loki";
import { MORRIGAN_HEAD } from "./god-heads/morrigan";
import { NEITH_HEAD } from "./god-heads/neith";
import { ODIN_HEAD } from "./god-heads/odin";
import { OGUN_HEAD } from "./god-heads/ogun";
import { PACHAMAMA_HEAD } from "./god-heads/pachamama";
import { POLLUX_HEAD } from "./god-heads/pollux";
import { POSEIDON_HEAD } from "./god-heads/poseidon";
import { SHU_HEAD } from "./god-heads/shu";
import { SKADI_HEAD } from "./god-heads/skadi";
import { THOR_HEAD } from "./god-heads/thor";
import { TYR_HEAD } from "./god-heads/tyr";

/** What each god's set puts on the head. */
export const GOD_HEADS: Readonly<Record<GodId, CrownShape>> = {
	tyr: TYR_HEAD,
	neith: NEITH_HEAD,
	kagutsuchi: KAGUTSUCHI_HEAD,
	athena: ATHENA_HEAD,
	thor: THOR_HEAD,
	hermes: HERMES_HEAD,
	pollux: POLLUX_HEAD,
	skadi: SKADI_HEAD,
	illapa: ILLAPA_HEAD,
	hecate: HECATE_HEAD,
	shu: SHU_HEAD,
	pachamama: PACHAMAMA_HEAD,
	amaterasu: AMATERASU_HEAD,
	morrigan: MORRIGAN_HEAD,
	hades: HADES_HEAD,
	ogun: OGUN_HEAD,
	cernunnos: CERNUNNOS_HEAD,
	odin: ODIN_HEAD,
	loki: LOKI_HEAD,
	hephaestus: HEPHAESTUS_HEAD,
	poseidon: POSEIDON_HEAD,
};
