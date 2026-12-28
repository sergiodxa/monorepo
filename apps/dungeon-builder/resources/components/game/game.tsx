/**
 * The page of the game. It lives in the browser whole; the server only sends the dark it starts in, in
 * English.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, css, ref } from "remix/component";

import { Session } from "~/app/services/play/session";

import { Menu } from "./menu";
import { PlayScreen } from "./play-screen";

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
		let { hasFailed, isTooSmall, language, play, words } = session;
		let status = hasFailed ? words.failed : words.loading;
		return (
			<div
				lang={language}
				mix={[
					css({
						"--ink": "#e9e4f2",
						"--faint": "#a49cb8",
						"--panel": "rgb(18 15 28 / 0.9)",
						"--line": "rgb(150 138 190 / 0.22)",
						"--ether": "#7ff5ec",
						"--gold": "#ffd46c",
						"--warn": "#ff9c8a",
						position: "fixed",
						inset: "0",
						overflow: "hidden",
						background: "#07060d",
						color: "var(--ink)",
						fontFamily: "ui-sans-serif, system-ui, sans-serif",
						fontSize: "14px",
						lineHeight: "1.4",
						colorScheme: "dark",
						userSelect: "none",
						WebkitUserSelect: "none",
						"& button, & input": { font: "inherit", color: "inherit" },
						WebkitTouchCallout: "none",
						WebkitTapHighlightColor: "transparent",
						touchAction: "pan-x pan-y",
						overscrollBehavior: "none",
						"& button": { cursor: "pointer" },
						"& input": { userSelect: "text", WebkitUserSelect: "text" },
						"& :focus-visible": { outline: "2px solid var(--ether)", outlineOffset: "2px" },
					}),
					ref((_: HTMLDivElement, signal) => {
						session.addEventListener("change", () => void handle.update(), { signal });
						session.begin(navigator.languages, signal);
						document.addEventListener("gesturestart", (event) => event.preventDefault(), {
							signal,
						});
					}),
				]}
			>
				<h1 mix={css({ position: "absolute", inlineSize: "1px", clipPath: "inset(50%)" })}>
					{handle.props.title}
				</h1>
				{play === null ? null : (
					<>
						<PlayScreen key={session.games} play={play} session={session} />
						<Menu session={session} />
					</>
				)}
				{play !== null && !isTooSmall ? null : (
					<p
						role="status"
						mix={css({
							position: "absolute",
							inset: "0",
							background: "#07060d",
							textWrap: "balance",
							fontSize: "16px",
							display: "grid",
							placeItems: "center",
							margin: "0",
							padding: "24px",
							boxSizing: "border-box",
							textAlign: "center",
							color: "var(--faint)",
						})}
					>
						{isTooSmall ? words.tooSmall : status}
					</p>
				)}
			</div>
		);
	};
});
