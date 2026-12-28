/**
 * The floors of the dungeon, one button each from the top down, with a mark on those where something is
 * going on, and under them the one that digs another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on, ref } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Session } from "~/app/services/play/session";

import { newsOf } from "~/app/services/play/floors";

import { DeepenButton } from "./deepen-button";
import { Sign } from "./sign";

namespace FloorPicker {
	export interface Props {
		play: Play;
		session: Session;
	}
}

/** Renders the floors. The list scrolls inside the room it is given. */
export function FloorPicker(handle: Handle<FloorPicker.Props>) {
	let list: HTMLElement | null = null;
	let shown = -1;

	/** Brings the button of the floor in view into the list, whose room shrinks when a notice comes. */
	function follow(): void {
		list?.children[shown]?.scrollIntoView({ block: "nearest" });
	}

	return () => {
		let { play, session } = handle.props;
		let { art, floor, words, world } = play;
		if (floor !== shown) {
			shown = floor;
			handle.queueTask(follow);
		}
		return (
			<div
				role="group"
				aria-label={words.floors.name}
				mix={css({
					display: "flex",
					flexDirection: "column",
					gap: "3px",
					minBlockSize: "0",
					boxSizing: "border-box",
					padding: "3px",
					border: "1px solid var(--line)",
					borderRadius: "10px",
					background: "var(--panel)",
					pointerEvents: "auto",
				})}
			>
				<div
					mix={[
						css({
							display: "grid",
							gap: "2px",
							minBlockSize: "0",
							overflowY: "auto",
							overscrollBehavior: "contain",
							scrollbarWidth: "none",
						}),
						ref((node: HTMLDivElement, signal) => {
							list = node;
							let observer = new ResizeObserver(follow);
							observer.observe(node);
							signal.addEventListener("abort", () => observer.disconnect());
						}),
					]}
				>
					{newsOf(world).map(({ hasAdventurers, isInDanger }, index) => {
						let label = [
							words.floors.floor(index + 1),
							...(hasAdventurers ? [words.floors.visited] : []),
							...(isInDanger ? [words.floors.danger] : []),
						].join(", ");
						return (
							<button
								key={index}
								type="button"
								aria-label={label}
								aria-pressed={index === floor}
								title={label}
								mix={[
									css({
										display: "flex",
										alignItems: "center",
										gap: "4px",
										inlineSize: "56px",
										blockSize: "32px",
										"@media (pointer: coarse)": { blockSize: "44px" },
										padding: "0 6px 0 9px",
										border: "0",
										borderRadius: "7px",
										background: "transparent",
										fontWeight: "600",
										fontVariantNumeric: "tabular-nums",
										"@media (hover: hover)": {
											"&:hover": { background: "rgb(255 255 255 / 0.08)" },
										},
										'&[aria-pressed="true"]': { background: "var(--ink)", color: "#17131f" },
									}),
									on("click", () => play.show(index)),
								]}
							>
								<span mix={css({ flex: "1", textAlign: "start" })}>{index + 1}</span>
								{hasAdventurers ? <Sign art={art} id="groups" scale={1} /> : null}
								{isInDanger ? (
									<span
										mix={css({
											inlineSize: "7px",
											blockSize: "7px",
											flex: "none",
											borderRadius: "50%",
											background: "#ff4f3e",
											border: "1px solid #17131f",
										})}
									/>
								) : null}
							</button>
						);
					})}
				</div>
				<DeepenButton play={play} session={session} />
			</div>
		);
	};
}
