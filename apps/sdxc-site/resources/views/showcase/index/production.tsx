/**
 * The showcase's band of real products, each a large tile with how many packages it uses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { gap, grid, gridTemplate } from "@sdxc/u/layout";

import type { ShowcaseItem } from "~/app/services/case-studies";

import SectionBlock from "~/resources/components/section-block";
import { ShowcaseTile } from "~/resources/components/showcase-gallery";

namespace ShowcaseProduction {
	export interface Props {
		items: ShowcaseItem[];
		/** How many packages each item uses, by slug. */
		packageCounts: ReadonlyMap<string, number>;
	}
}

/** Every product running in production, in the order given. */
export default function ShowcaseProduction(handle: Handle<ShowcaseProduction.Props>) {
	return () => {
		let { items, packageCounts } = handle.props;

		return (
			<SectionBlock
				id="production"
				eyebrow="Running in production"
				title="Real products"
				tone="tinted"
			>
				<div
					mix={[
						grid(),
						gridTemplate({ columns: "repeat(auto-fill, minmax(min(100%, 26rem), 1fr))" }),
						gap(10, 8),
					]}
				>
					{items.map((item) => (
						<ShowcaseTile
							key={item.slug}
							item={item}
							size="large"
							packageCount={packageCounts.get(item.slug)}
						/>
					))}
				</div>
			</SectionBlock>
		);
	};
}
