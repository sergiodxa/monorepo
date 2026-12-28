/**
 * The statues of the gods, for the altars of the church and the pedestal at home: figures of one stone
 * and one size on the same base, each told apart by its outline, and a stone still to be carved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { Drawing } from "./item";
import type { Grid } from "./sprite";

import {
	carveBase,
	HECATE_CROWN,
	engrave,
	FACE,
	limb,
	robe,
	SIZE,
	STATUE_COLORS,
	toneOf,
} from "./carving";
import { burn } from "./fire";
import { band, grain, Sketch } from "./sketch";
import { carveAmaterasu } from "./statues/amaterasu";
import { carveCernunnos } from "./statues/cernunnos";
import { carveGuardian } from "./statues/guardian";
import { carveHades } from "./statues/hades";
import { carveHephaestus } from "./statues/hephaestus";
import { carveLoki } from "./statues/loki";
import { carveMorrigan } from "./statues/morrigan";
import { carveOdin } from "./statues/odin";
import { carveOgun } from "./statues/ogun";
import { carvePachamama } from "./statues/pachamama";
import { carvePoseidon } from "./statues/poseidon";
import { carveShu } from "./statues/shu";

/** Tyr: broad and bearded in his cloak, his sword raised, and his other arm ending at the wrist. */
function carveTyr(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	robe(
		sketch,
		21.5,
		[
			[17, 8],
			[20, 11],
			[34, 12],
			[46, 13.5],
		],
		5,
	);
	robe(
		sketch,
		21.5,
		[
			[17, 7],
			[24, 7.5],
			[31, 6],
			[36, 7],
			[45, 8],
		],
		3,
	);
	sketch
		.fill(15, 30, 14, 3, "Y")
		.fill(15, 30, 14, 1, "y")
		.fill(20, 29, 4, 5, "y")
		.fill(20, 29, 3, 2, "z");
	limb(sketch, [11.5, 21, 4], [6.5, 29, 3.1]);
	limb(sketch, [6.5, 29, 2.9], [5.5, 33, 2.5]);
	sketch
		.fill(3, 34, 7, 4, "o")
		.fill(4, 34, 5, 2, "y")
		.fill(4, 34, 2, 2, "z")
		.fill(4, 36, 5, 1, "D");
	limb(sketch, [31.5, 21, 4], [37, 25, 3]);
	sketch
		.fill(35, 1, 5, 20, "o")
		.fill(36, 0, 3, 1, "o")
		.fill(36, 1, 1, 19, "c")
		.fill(37, 1, 1, 19, "b")
		.fill(38, 2, 1, 18, "A")
		.fill(32, 19, 11, 4, "o")
		.fill(33, 20, 9, 2, "y")
		.fill(33, 20, 9, 1, "z")
		.fill(35, 28, 5, 4, "o")
		.fill(36, 28, 3, 3, "y");
	limb(sketch, [37.3, 25, 2.4], [37.3, 25.5, 2.4]);
	sketch.stamp(
		[
			".....oo.oooo....",
			"...ooaDobaDboo..",
			"..obDbbDabDaDAo.",
			".obDbcDbbDaADDo.",
			".oyyyyzzyyyyyYo.",
			"obDAbcccbbbaADAo",
			"oaDAoobbbooaDADo",
			"obDAcobbaocaDADo",
			"oaDabbccaaaADDAo",
			"obaDaDDDDDaDDADo",
			"oaDDbDaaADaADDoo",
			".ooDaboooaAADo..",
			"..oobbbaaaAAoo..",
			"...obabaaAaAo...",
			"...obabaAaAAo...",
			"....obabaAAo....",
			".....obaAAo.....",
			"......oooo......",
		],
		14,
		3,
	);
	return engrave(sketch, [
		"....yy....",
		"..yyyyyy..",
		".yy.yy.yy.",
		"....yy....",
		"....yy....",
		"....yy....",
	]);
}

/** Neith: slender, with the tall crown of the north and her bow as high as herself. */
function carveNeith(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	robe(
		sketch,
		21.5,
		[
			[19, 5],
			[21, 7],
			[26, 6],
			[31, 4.6],
			[36, 6.5],
			[46, 8.5],
		],
		3,
	);
	sketch
		.fill(17, 30, 9, 2, "y")
		.fill(17, 30, 5, 1, "z")
		.fill(21, 32, 2, 12, "y")
		.fill(21, 32, 1, 12, "z");
	limb(sketch, [28.5, 22, 2.6], [33, 28, 2.3]);
	limb(sketch, [33, 28, 2.2], [34.5, 25, 2.2]);
	limb(sketch, [14.5, 22, 2.6], [12, 29, 2.3]);
	limb(sketch, [12, 29, 2.2], [17, 33, 2]);
	sketch.each((x, y) => {
		let across = x - (35.5 + 5 * (1 - ((y - 25) / 20) ** 2) - 1.5);
		if (y < 5 || y > 45 || across < -1 || across > 3) return null;
		if (across < 0 || across >= 2) return "o";
		return across < 1 ? "z" : "y";
	});
	sketch.fill(34, 5, 1, 41, "c").fill(33, 5, 1, 17, "o").fill(33, 29, 1, 17, "o");
	limb(sketch, [36.5, 25, 2], [37.5, 25, 2]);
	limb(sketch, [21.5, 14, 4.8], [21.5, 15, 4.4]);
	sketch
		.fill(14, 11, 4, 11, "o")
		.fill(15, 12, 2, 9, "A")
		.fill(25, 11, 4, 11, "o")
		.fill(26, 12, 2, 9, "D");
	sketch
		.fill(15, 14, 2, 1, "y")
		.fill(15, 18, 2, 1, "y")
		.fill(26, 14, 2, 1, "y")
		.fill(26, 18, 2, 1, "y");
	sketch.stamp(["bccbbbaa", "coobboaa", "bbbcbaaa", ".bbDDaA.", "..baaA.."], 18, 13);
	sketch.stamp(
		[
			"..........oo..",
			".........obAo.",
			".........obAo.",
			".........obAo.",
			".........obAo.",
			"........oobAo.",
			".......oobbAo.",
			"oooooooobbbAo.",
			"obccccbbbbAAo.",
			".obcccbbbbAAo.",
			".obbccbbbaAo..",
			"..oyzzzyyyYo..",
			"..oooooooooo..",
		],
		15,
		0,
	);
	return engrave(sketch, [
		"y........y",
		".yy....yy.",
		"...yyyy...",
		"...yyyy...",
		".yy....yy.",
		"y........y",
	]);
}

/** Kagutsuchi: young, in a wide robe, with fire for hair and a flame in each open hand. */
function carveKagutsuchi(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	burn(sketch, [
		[14.5, 19, 15, 6, -4],
		[28.5, 19, 15, 6, 4],
		[17.5, 16, 14, 7, -2.5],
		[25.5, 16, 14, 7, 2.5],
		[21.5, 16, 16, 10, 0],
	]);
	robe(
		sketch,
		21.5,
		[
			[19, 6],
			[21, 8.5],
			[30, 7],
			[34, 8.5],
			[46, 13],
		],
		5,
	);
	for (let side of [-1, 1]) {
		let at = (across: number) => 21.5 + across * side;
		limb(sketch, [at(8), 22, 3.2], [at(12), 28, 4.2]);
		limb(sketch, [at(12), 28, 4.2], [at(14.5), 31, 4.8]);
		burn(sketch, [
			[at(15), 25, 9, 7, side * -2],
			[at(16), 25, 14, 7, side * 2.5],
		]);
		limb(sketch, [at(15), 26, 2.4], [at(16.5), 25.5, 2.3]);
	}
	for (let step = 0; step < 8; step++) {
		sketch
			.fill(17 + (step >> 1), 20 + step, 2, 1, "D")
			.fill(25 - (step >> 1), 20 + step, 2, 1, "D");
	}
	sketch
		.fill(15, 30, 14, 4, "o")
		.fill(15, 31, 14, 2, "R")
		.fill(15, 31, 9, 1, "r")
		.fill(20, 30, 4, 4, "y");
	limb(sketch, [21.5, 13.5, 5], [21.5, 14.5, 4.6]);
	sketch.stamp(
		[
			"f.rf.fr.f",
			"rfrffrfrr",
			"bbrbbrbaa",
			"bccbbbbaA",
			"coobbooaA",
			"bbbcbbaaA",
			".bbDDDaA.",
			"..bbaaA..",
		],
		17,
		9,
	);
	return engrave(sketch, [
		"....y.....",
		"...yy.y...",
		"..yyyyy...",
		".yyyzyyy..",
		".yyzzzyy..",
		"..yyyyy...",
	]);
}

/** Athena: straight in a long robe, with her crested helmet pushed back, her round shield at her side and her spear. */
function carveAthena(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	sketch.fill(34, 4, 3, 43, "o").fill(35, 4, 1, 42, "b");
	sketch.stamp(["..o..", ".oyo.", "ozyYo", "ozyYo", "ozyYo", ".oyo."], 33, 0);
	robe(
		sketch,
		21.5,
		[
			[19, 6],
			[21, 8],
			[27, 7],
			[31, 6],
			[36, 8],
			[46, 10.5],
		],
		6,
	);
	sketch
		.fill(15, 30, 13, 2, "y")
		.fill(15, 30, 8, 1, "z")
		.stamp(["yDyDyDyDyDy", ".yDyDyDyDy.", "..yDyzyDy..", "....yyy...."], 16, 20);
	limb(sketch, [28.5, 22, 2.8], [33, 28, 2.4]);
	limb(sketch, [33, 28, 2.3], [35.5, 24, 2.2]);
	sketch.each((x, y) => {
		let far = Math.hypot(x - 10.5, y - 34);
		if (far > 10) return null;
		if (far > 9 || (far > 6.6 && far < 7.4)) return "o";
		if (far >= 7.4) return x + y < 44 ? "z" : "y";
		return toneOf((10.5 - x + 34 - y) / 9);
	});
	sketch.stamp([".yo.oy.", "yyyyyyy", "yoyyyoy", "yyyYyyy", ".yyyyy.", "..yYy.."], 7, 31);
	limb(sketch, [21.5, 14, 4.8], [21.5, 15, 4.4]);
	sketch
		.fill(15, 13, 3, 8, "o")
		.fill(16, 13, 1, 7, "A")
		.fill(25, 13, 3, 8, "o")
		.fill(26, 13, 1, 7, "D");
	sketch.stamp(FACE, 18, 13);
	return engrave(
		sketch.stamp(
			[
				"......ooooo.....",
				"....oozzyyyoo...",
				"...ozzyoooyyYo..",
				"..ozyoobbboyyYo.",
				"..ozobccbbaoyYo.",
				"..oyobcbbbaAoyYo",
				"...oobcbbbaAooYo",
				"...obccbbbaaAooo",
				"...obooobooooAo.",
				"...obo.ooo..oAo.",
				"...ooo......ooo.",
			],
			13,
			3,
		),
		["yy......yy", "yyyy..yyyy", "yo.yyyy.oy", "yyyyzzyyyy", ".yyyyyyyy.", "...yyyy..."],
	);
}

/** Thor: a broad chest and a braided beard, with the short hammer up over his head and the storm around it. */
function carveThor(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	robe(
		sketch,
		20.5,
		[
			[18, 9],
			[21, 12],
			[34, 13],
			[46, 15],
		],
		4,
	);
	limb(sketch, [16, 38, 4], [15, 46, 3.8]);
	limb(sketch, [26, 38, 4], [27, 46, 3.8]);
	robe(
		sketch,
		20.5,
		[
			[18, 8],
			[23, 9.5],
			[31, 7.5],
			[35, 8.5],
			[41, 9.5],
		],
		4,
	);
	sketch
		.fill(12, 31, 18, 4, "o")
		.fill(12, 32, 18, 2, "Y")
		.fill(12, 32, 18, 1, "y")
		.fill(18, 30, 6, 6, "o")
		.fill(19, 31, 4, 4, "y")
		.fill(19, 31, 3, 1, "z");
	limb(sketch, [10, 21, 4.4], [6.5, 28, 3.6]);
	limb(sketch, [6.5, 28, 3.5], [11, 33, 3.1]);
	limb(sketch, [31, 21, 4.4], [37, 19, 3.6]);
	limb(sketch, [37, 19, 3.5], [35, 13, 3]);
	sketch.fill(33, 7, 4, 11, "o").fill(34, 7, 2, 10, "Y").fill(34, 7, 1, 10, "y");
	limb(sketch, [35, 13, 2.8], [35, 13.5, 2.8]);
	sketch
		.fill(26, 0, 18, 9, "o")
		.fill(27, 1, 16, 7, "a")
		.fill(27, 1, 16, 2, "c")
		.fill(27, 3, 3, 4, "b")
		.fill(40, 3, 3, 5, "A")
		.fill(27, 7, 16, 1, "D")
		.fill(32, 1, 1, 7, "D")
		.fill(37, 1, 1, 7, "D")
		.stamp(["zy", "yz"], 34, 4);
	sketch.stamp(
		[
			"...ooooooo...",
			"..obbbaaaAo..",
			".obcbbbaaaAo.",
			".obooooooaAo.",
			".obccbbbaaAo.",
			"obDcoobooaDAo",
			"obDcccbbaaDAo",
			"obbDDbbaDDaAo",
			"oabbDDDDDaaAo",
			".obabaabaaAo.",
			".obbaDbaDaAo.",
			"..obabaabAo..",
			"..oyyyYyyYo..",
			"...obbaaAo...",
			"...oyyyyYo...",
			"....obaAo....",
			".....ooo.....",
		],
		14,
		7,
	);
	return engrave(sketch.stamp(["...LL", "..Ll.", ".Lll.", "..LlL", ".Ll..", ".L..."], 20, 0), [
		".yyyyyyyy.",
		".yyyyyyyy.",
		".yyyyyyyy.",
		"....yy....",
		"....yy....",
		"....yy....",
	]);
}

/** Hermes: light on his bare legs, one of them already off the ground, with wings on his cap and heels and his staff. */
function carveHermes(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	let wing: Grid = [
		"oo......",
		"ocoo....",
		"obccoo..",
		".obbcco.",
		"..oabbbo",
		"...ooaao",
		".....ooo",
	];
	let mirrored = wing.map((row) => row.split("").reverse().join(""));
	limb(sketch, [24.5, 34, 3.4], [29, 39, 2.8]);
	limb(sketch, [29, 39, 2.6], [32.5, 34.5, 2.2]);
	sketch.stamp(mirrored, 33, 29);
	limb(sketch, [19, 34, 3.4], [18.5, 40, 2.9]);
	limb(sketch, [18.5, 40, 2.7], [18, 45.5, 2.4]);
	sketch.fill(15, 43, 7, 1, "y").stamp(wing, 7, 38);
	robe(
		sketch,
		21.5,
		[
			[19, 5],
			[21, 7.5],
			[29, 5.5],
			[31, 6],
			[36, 9],
		],
		4,
	);
	sketch.fill(16, 29, 12, 2, "Y").fill(16, 29, 12, 1, "z");
	for (let step = 0; step < 9; step++)
		sketch.fill(15 + step, 20 + step, 3, 1, step % 3 === 0 ? "D" : "A");
	limb(sketch, [28.5, 22, 2.7], [35, 24.5, 2.3]);
	limb(sketch, [35, 24.5, 2.2], [38.5, 20, 2]);
	sketch.stamp(["..oooo..", ".oyYYYo.", "oyzyyYYo", "oyyyyYYo", ".oYYYYo.", "..oooo.."], 35, 13);
	limb(sketch, [14.5, 22, 2.7], [9.5, 26, 2.3]);
	sketch
		.fill(7, 11, 3, 29, "o")
		.fill(8, 11, 1, 28, "y")
		.stamp(
			[
				"oo.....oo..",
				"obboooobbo.",
				".obbyybbo..",
				"..oozyoo...",
				"..oboobo...",
				".obo..obo..",
				".obo..obo..",
				"..oboobo...",
				"...obbo....",
				"..oboobo...",
				"..obo.obo..",
				"..oboobo...",
				"...ooo.....",
			],
			3,
			9,
		);
	limb(sketch, [9.5, 26, 2.2], [8.5, 25, 2.2]);
	limb(sketch, [21.5, 13, 4.8], [21.5, 14, 4.4]);
	sketch.stamp(FACE, 18, 12);
	sketch.stamp(
		[
			"...oooooo...",
			"..obccbbao..",
			".obccbbbaao.",
			"obbbbbbbaaao",
			"oDDDDDDDDDDo",
			".oooooooooo.",
		],
		16,
		6,
	);
	sketch.stamp(wing, 10, 3).stamp(mirrored, 26, 3);
	return engrave(sketch, [
		"yy......yy",
		".yyy..yyy.",
		"..yyyyyy..",
		"...yzzy...",
		"..yyyyyy..",
		".yy....yy.",
	]);
}

/** Pollux: a boxer with his guard up, bare to the waist, his forearms bound to the knuckles and his star above him. */
function carvePollux(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	limb(sketch, [17.5, 35, 4], [13.5, 40, 3.4]);
	limb(sketch, [13.5, 40, 3.2], [13, 45.5, 2.9]);
	limb(sketch, [25.5, 35, 4], [29.5, 40, 3.4]);
	limb(sketch, [29.5, 40, 3.2], [30.5, 45.5, 2.9]);
	robe(sketch, 21.5, [
		[18, 7],
		[21, 10],
		[25, 9],
		[31, 6.5],
	]);
	sketch
		.fill(21, 20, 1, 10, "A")
		.fill(14, 24, 6, 1, "A")
		.fill(23, 24, 6, 1, "D")
		.fill(18, 27, 7, 1, "A")
		.fill(18, 29, 7, 1, "A");
	robe(
		sketch,
		21.5,
		[
			[30, 7],
			[33, 8],
			[38, 10],
		],
		6,
	);
	sketch.fill(14, 30, 15, 3, "o").fill(14, 31, 15, 1, "y").fill(14, 31, 7, 1, "z");
	limb(sketch, [21.5, 11.5, 4.9], [21.5, 12.5, 4.5]);
	sketch.stamp(
		[
			"..oooooo..",
			".obabaaAo.",
			"obacbabaAo",
			"oabbabaaDo",
			"obccbbbaao",
			"ocoobbooao",
			"obbbcbbaAo",
			".obbDDaAo.",
			"..obaaAo..",
			"...oooo...",
		],
		17,
		6,
	);
	for (let side of [-1, 1]) {
		let at = (across: number) => 21.5 + across * side;
		limb(sketch, [at(10.5), 21, 3.9], [at(14.5), 29, 3.1]);
		limb(sketch, [at(14.5), 29, 3.1], [at(7), 21, 2.8]);
		for (let band = 0; band < 3; band++) {
			let [x, y] = [Math.round(at(13 - band * 2)), 28 - band * 2];
			sketch.fill(x - 1, y - 1, 2, 3, band % 2 === 0 ? "y" : "Y");
		}
		limb(sketch, [at(5.5), 18.5, 3.3], [at(5.5), 19.5, 3.3]);
		let left = Math.round(at(5.5)) - 2;
		sketch.fill(left, 18, 5, 2, "y").fill(left, 18, 3, 1, "z").fill(left, 21, 5, 1, "Y");
	}
	sketch.stamp(["...oo...", "...zz...", "oozzzzoo", ".ozzzyo.", "..yzzy..", ".oy..yo."], 18, 0);
	return engrave(sketch, [
		"..yyyyyy..",
		".yoyoyoyy.",
		"yyyyyyyyyy",
		"yyyyyyyyy.",
		".yyyyyyyy.",
		"..yyyyyy..",
	]);
}

/** Skadi: wrapped in furs to her chin, with her skis crossed behind her and ice growing where she stands. */
function carveSkadi(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	for (let side of [-1, 1]) {
		sketch.each((x, y) => {
			let middle = 21.5 + side * (15.5 - (y - 2) * 0.55) + (y < 5 ? side * (5 - y) * 0.8 : 0);
			let across = Math.abs(x - middle);
			if (y < 1 || y > 40 || across > 2.4) return null;
			if (across > 1.4 || y < 2) return "o";
			if ((y >> 2) % 5 === 0) return "y";
			return x < middle ? "b" : "A";
		});
	}
	robe(
		sketch,
		21.5,
		[
			[17, 7],
			[21, 10.5],
			[33, 11.5],
			[46, 14],
		],
		6,
	);
	robe(
		sketch,
		21.5,
		[
			[24, 3],
			[30, 4],
			[46, 6],
		],
		3,
	);
	sketch.each((x, y) => {
		let across = Math.abs(x - 21.5);
		let edge = 1.2 * Math.sin(x * 1.7) + 0.8 * Math.sin(x * 0.9);
		let isCollar = y >= 18 && y <= 24 + edge && across < 12 - Math.abs(y - 21) * 0.4;
		let isHem = y >= 42 + edge * 0.6 && y <= 46 && across < 14;
		if (!isCollar && !isHem) return null;
		if (grain(x >> 1, y >> 1, 305) < 0.3) return "a";
		return grain(x, y, 306) < 0.5 ? "c" : "b";
	});
	limb(sketch, [12, 27, 3], [17, 33, 2.4]);
	limb(sketch, [31, 27, 3], [26, 33, 2.4]);
	sketch.stamp(
		["...oo...", "..oiio..", ".oicIio.", "oiciIIio", ".oicIio.", "..oiIo..", "...oo..."],
		18,
		29,
	);
	limb(sketch, [21.5, 13, 5.6], [21.5, 14.5, 5.2]);
	sketch.stamp(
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
		15,
		6,
	);
	for (let [x, height] of [
		[3, 8],
		[7, 12],
		[36, 11],
		[40, 7],
	] as const) {
		sketch.each((column, y) => {
			let up = 50 - y;
			let half = up > height - 3 ? (height - up) * 0.9 : 2;
			if (up < 0 || up > height || Math.abs(column - x) > half) return null;
			if (Math.abs(column - x) > half - 1 || up === 0) return "o";
			if (column === x) return "i";
			return column < x ? "c" : "I";
		});
	}
	return engrave(sketch, [
		"y..yyyy..y",
		".yy.yy.yy.",
		"yyyyzzyyyy",
		"yyyyzzyyyy",
		".yy.yy.yy.",
		"y..yyyy..y",
	]);
}

/** Illapa: in the woven tunic of the mountains and a crown of feathers, his sling turning over him with a bolt in it. */
function carveIllapa(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	limb(sketch, [17, 40, 3.2], [17, 46, 3]);
	limb(sketch, [26, 40, 3.2], [26, 46, 3]);
	sketch.fill(14, 43, 7, 1, "y").fill(23, 43, 7, 1, "y");
	robe(sketch, 21.5, [
		[19, 7],
		[21, 9.5],
		[30, 9],
		[41, 11],
	]);
	for (let row = 0; row < 2; row++) {
		for (let column = 0; column < 5; column++) {
			let isGold = (row + column) % 2 === 0;
			sketch
				.fill(12 + column * 4, 31 + row * 4, 4, 4, isGold ? "y" : "D")
				.fill(13 + column * 4, 32 + row * 4, 2, 2, isGold ? "D" : "b");
		}
	}
	sketch.fill(11, 30, 21, 1, "o").fill(11, 39, 21, 1, "o");
	sketch.stamp(["yyyyyyyyyyy", ".yYyYyYyYy.", "..yyzzzyy..", "...yzLzy...", "....yyy...."], 16, 20);
	limb(sketch, [30, 22, 3], [36, 21, 2.6]);
	limb(sketch, [36, 21, 2.5], [36, 14, 2.4]);
	limb(sketch, [13, 22, 3], [8, 28, 2.6]);
	limb(sketch, [8, 28, 2.5], [8, 32, 2.4]);
	sketch.stamp(
		[
			"....ooo",
			"...olLo",
			"..olLo.",
			".olLo..",
			"olllooo",
			"ooollLo",
			"..olLo.",
			".olLo..",
			"olLo...",
			"oLo....",
			"oo.....",
		],
		5,
		31,
	);
	sketch.each((x, y) => {
		let far = Math.abs(Math.hypot((x - 27) / 1.6, y - 6) - 6);
		if (y > 13 || (x < 24 && y > 5)) return null;
		return far < 0.45 ? "Y" : null;
	});
	limb(sketch, [21.5, 14, 4.8], [21.5, 15, 4.4]);
	sketch
		.fill(15, 13, 3, 8, "o")
		.fill(16, 13, 1, 7, "A")
		.fill(25, 13, 3, 8, "o")
		.fill(26, 13, 1, 7, "D");
	sketch.stamp(FACE, 18, 13);
	sketch.stamp(
		[
			"...o..oo..o...",
			"..obooccooao..",
			".oobobccbobAo.",
			".obbobcbboaAo.",
			"oobbobcbboaAoo",
			"obobobcbboaoAo",
			"obbooyyyyooaAo",
			".oyyyzLLzyyyo.",
			".oYyyzLLzyyYo.",
			"..oooyyyyooo..",
		],
		15,
		3,
	);
	sketch.stamp(["....oo", "..oolo", ".olllo", "olllo.", ".oollo", "..olo.", "..oo.."], 36, 0);
	return engrave(sketch, [
		".....yyy..",
		"....yyy...",
		"...yyyyy..",
		"....zzy...",
		"...yy.....",
		"..yy......",
	]);
}

/** The block nobody has carved yet: rough stone with the marks of a chisel and an offering before it. */
function carveBlock(): Sketch {
	let sketch = new Sketch(SIZE.height, SIZE.width);
	let edge = (y: number) =>
		9.5 + Math.min(2.5, (y - 14) * 0.35) + (grain(y >> 2, 0, 302) - 0.5) * 2.4;
	carveBase(sketch).each((x, y) => {
		let across = x - 21.5;
		let top = 14 + Math.abs(across + 3) * 0.55 + grain(x >> 2, 0, 303) * 2;
		if (y < top || y > 47 || Math.abs(across) > edge(y) + 1) return null;
		if (y < top + 1 || y > 46 || Math.abs(across) > edge(y)) return "o";
		let facet = across + (y - 30) * 0.28;
		if (y < top + 4) return facet < 3 ? "c" : "b";
		if (Math.abs(facet + 3) < 0.7 || Math.abs(facet - 5) < 0.6) return "D";
		let tone = band(
			facet,
			[
				[-3, "b"],
				[5, "a"],
			],
			"A",
		);
		return grain(x >> 1, y >> 1, 304) < 0.1 ? "A" : tone;
	});
	for (let [x, y] of [
		[15, 24],
		[18, 29],
		[23, 22],
		[22, 36],
		[27, 31],
		[14, 38],
	] as const)
		sketch.stamp(["..D", ".Dc", "Dc."], x, y);
	return sketch;
}

/** Hecate: three faces under one crown, a lit torch on each side, and at her belt the keys of every road. */
function carveHecate(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	for (let [side, x] of [
		[-1, 5],
		[1, 39],
	] as const) {
		limb(sketch, [22 + side * 5, 22, 2.8], [22 + side * 11, 27, 2.5]);
		limb(sketch, [22 + side * 11, 27, 2.4], [x, 22, 2.2]);
		sketch
			.fill(x - 2, 13, 4, 18, "o")
			.fill(x - 1, 13, 2, 17, "Y")
			.fill(x - 1, 13, 1, 17, "y")
			.fill(x - 3, 12, 6, 3, "o")
			.fill(x - 2, 12, 4, 2, "z");
		burn(sketch, [
			[x, 13, 12, 7, side],
			[x + side, 13, 8, 6, side * 3],
		]);
		limb(sketch, [x, 22, 2.2], [x, 22.5, 2.2]);
	}
	robe(
		sketch,
		22,
		[
			[19, 5],
			[22, 7.4],
			[29, 5.8],
			[32, 5.6],
			[37, 8],
			[46, 11.5],
		],
		7,
	);
	sketch
		.fill(15, 30, 14, 2, "y")
		.fill(15, 30, 7, 1, "z")
		.stamp(
			[
				"..oooo..",
				".ozyyYo.",
				".oyooyo.",
				".oyooyo.",
				"..oyYo..",
				"..oyo...",
				"..oyyyo.",
				"..oyo...",
				"..oyyyo.",
				"...ooo..",
			],
			18,
			32,
		);
	sketch
		.stamp(
			[
				"...ooo.",
				"..obbbb",
				".obccbb",
				".oboobb",
				"obbbbbb",
				"oobbbbb",
				".oDDbb.",
				".obbba.",
				"..oooo.",
			],
			11,
			10,
		)
		.stamp(
			[
				"ooo....",
				"aaaao..",
				"abbbao.",
				"AbooAo.",
				"AbbbbAo",
				"AbbbAoo",
				".ADDAo.",
				".AAAAo.",
				".oooo..",
			],
			26,
			10,
		)
		.stamp(
			[
				"..ooooo..",
				".obccbao.",
				"obccbbbAo",
				"oboobooAo",
				"obbbcbbAo",
				"obbbcbbAo",
				".obDDDAo.",
				"..obbAo..",
				"...ooo...",
			],
			17,
			11,
		)
		.stamp(HECATE_CROWN, 12, 2);
	return engrave(sketch, [
		"yy......yy",
		".yy....yy.",
		"..yyyyyy..",
		"....yy....",
		"....yy....",
		"....yy....",
	]);
}

/** The statue of each god. */
export const GOD_STATUES: Readonly<Record<GodId, Drawing>> = {
	tyr: { detail: 2, grid: carveTyr().grid(), palette: STATUE_COLORS },
	neith: { detail: 2, grid: carveNeith().grid(), palette: STATUE_COLORS },
	kagutsuchi: { detail: 2, grid: carveKagutsuchi().grid(), palette: STATUE_COLORS },
	athena: { detail: 2, grid: carveAthena().grid(), palette: STATUE_COLORS },
	thor: { detail: 2, grid: carveThor().grid(), palette: STATUE_COLORS },
	hermes: { detail: 2, grid: carveHermes().grid(), palette: STATUE_COLORS },
	pollux: { detail: 2, grid: carvePollux().grid(), palette: STATUE_COLORS },
	skadi: { detail: 2, grid: carveSkadi().grid(), palette: STATUE_COLORS },
	illapa: { detail: 2, grid: carveIllapa().grid(), palette: STATUE_COLORS },
	hecate: { detail: 2, grid: carveHecate().grid(), palette: STATUE_COLORS },
	shu: { detail: 2, grid: carveShu().grid(), palette: STATUE_COLORS },
	pachamama: { detail: 2, grid: carvePachamama().grid(), palette: STATUE_COLORS },
	amaterasu: { detail: 2, grid: carveAmaterasu().grid(), palette: STATUE_COLORS },
	morrigan: { detail: 2, grid: carveMorrigan().grid(), palette: STATUE_COLORS },
	hades: { detail: 2, grid: carveHades().grid(), palette: STATUE_COLORS },
	ogun: { detail: 2, grid: carveOgun().grid(), palette: STATUE_COLORS },
	cernunnos: { detail: 2, grid: carveCernunnos().grid(), palette: STATUE_COLORS },
	odin: { detail: 2, grid: carveOdin().grid(), palette: STATUE_COLORS },
	loki: { detail: 2, grid: carveLoki().grid(), palette: STATUE_COLORS },
	hephaestus: { detail: 2, grid: carveHephaestus().grid(), palette: STATUE_COLORS },
	poseidon: { detail: 2, grid: carvePoseidon().grid(), palette: STATUE_COLORS },
};

/** The guardian of the church, the same for everybody. */
export const GUARDIAN: Drawing = {
	detail: 2,
	grid: carveGuardian().grid(),
	palette: STATUE_COLORS,
};

/** What stands on the pedestal at home until a god is chosen. */
export const UNCARVED: Drawing = { detail: 2, grid: carveBlock().grid(), palette: STATUE_COLORS };
