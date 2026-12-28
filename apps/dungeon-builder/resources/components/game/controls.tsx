/**
 * The time of the game, the count of what has happened, following a group and the menu.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css, on } from "remix/component";

import type { Pace } from "~/app/services/play/clock";
import type { Play } from "~/app/services/play/play";
import type { Session } from "~/app/services/play/session";

import { PACES } from "~/app/services/play/clock";
import { TouchHold } from "~/app/services/play/touch-hold";

import { SaveMark } from "./save-mark";
import { Sign } from "./sign";
import { Unseen } from "./unseen";

namespace Controls {
	export interface Props {
		play: Play;
		session: Session;
	}
}

/** What is counted, each with a sign of the same name. */
const COUNTERS = ["groups", "killed", "escaped", "lost"] as const;

/** One arrow for each step faster. */
const SPEEDS: Record<Pace, string> = {
	1: "M4 2l9 6-9 6z",
	2: "M1 2l7 6-7 6zM8 2l7 6-7 6z",
	4: "M0 3l5.3 5L0 13zM5.3 3l5.3 5-5.3 5zM10.6 3L16 8l-5.4 5z",
};

/** Renders the controls of the corner. */
export function Controls(handle: Handle<Controls.Props>) {
	return () => {
		let { play, session } = handle.props;
		let { art, clock, followed, words, world } = play;
		return (
			<div
				mix={css({
					display: "grid",
					gap: "6px",
					justifyItems: "end",
					"& > *": { pointerEvents: "auto" },
				})}
			>
				<div
					role="group"
					mix={css({
						display: "flex",
						gap: "2px",
						padding: "3px",
						borderRadius: "10px",
						border: "1px solid var(--line)",
						background: "var(--panel)",
					})}
				>
					<Toggle
						isOn={clock.isPaused}
						label={clock.isPaused ? words.resume : words.pause}
						press={() => play.togglePause()}
					>
						<Glyph path="M3 2h4v12H3zM9 2h4v12H9z" />
					</Toggle>
					{PACES.map((pace) => (
						<Toggle
							key={pace}
							isOn={!clock.isPaused && clock.pace === pace}
							label={words.pace(pace)}
							press={() => play.setPace(pace)}
						>
							<Glyph path={SPEEDS[pace]} />
						</Toggle>
					))}
					{world.adventurers.length === 0 ? null : (
						<Toggle
							isOn={followed !== null}
							label={`${followed === null ? words.follow : words.unfollow} (B)`}
							press={() => play.toggleFollow()}
						>
							<Glyph path="M8 3C4.4 3 1.8 5.6.7 8c1.1 2.4 3.7 5 7.3 5s6.2-2.6 7.3-5C14.2 5.6 11.6 3 8 3zm0 2.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6z" />
						</Toggle>
					)}
					<Toggle label={`${words.menu.title} (Esc)`} press={() => session.openMenu()}>
						<Glyph path="M2 3h12v2H2zM2 7h12v2H2zM2 11h12v2H2z" />
					</Toggle>
				</div>
				<ul
					mix={css({
						display: "flex",
						gap: "12px",
						margin: "0",
						padding: "5px 12px",
						borderRadius: "10px",
						background: "var(--panel)",
						border: "1px solid var(--line)",
						listStyle: "none",
						fontVariantNumeric: "tabular-nums",
					})}
				>
					{COUNTERS.map((id) => (
						<li
							key={id}
							title={words.tally[id]}
							mix={css({ display: "flex", alignItems: "center", gap: "5px" })}
						>
							<Sign art={art} id={id} />
							<Unseen>{words.tally[id]}</Unseen>
							{world.tally[id]}
						</li>
					))}
				</ul>
				<SaveMark session={session} />
			</div>
		);
	};
}

namespace Toggle {
	export interface Props {
		/** Left out for a button that does something and is done. */
		isOn?: boolean;
		label: string;
		press: () => void;
		children: RemixNode;
	}
}

/** Renders a button with a sign, which stays pressed while it is on. A finger resting on it reads its name. */
function Toggle(handle: Handle<Toggle.Props>) {
	let touch = new TouchHold();
	let isTouched = false;

	/** Shows the name, or takes it away. */
	function touchIt(next: boolean): void {
		isTouched = next;
		void handle.update();
	}

	return () => {
		let { children, isOn, label, press } = handle.props;
		return (
			<button
				type="button"
				aria-label={label}
				aria-pressed={isOn}
				title={label}
				mix={[
					css({
						position: "relative",
						display: "grid",
						placeItems: "center",
						minInlineSize: "36px",
						blockSize: "32px",
						"@media (pointer: coarse)": { minInlineSize: "44px", blockSize: "44px" },
						padding: "0 6px",
						border: "0",
						borderRadius: "7px",
						background: "transparent",
						fontVariantNumeric: "tabular-nums",
						"&:hover": { background: "rgb(255 255 255 / 0.08)" },
						'&[aria-pressed="true"]': { background: "var(--ink)", color: "#17131f" },
					}),
					on("pointerdown", (event) => {
						touch.press(event);
						if (event.pointerType === "touch") touchIt(true);
					}),
					on("pointerleave", () => {
						if (isTouched) touchIt(false);
					}),
					on("click", (event) => {
						if (!touch.isReading(event)) press();
					}),
				]}
			>
				{children}
				{isTouched ? (
					<span
						aria-hidden="true"
						mix={css({
							position: "absolute",
							zIndex: "1",
							insetBlockStart: "calc(100% + 10px)",
							insetInlineEnd: "0",
							padding: "6px 12px",
							border: "1px solid var(--line)",
							borderRadius: "8px",
							background: "#15111f",
							color: "var(--ink)",
							whiteSpace: "nowrap",
							pointerEvents: "none",
						})}
					>
						{label}
					</span>
				) : null}
			</button>
		);
	};
}

namespace Glyph {
	export interface Props {
		path: string;
	}
}

/** Renders a flat sign, for the buttons that are about the page and leave the dungeon alone. */
function Glyph(handle: Handle<Glyph.Props>) {
	return () => (
		<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
			<path fill-rule="evenodd" d={handle.props.path} />
		</svg>
	);
}
