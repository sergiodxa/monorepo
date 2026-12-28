/**
 * The button that digs a new floor. It moves the core for good, so it asks once; while it cannot be done, it
 * says why to whoever points at it, touches it or presses it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { attrs, css, on } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Session } from "~/app/services/play/session";

import { Sign } from "./sign";

namespace DeepenButton {
	export interface Props {
		play: Play;
		session: Session;
	}
}

/** The dialog the button opens. */
const DIALOG = "deepen";

/** Milliseconds the reason stays after a press, which a finger lifts at once. */
const TOLD_FOR = 3000;

/** Renders the button with what it costs, its explanation while it is pointed at, and its question. */
export function DeepenButton(handle: Handle<DeepenButton.Props>) {
	let isPointed = false;
	let timer = 0;
	handle.signal.addEventListener("abort", () => clearTimeout(timer));

	/** Shows the explanation or takes it away. */
	function point(next: boolean): void {
		clearTimeout(timer);
		isPointed = next;
		void handle.update();
	}

	return () => {
		let { play, session } = handle.props;
		let { art, simulation, words, world } = play;
		let { floors } = words;
		let cost = Math.round(simulation.cost({ do: "deepen" }));
		let refusal = simulation.check({ do: "deepen" });
		let next = world.floors.length + 1;
		let price = `${cost} ${words.ether.toLowerCase()}`;
		let reason = refusal === null ? floors.deepenAbout : words.refusals[refusal];
		return (
			<div mix={css({ position: "relative", flex: "none" })}>
				<button
					type="button"
					aria-label={`${floors.deepen}, ${price}`}
					aria-describedby={`${DIALOG}-reason`}
					aria-disabled={refusal !== null}
					mix={[
						refusal === null ? attrs({ commandfor: DIALOG, command: "show-modal" }) : null,
						css({
							display: "grid",
							justifyItems: "center",
							alignContent: "center",
							gap: "1px",
							inlineSize: "56px",
							minBlockSize: "56px",
							padding: "4px",
							border: "1px dashed var(--line)",
							borderRadius: "7px",
							background: "transparent",
							fontSize: "13px",
							lineHeight: "16px",
							fontWeight: "700",
							color: "var(--ether)",
							fontVariantNumeric: "tabular-nums",
							"&:hover": { background: "rgb(255 255 255 / 0.08)" },
							'&[aria-disabled="true"]': { color: "var(--faint)", cursor: "not-allowed" },
							'&[aria-disabled="true"] > *': { opacity: "0.55" },
						}),
						on("pointerenter", () => point(true)),
						on("pointerleave", (event) => {
							if (event.pointerType !== "touch") point(false);
						}),
						on("focus", () => point(true)),
						on("blur", () => point(false)),
						on("click", () => {
							if (refusal === null) return point(false);
							point(true);
							timer = window.setTimeout(() => point(false), TOLD_FOR);
						}),
					]}
				>
					<Sign art={art} id="deepen" />
					<span>{cost}</span>
				</button>
				<p
					id={`${DIALOG}-reason`}
					hidden={!isPointed}
					mix={css({
						position: "absolute",
						zIndex: "2",
						insetInlineStart: "calc(100% + 12px)",
						insetBlockStart: "50%",
						translate: "0 -50%",
						inlineSize: "max-content",
						maxInlineSize: "230px",
						margin: "0",
						padding: "7px 12px",
						border: "1px solid var(--line)",
						borderRadius: "8px",
						background: "#15111f",
						color: "var(--faint)",
						pointerEvents: "none",
						"& strong": { color: "var(--ink)" },
						"&[hidden]": { display: "none" },
					})}
				>
					<strong>{floors.deepen}</strong> · {reason}
				</p>
				<dialog
					id={DIALOG}
					aria-labelledby={`${DIALOG}-title`}
					mix={[
						attrs({ closedby: "any" }),
						css({
							inlineSize: "min(400px, calc(100vw - 32px))",
							boxSizing: "border-box",
							padding: "22px 24px",
							border: "1px solid var(--line)",
							borderRadius: "14px",
							background: "#15111f",
							color: "var(--ink)",
							pointerEvents: "auto",
							"&::backdrop": { background: "rgb(4 3 9 / 0.65)" },
							"& button": {
								minBlockSize: "44px",
								padding: "8px 16px",
								border: "1px solid var(--line)",
								borderRadius: "9px",
								background: "rgb(255 255 255 / 0.05)",
								"&:hover": { background: "rgb(255 255 255 / 0.12)" },
							},
						}),
						on("toggle", (event) => session.ask(event.currentTarget.open)),
					]}
				>
					<h2 id={`${DIALOG}-title`} mix={css({ margin: "0 0 10px", fontSize: "20px" })}>
						{floors.ask(next)}
					</h2>
					<p mix={css({ margin: "0 0 18px" })}>{floors.askAbout(next, price)}</p>
					<form
						method="dialog"
						mix={[
							css({ display: "flex", justifyContent: "end", gap: "10px" }),
							on("submit", (event) => {
								if (event.submitter?.getAttribute("value") === "deepen") play.deepen();
							}),
						]}
					>
						<button type="submit" value="cancel">
							{words.cancel}
						</button>
						<button
							type="submit"
							value="deepen"
							mix={css({
								"&&": { background: "var(--ether)", color: "#08201f", fontWeight: "600" },
							})}
						>
							{floors.yes}
						</button>
					</form>
				</dialog>
			</div>
		);
	};
}
