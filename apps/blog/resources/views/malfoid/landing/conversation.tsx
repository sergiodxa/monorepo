/**
 * The two sides of a chat as Malfoid's landing draws it: a message that arrives, and the sticker
 * sent back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { m, pb, pi } from "@sdxc/u/size";
import { leading, text } from "@sdxc/u/typography";

import type { PageLocale } from "~/app/services/page-locale";
import type { StickerId } from "~/resources/content/malfoid/stickers";

import { StickerImage } from "~/resources/views/malfoid/parts";

export namespace Bubble {
	/** Props of one incoming message. */
	export interface Props {
		children: RemixNode;
	}
}

/**
 * A friend's message, set as a quiet gray bubble on the left with its own ink, so it reads the
 * same on the page and in the dark sticker viewer.
 *
 * @param handle Runtime handle carrying the message.
 * @returns The render function producing the bubble.
 */
export function Bubble(handle: Handle<Bubble.Props>) {
	return () => (
		<p
			mix={[
				m(0),
				pb(2.5),
				pi(4),
				text("base"),
				leading("snug"),
				bg("neutral.tint"),
				fg("neutral.emphasis"),
				raw({
					alignSelf: "start",
					maxInlineSize: "80%",
					borderRadius: "1.25rem 1.25rem 1.25rem 0.375rem",
					textAlign: "start",
				}),
			]}
		>
			{handle.props.children}
		</p>
	);
}

export namespace Reply {
	/** Props of one sticker sent as a reply. */
	export interface Props {
		id: StickerId;
		locale: PageLocale;
		tilt: number;
		/** Drawn large, for the viewer, instead of at a conversation card's size. */
		large?: boolean;
		/** Empty alt text, where the slide's own description already names the sticker. */
		decorative?: boolean;
	}
}

/**
 * A sticker sent as a reply, on the right, the way Messages shows one: no bubble, just the art.
 *
 * @param handle Runtime handle carrying the sticker, its size and its lean.
 * @returns The render function producing the reply.
 */
export function Reply(handle: Handle<Reply.Props>) {
	return () => {
		let { decorative, id, large, locale, tilt } = handle.props;
		return (
			<div
				mix={[
					raw({
						alignSelf: "end",
						inlineSize: large ? "min(24rem, 52vmin)" : "clamp(7rem, 30%, 9.5rem)",
						rotate: `${tilt}deg`,
					}),
				]}
			>
				<StickerImage
					id={id}
					locale={locale}
					decorative={decorative}
					sizes={large ? "384px" : "152px"}
				/>
			</div>
		);
	};
}
