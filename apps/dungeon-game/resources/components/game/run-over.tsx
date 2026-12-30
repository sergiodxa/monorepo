/**
 * The end of a playthrough with only one life: the character at rest beside their grave while a light takes
 * their spirit away, how deep they got, and the number of the dungeon, which is the way back to the grave.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { isFailure, wrap } from "@sdxc/result";
import { css, on, ref } from "remix/component";

import type { FarewellStage } from "~/app/services/play/farewell";
import type { Ending } from "~/app/services/play/run";

import { drawFarewellPictures, spanOf } from "~/app/services/play/farewell";
import { NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";
import { drawFarewell, STILL } from "~/resources/art/farewell/scene";
import { KEEPER } from "~/resources/art/keeper";
import { EM, LINE } from "~/resources/art/pixel-font";

import { Choice, Menu } from "./menu";
import { INK } from "./panel";
import { px } from "./pixel-icon";

/** How many times larger than the rest the title is written. */
const LARGE = 3;

/** What is behind the scene until it is drawn. */
const NIGHT = "#06050f";

/** The dark edge around letters some pixels large, so they read over the floor. */
function edge(size: number): string {
	return [-1, 0, 1]
		.flatMap((x) => [-1, 0, 1].map((y) => `${px(x * size)} ${px(y * size)} 0 ${INK.seam}`))
		.join(", ");
}

namespace RunOver {
	export interface Props {
		id: string;
		t: I18n["t"];
		ending: Ending;
		/** The character and the place for the scene, or null to tell the end with words alone. */
		stage: FarewellStage | null;
	}
}

/** Shows the end. The page answers the `again` intent, and any other choice goes to the title. */
export function RunOver(handle: Handle<RunOver.Props>) {
	let isBegun = false;

	/** Draws the scene from the moment the screen opens until it is gone, with the words there all along. */
	async function play(canvas: HTMLCanvasElement): Promise<void> {
		let { stage } = handle.props;
		if (isBegun || stage === null) return;
		isBegun = true;
		KEEPER.view(canvas);
		let drawn = await wrap(() => drawFarewellPictures(stage));
		let dialog = canvas.closest("dialog");
		let room = dialog?.querySelector<HTMLElement>("[data-scene]");
		let context = canvas.getContext("2d");
		if (isFailure(drawn) || drawn.data === null || !dialog || !room || context === null) return;
		let pictures = drawn.data;
		let isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
		let start: number | null = null;
		let loop = (now: number) => {
			if (handle.signal.aborted || !canvas.isConnected) return;
			requestAnimationFrame(loop);
			if (!dialog.open) return;
			start ??= now;
			let span = spanOf(dialog.getBoundingClientRect(), room.getBoundingClientRect());
			if (canvas.width !== span.size.width || canvas.height !== span.size.height) {
				Object.assign(canvas, span.size);
				canvas.style.inlineSize = `${span.size.width * span.pixel}px`;
				canvas.style.blockSize = `${span.size.height * span.pixel}px`;
			}
			let time = isCalm ? STILL : (now - start) / 1000;
			let { god, night } = stage;
			drawFarewell(context, { god, night, pictures, size: span.size, corner: span.corner, time });
		};
		requestAnimationFrame(loop);
	}

	return () => {
		let { ending, id, t } = handle.props;
		let { day, floor, hasGrave, seed } = ending;
		return (
			<dialog
				id={id}
				aria-labelledby={`${id}-title`}
				aria-describedby={`${id}-note`}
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
						background: NIGHT,
						color: INK.text,
						"&::backdrop": { background: NIGHT },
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
						blockSize: "100%",
						[SIDEWAYS]: { flexDirection: "row" },
					})}
				>
					<div
						data-scene
						mix={css({
							flex: "1",
							alignSelf: "stretch",
							minBlockSize: "0",
							minInlineSize: "0",
						})}
					/>
					<div
						data-words
						mix={css({
							flex: "none",
							display: "grid",
							justifyItems: "center",
							gap: px(3),
							boxSizing: "border-box",
							maxInlineSize: "100%",
							padding: `${px(2)} ${px(8)} ${px(10)}`,
							textAlign: "center",
							textWrap: "balance",
							textShadow: edge(1),
							[NARROW]: { paddingBlockEnd: px(20) },
							[SIDEWAYS]: { inlineSize: "46%", padding: px(6) },
						})}
					>
						<h2
							id={`${id}-title`}
							mix={css({
								margin: "0",
								color: INK.gold,
								fontSize: px(EM * LARGE),
								lineHeight: px((LINE.above + LINE.below) * LARGE),
								fontWeight: "inherit",
								textShadow: edge(LARGE),
							})}
						>
							{t("world.over.title")}
						</h2>
						<div id={`${id}-note`} mix={css({ display: "grid", gap: px(2) })}>
							<p mix={css({ margin: "0" })}>{t("story.hardcore.over", { floor, day })}</p>
							{hasGrave ? (
								<p mix={css({ margin: "0", color: INK.quiet })}>{t("story.hardcore.overNote")}</p>
							) : null}
							<p mix={css({ margin: "0", color: INK.gold })}>
								{t("world.over.dungeon", { number: `${seed}` })}
							</p>
						</div>
						<div
							data-grid
							mix={css({
								"--columns": "auto auto",
								marginBlockStart: px(2),
								[NARROW]: { "--columns": "auto" },
								[SIDEWAYS]: { "--columns": "auto" },
							})}
						>
							<Menu>
								<Choice intent="back" autofocus>
									{t("world.over.leave")}
								</Choice>
								<Choice intent="again">{t("story.hardcore.again")}</Choice>
							</Menu>
						</div>
					</div>
				</div>
			</dialog>
		);
	};
}
