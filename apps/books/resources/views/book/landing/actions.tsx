/**
 * The two ways on from the landing's first and last bands: down to the prices, and down to the
 * free chapter when the book has one. Both bands show it so their actions always match.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { weight } from "@sdxc/u/typography";
import { Link, LinkButton } from "@sdxc/ui";
import { landingCtaChrome } from "@sdxc/ui/styles";

namespace Actions {
	export interface Props {
		/** The lowest price a reader can pay today, quoted on the buy button. */
		from: string;
		/** Whether the page has a free chapter to link to. */
		sample: boolean;
	}
}

/**
 * Renders the brand buy button, and the underlined way into the free chapter beside it.
 *
 * @param handle Runtime handle carrying the price and whether there is a free chapter.
 * @returns The render function producing the two links, bare, for the band's own row.
 */
export default function Actions(handle: Handle<Actions.Props>) {
	return () => (
		<>
			<LinkButton href="#pricing" color="brand" mix={[landingCtaChrome()]}>
				Buy the book — from {handle.props.from}
			</LinkButton>
			{handle.props.sample && (
				<Link href="#sample" color="neutral" mix={[weight("medium")]}>
					Read a chapter free
				</Link>
			)}
		</>
	);
}
