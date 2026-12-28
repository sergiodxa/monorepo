/**
 * A match on the page: the canvas of the map with the panels over it. The panels follow the match by
 * themselves; the canvas is drawn by it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on, ref } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Session } from "~/app/services/play/session";

import { listen } from "~/app/services/play/input";
import { MINIMAP } from "~/app/services/play/minimap";

import { CommandCard } from "./command-card";
import { EndDialog } from "./end-dialog";
import { GameMenu } from "./game-menu";
import { Glyph } from "./glyph";
import { SelectionPanel } from "./selection-panel";
import { TopBar } from "./top-bar";

namespace MatchScreen {
	export interface Props {
		session: Session;
		play: Play;
	}
}

/** Where a pointer is in an element, from 0 to 1. */
function shareOf(event: PointerEvent): { x: number; y: number } {
	let { height, left, top, width } = (event.currentTarget as Element).getBoundingClientRect();
	return { x: (event.clientX - left) / width, y: (event.clientY - top) / height };
}

/** Renders the match and runs it. */
export function MatchScreen(handle: Handle<MatchScreen.Props>) {
	let { play } = handle.props;
	play.addEventListener("change", () => void handle.update(), { signal: handle.signal });

	return () => {
		let { session } = handle.props;
		let { isPaused, notice, words } = play;
		let menu = `${handle.id}-menu`;
		return (
			<div
				mix={css({
					position: "absolute",
					inset: "0",
					display: "grid",
					gridTemplateColumns: "minmax(0, 1fr)",
					gridTemplateRows: "auto minmax(0, 1fr) auto",
					overflow: "hidden",
					userSelect: "none",
					WebkitUserSelect: "none",
				})}
			>
				<h1 mix={css({ position: "absolute", inlineSize: "1px", clipPath: "inset(50%)" })}>
					{session.say(play.pack.data.name)}
				</h1>
				<TopBar play={play} menu={menu} />
				<div mix={css({ position: "relative", minBlockSize: "0" })}>
					<canvas
						role="img"
						aria-label={session.say(play.pack.data.name)}
						style={{ cursor: play.pending === null ? "default" : "crosshair" }}
						mix={[
							css({
								display: "block",
								inlineSize: "100%",
								blockSize: "100%",
								touchAction: "none",
							}),
							ref((node: HTMLCanvasElement, signal) => {
								let small = document.querySelector<HTMLCanvasElement>("[data-minimap]")!;
								play.run(node, small, signal);
								listen(play, node, signal);
							}),
						]}
					/>
					<p
						role="status"
						mix={css({
							position: "absolute",
							insetInline: "0",
							insetBlockStart: "14px",
							margin: "0",
							textAlign: "center",
							fontSize: "18px",
							fontWeight: "600",
							color: "#ffffff",
							textShadow: "0 1px 3px #000, 0 0 8px #000",
							pointerEvents: "none",
						})}
					>
						{isPaused ? words.paused : notice}
					</p>
					{isPaused ? (
						<button
							type="button"
							mix={[
								css({
									position: "absolute",
									insetBlockStart: "46px",
									insetInlineStart: "50%",
									translate: "-50%",
									display: "flex",
									alignItems: "center",
									gap: "6px",
									padding: "8px 16px",
									border: "1px solid var(--accent)",
									borderRadius: "6px",
									background: "var(--panel)",
									cursor: "pointer",
								}),
								on("click", () => play.togglePause()),
							]}
						>
							<Glyph sign="play" size={18} />
							{words.resume}
						</button>
					) : null}
				</div>
				<footer
					mix={css({
						"--slot": "54px",
						position: "relative",
						zIndex: "1",
						display: "grid",
						gridTemplateColumns: "auto minmax(0, 1fr) auto",
						gridTemplateAreas: '"card about map"',
						gap: "10px",
						padding: "10px",
						background:
							"linear-gradient(color-mix(in srgb, var(--panel) 88%, var(--ink)), var(--panel) 30%)",
						borderBlockStart: "2px solid color-mix(in srgb, var(--accent) 45%, var(--panel))",
						boxShadow: "0 -2px 10px rgb(0 0 0 / 0.45)",
						"& > section": {
							minInlineSize: "0",
							blockSize: "170px",
							boxSizing: "border-box",
							padding: "10px 14px",
							overflow: "auto",
							borderRadius: "5px",
							background: "rgb(0 0 0 / 0.2)",
							boxShadow: "inset 0 1px 4px rgb(0 0 0 / 0.5)",
						},
						"@media (max-width: 820px)": {
							"--slot": "clamp(36px, 10.5vw, 48px)",
							gridTemplateColumns: "auto minmax(0, 1fr)",
							gridTemplateAreas: '"about about" "card map"',
							justifyItems: "end",
							"& > section": { justifySelf: "stretch", blockSize: "112px" },
						},
					})}
				>
					<CommandCard play={play} />
					<section aria-label={words.selected} mix={css({ gridArea: "about", display: "flex" })}>
						<SelectionPanel play={play} />
					</section>
					<canvas
						data-minimap
						role="img"
						aria-label={words.map}
						width={MINIMAP.width}
						height={MINIMAP.height}
						mix={[
							css({
								gridArea: "map",
								alignSelf: "center",
								inlineSize: "clamp(130px, 26vw, 330px)",
								aspectRatio: "2",
								touchAction: "none",
							}),
							on("contextmenu", (event) => event.preventDefault()),
							on("pointerdown", (event) => {
								if (event.button === 2) return play.sendTo(shareOf(event));
								event.currentTarget.setPointerCapture(event.pointerId);
								play.lookAt(shareOf(event));
							}),
							on("pointermove", (event) => {
								if ((event.buttons & 1) === 1) play.lookAt(shareOf(event));
							}),
						]}
					/>
				</footer>
				<GameMenu id={menu} play={play} session={session} />
				<EndDialog play={play} session={session} />
			</div>
		);
	};
}
