/**
 * The frame each god puts around the screen of a new level: a border that repeats a thing of theirs and a
 * seal in each corner. All of them take the light of their god, so the shapes alone tell them apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { GodId } from "~/app/services/game/types";

import { AMATERASU_BORDER } from "./god-frames/borders/amaterasu";
import { ATHENA_BORDER } from "./god-frames/borders/athena";
import { CERNUNNOS_BORDER } from "./god-frames/borders/cernunnos";
import { HADES_BORDER } from "./god-frames/borders/hades";
import { HECATE_BORDER } from "./god-frames/borders/hecate";
import { HEPHAESTUS_BORDER } from "./god-frames/borders/hephaestus";
import { HERMES_BORDER } from "./god-frames/borders/hermes";
import { ILLAPA_BORDER } from "./god-frames/borders/illapa";
import { KAGUTSUCHI_BORDER } from "./god-frames/borders/kagutsuchi";
import { LOKI_BORDER } from "./god-frames/borders/loki";
import { MORRIGAN_BORDER } from "./god-frames/borders/morrigan";
import { NEITH_BORDER } from "./god-frames/borders/neith";
import { ODIN_BORDER } from "./god-frames/borders/odin";
import { OGUN_BORDER } from "./god-frames/borders/ogun";
import { PACHAMAMA_BORDER } from "./god-frames/borders/pachamama";
import { POLLUX_BORDER } from "./god-frames/borders/pollux";
import { POSEIDON_BORDER } from "./god-frames/borders/poseidon";
import { SHU_BORDER } from "./god-frames/borders/shu";
import { SKADI_BORDER } from "./god-frames/borders/skadi";
import { THOR_BORDER } from "./god-frames/borders/thor";
import { TYR_BORDER } from "./god-frames/borders/tyr";
import { AMATERASU_SEAL } from "./god-frames/seals/amaterasu";
import { ATHENA_SEAL } from "./god-frames/seals/athena";
import { CERNUNNOS_SEAL } from "./god-frames/seals/cernunnos";
import { HADES_SEAL } from "./god-frames/seals/hades";
import { HECATE_SEAL } from "./god-frames/seals/hecate";
import { HEPHAESTUS_SEAL } from "./god-frames/seals/hephaestus";
import { HERMES_SEAL } from "./god-frames/seals/hermes";
import { ILLAPA_SEAL } from "./god-frames/seals/illapa";
import { KAGUTSUCHI_SEAL } from "./god-frames/seals/kagutsuchi";
import { LOKI_SEAL } from "./god-frames/seals/loki";
import { MORRIGAN_SEAL } from "./god-frames/seals/morrigan";
import { NEITH_SEAL } from "./god-frames/seals/neith";
import { ODIN_SEAL } from "./god-frames/seals/odin";
import { OGUN_SEAL } from "./god-frames/seals/ogun";
import { PACHAMAMA_SEAL } from "./god-frames/seals/pachamama";
import { POLLUX_SEAL } from "./god-frames/seals/pollux";
import { POSEIDON_SEAL } from "./god-frames/seals/poseidon";
import { SHU_SEAL } from "./god-frames/seals/shu";
import { SKADI_SEAL } from "./god-frames/seals/skadi";
import { THOR_SEAL } from "./god-frames/seals/thor";
import { TYR_SEAL } from "./god-frames/seals/tyr";

export { FRAME_TILE } from "./god-frames/seal";

/**
 * The frame of a god, in the bright, the middle and the deep of their light and a dark `k`. The border is
 * the one along the top, whose first row is the edge of the screen.
 */
export interface GodFrame {
	seal: Bitmap<"b" | "m" | "d" | "k", "default">;
	border: Bitmap<"b" | "m" | "d" | "k", "default">;
}

/** The frame of each god. */
export const GOD_FRAMES: Readonly<Record<GodId, GodFrame>> = {
	/** A chain, for the wolf he bound and the word he kept, and his sword. */
	tyr: { seal: TYR_SEAL, border: TYR_BORDER },
	/** Threads that cross, with the fringe of the cloth, and her two arrows. */
	neith: { seal: NEITH_SEAL, border: NEITH_BORDER },
	/** Tongues of fire that stand apart, and a single flame. */
	kagutsuchi: { seal: KAGUTSUCHI_SEAL, border: KAGUTSUCHI_BORDER },
	/** The key of the temples, and her owl. */
	athena: { seal: ATHENA_SEAL, border: ATHENA_BORDER },
	/** The edge of the lightning, and the bolt itself. */
	thor: { seal: THOR_SEAL, border: THOR_BORDER },
	/** A wing after another, and his staff with two snakes. */
	hermes: { seal: HERMES_SEAL, border: HERMES_BORDER },
	/** Large and small stars, for the brothers in the sky, and his fist. */
	pollux: { seal: POLLUX_SEAL, border: POLLUX_BORDER },
	/** Icicles of every length, and a flake of snow. */
	skadi: { seal: SKADI_SEAL, border: SKADI_BORDER },
	/** A cloud with its rain, and the drop his sling lets fall. */
	illapa: { seal: ILLAPA_SEAL, border: ILLAPA_BORDER },
	/** Keys that hang in a row, and the moon. */
	hecate: { seal: HECATE_SEAL, border: HECATE_BORDER },
	/** The columns that hold the sky up, and his feather. */
	shu: { seal: SHU_SEAL, border: SHU_BORDER },
	/** The steps of the fields in the mountain, and a flower. */
	pachamama: { seal: PACHAMAMA_SEAL, border: PACHAMAMA_BORDER },
	/** Suns that come up one beside another, and the gate of her temple. */
	amaterasu: { seal: AMATERASU_SEAL, border: AMATERASU_BORDER },
	/** Crows that fly around it, one after another, and one that waits. */
	morrigan: { seal: MORRIGAN_SEAL, border: MORRIGAN_BORDER },
	/** The fence of the world below, and the helmet that hides him. */
	hades: { seal: HADES_SEAL, border: HADES_BORDER },
	/** A leaf of the palm that hangs over his door, and his machete. */
	ogun: { seal: OGUN_SEAL, border: OGUN_BORDER },
	/** Antlers with a leaf, and the head of a deer. */
	cernunnos: { seal: CERNUNNOS_SEAL, border: CERNUNNOS_BORDER },
	/** Runes cut in a row, and the eye he gave for them. */
	odin: { seal: ODIN_SEAL, border: ODIN_BORDER },
	/** Two snakes that cross over and under, and a mask. */
	loki: { seal: LOKI_SEAL, border: LOKI_BORDER },
	/** A strip of gear with its rivets, and his anvil. */
	hephaestus: { seal: HEPHAESTUS_SEAL, border: HEPHAESTUS_BORDER },
	/** Waves that curl, and his trident. */
	poseidon: { seal: POSEIDON_SEAL, border: POSEIDON_BORDER },
};
