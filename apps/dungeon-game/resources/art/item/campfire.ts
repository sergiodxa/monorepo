/**
 * The fire of a camp, whose flames move over logs and stones that stay still.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

/** Its colors. */
const FIRE = {
	default: {
		o: "#24161c",
		E: "#8c2c24",
		F: "#e8602c",
		f: "#ffb034",
		y: "#fff2a8",
		h: "#ffc04c",
		n: "#b07848",
		k: "#8a5a38",
		K: "#573524",
		p: "#f0c488",
		e: "#c88c54",
		c: "#c6c2d6",
		s: "#9a96b0",
		t: "#7a7592",
		S: "#4e4866",
		a: "#3c2c34",
		G: "#2c2028",
	},
};

/** The logs and the stones around it, under the flames of every frame. */
const HEARTH = [
	"...osssaaaFFFfffyyyyyyyyyyffffFFaaaaattto...",
	"...ossaaaaaoooKKKkkkkkkkknnnnooooaaaaGSSo...",
	"...ooooaooonnoKhFKKhFkhFkkhFhFnnnoooGoooo...",
	"..occssooonkkkoooKKKKKKKKKKKKkkkkooooccsso..",
	".ocsssssoeokkkkKKooooKKKKKKKKkkkoppocssssso.",
	"osssssSttooKKKKKKKKKoooooKKKKKKKoposssssstto",
	"ossssStttoooooooooooGGGGGooooooooposssstttto",
	".osstStSoooccssooGGooooooGGooccssooosstttSo.",
	"..ottSSooccssssstoocccsssooccsssSstoottSSo..",
	"...oooo.ossssstttocsssssstossssSttto.oooo...",
	"........ossstttSSosssstttSossstStSSo........",
	".........oottSSoo.otttSSSo.oottSSoo.........",
	"...........oooo....oooooo....oooo...........",
];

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
				...HEARTH,
			],
			{ palettes: FIRE },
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
				...HEARTH,
			],
			{ palettes: FIRE },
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
				...HEARTH,
			],
			{ palettes: FIRE },
		),
	},
});
