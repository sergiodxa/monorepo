/**
 * The fire an adventurer put out before going on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { TRACE_COLORS } from "./colors";

/** A ring of stones around burnt wood and ash. */
export const FIRE = Bitmap.parse(
	[
		"......oooooo......",
		"...ooossoossooo...",
		"..ossoSSooSSosso..",
		".osSSoaaaAaaoSSso.",
		".oSSoaAbBaaaAoSSo.",
		"ossoaaBbbBaabBosso",
		"osSoaAaBbbBbBaoSso",
		"oSSoaaAaBbbBAaoSSo",
		".ooossabBBbBasooo.",
		".osssSoaAaaaosSso.",
		".osSSSooossooSSSo.",
		"..oSSoossssSooSo..",
		"...oo.oSSSSSo.o...",
		".......ooooo......",
	],
	{ palettes: TRACE_COLORS },
);
