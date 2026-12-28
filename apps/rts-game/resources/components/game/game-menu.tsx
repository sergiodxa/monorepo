/**
 * The menu of a match, which holds the match still while it is open: going on, looking at the map with it
 * paused, its speed, the help and leaving.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on, ref } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Session } from "~/app/services/play/session";

import { SPEEDS } from "~/app/services/play/play";

namespace GameMenu {
	export interface Props {
		/** What the button that opens it points at. */
		id: string;
		play: Play;
		session: Session;
	}
}

/** Renders the menu, closed until its button or the Escape key opens it. */
export function GameMenu(handle: Handle<GameMenu.Props>) {
	return () => {
		let { id, play, session } = handle.props;
		let { speed, words } = play;
		return (
			<dialog
				id={id}
				aria-label={words.menu}
				mix={[
					css({
						boxSizing: "border-box",
						inlineSize: "min(420px, calc(100vw - 24px))",
						maxBlockSize: "calc(100dvh - 24px)",
						overflow: "auto",
						padding: "20px",
						border: "1px solid color-mix(in srgb, var(--accent) 60%, transparent)",
						borderRadius: "8px",
						background: "var(--panel)",
						color: "var(--ink)",
						boxShadow: "0 12px 48px rgb(0 0 0 / 0.6)",
						"&::backdrop": { background: "rgb(0 0 0 / 0.55)" },
						"& button": {
							minBlockSize: "42px",
							padding: "8px 14px",
							border: "1px solid color-mix(in srgb, var(--ink) 22%, transparent)",
							borderRadius: "5px",
							background: "color-mix(in srgb, var(--ink) 7%, transparent)",
							cursor: "pointer",
						},
						"& button:hover": { background: "color-mix(in srgb, var(--ink) 16%, transparent)" },
					}),
					on("command", () => play.hold(true)),
					on("close", () => play.hold(false)),
					ref((node: HTMLDialogElement, signal) => {
						play.addEventListener(
							"menu",
							() => {
								play.hold(true);
								if (!node.open) node.showModal();
							},
							{ signal },
						);
					}),
				]}
			>
				<h2 mix={css({ margin: "0 0 14px", fontSize: "20px", textAlign: "center" })}>
					{words.menu}
				</h2>
				<form method="dialog" mix={css({ display: "grid", gap: "8px" })}>
					<button
						type="submit"
						autoFocus
						mix={css({
							"&:not(#\\#)": {
								borderColor: "var(--accent)",
								background: "var(--accent)",
								color: "var(--panel)",
								fontWeight: "700",
							},
						})}
					>
						{words.resume}
					</button>
					<button type="submit" mix={on("click", () => play.pause())}>
						{words.look}
					</button>
					<fieldset
						mix={css({
							display: "flex",
							alignItems: "center",
							gap: "6px",
							margin: "6px 0",
							padding: "0",
							border: "0",
						})}
					>
						<legend mix={css({ float: "left", marginInlineEnd: "auto" })}>{words.speed}</legend>
						{SPEEDS.map((one) => (
							<button
								key={one}
								type="button"
								aria-pressed={one === speed}
								mix={[
									css({
										minInlineSize: "56px",
										'&[aria-pressed="true"]': {
											borderColor: "var(--accent)",
											color: "var(--accent)",
											fontWeight: "700",
										},
									}),
									on("click", () => play.setSpeed(one)),
								]}
							>
								×{one}
							</button>
						))}
					</fieldset>
					<details>
						<summary mix={css({ padding: "8px 0", cursor: "pointer" })}>{words.help}</summary>
						<ul mix={css({ margin: "0 0 8px", paddingInlineStart: "18px", fontSize: "13px" })}>
							{words.helpLines.map((line) => (
								<li key={line} mix={css({ marginBlockEnd: "6px" })}>
									{line}
								</li>
							))}
						</ul>
					</details>
					<button
						type="button"
						mix={[css({ "&:not(#\\#)": { color: "#ff9c8a" } }), on("click", () => session.leave())]}
					>
						{words.leave}
					</button>
				</form>
			</dialog>
		);
	};
}
