/**
 * The end of a match, over the map, which stays there to be looked at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on, ref } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Session } from "~/app/services/play/session";

namespace EndDialog {
	export interface Props {
		play: Play;
		session: Session;
	}
}

/** Renders the end once there is one. */
export function EndDialog(handle: Handle<EndDialog.Props>) {
	return () => {
		let { play, session } = handle.props;
		let { hud, words } = play;
		if (hud.result === null) return null;
		return (
			<dialog
				aria-label={words.over}
				mix={[
					css({
						border: "1px solid var(--accent)",
						borderRadius: "10px",
						padding: "28px 36px",
						background: "var(--panel)",
						color: "var(--ink)",
						textAlign: "center",
						"&::backdrop": { background: "rgb(0 0 0 / 0.55)" },
						"& button": {
							padding: "8px 18px",
							border: "1px solid color-mix(in srgb, var(--ink) 30%, transparent)",
							borderRadius: "6px",
							background: "transparent",
							cursor: "pointer",
						},
					}),
					ref((node: HTMLDialogElement) => node.showModal()),
				]}
			>
				<h2 mix={css({ margin: "0 0 4px", fontSize: "28px" })}>{words[hud.result]}</h2>
				<p mix={css({ margin: "0 0 20px" })}>{hud.time}</p>
				<form method="dialog" mix={css({ display: "flex", gap: "10px" })}>
					<button type="submit">{words.stay}</button>
					<button type="button" mix={on("click", () => session.leave())}>
						{words.again}
					</button>
				</form>
			</dialog>
		);
	};
}
