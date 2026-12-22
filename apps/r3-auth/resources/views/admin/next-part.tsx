/**
 * What comes after the rows of a list that goes on as it is scrolled: a link to the next part, which
 * the browser replaces with its rows shortly before somebody reaches it. Without script it stays a
 * link to a page of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { absolute, insBe, insIs, relative } from "@sdxc/u/layout";
import { bs, is, m, p } from "@sdxc/u/size";
import { text, textAlign } from "@sdxc/u/typography";
import { Frame } from "remix/component";

/** How far above the link the next part starts loading. */
const REACH = "50rem";

/**
 * Renders the link and loads what it leads to. A frame loads once something in its fallback shows,
 * and the panel it scrolls in hides whatever is past its edge, so an unseen strip reaches up from
 * the link to show first.
 */
export function NextPart(handle: Handle<{ href: string; src: string; label: string }>) {
	return () => {
		let { href, src, label } = handle.props;
		return (
			<div mix={[relative()]}>
				<Frame
					src={src}
					loading="lazy"
					fallback={
						<>
							<div
								aria-hidden="true"
								mix={[
									absolute(),
									insBe(0),
									insIs(0),
									is("1px"),
									bs(REACH),
									raw({ pointerEvents: "none" }),
								]}
							/>
							<p mix={[m(0), p(4), textAlign("center"), text("sm")]}>
								<a href={href} rel="next" mix={[fg("neutral.emphasis")]}>
									{label}
								</a>
							</p>
						</>
					}
				/>
			</div>
		);
	};
}
