/**
 * The new level: a screen of its own where the statue of the god lights up and its light comes down on
 * the character. The words and the way on come after it, so the button that opened it skips nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { isFailure, wrap } from "@sdxc/result";
import { css, on, ref } from "remix/component";

import type { GodId } from "~/app/services/game/types";
import type { Screen, ScreenProps } from "~/app/services/play/screen";
import type { Picture } from "~/resources/art/sprite";

import { deepestAllowed } from "~/app/services/game/growth/layers";
import { SAFE } from "~/app/services/play/page";
import { answerGod, prayerAt } from "~/app/services/play/worship";
import { ALTAR, drawAscension, REVEALED, STILL } from "~/resources/art/ascension";
import { GOD_STATUES } from "~/resources/art/gods";
import { KEEPER } from "~/resources/art/keeper";
import { EM, LINE } from "~/resources/art/pixel-font";
import { drawGrid } from "~/resources/art/sprite";

import { Choice, Menu } from "../menu";
import { INK } from "../panel";
import { px } from "../pixel-icon";

/** The dialog of the new level. */
const LEVEL_ID = "level-screen";

/** How many times larger than the rest the level is written. */
const LARGE = 3;

/** The page is as low as a phone held sideways, where the words go beside the scene. */
const LOW = "@media (height < 500px) and (orientation: landscape)";

/** How long the words wait on a still scene, in seconds, so the press that opened it is over. */
const CALM_WAIT = 0.8;

namespace LevelScreen {
	export interface Props {
		id: string;
		t: I18n["t"];
		god: GodId;
		level: number;
		/** The deepest floor the Guild lets the character reach now. */
		floor: number;
		/** Whether the god had no skill left to give. */
		isLast: boolean;
		/** The character from the front, or null until it is drawn. */
		hero: Picture | null;
	}
}

/** Shows the scene, and the words once it has told everything. */
export function LevelScreen(handle: Handle<LevelScreen.Props>) {
	let isRevealed = false;
	let isBegun = false;

	/** Shows the words. */
	function reveal(): void {
		if (isRevealed) return;
		isRevealed = true;
		void handle.update();
	}

	/** Draws the scene from the moment the screen opens until it is gone. */
	async function play(canvas: HTMLCanvasElement): Promise<void> {
		if (isBegun) return;
		isBegun = true;
		KEEPER.view(canvas);
		let { grid, palette } = GOD_STATUES[handle.props.god];
		let statue = await wrap(() => drawGrid(grid, palette));
		let screen = canvas.closest("dialog");
		let altar = screen?.querySelector<HTMLElement>("[data-altar]");
		let context = canvas.getContext("2d");
		if (isFailure(statue) || isFailure(statue.data) || !screen || !altar || context === null) {
			reveal();
			return;
		}
		let picture = statue.data.data;
		let isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
		let start: number | null = null;
		let loop = (now: number) => {
			if (handle.signal.aborted) return;
			requestAnimationFrame(loop);
			let { hero, god } = handle.props;
			if (!screen.open || hero === null) return;
			start ??= now;
			let passed = (now - start) / 1000;
			let time = isCalm ? STILL : passed;
			if (passed >= (isCalm ? CALM_WAIT : REVEALED)) reveal();
			let pixel = Number.parseFloat(getComputedStyle(screen).getPropertyValue("--pixel")) || 1;
			let size = {
				width: Math.ceil(screen.clientWidth / pixel),
				height: Math.ceil(screen.clientHeight / pixel),
			};
			if (canvas.width !== size.width || canvas.height !== size.height) {
				Object.assign(canvas, size);
				canvas.style.inlineSize = px(size.width);
				canvas.style.blockSize = px(size.height);
			}
			let [box, room] = [screen.getBoundingClientRect(), altar.getBoundingClientRect()];
			let corner = {
				x: Math.round((room.left - box.left) / pixel),
				y: Math.round((room.top - box.top) / pixel),
			};
			drawAscension(context, { god, statue: picture, hero, size, corner, time });
		};
		requestAnimationFrame(loop);
	}

	return () => {
		let { floor, id, isLast, level, t } = handle.props;
		return (
			<dialog
				id={id}
				aria-labelledby={`${id}-title`}
				closedby="none"
				mix={[
					css({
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
					}),
					on("cancel", (event) => event.preventDefault()),
				]}
			>
				<canvas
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
					mix={css({
						position: "relative",
						display: "flex",
						flexDirection: "column",
						alignItems: "center",
						justifyContent: "center",
						gap: px(4),
						blockSize: "100%",
						[LOW]: { flexDirection: "row", gap: px(12) },
					})}
				>
					<div
						data-altar
						style={{ inlineSize: px(ALTAR.width), blockSize: px(ALTAR.height) }}
						mix={css({ flex: "none" })}
					/>
					<div
						mix={css({
							display: "grid",
							justifyItems: "center",
							alignContent: "center",
							gap: px(3),
							inlineSize: `min(${px(190)}, 100vw - ${px(16)})`,
							blockSize: px(104),
							textAlign: "center",
							textWrap: "balance",
						})}
					>
						{isRevealed ? (
							<>
								<h2
									id={`${id}-title`}
									mix={css({
										margin: "0",
										color: INK.gold,
										fontSize: px(EM * LARGE),
										lineHeight: px((LINE.above + LINE.below) * LARGE),
										fontWeight: "inherit",
										textShadow: `${px(LARGE)} ${px(LARGE)} 0 #0a0818`,
										"@media (prefers-reduced-motion: no-preference)": {
											animation: "level-lands 0.25s steps(4, end)",
										},
										"@keyframes level-lands": {
											from: { translate: `0 ${px(-24)}`, opacity: "0" },
										},
									})}
								>
									{t("growth.level", { level })}
								</h2>
								<p mix={css({ margin: "0" })}>{t("growth.rise.done", { floor })}</p>
								{isLast ? <p mix={css({ margin: "0" })}>{t("growth.rise.noSkill")}</p> : null}
								<div mix={css({ marginBlockStart: px(2) })}>
									<Menu>
										<div mix={ref((node: HTMLDivElement) => node.querySelector("button")?.focus())}>
											<Choice intent="back">{t("growth.statue.next")}</Choice>
										</div>
									</Menu>
								</div>
							</>
						) : (
							<h2
								id={`${id}-title`}
								mix={css({
									position: "absolute",
									inlineSize: "1px",
									blockSize: "1px",
									overflow: "hidden",
									clipPath: "inset(50%)",
								})}
							>
								{t("growth.rise.title")}
							</h2>
						)}
					</div>
				</div>
			</dialog>
		);
	};
}

/** Shows the level of the prayer in progress. */
export function LevelView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let step = prayerAt(play, "risen");
		if (step === null) return null;
		let { engine, playthrough, t } = play;
		return (
			<LevelScreen
				id={id}
				t={t}
				god={step.god}
				level={step.level}
				floor={deepestAllowed(step.level, engine.progress.deepest)}
				isLast={step.isLast}
				hero={playthrough.pictures?.walk.down[0] ?? null}
			/>
		);
	};
}

/** The new level. The music goes down for it, so its own theme is heard alone. */
export const LEVEL_SCREEN: Screen = {
	id: LEVEL_ID,
	View: LevelView,
	isPause: true,
	isCalled: (play) => prayerAt(play, "risen") !== null,
	opened: ({ sounds }) => sounds.play("level-up", 0.7),
	left: (play) => answerGod(play, false),
};
