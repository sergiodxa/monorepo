/**
 * What the assistant says: the advice for now, and the last things that happened. A notice that happened
 * somewhere takes the view there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { Notice } from "~/app/services/play/assistant";
import type { Play } from "~/app/services/play/play";

import { floorAt } from "~/app/services/game/types";
import { HINT_SIGNS } from "~/app/services/play/assistant";

import { Sign } from "./sign";
import { Unseen } from "./unseen";

namespace AssistantPanel {
	export interface Props {
		play: Play;
	}
}

/** The color at the edge of a notice, by its tone. */
const EDGES: Record<Notice["tone"], string> = {
	calm: "var(--faint)",
	good: "var(--ether)",
	warning: "var(--warn)",
};

/** Renders the advice over the notices. */
export function AssistantPanel(handle: Handle<AssistantPanel.Props>) {
	return () => {
		let { play } = handle.props;
		let { art, assistant, clock, hint, words } = play;
		return (
			<div mix={css({ display: "grid", gap: "6px", justifyItems: "start", flex: "none" })}>
				{hint === null ? null : (
					<p
						role="status"
						mix={css({
							display: "flex",
							alignItems: "center",
							gap: "8px",
							margin: "0",
							padding: "6px 12px 6px 8px",
							borderRadius: "8px",
							background: "var(--panel)",
							border: "1px solid var(--line)",
						})}
					>
						{HINT_SIGNS[hint].map((sign) => (
							<Sign key={sign} art={art} id={sign} />
						))}
						{words.hints[hint]}
					</p>
				)}
				<Unseen>
					<span role="status">{clock.isPaused ? words.paused : null}</span>
				</Unseen>
				<ul
					role="log"
					mix={css({
						display: "grid",
						gap: "6px",
						justifyItems: "start",
						margin: "0",
						padding: "0",
						listStyle: "none",
					})}
				>
					{assistant.notices.toReversed().map((notice) => (
						<NoticeLine key={notice.id} play={play} notice={notice} />
					))}
				</ul>
			</div>
		);
	};
}

namespace NoticeLine {
	export interface Props {
		play: Play;
		notice: Notice;
	}
}

/** Renders one notice, as a button when it happened somewhere. */
function NoticeLine(handle: Handle<NoticeLine.Props>) {
	return () => {
		let { notice, play } = handle.props;
		let { at, id, sign, text, tone } = notice;
		let floor = at === null ? play.floor : floorAt(play.world, at);
		return (
			<li
				style={{ borderInlineStartColor: EDGES[tone] }}
				mix={css({
					borderInlineStart: "3px solid",
					borderRadius: "4px 8px 8px 4px",
					background: "var(--panel)",
					pointerEvents: "auto",
					"@media (prefers-reduced-motion: no-preference)": {
						transition: "opacity 200ms ease-out",
						"@starting-style": { opacity: "0" },
					},
				})}
			>
				<button
					type="button"
					title={at === null ? undefined : play.words.look}
					mix={[
						css({
							display: "flex",
							alignItems: "center",
							gap: "9px",
							inlineSize: "100%",
							"@media (pointer: coarse)": { minBlockSize: "44px" },
							padding: "5px 12px 5px 8px",
							border: "0",
							background: "transparent",
							textAlign: "start",
							"&:hover": { background: "rgb(255 255 255 / 0.06)" },
						}),
						on("click", () => {
							if (at !== null) play.goTo(at);
							play.assistant.dismiss(id);
							play.refresh();
						}),
					]}
				>
					<Sign art={play.art} id={sign} />
					<span>
						{floor === play.floor ? null : <strong>{play.words.floors.floor(floor + 1)} · </strong>}
						{text}
					</span>
				</button>
			</li>
		);
	};
}
