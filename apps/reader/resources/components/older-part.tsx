/**
 * The part of a list below the posts on screen: the older posts, fetched shortly before the
 * reader runs out of rows, with the address bar following them in. A browser running no script
 * keeps the link that leads to the same posts as a page of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixElement } from "remix/component";

import { raw } from "@sdxc/u/general";
import { absolute, hidden, insBe, insIs, relative } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { bs, is } from "@sdxc/u/size";
import { clientEntry, Frame, ref } from "remix/component";

import { followPlace } from "~/resources/components/reading-place";

/** The width from which the app shell docks its sidebar and its content panel scrolls by itself. */
const DOCKED = "(min-width: 48rem)";

/** How far ahead of the link the older posts start arriving inside that panel. */
const REACH = "20rem";

/**
 * An unseen strip reaching up from the link. A lazy frame loads once something in its fallback
 * shows, and a panel that scrolls by itself hides whatever is past its edge, so the strip shows
 * first. Where the page itself scrolls, a frame already loads a screen ahead.
 */
function Lookahead() {
	return () => (
		<div
			aria-hidden="true"
			mix={[
				hidden(),
				absolute(),
				insBe(0),
				insIs(0),
				is("1px"),
				bs(REACH),
				raw({ pointerEvents: "none" }),
				media(DOCKED, raw({ display: "block" })),
			]}
		/>
	);
}

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's props are
 * checked against.
 */
export type OlderPartProps = {
	/** Where the older posts are fetched from, as a fragment. */
	src: string;
	/** The page those posts are, which the address bar carries while they are being read. */
	url: string;
	/** The page this part continues, restored as the reader scrolls back above it. */
	parentUrl?: string;
	/** The link to {@link OlderPartProps.url}, which the posts replace once they arrive. */
	children: RemixElement;
};

/**
 * Renders the link and the frame that takes its place before the reader reaches it.
 *
 * @example <OlderPart src="/reading?cursor=a&frame=older" url="/reading?cursor=a" parentUrl="/reading"><OlderLink … /></OlderPart>
 */
export const OlderPart = clientEntry(
	import.meta.url,
	function OlderPart(handle: Handle<OlderPartProps>) {
		let follow = ref((node, signal) => {
			let { parentUrl, url } = handle.props;
			if (parentUrl !== undefined) followPlace(node, { url, parentUrl, side: "below" }, signal);
		});

		return () => (
			<div mix={[follow, relative()]}>
				<Frame
					src={handle.props.src}
					loading="lazy"
					fallback={
						<>
							<Lookahead />
							{handle.props.children}
						</>
					}
				/>
			</div>
		);
	},
);

export default OlderPart;
