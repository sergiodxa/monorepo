/**
 * The choice of the skill a new level brings: the statue of the god behind, large, and a card for each
 * skill. A unique one stands out in the light of the god and says what earned it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { iife } from "@sdxc/iife";
import { isFailure, wrap } from "@sdxc/result";
import { css, ref } from "remix/component";

import type { EarnedSkill, SkillChoice } from "~/app/services/game/growth/types";
import type { GodId } from "~/app/services/game/types";
import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { SKILLS_OFFERED } from "~/app/services/game/growth/balance";
import { isUnique } from "~/app/services/game/growth/uniques";
import { isUpright, NARROW, SAFE, UPRIGHT } from "~/app/services/play/page";
import { playScene } from "~/app/services/play/scene";
import { SKILL_ID } from "~/app/services/play/screen";
import { answerGod, prayerAt } from "~/app/services/play/worship";
import { drawBackdrop, LIGHTS, pictureFrame, PLAIN_LIGHT } from "~/resources/art/ascension";
import { GOD_STATUES } from "~/resources/art/gods";
import { EM, LINE } from "~/resources/art/pixel-font";
import { medalColors, medalOf, signOf } from "~/resources/art/skill-signs";
import { drawGrid } from "~/resources/art/sprite";

import { Menu } from "../menu";
import { More } from "../more";
import { INK } from "../panel";
import { PixelIcon, px } from "../pixel-icon";

/** How long the choices take to appear, in seconds, so the press before the screen picks nothing. */
const WAIT = 0.4;

/** The dark of the letters over a light color, and of what goes around the cards. */
const DARK = "#0a0818";

/** The light of the medal of a skill that is not unique. */
const COMMON_LIGHT = ["#dfe6ff", "#8c9ce0", "#28307c"] as const;

/** How many times larger than the rest the title is written, with room and without it. */
const TITLE = { large: 3, low: 2 } as const;

/** The space inside a card and between its parts, with room and without it. */
const SPACES = { large: { card: 7, part: 4 }, low: { card: 5, part: 2 } } as const;

/** What gives way when the cards do not fit: nothing, the space around them, and then the title. */
const TIGHTEST = 2;

/** How wide a card gets, and the only one of its level. */
const WIDTHS = { card: 118, only: 140 } as const;

/** How wide two cards spread, which leaves the statue whole between them. */
const SPREAD = 390;

namespace SkillCard {
	export interface Props {
		t: I18n["t"];
		god: GodId | null;
		option: EarnedSkill;
		intent: string;
		/** Whether it is the only one of its level. */
		isOnly: boolean;
		/** Whether the screen has no height to spare. */
		isLow: boolean;
	}
}

/** A skill to choose: its medal, its name and what it does. The whole card is the button. */
function SkillCard(handle: Handle<SkillCard.Props>) {
	return () => {
		let {
			god,
			intent,
			isLow,
			isOnly,
			option: { skill },
			t,
		} = handle.props;
		let unique = isUnique(skill) ? skill : null;
		let [bright, middle, deep] = god === null ? PLAIN_LIGHT : LIGHTS[god];
		let light = unique === null ? COMMON_LIGHT : ([bright, middle, deep] as const);
		let space = isLow ? SPACES.low : SPACES.large;
		return (
			<button
				type="button"
				name="intent"
				value={intent}
				style={{
					"--space": px(space.card),
					"--part": px(space.part),
					"--most": px(isOnly ? WIDTHS.only : WIDTHS.card),
					...(unique === null
						? {
								background: "rgb(20 24 68 / 0.9)",
								boxShadow: `0 0 0 ${px(1)} ${DARK}, inset 0 0 0 ${px(1)} #4a5ab0`,
							}
						: {
								background: `color-mix(in srgb, color-mix(in srgb, ${deep} 42%, #10123a) 90%, transparent)`,
								boxShadow: `0 0 0 ${px(1)} ${DARK}, inset 0 0 0 ${px(2)} ${middle}, inset 0 0 0 ${px(3)} ${DARK}`,
							}),
				}}
				mix={css({
					position: "relative",
					boxSizing: "border-box",
					display: "flex",
					flexDirection: "column",
					alignItems: "center",
					gap: "var(--part)",
					flex: "1 1 0",
					minInlineSize: "0",
					maxInlineSize: "var(--most)",
					minBlockSize: "var(--finger, 0px)",
					margin: "0",
					padding: "var(--space)",
					border: "0",
					color: "#d4dcfa",
					textTransform: "inherit",
					textAlign: "center",
					textWrap: "balance",
					cursor: "pointer",
					"&:focus": {
						color: "#ffffff",
						outline: `${px(1)} solid ${INK.gold}`,
						outlineOffset: px(2),
					},
					"&:focus [data-pick]": { background: INK.gold, color: DARK },
					[UPRIGHT]: {
						flex: "none",
						flexDirection: "row",
						gap: px(6),
						maxInlineSize: "none",
						padding: px(6),
						textAlign: "start",
					},
				})}
			>
				{unique === null ? null : (
					<span
						style={{ background: middle }}
						mix={css({
							position: "absolute",
							insetBlockStart: px(-7),
							insetInlineStart: "50%",
							translate: "-50% 0",
							padding: `0 ${px(5)}`,
							color: DARK,
							boxShadow: `0 0 0 ${px(1)} ${DARK}`,
							whiteSpace: "nowrap",
							[UPRIGHT]: { insetInlineStart: "auto", insetInlineEnd: px(8), translate: "0" },
						})}
					>
						{t("growth.rise.unique")}
					</span>
				)}
				<span mix={css({ flex: "none", "& > svg": { scale: "2", margin: px(8) } })}>
					<PixelIcon grid={medalOf(signOf(skill))} palette={medalColors(light)} />
				</span>
				<span
					mix={css({
						display: "grid",
						gap: "var(--part)",
						inlineSize: "100%",
						minInlineSize: "0",
						[UPRIGHT]: { flex: "1", gap: px(1) },
					})}
				>
					<strong
						style={{ color: unique === null ? INK.gold : bright }}
						mix={css({ fontWeight: "inherit" })}
					>
						{t(`growth.names.${skill}.name`)}
					</strong>
					<span>{t(`growth.names.${skill}.effect`)}</span>
					{unique === null ? null : (
						<span
							style={{ color: middle, borderBlockStart: `${px(1)} solid ${deep}` }}
							mix={css({ paddingBlockStart: px(2) })}
						>
							{t(`growth.earned.${unique}`)}
						</span>
					)}
					<span
						data-pick
						aria-hidden="true"
						mix={css({
							padding: `${px(1)} 0`,
							background: "#28307c",
							color: INK.quiet,
							[UPRIGHT]: { display: "none" },
						})}
					>
						{t("growth.rise.pick")}
					</span>
				</span>
			</button>
		);
	};
}

namespace LaterButton {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** Whether the note goes over it instead of beside it. */
		isStacked: boolean;
	}
}

/**
 * The way to leave the choice for another prayer, after the note about it. It is as wide as the cards, so
 * the arrows go across them without stopping at it, and only its words answer a mouse or a finger.
 */
function LaterButton(handle: Handle<LaterButton.Props>) {
	return () => {
		let { id, isStacked, t } = handle.props;
		return (
			<button
				type="button"
				name="intent"
				value="back"
				aria-labelledby={`${id}-later`}
				style={{ flexDirection: isStacked ? "column" : "row" }}
				mix={css({
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					inlineSize: "100%",
					margin: "0",
					padding: "0",
					border: "0",
					background: "none",
					color: INK.quiet,
					textTransform: "inherit",
					pointerEvents: "none",
					"& > span": { padding: `${px(2)} ${px(6)}`, background: INK.well },
					"&:focus": { outline: "none" },
					"&:focus > [data-later]": {
						color: "#ffffff",
						background: INK.row,
						outline: `${px(1)} solid ${INK.gold}`,
					},
					[UPRIGHT]: { flexDirection: "column !important" },
				})}
			>
				<span id={`${id}-about`} mix={css({ color: INK.text })}>
					{t("growth.rise.chooseNote")}
				</span>
				<span
					id={`${id}-later`}
					data-later
					mix={css({
						display: "flex",
						alignItems: "center",
						boxSizing: "border-box",
						minBlockSize: "var(--finger, 0px)",
						pointerEvents: "auto",
						cursor: "pointer",
					})}
				>
					{t("growth.rise.chooseLater")}
				</span>
			</button>
		);
	};
}

namespace SkillChoices {
	export interface Props {
		id: string;
		t: I18n["t"];
		god: GodId | null;
		options: ReadonlyArray<EarnedSkill>;
		isLow: boolean;
		/** How long until they can be pressed, in seconds. */
		wait: number;
	}
}

/** The cards and the way out, which keep their place from the start and take the focus once shown. */
function SkillChoices(handle: Handle<SkillChoices.Props>) {
	let isReady = false;

	/** Shows them with the focus on the first, once the wait is over. */
	function count(node: HTMLElement): void {
		let timer = setTimeout(async () => {
			isReady = true;
			await handle.update();
			node.querySelector("button")?.focus();
		}, handle.props.wait * 1000);
		handle.signal.addEventListener("abort", () => clearTimeout(timer));
	}

	return () => {
		let { god, id, isLow, options, t } = handle.props;
		let isOnly = options.length === 1;
		return (
			<div
				style={{
					visibility: isReady ? "visible" : "hidden",
					"--share": isOnly ? "50%" : "100%",
					"--spread": options.length === 2 ? px(SPREAD) : "none",
					"--between": options.length === 2 ? "space-between" : "center",
					"--above": isOnly ? "center" : "end",
				}}
				mix={[
					css({
						display: "grid",
						justifySelf: "end",
						inlineSize: "var(--share)",
						[UPRIGHT]: { inlineSize: "100%" },
					}),
					ref(count),
				]}
			>
				<Menu>
					<div
						data-grid
						style={{ rowGap: px(isLow ? 5 : 7) }}
						mix={css({
							display: "grid",
							gridTemplateRows: "1fr auto",
							justifyItems: "center",
							blockSize: "100%",
						})}
					>
						<div
							mix={css({
								display: "flex",
								justifyContent: "var(--between)",
								alignSelf: "var(--above)",
								alignItems: "end",
								gap: px(10),
								boxSizing: "border-box",
								inlineSize: "100%",
								maxInlineSize: "var(--spread)",
								paddingBlockStart: px(8),
								[UPRIGHT]: {
									flexDirection: "column",
									alignItems: "stretch",
									alignSelf: "end",
									gap: px(11),
									maxInlineSize: "none",
								},
							})}
						>
							{options.map((option, index) => (
								<SkillCard
									key={option.skill}
									t={t}
									god={god}
									option={option}
									intent={`skill-${index}`}
									isOnly={isOnly}
									isLow={isLow}
								/>
							))}
						</div>
						<LaterButton id={id} t={t} isStacked={isOnly} />
					</div>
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

/** Shows the skills of a level. Where they do not fit it tightens first, and then scrolls. */
export function SkillWindow(handle: Handle<SkillWindow.Props>) {
	let tightness = 0;

	/** Takes a step at a time until the cards fit the height there is, again on each new size. */
	function fit(list: HTMLElement): void {
		let last = "";
		let observer = new ResizeObserver(async () => {
			let now = `${list.clientWidth} ${list.clientHeight} ${handle.props.choice.level}`;
			if (now === last) return;
			last = now;
			for (tightness = 0; tightness <= TIGHTEST; tightness++) {
				await handle.update();
				if (list.scrollHeight <= list.clientHeight + 1) return;
			}
			tightness = TIGHTEST;
		});
		observer.observe(list);
		handle.signal.addEventListener("abort", () => observer.disconnect());
	}

	/** Draws the statue and its light behind the cards for as long as the screen is there. */
	async function play(canvas: HTMLCanvasElement): Promise<void> {
		let { god } = handle.props;
		let [statue, frame] = await iife(async () => {
			if (god === null) return [null, null];
			let { grid, palette } = GOD_STATUES[god];
			let drawn = await wrap(() => drawGrid(grid, palette));
			let around = await pictureFrame(god);
			return [
				isFailure(drawn) || isFailure(drawn.data) ? null : drawn.data.data,
				isFailure(around) ? null : around.data,
			];
		});
		let isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
		playScene(
			canvas,
			handle.signal,
			() => true,
			(context, { inside, size }, passed) =>
				drawBackdrop(context, {
					god,
					statue,
					frame,
					frameBox: inside,
					size,
					cards: handle.props.choice.options.length,
					isStacked: isUpright(),
					time: isCalm ? 0 : passed,
				}),
		);
	}

	return () => {
		let {
			choice: { level, options },
			god,
			id,
			t,
		} = handle.props;
		let [, middle] = god === null ? PLAIN_LIGHT : LIGHTS[god];
		let isLow = tightness > 0;
		let times = tightness === TIGHTEST ? TITLE.low : TITLE.large;
		return (
			<dialog
				id={id}
				aria-labelledby={`${id}-title`}
				aria-describedby={`${id}-about`}
				mix={css({
					inlineSize: "100%",
					blockSize: "100%",
					maxInlineSize: "none",
					maxBlockSize: "none",
					boxSizing: "border-box",
					margin: "0",
					padding: `${SAFE.top} ${SAFE.right} ${SAFE.bottom} ${SAFE.left}`,
					border: "0",
					overflow: "hidden",
					background: "#0b0a26",
					color: INK.text,
					"&::backdrop": { background: "#0b0a26" },
				})}
			>
				<canvas
					key={god ?? "none"}
					aria-hidden="true"
					mix={[
						css({
							position: "absolute",
							insetBlockStart: "0",
							insetInlineStart: "0",
							imageRendering: "pixelated",
						}),
						ref((node: HTMLCanvasElement) => void play(node)),
					]}
				/>
				<div
					style={{ rowGap: px(isLow ? 0 : 2) }}
					mix={[
						css({
							position: "relative",
							boxSizing: "border-box",
							display: "grid",
							gridTemplateRows: "auto 1fr",
							blockSize: "100%",
							padding: `${px(18)} ${px(18)} ${px(17)}`,
							overflow: "hidden auto",
							overscrollBehavior: "contain",
							touchAction: "pan-y",
							scrollbarWidth: "none",
							[UPRIGHT]: { padding: `${px(22)} ${px(24)} ${px(20)}` },
						}),
						ref(fit),
					]}
				>
					<h2
						id={`${id}-title`}
						style={{ color: middle, "--times": times }}
						mix={css({
							margin: "0",
							fontSize: `calc(${px(EM)} * var(--times))`,
							lineHeight: `calc(${px(LINE.above + LINE.below)} * var(--times))`,
							fontWeight: "inherit",
							textAlign: "center",
							textWrap: "balance",
							textShadow: `calc(var(--pixel) * var(--times)) calc(var(--pixel) * var(--times)) 0 ${DARK}`,
							[NARROW]: { "--times": "2 !important" },
						})}
					>
						{t("growth.rise.choose", { level })}
					</h2>
					<SkillChoices
						key={level}
						id={id}
						t={t}
						god={god}
						options={options}
						isLow={isLow}
						wait={WAIT}
					/>
					<More />
				</div>
			</dialog>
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
