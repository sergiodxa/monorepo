/**
 * The showcase's grid of demos, each an invented product built from the UI package.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { gap, grid, gridTemplate } from "@sdxc/u/layout";
import { m, maxIs } from "@sdxc/u/size";
import { leading, text } from "@sdxc/u/typography";

import type { ShowcaseItem } from "~/app/services/case-studies";

import SectionBlock from "~/resources/components/section-block";
import { ShowcaseTile } from "~/resources/components/showcase-gallery";

namespace ShowcaseDemos {
	export interface Props {
		/** Names the kind of demo the grid was narrowed to. */
		title: string;
		items: ShowcaseItem[];
	}
}

/** The demos of one kind, or all of them, and that none is a real company. */
export default function ShowcaseDemos(handle: Handle<ShowcaseDemos.Props>) {
	return () => {
		let { items, title } = handle.props;

		return (
			<SectionBlock id="items" eyebrow="Built from @sdxc/ui" title={title}>
				<p mix={[m(0), maxIs("44rem"), text("sm"), leading("relaxed"), fg("neutral")]}>
					Every demo invents its product, its name and its data, so it can show a whole app, landing
					or docs site working; none of them is a real company or an sdxc product.
				</p>
				<div
					mix={[
						grid(),
						gridTemplate({ columns: "repeat(auto-fill, minmax(min(100%, 18rem), 1fr))" }),
						gap(10, 6),
					]}
				>
					{items.map((item) => (
						<ShowcaseTile key={item.slug} item={item} />
					))}
				</div>
			</SectionBlock>
		);
	};
}
