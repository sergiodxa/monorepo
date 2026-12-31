/**
 * A book's landing: at its list prices, with a campaign that lowers one package and both, and for a
 * book with no free chapter, no upgrade and no quote.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_BOOK, STORY_COPY, STORY_LINKS, StoryBookPage } from "~/app/test/stories";
import { Product } from "~/config/products";
import BookLanding from "~/resources/views/book/landing";
import routes from "~/routes/web";

/** The landing on an ordinary day, with no campaign running. */
const PAGE = {
	book: STORY_BOOK,
	copy: STORY_COPY,
	from: "$49",
	prices: {
		[Product.Complete]: { price: "$99" },
		[Product.Essentials]: { price: "$49" },
	},
	links: {
		sample: STORY_LINKS.sample,
		upgrade: STORY_LINKS.upgrade,
		checkout: {
			[Product.Complete]: routes.api.checkout.href({ type: Product.Complete }),
			[Product.Essentials]: routes.api.checkout.href({ type: Product.Essentials }),
		},
	},
};

export default {
	listPrices: () => (
		<StoryBookPage>
			<BookLanding {...PAGE} />
		</StoryBookPage>
	),
	launchPriceOnOne: () => (
		<StoryBookPage>
			<BookLanding
				{...PAGE}
				prices={{ ...PAGE.prices, [Product.Complete]: { price: "$99", discounted: "$69" } }}
			/>
		</StoryBookPage>
	),
	launchPriceOnBoth: () => (
		<StoryBookPage>
			<BookLanding
				{...PAGE}
				from="$29"
				prices={{
					[Product.Complete]: { price: "$99", discounted: "$79" },
					[Product.Essentials]: { price: "$49", discounted: "$29" },
				}}
			/>
		</StoryBookPage>
	),
	noSampleUpgradeOrQuote: () => (
		<StoryBookPage>
			<BookLanding
				{...PAGE}
				copy={{ ...STORY_COPY, quote: undefined }}
				links={{ checkout: PAGE.links.checkout }}
			/>
		</StoryBookPage>
	),
} satisfies Stories;
