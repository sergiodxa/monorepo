/**
 * A game on the page: the canvas of the dungeon over the whole window, and the panels at its edges. The
 * panels follow the game by themselves; the canvas is drawn by it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, ref } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Session } from "~/app/services/play/session";

import { listen } from "~/app/services/play/input";

import { AssistantPanel } from "./assistant-panel";
import { CardPanel } from "./card-panel";
import { Controls } from "./controls";
import { EtherGauge } from "./ether-gauge";
import { FloorPicker } from "./floor-picker";
import { Palette } from "./palette";

namespace PlayScreen {
	export interface Props {
		play: Play;
		session: Session;
	}
}

/** Renders the game and runs it. */
export function PlayScreen(handle: Handle<PlayScreen.Props>) {
	let { play } = handle.props;
	play.addEventListener("change", () => void handle.update(), { signal: handle.signal });

	return () => (
		<div mix={css({ position: "absolute", inset: "0" })}>
			<canvas
				role="img"
				aria-label={play.words.dungeon}
				style={{ cursor: play.tool === null ? "grab" : "crosshair" }}
				mix={[
					css({ display: "block", inlineSize: "100%", blockSize: "100%", touchAction: "none" }),
					ref((node: HTMLCanvasElement, signal) => {
						play.run(node, signal);
						listen(play, node, () => handle.props.session.openMenu(), signal);
					}),
				]}
			/>
			<div
				mix={css({
					position: "absolute",
					inset: "0",
					padding:
						"max(10px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left))",
					display: "grid",
					gridTemplateColumns: "minmax(0, 330px) minmax(0, 1fr) minmax(0, 260px)",
					gridTemplateRows: "auto minmax(0, 1fr) auto",
					gap: "10px",
					pointerEvents: "none",
				})}
			>
				<div
					mix={css({
						gridArea: "1 / 1 / 1 / -1",
						justifySelf: "center",
						"@media (max-width: 900px)": { justifySelf: "start" },
					})}
				>
					<EtherGauge play={play} />
				</div>
				<div
					mix={css({
						gridArea: "2 / 1",
						display: "flex",
						flexDirection: "column",
						justifyContent: "space-between",
						alignItems: "start",
						gap: "10px",
						minBlockSize: "0",
					})}
				>
					<FloorPicker play={play} session={handle.props.session} />
					<AssistantPanel play={play} />
				</div>
				<div
					mix={css({
						gridArea: "1 / -2 / 3",
						display: "grid",
						gap: "10px",
						justifyItems: "end",
						alignContent: "start",
					})}
				>
					<Controls play={play} session={handle.props.session} />
					<CardPanel play={play} />
				</div>
				<div
					mix={css({ gridArea: "3 / 1 / 3 / -1", justifySelf: "center", maxInlineSize: "100%" })}
				>
					<Palette play={play} />
				</div>
			</div>
		</div>
	);
}
