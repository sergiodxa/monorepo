/**
 * The window somebody of the town talks in, along the bottom of the page. The game goes on behind it,
 * so it only shows and reads out what is said, and the focus stays where it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { BuildingId, Speech } from "~/app/services/game/types";
import type { Device } from "~/app/services/play/input";

import { atMost, SAFE } from "~/app/services/play/page";

import { Button } from "./hint";
import { Heading, Panel } from "./panel";
import { px } from "./pixel-icon";

/** What each person says, in the order they say it. */
const LINES = ["first", "second", "third"] as const;

/** How many lines of text fit, which the window keeps empty for a short one so it never jumps. */
const ROWS = 3;

/** What is being said. A count past the last line starts again from the first. */
export function lineOf(t: I18n["t"], { line, person }: Speech): string {
	return t(`people.${person}.${LINES[line % LINES.length]!}`);
}

/** What the character finds at a door that stays shut. The common houses share one answer. */
export function closedText(t: I18n["t"], building: Exclude<BuildingId, "home">): string {
	return t(building === "church" ? "closed.church" : "closed.house");
}

/** How far from the top a raised window starts, which leaves the hearts and the crystals in sight. */
const BELOW_STATUS = 18;

/** Whether two moments have the same person saying the same line, or nobody talking in both. */
export function isSameSpeech(one: Speech | null, other: Speech | null): boolean {
	return one?.person === other?.person && one?.line === other?.line;
}

namespace SpeechWindow {
	export interface Props {
		t: I18n["t"];
		/** What is being said, or null while nobody talks. */
		speech: Speech | null;
		/** Whether it goes at the top of the page, out of the way of a character who stands low. */
		raised: boolean;
		device: Device;
	}
}

/**
 * Shows what is being said. It stays on the page while nobody talks, which is what makes a screen
 * reader read each line out as it arrives, with the name before it.
 */
export function SpeechWindow(handle: Handle<SpeechWindow.Props>) {
	return () => {
		let { device, raised, speech, t } = handle.props;
		return (
			<div
				role="status"
				aria-atomic="true"
				mix={css({
					position: raised ? "fixed" : "relative",
					insetBlockStart: raised
						? `calc(${SAFE.top} + max(${px(BELOW_STATUS)}, var(--status, 0px) + ${px(1)}))`
						: "auto",
					insetInlineStart: "round(50vw, 1px)",
					inlineSize: "max-content",
					translate: "round(-50%, 1px) 0",
				})}
			>
				{speech === null ? null : (
					<Panel>
						<div mix={css({ position: "relative", inlineSize: atMost(290) })}>
							<Heading>{t(`people.${speech.person}.name`)}</Heading>
							<p mix={css({ margin: `${px(2)} 0 0`, minBlockSize: px(12 * ROWS) })}>
								{lineOf(t, speech)}
							</p>
							<div
								aria-hidden="true"
								mix={css({ position: "absolute", insetInlineEnd: "0", insetBlockEnd: px(-3) })}
							>
								<Button action="dodge" device={device} stick="" use="talk" />
							</div>
						</div>
					</Panel>
				)}
			</div>
		);
	};
}
