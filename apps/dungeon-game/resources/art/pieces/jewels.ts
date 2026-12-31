/**
 * The 16-pixel icon of the jewel of each set: a ring with something of its own in the setting, or an amulet with
 * it hanging from its cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { GodId } from "~/app/services/game/types";

import { AMATERASU_JEWEL } from "./jewels/amaterasu";
import { ATHENA_JEWEL } from "./jewels/athena";
import { CERNUNNOS_JEWEL } from "./jewels/cernunnos";
import { GOBLIN_KING_JEWEL } from "./jewels/goblin-king";
import { HADES_JEWEL } from "./jewels/hades";
import { HARPY_QUEEN_JEWEL } from "./jewels/harpy-queen";
import { HECATE_JEWEL } from "./jewels/hecate";
import { HEPHAESTUS_JEWEL } from "./jewels/hephaestus";
import { HERMES_JEWEL } from "./jewels/hermes";
import { ILLAPA_JEWEL } from "./jewels/illapa";
import { IMP_KING_JEWEL } from "./jewels/imp-king";
import { KAGUTSUCHI_JEWEL } from "./jewels/kagutsuchi";
import { LAMIA_QUEEN_JEWEL } from "./jewels/lamia-queen";
import { LICH_JEWEL } from "./jewels/lich";
import { LIZARDMAN_KING_JEWEL } from "./jewels/lizardman-king";
import { LOKI_JEWEL } from "./jewels/loki";
import { MORRIGAN_JEWEL } from "./jewels/morrigan";
import { NEITH_JEWEL } from "./jewels/neith";
import { ODIN_JEWEL } from "./jewels/odin";
import { OGUN_JEWEL } from "./jewels/ogun";
import { ONI_KING_JEWEL } from "./jewels/oni-king";
import { ORC_KING_JEWEL } from "./jewels/orc-king";
import { PACHAMAMA_JEWEL } from "./jewels/pachamama";
import { POLLUX_JEWEL } from "./jewels/pollux";
import { POSEIDON_JEWEL } from "./jewels/poseidon";
import { RAT_KING_JEWEL } from "./jewels/rat-king";
import { SHU_JEWEL } from "./jewels/shu";
import { SKADI_JEWEL } from "./jewels/skadi";
import { SLIME_KING_JEWEL } from "./jewels/slime-king";
import { THOR_JEWEL } from "./jewels/thor";
import { TOAD_KING_JEWEL } from "./jewels/toad-king";
import { TRITON_KING_JEWEL } from "./jewels/triton-king";
import { TYR_JEWEL } from "./jewels/tyr";
import { WASP_QUEEN_JEWEL } from "./jewels/wasp-queen";
import { WIGHT_KING_JEWEL } from "./jewels/wight-king";

export { TIAMAT_JEWEL as QUEEN_JEWEL } from "./jewels/tiamat";

/** The jewel each king and queen leaves. */
export const KING_JEWELS = {
	"goblin-king": GOBLIN_KING_JEWEL,
	lich: LICH_JEWEL,
	"rat-king": RAT_KING_JEWEL,
	"slime-king": SLIME_KING_JEWEL,
	"wasp-queen": WASP_QUEEN_JEWEL,
	"toad-king": TOAD_KING_JEWEL,
	"harpy-queen": HARPY_QUEEN_JEWEL,
	"triton-king": TRITON_KING_JEWEL,
	"lizardman-king": LIZARDMAN_KING_JEWEL,
	"lamia-queen": LAMIA_QUEEN_JEWEL,
	"orc-king": ORC_KING_JEWEL,
	"imp-king": IMP_KING_JEWEL,
	"wight-king": WIGHT_KING_JEWEL,
	"oni-king": ONI_KING_JEWEL,
} as const satisfies Readonly<Record<string, Bitmap>>;

/** The jewel of the set of each god. */
export const GOD_JEWELS: Readonly<Record<GodId, Bitmap>> = {
	tyr: TYR_JEWEL,
	neith: NEITH_JEWEL,
	kagutsuchi: KAGUTSUCHI_JEWEL,
	athena: ATHENA_JEWEL,
	thor: THOR_JEWEL,
	hermes: HERMES_JEWEL,
	pollux: POLLUX_JEWEL,
	skadi: SKADI_JEWEL,
	illapa: ILLAPA_JEWEL,
	hecate: HECATE_JEWEL,
	shu: SHU_JEWEL,
	pachamama: PACHAMAMA_JEWEL,
	amaterasu: AMATERASU_JEWEL,
	morrigan: MORRIGAN_JEWEL,
	hades: HADES_JEWEL,
	ogun: OGUN_JEWEL,
	cernunnos: CERNUNNOS_JEWEL,
	odin: ODIN_JEWEL,
	loki: LOKI_JEWEL,
	hephaestus: HEPHAESTUS_JEWEL,
	poseidon: POSEIDON_JEWEL,
};
