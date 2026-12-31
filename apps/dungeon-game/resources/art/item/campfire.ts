/**
 * The fire of a camp, whose flames move over logs and stones that stay still.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { keysOf } from "../bitmap";

import { CAMPFIRE_COLORS } from "./campfire/colors";
import { HEARTH } from "./campfire/hearth";

/** A camp's fire: its flames up, leaning right and opening, with two pixels for each unit. */
export const CAMPFIRE = new Sprite({
	frames: {
		up: Bitmap.parse(
			[
				"............................................",
				"...................EE.......................",
				"..................EFFE.....E................",
				"............E.....EFFE....EFE...............",
				"...........EFE...EFFFE....EFE...............",
				"...........EFE...EFFFFE....E................",
				"............E...EFFFFFE.......E.............",
				"................EFFFFFFE.....EFE............",
				"...............EFFFffFFFE...EFFE............",
				"..........E....EFFFffFFFE...EFFFE...........",
				".........EFE...EFFFfffFFFE..EFFFE...........",
				"........EFFFE..EFFffffFFFE.EFFFFFE..........",
				"........EFFFFEEFFFfffffFFFEEFFFFFE..........",
				"........EFFFFEEFFFfffffFFFFFFFFFFFE.........",
				"........EFFFFFEFFFffffffFFFFFFFFFFE.........",
				"........EFFFFFFFFfffyyffFFFFFffFFFE.........",
				"........EFFFFFFFFfffyyyfFFFFFffFFFFE........",
				".......EFFFFFfFFFfffyyyffFFFfffFFFFE........",
				".......EFFFFFffFfffyyyyyffffffffFFFE........",
				".......EFFFFffffffyyyyyyyfffffffFFFE........",
				".......EFFFFfffffyyyyyyyyyffffffFFFE........",
				"......oEFFFFffffyyyyyyyyyyyfffffFFEooo......",
				"....ooccEFFFffffyyyyyyyyyyyffffFFFEccsoo....",
				"...occssEFFFffffyyyyyyyyyyyffffFFFEssssso...",
				"...ossssaFFFFfffyyyyyyyyyyfffffFFaaasstto...",
				...keysOf(HEARTH),
			],
			{ palettes: { default: CAMPFIRE_COLORS } },
		),
		right: Bitmap.parse(
			[
				"............................................",
				"........................E...................",
				".......................EFE..................",
				"..................E...EFFE..................",
				".................EFE..EFFFE.....E...........",
				"............E....EFE..EFFFE....EFE..........",
				"...........EFE....E...EFFFFE...EFE..........",
				"...........EFFE......EFFFFFE....E...........",
				"...........EFFFE....EFFFFFFE................",
				"............EFFFE..EFFFFfFFFE...............",
				"............EFFFE..EFFFffFFFE...EE..........",
				"............EFFFFEEFFFFfffFFE..EFFE.........",
				"...........EFFFFFEEFFFffffFFFE.EFFE.........",
				"..........EFFFFFFFFFFfffffFFFFEFFFE.........",
				".........EFFFFFFFFFFFfffffFFFFFFFFFE........",
				".........EFFFFFFFFFFfffffffFFFFFFFFE........",
				"........EFFFFFfFFFFfffyyffffFFFFFFFE........",
				"........EFFFFfffFFfffyyyfffffFffFFFE........",
				"........EFFFFffffffffyyyyfffffffFFFE........",
				".......EFFFFFfffffffyyyyyfffffffFFE.........",
				".......EFFFFffffffyyyyyyyyfffffFFFE.........",
				"......oEFFFFfffffyyyyyyyyyyffffFFFEooo......",
				"....ooccEFFFfffffyyyyyyyyyyffffFFFEccsoo....",
				"...occssEFFFffffyyyyyyyyyyyffffFFEassssso...",
				"...ossssaFFFFfffyyyyyyyyyyffffFFFaaasstto...",
				...keysOf(HEARTH),
			],
			{ palettes: { default: CAMPFIRE_COLORS } },
		),
		open: Bitmap.parse(
			[
				"............................................",
				"............................................",
				".................EE.........................",
				"................EFFE....E...................",
				"................EFFE...EFE.....E............",
				"...........E....EFFFE..EFE....EFE...........",
				"..........EFE..EFFFFE...E....EFFE...........",
				"..........EFE..EFFFFFE......EFFFE...........",
				"...........E...EFFFFFE......EFFFFE..........",
				".......E.......EFFfFFFE....EFFFFFE..........",
				"......EFE......EFFffFFE....EFFFFFE..........",
				"......EFFE.....EFFffFFFEEEEFFFFFFE..........",
				"......EFFFEE..EFFFfffFFFFFFFFFFFFE..........",
				".......EFFFFE.EFFFfffFFFFFFFFFffFFE.........",
				".......EFFFFFEEFFFffffFFFFFFFfffFFFE........",
				".......EFFFFFFFFFffyyfFFFFFFFfffFFFE........",
				".......EFFFFfFFFffyyyfFFFFFFfffffFFFE.......",
				".......EFFFFffFFffyyyyfFFffffffffFFFE.......",
				".......EFFFFfffffyyyyyfffffffffffFFE........",
				"........EFFFfffffyyyyyyfffffffffFFFE........",
				"........EFFFfffffyyyyyyyyfffffffFFFE........",
				"......ooEFFFffffyyyyyyyyyyyfffffFFEooo......",
				"....ooccEFFFffffyyyyyyyyyyyffffFFFEccsoo....",
				"...occssEFFFffffyyyyyyyyyyyffffFFEassssso...",
				"...ossssaaFFFfffyyyyyyyyyyfffffFFaaasstto...",
				...keysOf(HEARTH),
			],
			{ palettes: { default: CAMPFIRE_COLORS } },
		),
	},
});
