/**
 * The colors of the art. Every material is a ramp of five tones, from the deepest shadow to the brightest
 * light, whose hue moves from cold to warm on the way, so a shadow is a color of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A color as the drawings name it, which is the color itself. */
export type Color = `#${string}`;

/** Five tones of one material, darkest first. */
export type Ramp = readonly [Color, Color, Color, Color, Color];

/** Names a color written as hexadecimal digits, two more when it lets others through. */
export function hex(text: string): Color {
	return `#${text}`;
}

/** The palette of a drawing that uses only these colors. */
export function paletteOf(colors: Iterable<Color>): { default: Record<string, string> } {
	return { default: Object.fromEntries(Array.from(colors, (color) => [color, color])) };
}

/** Reads five colors separated by spaces. */
export function ramp(text: string): Ramp {
	let [a = "", b = "", c = "", d = "", e = ""] = text.split(" ");
	return [hex(a), hex(b), hex(c), hex(d), hex(e)];
}

/** The line around every figure and piece. */
export const OUTLINE = hex("0c0814");

/** What figures and pieces are made of. */
export const MATERIALS = {
	green: ramp("16281e 28502a 4c8030 86b43c d0e46c"),
	troll: ramp("1c2036 2e4458 4a7078 7ca694 c4dcb0"),
	skin: ramp("4a1c28 8c4034 cc7848 f0b078 ffe4b4"),
	steel: ramp("1c2038 3c4a70 6c84a8 aec4d4 f8ffff"),
	red: ramp("3a0c24 741828 b82c2c e8603c ffb060"),
	gold: ramp("4a2018 8c4c1c d08c28 f8cc48 fffab0"),
	blue: ramp("181444 28307c 3c5cc0 64a0ec bcecff"),
	white: ramp("4c4470 8480a8 b8bcd0 e8ecec ffffff"),
	leather: ramp("28141c 4c2824 7c4830 b07844 e0b070"),
	wood: ramp("2c1a20 543028 885434 bc8848 e8c47c"),
	straw: ramp("33201c 664420 a07830 d0ac50 f4dc90"),
	dark: ramp("100c1c 20203a 383c5c 5c6884 98a8b4"),
	pit: ramp("07060d 0c0a16 14101f 1c182c 262038"),
	cloak: ramp("1c0e1c 341a22 582c20 844420 b47034"),
	hood: ramp("2c1220 58241c 90441e c87a2c f0b458"),
	ether: ramp("083c60 107c98 28c4c4 8cf4dc f4fff4"),
	pool: ramp("0c5c7c 14849c 1ca4b0 28c4c4 58e0d4"),
	drained: ramp("141a30 20304a 344c64 567484 84a4a8"),
	bone: ramp("4c3838 8c7460 c4b088 ecdcb0 fffcec"),
	mauve: ramp("2c1834 543050 885474 bc8898 e8c0b8"),
	rust: ramp("2c1c28 503440 80584c b08460 dcc098"),
	slate: ramp("141224 2c2c4c 484c70 6c7494 a0a8b8"),
	slime: ramp("1c0830 380e4c 5c1870 8c2898 bc48b8"),
	ooze: ramp("4c1460 7c2088 b43cac e874d8 ffd0f8"),
	crust: ramp("241430 40243c 603c4c 805860 a07c78"),
	day: ramp("a0602c d89038 f8c858 fff09c fffff0"),
	glare: ramp("ffd470 ffe498 fff2bc fffbe0 ffffff"),
	soulRed: ramp("8c1c30 e04c3c ff8c6c ffc8ac fff6ee"),
	soulBlue: ramp("28309c 4c70ec 80b0ff bcdcff f6fcff"),
	soulGold: ramp("8c5010 dc9820 fcc848 ffe894 fffce8"),
	soulWhite: ramp("7868a8 b0a4d8 dcd4f4 f6f2ff ffffff"),
} satisfies Record<string, Ramp>;

/** The name of a material. */
export type Material = keyof typeof MATERIALS;

/** The two rings of light around the core, the only colors that let others through. */
export const GLOW = { near: hex("28c4c458"), far: hex("28c4c428") } as const;

/** What eyes, mouths and the marks of the souls are written with. */
const MARKS = "0c0814 fffcec ffe850 e84020 581828 8cf4dc 701430 20207c 6c3414 6c5c98";

/** Every color a rendered build can show. */
export const PALETTES = paletteOf([
	OUTLINE,
	...Object.values(MATERIALS).flat(),
	...MARKS.split(" ").map(hex),
	...Object.values(GLOW),
]);
