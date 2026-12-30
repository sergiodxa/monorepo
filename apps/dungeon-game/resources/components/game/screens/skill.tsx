/**
 * The choice of the skill a new level brings: a few of them with what each one does, and a way to leave
 * it for a later prayer. A unique one has a border in the light of the god and says what earned it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css, ref } from "remix/component";

import type { EarnedSkill, SkillChoice } from "~/app/services/game/growth/types";
import type { GodId } from "~/app/services/game/types";
import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { SKILLS_OFFERED } from "~/app/services/game/growth/balance";
import { isUnique } from "~/app/services/game/growth/uniques";
import { atMost, SIDEWAYS } from "~/app/services/play/page";
import { SKILL_ID } from "~/app/services/play/screen";
import { answerGod, prayerAt } from "~/app/services/play/worship";
import { LIGHTS } from "~/resources/art/ascension";

import { EarnedLine } from "../earned-line";
import { GameDialog } from "../game-dialog";
import { GodPortrait } from "../god-portrait";
import { Choice, Menu, Pointer } from "../menu";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

/** How long the choices take to appear, in seconds, so the press before the window picks nothing. */
const WAIT = 0.4;

namespace SkillOption {
	export interface Props {
		t: I18n["t"];
		god: GodId | null;
		option: EarnedSkill;
		intent: string;
	}
}

/** A skill to choose: its name, and what it does under it. */
function SkillOption(handle: Handle<SkillOption.Props>) {
	return () => {
		let {
			god,
			intent,
			option: { skill },
			t,
		} = handle.props;
		let unique = isUnique(skill) ? skill : null;
		let light = god === null ? "#cdb8ff" : LIGHTS[god][1];
		let name = t(`growth.names.${skill}.name`);
		return (
			<button
				type="button"
				name="intent"
				value={intent}
				style={
					unique === null
						? {}
						: {
								boxShadow: `inset 0 0 0 ${px(1)} ${light}`,
								paddingBlock: px(4),
								marginBlockEnd: px(3),
							}
				}
				mix={css({
					display: "flex",
					minBlockSize: "var(--finger, 0px)",
					margin: "0",
					padding: `${px(2)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.quiet,
					textAlign: "start",
					cursor: "pointer",
					"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
					"&:focus > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span>
					{unique === null ? null : <EarnedLine t={t} god={god} skill={unique} />}
					<span style={{ color: unique !== null ? "#cdb8ff" : INK.gold }}>
						{unique !== null ? t("growth.rise.unique", { name }) : name}
					</span>
					<span mix={css({ display: "block" })}>{t(`growth.names.${skill}.effect`)}</span>
				</span>
			</button>
		);
	};
}

namespace SkillChoices {
	export interface Props {
		t: I18n["t"];
		god: GodId | null;
		options: ReadonlyArray<EarnedSkill>;
		/** How long until they can be pressed, in seconds. */
		wait: number;
	}
}

/** The skills and the way out, which keep their place from the start and take the pointer once shown. */
function SkillChoices(handle: Handle<SkillChoices.Props>) {
	let isReady = false;

	/** Shows them with the pointer on the first, once the wait is over. */
	function count(node: HTMLElement): void {
		let timer = setTimeout(async () => {
			isReady = true;
			await handle.update();
			node.querySelector("button")?.focus();
		}, handle.props.wait * 1000);
		handle.signal.addEventListener("abort", () => clearTimeout(timer));
	}

	return () => {
		let { god, options, t } = handle.props;
		return (
			<div
				style={{ visibility: isReady ? "visible" : "hidden" }}
				mix={[css({ marginInline: px(-4) }), ref(count)]}
			>
				<Menu>
					{options.map((option, index) => (
						<SkillOption
							key={option.skill}
							t={t}
							god={god}
							option={option}
							intent={`skill-${index}`}
						/>
					))}
					<Choice intent="back">{t("growth.rise.chooseLater")}</Choice>
				</Menu>
			</div>
		);
	};
}

namespace SkillWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The god of the character, who may have none after a cheat. */
		god: GodId | null;
		choice: SkillChoice;
	}
}

/** Shows the skills of a level. */
export function SkillWindow(handle: Handle<SkillWindow.Props>) {
	return () => {
		let {
			choice: { level, options },
			god,
			id,
			t,
		} = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel voice={god === null ? "game" : "god"}>
					<div
						mix={css({
							inlineSize: atMost(268),
							[SIDEWAYS]: { inlineSize: atMost(380) },
						})}
					>
						<div mix={css({ display: "flex", gap: px(9), marginBlockEnd: px(5) })}>
							{god === null ? null : <GodPortrait god={god} />}
							<div mix={css({ flex: "1", minInlineSize: "0" })}>
								<Heading id={`${id}-title`}>{t("growth.rise.choose", { level })}</Heading>
								<p id={`${id}-about`} mix={css({ margin: `${px(4)} 0 0`, color: INK.quiet })}>
									{t("growth.rise.chooseNote")}
								</p>
							</div>
						</div>
						<SkillChoices key={level} t={t} god={god} options={options} wait={WAIT} />
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows the choice the prayer in progress is at. */
export function SkillView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let step = prayerAt(play, "choose");
		return step === null ? null : (
			<SkillWindow id={id} t={play.t} god={step.god} choice={step.choice} />
		);
	};
}

/** Keeps a skill, and leaves the window open while another level still has its own to choose. */
function keep(play: Play, pick: number): void {
	answerGod(play, true, pick);
	play.sounds.play("commission", 0.6);
	if (prayerAt(play, "choose") === null) play.screens.close(SKILL_ID);
}

/** The choice of a skill. */
export const SKILL_SCREEN: Screen = {
	id: SKILL_ID,
	View: SkillView,
	isCalled: (play) => prayerAt(play, "choose") !== null,
	left: (play) => answerGod(play, false),
	intents: Object.fromEntries(
		Array.from({ length: SKILLS_OFFERED }, (_, pick) => [
			`skill-${pick}`,
			(play: Play) => keep(play, pick),
		]),
	),
};
