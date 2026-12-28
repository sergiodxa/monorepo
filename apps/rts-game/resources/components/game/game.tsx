/**
 * The page of the game: the start screen, or the match being played. It lives in the browser whole; the
 * server only sends its first look, in English.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, css, ref } from "remix/component";

import { Session } from "~/app/services/play/session";

import { MatchScreen } from "./match-screen";
import { StartScreen } from "./start-screen";

namespace Game {
	export interface Props {
		title: string;
		[key: string]: string;
	}
}

/** Renders the game and runs it once the page is in a browser. */
export const Game = clientEntry(import.meta.url, function Game(handle: Handle<Game.Props>) {
	let session = new Session();

	return () => {
		let { accent, ink, panel } = session.pack.data.theme;
		return (
			<div
				lang={session.language}
				style={{ "--accent": accent, "--ink": ink, "--panel": panel }}
				mix={[
					css({
						position: "fixed",
						inset: "0",
						overflow: "auto",
						background: "#0b0a0e",
						color: "var(--ink)",
						fontFamily: "system-ui, sans-serif",
						fontSize: "14px",
						lineHeight: "1.4",
						colorScheme: "dark",
						"& button, & input, & select": { font: "inherit", color: "inherit" },
						"& :focus-visible": { outline: "2px solid var(--accent)", outlineOffset: "2px" },
					}),
					ref((_: HTMLDivElement, signal) => {
						session.addEventListener("change", () => void handle.update(), { signal });
						session.speak(navigator.languages);
					}),
				]}
			>
				{session.play === null ? (
					<StartScreen session={session} />
				) : (
					<MatchScreen session={session} play={session.play} />
				)}
			</div>
		);
	};
});
