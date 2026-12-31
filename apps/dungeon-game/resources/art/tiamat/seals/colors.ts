/**
 * The colors of the faces on the seals: those of each head once its seal is lit, and stone while it sleeps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { OUTLINE, TONES } from "../colors";

/** The parts of a face by the letters of its drawing. */
export const KEYS = {
	0: "outline",
	h: "horn",
	w: "tooth",
	e: "eye",
	l: "light",
	m: "body",
	d: "shadow",
} as const;

/** A part of a face. */
type Part = (typeof KEYS)[keyof typeof KEYS];

/** The stone of a sleeping seal, whose horns are darker on their far side. */
export const STONE = {
	outline: OUTLINE,
	horn: "#9890b0",
	tooth: "#8880a4",
	eye: "#1c1630",
	light: "#8078a0",
	body: "#544c74",
	shadow: "#302a4c",
} as const satisfies Readonly<Record<Part, string>>;

/** The horns of a sleeping seal on their far side. */
export const FAR_HORN = "#6c6488";

/** The colors of the face of a head, lit and asleep, with the ones its horns have once lit. */
export function faceColors(head: number, horn: string) {
	let [light, body, shadow, eye] = TONES[head]!;
	let lit: Record<Part, string> = {
		outline: OUTLINE,
		horn,
		tooth: "#ffffff",
		eye,
		light,
		body,
		shadow,
	};
	return { default: lit, still: STONE };
}
