/**
 * The upgrade page: the form a reader looks their purchase up with, and a malformed address refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { INVALID_EMAIL_MESSAGE } from "~/app/http/validators/subscribe";
import { STORY_COPY, STORY_LINKS, StoryBookPage } from "~/app/test/stories";
import { Product } from "~/config/products";
import UpgradeView from "~/resources/views/book/upgrade";

/** The package named `product` as the pricing band sells it. */
function packageOf(product: Product) {
	let pkg = STORY_COPY.packages[product];
	if (!pkg) throw new Error(`The book has no ${product} package`);
	return pkg;
}

/** The page as it opens. */
const PAGE = {
	from: packageOf(Product.Essentials),
	to: packageOf(Product.Complete),
	action: STORY_LINKS.upgrade,
};

export default {
	usual: () => (
		<StoryBookPage>
			<UpgradeView {...PAGE} />
		</StoryBookPage>
	),
	invalidEmail: () => (
		<StoryBookPage>
			<UpgradeView {...PAGE} error={INVALID_EMAIL_MESSAGE} />
		</StoryBookPage>
	),
} satisfies Stories;
