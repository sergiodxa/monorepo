/**
 * The skill a new level brings: what it does and what earned it, in the words of the god. One of a kind
 * opens in a window of its own colors, since a character has a single one in the whole game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { EarnedSkill } from "~/app/services/game/growth/types";
import type { GodId } from "~/app/services/game/types";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { atMost } from "~/app/services/play/page";
import { answerGod, prayerAt } from "~/app/services/play/worship";

import { GameDialog } from "../game-dialog";
import { GodPortrait } from "../god-portrait";
import { Choice, Menu } from "../menu";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

/** The dialog of the skill. */
const SKILL_ID = "skill-window";

namespace SkillWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		god: GodId;
		earned: EarnedSkill;
	}
}

/** What the character did to earn it, as the god saw it. */
function reasonOf({ earned: { deed }, god, t }: SkillWindow.Props): string {
	return deed === "secret" ? t(`growth.deeds.secret.${god}`) : t(`growth.deeds.${god}.${deed}`);
}

/** Shows the skill. */
export function SkillWindow(handle: Handle<SkillWindow.Props>) {
	return () => {
		let {
			earned: { deed, skill },
			god,
			id,
			t,
		} = handle.props;
		let isUnique = deed === "secret";
		let name = t(`growth.names.${skill}.name`);
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel>
					<div mix={css({ display: "flex", gap: px(9), inlineSize: atMost(256) })}>
						<GodPortrait god={god} isBright={isUnique} />
						<div mix={css({ flex: "1", minInlineSize: "0" })}>
							<Heading id={`${id}-title`}>
								<span style={{ color: isUnique ? "#cdb8ff" : INK.gold }}>
									{t(isUnique ? "growth.rise.unique" : "growth.rise.skill", { name })}
								</span>
							</Heading>
							<div id={`${id}-about`}>
								<p mix={css({ margin: `${px(5)} 0 0` })}>{t(`growth.names.${skill}.effect`)}</p>
								<p mix={css({ margin: `${px(6)} 0 ${px(7)}`, color: INK.quiet })}>
									{t(`gods.${god}.name`)}: {reasonOf(handle.props)}
								</p>
							</div>
							<Menu>
								<Choice intent="back" autofocus>
									{t("growth.statue.next")}
								</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows the skill of the level just reached. */
export function SkillView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let step = prayerAt(play, "skill");
		return step === null ? null : (
			<SkillWindow id={id} t={play.t} god={step.god} earned={step.skill} />
		);
	};
}

/** The new skill. */
export const SKILL_SCREEN: Screen = {
	id: SKILL_ID,
	View: SkillView,
	isCalled: (play) => prayerAt(play, "skill") !== null,
	opened: ({ sounds }) => sounds.play("commission", 0.6),
	left: (play) => answerGod(play, false),
};
