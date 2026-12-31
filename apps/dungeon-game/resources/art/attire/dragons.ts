/**
 * The armor of the dragons that guard the stairs of the Abyss, as the character wears it: a helm open over the hair, a
 * breastplate and a pair of boots for each one, made from its scales, its horns and what grows on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FeetAttire } from "./attire";
import type { CoatShape } from "./coats";
import type { CrownShape } from "./crown";

import { FAFNIR_COAT } from "./dragons/fafnir-coat";
import { FAFNIR_HELM } from "./dragons/fafnir-helm";
import { LADON_COAT } from "./dragons/ladon-coat";
import { LADON_HELM } from "./dragons/ladon-helm";
import { LEVIATHAN_COAT } from "./dragons/leviathan-coat";
import { LEVIATHAN_HELM } from "./dragons/leviathan-helm";
import { LINDORM_COAT } from "./dragons/lindorm-coat";
import { LINDORM_HELM } from "./dragons/lindorm-helm";
import { NIDHOGG_COAT } from "./dragons/nidhogg-coat";
import { NIDHOGG_HELM } from "./dragons/nidhogg-helm";
import { TYPHON_COAT } from "./dragons/typhon-coat";
import { TYPHON_HELM } from "./dragons/typhon-helm";

/** The helm of each dragon. */
export const DRAGON_HELMS = {
	typhon: TYPHON_HELM,
	leviathan: LEVIATHAN_HELM,
	lindorm: LINDORM_HELM,
	nidhogg: NIDHOGG_HELM,
	ladon: LADON_HELM,
	fafnir: FAFNIR_HELM,
} as const satisfies Readonly<Record<string, CrownShape>>;

/** The breastplate of each dragon. */
export const DRAGON_COATS = {
	typhon: TYPHON_COAT,
	leviathan: LEVIATHAN_COAT,
	lindorm: LINDORM_COAT,
	nidhogg: NIDHOGG_COAT,
	ladon: LADON_COAT,
	fafnir: FAFNIR_COAT,
} as const satisfies Readonly<Record<string, CoatShape>>;

/** The boots of each dragon. */
export const DRAGON_BOOTS = {
	typhon: { tones: ["#7c6c80", "#54465c", "#30263a"], edge: "#ffa030" },
	leviathan: { tones: ["#4c90e8", "#2454b0", "#182c6c"], edge: "#48dcd0" },
	lindorm: { tones: ["#f4f0ff", "#b8b4d8", "#706c9c"], edge: "#90d4ff" },
	nidhogg: { tones: ["#6c6088", "#443858", "#241e34"], edge: "#c8b8b4" },
	ladon: { tones: ["#b08050", "#7c5440", "#483028"], edge: "#90d858" },
	fafnir: { tones: ["#ffd860", "#d09034", "#7c481c"], edge: "#e04058" },
} as const satisfies Readonly<Record<string, FeetAttire>>;
