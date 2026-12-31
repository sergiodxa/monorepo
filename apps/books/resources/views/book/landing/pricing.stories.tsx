/**
 * The packages on sale: at list prices, with a campaign on one and on both, without an upgrade path,
 * and with a package left out because its price could not be offered.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_BOOK, STORY_COPY, STORY_LINKS, StoryBand } from "~/app/test/stories";
import { Product } from "~/config/products";
import Pricing from "~/resources/views/book/landing/pricing";
import routes from "~/routes/web";

/** Both packages at their list prices, with the upgrade path. */
const PRICING = {
	copy: STORY_COPY.pricing,
	products: STORY_BOOK.packages,
	packages: STORY_COPY.packages,
	prices: {
		[Product.Complete]: { price: "$99" },
		[Product.Essentials]: { price: "$49" },
	},
	checkout: {
		[Product.Complete]: routes.api.checkout.href({ type: Product.Complete }),
		[Product.Essentials]: routes.api.checkout.href({ type: Product.Essentials }),
	},
	upgrade: { ...STORY_COPY.upgrade, href: STORY_LINKS.upgrade },
};

export default {
	listPrices: () => (
		<StoryBand>
			<Pricing {...PRICING} />
		</StoryBand>
	),
	launchPriceOnOne: () => (
		<StoryBand>
			<Pricing
				{...PRICING}
				prices={{ ...PRICING.prices, [Product.Complete]: { price: "$99", discounted: "$69" } }}
			/>
		</StoryBand>
	),
	launchPriceOnBoth: () => (
		<StoryBand>
			<Pricing
				{...PRICING}
				prices={{
					[Product.Complete]: { price: "$99", discounted: "$79" },
					[Product.Essentials]: { price: "$49", discounted: "$29" },
				}}
			/>
		</StoryBand>
	),
	noUpgrade: () => (
		<StoryBand>
			<Pricing {...PRICING} upgrade={undefined} />
		</StoryBand>
	),
	onePackage: () => (
		<StoryBand>
			<Pricing {...PRICING} prices={{ [Product.Complete]: { price: "$99" } }} />
		</StoryBand>
	),
} satisfies Stories;
