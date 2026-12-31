/**
 * The colors of the icon of an armor in each paint, by the name of the dye. Without paint it has those of its
 * material.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Dye } from "~/app/services/game/look";
import type { GearMaterials } from "~/app/services/game/types";

import { DYES } from "~/app/services/game/look";

import type { Palette } from "../sprite";

import { DYE_TONES, MATERIALS } from "../hero";
import { EDGE } from "../icon-lines";

/** The colors of an armor, painted in a dye's two colors or in those of its material. */
function coatOf(material: GearMaterials["armor"], paint: Dye | null): Palette {
	let [light, middle, dark, band] = MATERIALS[material];
	let coat = paint === null ? undefined : DYE_TONES[paint];
	return {
		o: EDGE,
		b: light,
		a: middle,
		A: dark,
		L: coat?.tones[1] ?? "#f0d8a8",
		k: "#784828",
		g: "#f8d050",
		p: coat?.tones[1] ?? middle,
		q: coat?.detail?.[0] ?? coat?.tones[0] ?? dark,
		D: band,
	};
}

/** The palettes of the icon of an armor: one for each dye, and the one of its material. */
export function coatsOf(material: GearMaterials["armor"]): Record<Dye | "default", Palette> {
	let dyed = DYES.map((dye) => [dye, coatOf(material, dye)] as const);
	return {
		default: coatOf(material, null),
		...(Object.fromEntries(dyed) as Record<Dye, Palette>),
	};
}
