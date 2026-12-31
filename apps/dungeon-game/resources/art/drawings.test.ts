/**
 * Every drawing is well formed: rows of one length, a known size, and a color for each key, so a
 * slip in a grid fails here instead of showing as a hole in a figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { describe, expect, test } from "vitest";

import type { Likeness } from "~/app/services/game/look";

import {
	BEARDS,
	DEFAULT_LOOK,
	DYES,
	EYES,
	FACES,
	HAIR_COLORS,
	HAIRSTYLES,
	MARKS,
	SKINS,
} from "~/app/services/game/look";
import { MOUNTS } from "~/app/services/game/mounts/kinds";
import { flatten } from "~/app/test/pixel-art";
import { expectWhole as expectColored } from "~/app/test/tiles";

import type { AllyLook } from "./allies/look";
import type { BodyLook, FeetLook, HandsLook, HeadLook } from "./attire/index";
import type { Art, Plate } from "./bitmap";
import type { Material, Outfit } from "./hero";
import type { Grid, Palette } from "./sprite";
import type { VoiceFrame } from "./voices";

import { ALLY_LOOKS } from "./allies/index";
import { TALL } from "./attire/attire";
import { BODIES, FEET, HANDS, HEADS } from "./attire/index";
import { flatOf, writtenOf } from "./bitmap";
import { CANDLE, drawDeparted, FLOWERS, GRAVESTONE, shutEyes } from "./farewell/pieces";
import { FLAMES_BEFORE, FLAMES_BEHIND } from "./fire";
import { BAT_FRAMES } from "./foe/bat";
import { BONES, FUR } from "./foe/colors";
import { GUARD_FRAMES } from "./foe/guard";
import { SKELETON_FRAMES } from "./foe/skeleton";
import { GLOW, GLOW_ICON } from "./glow";
import { GOD_STATUES, GUARDIAN, UNCARVED } from "./gods";
import { heroFrames, heroPalette, heroPoses } from "./hero";
import * as home from "./home";
import * as items from "./item";
import { MOUNT_LOOKS, mountFace, mountGrid, RIDER_LEGS, seated } from "./mounts/index";
import { MOMENTS } from "./mounts/mount";
import * as pastimes from "./pastimes";
import { BOW_PIECES, HELD_PIECES, RIMS } from "./pieces/held";
import { PIECE_ICONS } from "./pieces/icons";
import { SET_ICONS } from "./pieces/sets";
import { EMBLEMS } from "./spells/emblems";
import { SPELL_ICONS } from "./spells/looks/index";
import { flip, ink } from "./sprite";
import { START_LEVEL_ICONS } from "./start-level";
import { HELD_TROPHIES, TROPHY_ICONS } from "./trophies";
import { VOICE_FRAMES, VOICES } from "./voices";

/** Checks a grid's size and that its palette knows every key. */
function expectWhole(grid: Grid, palette: Palette, size?: { width: number; height: number }): void {
	let widths = new Set(grid.map((row) => row.length));
	expect([...widths]).toHaveLength(1);
	if (size !== undefined) expect([grid[0]!.length, grid.length]).toEqual([size.width, size.height]);
	let keys = new Set(grid.join("").replaceAll(".", ""));
	expect([...keys].filter((key) => palette[key] === undefined)).toEqual([]);
}

/** Checks that something to show has something in it and a size, whichever way it is written; its colors are checked as it is read. */
function expectPainted(art: Art, size?: { width: number; height: number }): void {
	let { height, width } = flatOf(art);
	if (size !== undefined) expect([width, height]).toEqual([size.width, size.height]);
	expect(outlineOf(art)).toContain("#");
}

/** Where something to show has a pixel, as text. */
function outlineOf(art: Art): string {
	let bitmap = flatOf(art);
	return Array.from({ length: bitmap.height }, (_, y) =>
		Array.from({ length: bitmap.width }, (_key, x) => (bitmap.get(x, y) === null ? "." : "#")).join(
			"",
		),
	).join("\n");
}

/** Checks that a bitmap has something drawn, and its size. */
function expectDrawn(
	bitmap: Bitmap<any, any>,
	size: { width: number; height: number } = bitmap,
): void {
	expect(namesIn(bitmap).size).toBeGreaterThan(1);
	expect([bitmap.width, bitmap.height]).toEqual([size.width, size.height]);
}

/** Whether a statue has fire in it. */
function isBurning(statue: Bitmap): boolean {
	let names = namesIn(statue);
	return ["w", "f", "r", "R"].some((fire) => names.has(fire));
}

/** The names of the colors a bitmap has pixels of. */
function namesIn(bitmap: Bitmap<any, any>): Set<string> {
	let names = Array.from({ length: bitmap.pixelCount }, (_, at): string | null =>
		bitmap.get(at % bitmap.width, Math.floor(at / bitmap.width)),
	);
	return new Set(names.filter((name) => name !== null));
}

/** Checks a character in every pose. */
function expectWholeHero(
	look: Likeness,
	outfit: Outfit = { head: null, body: "leather", feet: null },
): void {
	let palette = heroPalette(look, outfit);
	for (let frame of Object.values(heroFrames(look, outfit)).flatMap((views) =>
		Object.values(views).flat(),
	)) {
		expectWhole(frame, palette, { width: 16, height: 24 });
	}
}

const MATERIALS: (Material | null)[] = [null, "leather", "iron", "steel", "orichalcum"];

describe("the character", () => {
	test.each(HAIRSTYLES)("%s hair is whole in every pose, with and without armor", (hair) => {
		for (let material of MATERIALS) {
			let look = { ...DEFAULT_LOOK, hair, paint: "scarlet-gold" as const };
			let outfit = { head: material, body: material, feet: material };
			let palette = heroPalette(look, outfit);
			for (let views of Object.values(heroFrames(look, outfit))) {
				for (let frame of Object.values(views).flat()) {
					expectWhole(frame, palette, { width: 16, height: 24 });
				}
			}
		}
	});

	test.each(HAIRSTYLES)("%s hair is whole under the horns and over the mantle", (hair) => {
		let look = { ...DEFAULT_LOOK, hair };
		let outfit = { head: "asterion", body: "mantle", feet: null, hands: "gleipnir" } as const;
		let palette = heroPalette(look, outfit);
		for (let views of Object.values(heroFrames(look, outfit))) {
			for (let frame of Object.values(views).flat()) {
				expectWhole(frame, palette, { width: 16, height: 24 });
			}
		}
	});

	test.each(HAIRSTYLES)(
		"%s hair is whole with everything that has a drawing of its own",
		(hair) => {
			let look = { ...DEFAULT_LOOK, hair };
			let plain: Outfit = { head: null, body: "leather", feet: null };
			let outfits: Outfit[] = [
				...Object.keys(HEADS).map((head) => ({ ...plain, head: head as HeadLook })),
				...Object.keys(BODIES).map((body) => ({ ...plain, body: body as BodyLook })),
				...Object.keys(FEET).map((feet) => ({ ...plain, feet: feet as FeetLook })),
				...Object.keys(HANDS).map((hands) => ({ ...plain, hands: hands as HandsLook })),
			];
			for (let outfit of outfits) {
				let palette = heroPalette(look, outfit);
				let frames = Object.values(heroFrames(look, outfit)).flatMap((views) =>
					Object.values(views).flat(),
				);
				let isTall = frames[0]!.length > 24;
				let size = isTall ? { width: TALL.width, height: TALL.height } : { width: 16, height: 24 };
				for (let frame of frames) expectWhole(frame, palette, size);
			}
		},
	);

	test.each(FACES)("the %s face is whole with every beard and everything it can carry", (face) => {
		let extras = { earrings: true, pointedEars: true, streak: true };
		for (let beard of BEARDS) {
			for (let mark of MARKS) {
				expectWholeHero({ ...DEFAULT_LOOK, ...extras, hair: "cropped", face, beard, mark });
			}
		}
	});

	test.each(HAIRSTYLES)("%s hair is whole with a long beard, glasses and a streak", (hair) => {
		let look = {
			...DEFAULT_LOOK,
			hair,
			beard: "long-beard",
			mark: "glasses",
			streak: true,
		} as const;
		for (let material of MATERIALS) {
			expectWholeHero(look, { head: material, body: material, feet: material });
		}
	});

	test("every skin, hair and eye color has a color of its own", () => {
		let bare: Outfit = { head: null, body: null, feet: null };
		let ofSkin = SKINS.map((skin) => heroPalette({ ...DEFAULT_LOOK, skin }, bare)["s"]);
		let ofHair = HAIR_COLORS.map(
			(hairColor) => heroPalette({ ...DEFAULT_LOOK, hairColor }, bare)["h"],
		);
		let ofEyes = EYES.map((eyes) => heroPalette({ ...DEFAULT_LOOK, eyes }, bare)["e"]);

		for (let colors of [ofSkin, ofHair, ofEyes]) {
			expect(new Set(colors).size).toBe(colors.length);
			expect(colors.every((color) => /^#[0-9a-f]{6}$/.test(color ?? ""))).toBe(true);
		}
	});

	test.each(DYES)("%s has every color cloth and paint need", (dye) => {
		let palette = heroPalette(
			{ ...DEFAULT_LOOK, cloth: dye, paint: dye },
			{ head: null, body: "steel", feet: null },
		);

		expect(Object.values(palette).every((paint) => /^#[0-9a-f]{6}$/.test(paint))).toBe(true);
	});

	test("bare armor shows no paint", () => {
		let look = { ...DEFAULT_LOOK, paint: null };
		let { walk } = heroFrames(look, { head: null, body: "steel", feet: null });

		expect(walk.down[0]!.join("")).not.toMatch(/[pPQ]/);
	});
});

test("the skeleton is whole in every frame and color", () => {
	for (let palette of Object.values(BONES)) {
		for (let frame of SKELETON_FRAMES)
			expectWhole(writtenOf(frame).grid, palette, { width: 16, height: 24 });
	}
});

test("the bat is whole in every frame and color, the flash included", () => {
	expect(Object.keys(FUR)).toContain("flash");
	let frames = BAT_FRAMES.map((frame) => writtenOf(frame).grid);
	for (let palette of Object.values(FUR)) {
		for (let frame of frames) expectWhole(frame, palette, { width: 24, height: 14 });
	}
	expect(new Set(frames.map((frame) => frame.join())).size).toBeGreaterThanOrEqual(2);
});

test("a guard's shield keeps its size as it cracks, from the front and from the side", () => {
	let { BONE_SHIELD, BONE_SHIELD_CRACKED, BONE_SHIELD_SPLIT } = items;
	let { BONE_SHIELD_SIDE, BONE_SHIELD_SIDE_CRACKED, BONE_SHIELD_SIDE_SPLIT } = items;

	for (let shield of [BONE_SHIELD, BONE_SHIELD_CRACKED, BONE_SHIELD_SPLIT]) {
		expectPainted(shield, { width: 12, height: 12 });
	}
	for (let shield of [BONE_SHIELD_SIDE, BONE_SHIELD_SIDE_CRACKED, BONE_SHIELD_SIDE_SPLIT]) {
		expectPainted(shield, { width: 9, height: 14 });
	}
});

test("a guard off balance reaches past its body with its shield arm, on either side", () => {
	let left = GUARD_FRAMES.left.map((frame) => writtenOf(frame).grid);
	let right = GUARD_FRAMES.right.map((frame) => writtenOf(frame).grid);

	expect(left.map((frame) => flip(frame))).toEqual(right);
	for (let frame of right) {
		expectWhole(frame, BONES.default, { width: 24, height: 24 });
		expect(frame.some((row) => /[bB]/.test(row.slice(18)))).toBe(true);
	}
});

test("the fire burns and goes out on the same stones", () => {
	let { CAMPFIRE_1, CAMPFIRE_2, CAMPFIRE_3, EMBERS } = items;
	let stones = (fire: Plate) => {
		let { height, width } = fire.bitmap;
		let below = fire.bitmap.crop({ x: 0, y: height - 8, width, height: 8 });
		return Array.from({ length: width * 8 }, (_, at) =>
			below.get(at % width, Math.floor(at / width)),
		);
	};
	for (let fire of [CAMPFIRE_1, CAMPFIRE_2, CAMPFIRE_3]) {
		expectPainted(fire, { width: 44, height: 38 });
		expect(stones(fire)).toEqual(stones(EMBERS));
	}
	expectPainted(EMBERS, { width: 44, height: 20 });
});

test("the pieces of a place are drawn at full detail, and what is carried is not", () => {
	let { ARROW, BAG, BED, BOW, PASSAGE } = items;

	expectPainted(PASSAGE, { width: 54, height: 52 });
	expectPainted(BED, { width: 44, height: 50 });
	expect([BED, PASSAGE].map((piece) => piece.detail)).toEqual([2, 2]);
	expect([ARROW, BAG, BOW].filter((item) => item.detail === 2)).toEqual([]);
});

test("every statue is whole and of one size, and each god has an outline of its own", () => {
	let statues = [...Object.values(GOD_STATUES), UNCARVED];

	for (let { bitmap, detail } of statues) {
		expect(detail).toBe(2);
		expectDrawn(bitmap, { width: 44, height: 66 });
	}
	let outlines = statues.map(({ bitmap }) => outlineOf({ bitmap }));
	expect(new Set(outlines).size).toBe(statues.length);
});

test("the guardian of the church stands apart from every god: wings on both sides, and a light and no fire", () => {
	let { bitmap, detail } = GUARDIAN;
	expect(detail).toBe(2);
	expectDrawn(bitmap, { width: 44, height: 66 });

	let figure = bitmap.crop({ x: 0, y: 0, width: bitmap.width, height: 46 });
	expect(outlineOf({ bitmap: figure })).toBe(outlineOf({ bitmap: figure.flipX() }));
	let gods = Object.values(GOD_STATUES).map((god) => outlineOf({ bitmap: god.bitmap }));
	expect(gods).not.toContain(outlineOf({ bitmap }));
	expect(isBurning(bitmap)).toBe(false);
});

test("only Kagutsuchi and the torches of Hecate burn", () => {
	let burning = Object.entries(GOD_STATUES).filter(([, { bitmap }]) => isBurning(bitmap));

	expect(burning.map(([god]) => god)).toEqual(["kagutsuchi", "hecate"]);
});

test("every branch has a round emblem of its own, which no icon of a spell looks like", () => {
	let shape = (grid: Grid) => grid.join("\n").replaceAll(/[^.\n]/g, "#");
	let fields = Object.values(EMBLEMS).map(({ colors }) => colors.field);
	let seals = Object.values(EMBLEMS).map(flatten);
	let [seal] = Object.values(EMBLEMS);
	for (let { grid, palette } of seals) expectWhole(grid, palette, { width: 16, height: 16 });

	expect(new Set(seals.map(({ grid }) => shape(grid))).size).toBe(1);
	expect(new Set(seals.map(({ grid }) => grid.join("\n"))).size).toBe(seals.length);
	expect(new Set(fields).size).toBe(seals.length);
	let icons = Object.values(SPELL_ICONS).map((icon) => outlineOf(icon));
	expect(icons).not.toContain(outlineOf({ bitmap: seal! }));
});

test("the levels of a start tell apart by how many steps are empty, before any color", () => {
	let empty = Object.values(START_LEVEL_ICONS).map(({ bitmap }) => {
		let { grid, palette } = writtenOf(bitmap);
		expectWhole(grid, palette, { width: 16, height: 16 });
		return grid.join("").replaceAll(/[^e]/g, "").length;
	});
	expect(empty).toEqual([...empty].sort((a, b) => b - a));
	expect(new Set(empty).size).toBe(3);
	expect(empty.at(-1)).toBe(0);
});

test("the flames of a foe on fire are whole and wide enough to wrap it", () => {
	for (let flames of FLAMES_BEHIND) expectPainted(flames, { width: 44, height: 64 });
	for (let flames of FLAMES_BEFORE) expectPainted(flames, { width: 44, height: 28 });
});

test("every item is whole", () => {
	let { CRYSTALS, ...single } = items;
	let { CHEST, PLANT, RUG, SHELVES, WINDOW } = home;
	let shelves = [...SHELVES].map(([, shelf]) => shelf);
	for (let piece of [CHEST, PLANT, RUG, WINDOW, ...shelves]) {
		expectColored(piece, "", { width: piece.width, height: piece.height });
	}
	for (let drawing of [...CRYSTALS, ...Object.values(single)]) expectPainted(drawing);
});

test("every trophy is whole in the hand and in the menus", () => {
	for (let bitmap of Object.values(HELD_TROPHIES)) expectPainted({ bitmap });
	for (let icon of Object.values(TROPHY_ICONS)) expectPainted(icon, { width: 16, height: 16 });
});

test("every legendary piece with a drawing of its own is whole in the hand and in the menus", () => {
	for (let bitmap of Object.values(HELD_PIECES)) expectPainted({ bitmap });
	for (let bitmap of Object.values(RIMS)) expectPainted({ bitmap });
	for (let [, bitmap] of BOW_PIECES.robin) expectPainted({ bitmap });
	for (let icon of Object.values({ ...PIECE_ICONS, ...SET_ICONS }))
		expectPainted(icon, { width: 16, height: 16 });
});

test("the glow is whole at work, over something that does not fit and in the menus", () => {
	for (let glow of [GLOW, GLOW.recolor("red")]) {
		expectColored(glow, "", { width: 13, height: 13 });
	}
	expectColored(GLOW_ICON, "", { width: 16, height: 16 });
});

test("layers keep what is under their dots, and mirroring turns a row around", () => {
	expect(ink(["ab", "cd"], 1, [".x"])).toEqual(["ab", "cx"]);
	expect(flip(["ab."])).toEqual([".ba"]);
});

/** The sides an ally that never walks has a picture for. */
const FACINGS_DRAWN = ["up", "down", "left", "right"] as const;

test("the last scene of an only life is whole, whoever lies there and whatever they wear", () => {
	let candles = CANDLE.frames.map((moment) => CANDLE.frame(moment));
	for (let bitmap of [GRAVESTONE.bitmap, FLOWERS.bitmap, ...candles]) expectDrawn(bitmap);
	let bare: Outfit = { head: null, body: null, feet: null };
	let heads = (Object.keys(HEADS) as HeadLook[]).map((head) => ({ ...bare, head }));
	let people = [
		...HAIRSTYLES.map((hair) => ({ look: { ...DEFAULT_LOOK, hair }, outfit: bare })),
		...heads.map((outfit) => ({ look: DEFAULT_LOOK, outfit })),
	];
	for (let { look, outfit } of people) {
		let { body, spirit } = drawDeparted(look, outfit);
		expectDrawn(body.bitmap);
		expectDrawn(spirit.bitmap);
		expect(body.bitmap.width, "lying down").toBeGreaterThan(body.bitmap.height);
		expect(spirit.bitmap.height, "standing").toBeGreaterThan(spirit.bitmap.width);
	}
});

test("whoever lies there has their eyes shut, with every face", () => {
	for (let face of FACES) {
		let front = heroPoses({ ...DEFAULT_LOOK, face }, { head: null, body: null, feet: null }).walk
			.down[0]!;
		let shut = shutEyes(front);
		expect(namesIn(shut)).not.toContain("w");
		expect(namesIn(shut)).not.toContain("e");
		expect([shut.width, shut.height]).toEqual([front.width, front.height]);
	}
});

test("a spirit is paler than the character it leaves, with a line of light around it", () => {
	let { body, spirit } = drawDeparted(DEFAULT_LOOK, { head: null, body: null, feet: null });
	let dark = (paint: string) => Number.parseInt(paint.slice(5, 7), 16) < 0x80;
	expect(Object.values<string>(body.bitmap.colors).some(dark)).toBe(true);
	expect(Object.values<string>(spirit.bitmap.colors).some(dark)).toBe(false);
	expect(namesIn(spirit.bitmap)).toContain("~");
	expect(namesIn(body.bitmap)).not.toContain("~");
});

describe("allies", () => {
	test.each(Object.entries<AllyLook>(ALLY_LOOKS))("the %s is whole", (kind, look) => {
		let face = writtenOf(look.face);
		expectWhole(face.grid, face.palette, { width: 8, height: 7 });
		if (look.walk !== undefined) expect(look.walk).toHaveLength(4);
		let isStill = FACINGS_DRAWN.every((facing) => look.held?.[facing] !== undefined);
		let drawn = [
			look.creature !== undefined,
			look.walk !== undefined,
			look.isTwin === true,
			isStill,
		];
		expect(drawn.filter(Boolean)).toHaveLength(kind === "raised" ? 0 : 1);
		for (let { grid, palette } of (look.walk ?? []).map(writtenOf)) {
			expectWhole(grid, palette, { width: 16, height: 24 });
		}
		for (let { grid, palette } of Object.values(look.held ?? {}).map(writtenOf))
			expectWhole(grid, palette);
	});
});

describe.each(VOICES)("the frame of the voice %s", (voice) => {
	let { bitmap, crest, edge } = VOICE_FRAMES[voice];

	test("is a whole square with room for its edge on every side", () => {
		expect(bitmap.width).toBe(bitmap.height);
		expect(edge * 2).toBeLessThan(bitmap.height);
		if (crest !== null) expectPainted(crest);
	});

	test("has a shape no other voice has", () => {
		let shapeOf = (frame: VoiceFrame) =>
			`${outlineOf(frame)} ${frame.crest === null ? "" : outlineOf(frame.crest)}`;
		let others = VOICES.filter((other) => other !== voice).map((other) => VOICE_FRAMES[other]);
		for (let other of others) expect(shapeOf(other)).not.toBe(shapeOf(VOICE_FRAMES[voice]));
	});
});

test("what foes have beside them is whole", () => {
	let { FIRES, GREENS, LETTERS, REST_LIGHT, ROAST, TALK } = pastimes;
	for (let bitmap of [...FIRES, GREENS, ...LETTERS, REST_LIGHT, ROAST, ...TALK]) {
		expectPainted({ bitmap });
	}
});

describe("the animals to ride", () => {
	test.each(MOUNTS)("the %s is whole from every side at every moment", (kind) => {
		let palette = { ...MOUNT_LOOKS[kind].palette, p: "#ffffff", P: "#ffffff" };
		for (let layer of ["behind", "front"] as const) {
			for (let view of ["down", "side", "up"] as const) {
				for (let moment of MOMENTS.keys()) {
					expectWhole(mountGrid(kind, layer, view, moment), palette);
				}
			}
		}
		let face = writtenOf(mountFace(kind).bitmap);
		expectWhole(face.grid, face.palette, { width: 16, height: 16 });
	});

	test("whoever rides them keeps everything but their legs", () => {
		let outfit: Outfit = { head: null, body: "leather", feet: "leather" };
		let frame = heroFrames(DEFAULT_LOOK, outfit).walk.side[0]!;
		let cut = seated(frame);
		expect(cut.slice(0, -3)).toEqual(frame.slice(0, -3));
		expect(cut.at(-1)).toBe(".".repeat(16));
		for (let leg of Object.values(RIDER_LEGS)) {
			expectWhole(leg, heroPalette(DEFAULT_LOOK, outfit));
		}
	});
});
