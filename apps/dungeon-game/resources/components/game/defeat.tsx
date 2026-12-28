/**
 * The message as a foe with a name falls, in large letters over the game: who it was, its title in gold
 * and, small, what came back or who has to be told. Fingers and clicks go through it to the game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, ref } from "remix/component";

import type { Play } from "~/app/services/play/play";

import { DEFEAT_TIME } from "~/app/services/play/defeats";
import { SAFE } from "~/app/services/play/page";
import { EM, LINE } from "~/resources/art/pixel-font";

import { INK } from "./panel";
import { px } from "./pixel-icon";

/** How many times the letters of the game the name is written at, a whole number so every pixel is sharp. */
const LARGE = 2;

/** The dark edge around letters some pixels large, so they read over any floor without a window behind. */
function edge(size: number): string {
	return [-1, 0, 1]
		.flatMap((x) => [-1, 0, 1].map((y) => `${px(x * size)} ${px(y * size)} 0 ${INK.seam}`))
		.join(", ");
}

namespace DefeatBanner {
	export interface Props {
		play: Play;
	}
}

/** Shows the message, which a screen reader reads out. Without motion it is there and then it is gone. */
export function DefeatBanner(handle: Handle<DefeatBanner.Props>) {
	return () => {
		let { defeats, status, t } = handle.props.play;
		let { current, isBrief, isLeaving, top } = defeats;
		let words = current === null || status !== "playing" ? null : current.words(t);
		let note = isBrief ? (words?.brief ?? words?.note) : words?.note;
		return (
			<div
				role="status"
				style={{
					insetBlockStart: `${top ?? 0}px`,
					visibility: top === null ? "hidden" : "visible",
				}}
				mix={css({
					position: "fixed",
					insetInline: `calc(${SAFE.left} + ${px(4)}) calc(${SAFE.right} + ${px(4)})`,
					display: "flex",
					justifyContent: "center",
					pointerEvents: "none",
				})}
			>
				{words === null ? null : (
					<div
						key={current!.id}
						data-defeat
						style={{ opacity: isLeaving ? "0" : "1" }}
						mix={[
							css({
								position: "relative",
								display: "grid",
								justifyItems: "center",
								padding: `${px(3)} ${px(14)}`,
								textAlign: "center",
								textWrap: "balance",
								textShadow: edge(1),
								background:
									"radial-gradient(closest-side, rgb(10 8 24 / 0.72), rgb(10 8 24 / 0.5) 60%, transparent)",
								"@media (prefers-reduced-motion: no-preference)": {
									transition: `opacity ${DEFEAT_TIME.leaves}s linear`,
									animation: "defeat-in 0.3s steps(5) both",
									"@keyframes defeat-in": {
										from: { opacity: "0", transform: `translateY(${px(-6)})` },
									},
									"&::before": {
										content: '""',
										position: "absolute",
										inset: "0",
										background:
											"radial-gradient(closest-side, rgb(255 223 106 / 0.75), transparent)",
										animation: "defeat-light 0.7s ease-out both",
									},
									"@keyframes defeat-light": {
										from: { opacity: "1", transform: "scaleX(0.2)" },
										to: { opacity: "0", transform: "scaleX(1.2)" },
									},
								},
							}),
							ref((node: HTMLElement) => {
								defeats.node = node;
							}),
						]}
					>
						<strong
							mix={css({
								position: "relative",
								fontWeight: "inherit",
								fontSize: px(EM * LARGE),
								lineHeight: px((LINE.above + LINE.below) * LARGE),
								textShadow: edge(LARGE),
							})}
						>
							{words.fell}
						</strong>
						{words.title === null ? null : (
							<span mix={css({ position: "relative", color: INK.gold })}>{words.title}</span>
						)}
						{note == null ? null : (
							<span mix={css({ position: "relative", color: INK.quiet })}>{note}</span>
						)}
					</div>
				)}
			</div>
		);
	};
}
