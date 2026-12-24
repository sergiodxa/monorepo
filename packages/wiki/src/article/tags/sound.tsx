/**
 * A sound with its title and the browser's own player, such as the cry of a creature. It fits in a sentence
 * and in an infobox, and nothing is downloaded until the reader plays it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hidden, inlineFlex, items } from "@sdxc/u/layout";
import { print } from "@sdxc/u/responsive";
import { weight } from "@sdxc/u/typography";

import { safeURL } from "../urls.js";

/** Types of {@link Sound}. */
export namespace Sound {
	/** The attributes of `<sound src="/sounds/howl.mp3" title="Howl" />`. */
	export interface Props {
		src: string;
		/** Says what is heard, beside the player and to a screen reader. */
		title: string;
		/** Whether the tag stands on a line of its own, among paragraphs. */
		paragraph?: boolean;
		children?: RemixNode;
	}
}

/** Draws the title and the player, or the title alone for an address a page may not name. */
export function Sound(handle: Handle<Sound.Props>) {
	return () => {
		let { title, paragraph } = handle.props;
		let src = safeURL(handle.props.src);
		let titleId = `${handle.id}-title`;

		let player = (
			<span
				data-wiki-sound
				mix={[
					inlineFlex(),
					items("center"),
					raw({
						flexWrap: "wrap",
						gap: "0.25rem 0.75rem",
						maxInlineSize: "100%",
						verticalAlign: "middle",
					}),
				]}
			>
				<span id={titleId} mix={[weight("medium"), fg("neutral.emphasis")]}>
					{title}
				</span>
				{src && (
					// oxlint-disable-next-line jsx-a11y/media-has-caption -- the title says what is heard
					<audio
						controls
						preload="none"
						src={src}
						aria-labelledby={titleId}
						mix={[
							raw({ blockSize: "2.5rem", inlineSize: "17rem", maxInlineSize: "100%" }),
							print(hidden()),
						]}
					/>
				)}
			</span>
		);

		return paragraph ? <p>{player}</p> : player;
	};
}
