/**
 * The line that says what was done to earn a unique skill, with a star in the light of the god. The
 * condition stays secret until it is met, so only the choice of the skill and the skills learned show it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { UniqueSkill } from "~/app/services/game/growth/types";
import type { GodId } from "~/app/services/game/types";

import { LIGHTS } from "~/resources/art/ascension";

import { PixelIcon, px } from "./pixel-icon";

/** A star of five points. */
const STAR = [
	"....k....",
	"...kbk...",
	"...kbk...",
	"kkkbbbkkk",
	"kbbbbbmmk",
	".kkbbmkk.",
	"..kbmmk..",
	".kbmkmmk.",
	".kkk.kkk.",
];

/** The bright and the middle color of the star of a character without a god. */
const PLAIN = ["#ffffff", "#cdb8ff"] as const;

namespace EarnedLine {
	export interface Props {
		t: I18n["t"];
		god: GodId | null;
		skill: UniqueSkill;
	}
}

/** Shows the line. */
export function EarnedLine(handle: Handle<EarnedLine.Props>) {
	return () => {
		let { god, skill, t } = handle.props;
		let [b, m] = god === null ? PLAIN : LIGHTS[god];
		return (
			<span mix={css({ display: "flex", alignItems: "center", gap: px(3), color: "#ffffff" })}>
				<PixelIcon grid={STAR} palette={{ b, m, k: "#0a0818" }} />
				<span>{t(`growth.earned.${skill}`)}</span>
			</span>
		);
	};
}
