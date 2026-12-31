/**
 * The materials of the crucible and its metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Material } from "../sculpture";

/** What the crucible is made of and what it holds. */
export const MATERIALS = {
	iron: ["#1a1620", "#302a36", "#4a424e", "#6a5f68", "#93858a", "#c8b8b2"],
	hot: ["#5a1420", "#a02c1c", "#dc5a1c", "#f79428", "#fdcb52", "#fff4b8"],
	slag: ["#120d14", "#1e161c", "#2c2024", "#3c2c2e", "#524040", "#6e5a56"],
	ingot: ["#1c1b26", "#2f2f3e", "#474859", "#626476", "#858896", "#adb0b8"],
} as const satisfies Record<string, Material>;
