/**
 * The spells of runes: the signs that wait on the floor and light up, their blasts, the chains that hold,
 * the ring around the character, and what comes and goes with the valkyrie.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { VALKYRIE } from "~/app/services/game/allies/kinds/valkyrie";
import { BINDING, BLAST, RING, TRACE } from "~/app/services/game/magic/branches/runes/balance";

import { blast } from "./runes/blast";
import { chained } from "./runes/chained";
import { circling } from "./runes/circling";
import { departs } from "./runes/departs";
import { descends } from "./runes/descends";
import { lit } from "./runes/lit";
import { mended } from "./runes/mended";
import { waits } from "./runes/waits";
import { writes } from "./runes/writes";

/** What every spell of runes shows. */
export const RUNE_ANIMATIONS = {
	"blast-rune": {
		waits: waits("thorn", 11),
		lit: lit("thorn", 11, BLAST.radius),
		impact: blast("thorn", BLAST.radius, 10),
		wide: blast("thorn", BLAST.wider, 14),
		trace: waits("torch", 8),
		"trace-lit": lit("torch", 8, TRACE.radius),
		"trace-impact": blast("torch", TRACE.radius, 7),
	},
	"binding-rune": {
		waits: waits("need", 11),
		lit: lit("need", 11, BINDING.radius),
		impact: blast("need", BINDING.radius, 8),
		explosion: blast("need", BINDING.wider, 12),
		area: chained(BINDING.radius),
		wide: chained(BINDING.wider),
	},
	"runic-circle": {
		area: circling(RING.radius),
		wide: circling(RING.wider),
		impact: blast("elk", RING.wider, 18),
	},
	valkyrie: {
		rise: descends,
		falls: departs,
		embers: writes(VALKYRIE.rune!.radius),
		explosion: blast("elk", VALKYRIE.rune!.radius, 11),
		mended,
	},
} as const;
