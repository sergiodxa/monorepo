/**
 * The line that says what was done to earn a unique skill, with a star in the light of the god. The
 * condition stays secret until it is met, so of the skills learned only that one has it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { UniqueSkill } from "~/app/services/game/growth/types";
import type { GodId } from "~/app/services/game/types";

import { EARNED, EARNED_FROM } from "~/resources/art/menus/earned";

import { PixelIcon, px } from "./pixel-icon";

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
		return (
			<span mix={css({ display: "flex", alignItems: "center", gap: px(3), color: "#ffffff" })}>
				<PixelIcon bitmap={god === null ? EARNED : EARNED_FROM[god]} />
				<span>{t(`growth.earned.${skill}`)}</span>
			</span>
		);
	};
}
