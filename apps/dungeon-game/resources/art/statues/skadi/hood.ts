/**
 * The head of Skadi in a hood lined with fur.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of Skadi in a hood lined with fur. */
export const HOOD: Bitmap = drawn(
	[
		".....oooo.....",
		"...oocbcboo...",
		"..ocbccbcbao..",
		".ocbbooooabao.",
		".obcobbaaobao.",
		"ocbobbbaaaobAo",
		"obcobccbbaoaAo",
		"ocbocoobooobAo",
		"obcobbcbaaoaAo",
		"ocbbobDDaobaAo",
		".obcbooooabAo.",
		"..obbcbabaAo..",
		"...oooooooo...",
	],
	STATUE_COLORS,
);
