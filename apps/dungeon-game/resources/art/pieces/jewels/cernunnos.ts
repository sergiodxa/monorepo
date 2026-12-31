/**
 * The jewel of the set of Cernunnos: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WOOD } from "./metals";
import { ring } from "./mounting";

/** A ring of wood with roots around a leaf and two shoots over them. */
export const CERNUNNOS_JEWEL = ring(
	[".g....g.", "gG.jj.Gg", ".jj.jjj.", "..jgGj..", ".jgggGj.", ".jgGGGj.", "..jJJj.."],
	{
		metal: WOOD,
		colors: { leaf: "#a8e868", "dark leaf": "#489848", root: "#b88450", "dark root": "#6c4830" },
		keys: { g: "leaf", G: "dark leaf", j: "root", J: "dark root" },
	},
);
