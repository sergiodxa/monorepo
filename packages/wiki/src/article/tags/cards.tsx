/**
 * Pages shown as cards with their picture, their title and their color, for the page a wiki opens with
 * and others that send readers on. The theme draws them, so a card belongs to the look around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { raw } from "@sdxc/u/general";

import { safeColor } from "../../theme/color.js";
import { ArticleScope } from "../scope.js";
import { safeURL } from "../urls.js";

/** Types of {@link Cards}. */
export namespace Cards {
	/** The attributes of `<cards pages={["Skeleton", "Hydra"]} />`. */
	export interface Props {
		/** Pages by name, as a link would write them. */
		pages: string[];
		children?: RemixNode;
	}
}

/** Links each page that exists, so a page about to be written appears once it is. */
export function Cards(handle: Handle<Cards.Props>) {
	return () => {
		let scope = handle.context.get(ArticleScope);
		return (
			<ul data-wiki-cards>
				{handle.props.pages.map((name) => {
					let { href, page } = scope.link(name);
					if (page === null) return null;
					let src = page.icon ?? page.infobox?.images?.[0]?.src;
					let image = src === undefined ? undefined : safeURL(src);
					let color = safeColor(page.color);
					return (
						<li key={name}>
							<a href={href} data-wiki-card mix={[color && raw({ "--wiki-card": color })]}>
								{image && <img src={image} alt="" loading="lazy" />}
								<span>{page.title}</span>
							</a>
						</li>
					);
				})}
			</ul>
		);
	};
}
