/**
 * The medals of the skills: a sign for each thing that earns one, and a sign of its own for each unique
 * skill, on the same round piece. They tell the cards of a new skill apart before reading them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Deed, EarnedSkill, UniqueSkill } from "~/app/services/game/growth/types";

import { SKILLS } from "~/app/services/game/growth/skills";
import { isUnique } from "~/app/services/game/growth/uniques";

import { IN_LIGHT, inLight, PLAIN_LIGHT } from "./plain-light";
import { BOW } from "./skill-signs/bow";
import { DEEP } from "./skill-signs/deep";
import { DODGED } from "./skill-signs/dodged";
import { ECHO } from "./skill-signs/echo";
import { FOUGHT } from "./skill-signs/fought";
import { GUARDED } from "./skill-signs/guarded";
import { HURT } from "./skill-signs/hurt";
import { LAST_FLAME } from "./skill-signs/last-flame";
import { MAGIC } from "./skill-signs/magic";
import { MELEE } from "./skill-signs/melee";
import { OATH } from "./skill-signs/oath";
import { STRONGER } from "./skill-signs/stronger";
import { SURROUNDED } from "./skill-signs/surrounded";
import { UNSEEN } from "./skill-signs/unseen";
import { VOID_STEP } from "./skill-signs/void-step";

/** What a sign stands for. */
export type Sign = Deed | UniqueSkill;

/** The side of a sign, and of the medal it goes on, in pixels of the drawing. */
const SIDES = { sign: 10, medal: 16 } as const;

/** The signs, in the bright and the middle color of the medal, and its dark. */
export const SKILL_SIGNS = {
	magic: MAGIC,
	melee: MELEE,
	bow: BOW,
	hurt: HURT,
	surrounded: SURROUNDED,
	dodged: DODGED,
	guarded: GUARDED,
	unseen: UNSEEN,
	deep: DEEP,
	stronger: STRONGER,
	fought: FOUGHT,
	"last-flame": LAST_FLAME,
	oath: OATH,
	"void-step": VOID_STEP,
	echo: ECHO,
} as const satisfies Readonly<Record<Sign, Bitmap<any, any>>>;

/** The sign of a skill: its own for a unique one, or the one of what earns it. */
export function signOf(skill: EarnedSkill["skill"]): Sign {
	return isUnique(skill) ? skill : SKILLS[skill].deed;
}

/** What the medal has at a point where the sign is clear: a dark edge, a lit rim and a deep middle. */
function medalAt(x: number, y: number): string {
	let [across, down] = [x - (SIDES.medal - 1) / 2, y - (SIDES.medal - 1) / 2];
	let far = Math.hypot(across, down);
	if (far > 8) return ".";
	if (far > 7) return "k";
	if (far > 6) return across + down < 0 ? "b" : "m";
	return "d";
}

/** The medal with no sign on it. */
const MEDAL = Bitmap.parse(
	Array.from({ length: SIDES.medal }, (_, y) =>
		Array.from({ length: SIDES.medal }, (_column, x) => medalAt(x, y)).join(""),
	),
	{ palettes: IN_LIGHT },
);

/** The medals already made, by their sign and their light. */
const MEDALS = new Map<string, Bitmap<any, any>>();

/** The medal of a sign, whole and in a light, made once so a card shows the same one each time. */
export function medalOf(
	sign: Sign,
	light: readonly [string, string, string] = PLAIN_LIGHT,
): Bitmap<any, any> {
	let name = [sign, ...light].join(" ");
	let known = MEDALS.get(name);
	if (known !== undefined) return known;
	let edge = (SIDES.medal - SIDES.sign) / 2;
	let mark = SKILL_SIGNS[sign];
	let medal = MEDAL.clone()
		.stamp(mark, edge + mark.anchor.x, edge + mark.anchor.y)
		.recolor(inLight(light));
	MEDALS.set(name, medal);
	return medal;
}
