/**
 * Every hairstyle of the character, by the id a look has it under. `d` and `D` are hair cut to the skin, and `c` is
 * the shine of a bare scalp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hairstyle } from "~/app/services/game/look";

import type { Style } from "./hairstyles/style";

import { AFRO } from "./hairstyles/afro";
import { BALD } from "./hairstyles/bald";
import { BOB } from "./hairstyles/bob";
import { BRAIDS } from "./hairstyles/braids";
import { BUN } from "./hairstyles/bun";
import { BUZZ } from "./hairstyles/buzz";
import { CORNROWS } from "./hairstyles/cornrows";
import { CROPPED } from "./hairstyles/cropped";
import { CURLY } from "./hairstyles/curly";
import { LOCS } from "./hairstyles/locs";
import { LONG } from "./hairstyles/long";
import { MOHAWK } from "./hairstyles/mohawk";
import { PARTED } from "./hairstyles/parted";
import { PONYTAIL } from "./hairstyles/ponytail";
import { PUFFS } from "./hairstyles/puffs";
import { RINGLETS } from "./hairstyles/ringlets";
import { SWEPT } from "./hairstyles/swept";
import { TOUSLED } from "./hairstyles/tousled";
import { UNDERCUT } from "./hairstyles/undercut";

/** The hairstyles. */
export const STYLES: Readonly<Record<Hairstyle, Style>> = {
	tousled: TOUSLED,
	cropped: CROPPED,
	curly: CURLY,
	long: LONG,
	ponytail: PONYTAIL,
	bald: BALD,
	buzz: BUZZ,
	mohawk: MOHAWK,
	undercut: UNDERCUT,
	parted: PARTED,
	swept: SWEPT,
	afro: AFRO,
	puffs: PUFFS,
	bun: BUN,
	bob: BOB,
	cornrows: CORNROWS,
	locs: LOCS,
	braids: BRAIDS,
	ringlets: RINGLETS,
};
