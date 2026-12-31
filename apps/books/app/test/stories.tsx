/**
 * What the stories share: the book on sale with its copy and links, the refusals a form shows, and
 * the document, header and footer a controller puts around a page. The stories server adds the
 * stylesheets to the page itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { FEATURED_BOOK } from "~/config/books";
import { SITE_URL } from "~/config/constants";
import { BOOK_COPY } from "~/resources/content/books";
import DocumentLayout from "~/resources/layouts/document";
import BookFooter from "~/resources/views/site/footer";
import BookHeader from "~/resources/views/site/header";
import routes from "~/routes/web";

/** The book every story shows, as the catalogue lists it. */
export const STORY_BOOK = FEATURED_BOOK;

/** What the book's pages say. */
export const STORY_COPY = BOOK_COPY[STORY_BOOK.slug];

/** The year every footer names, so a picture of it reads the same next January. */
export const STORY_YEAR = 2026;

/** The book's pages, as its controllers link them. */
export const STORY_LINKS = {
	landing: routes.book.href({ book: STORY_BOOK.slug }),
	sample: routes.sample.index.href({ book: STORY_BOOK.slug }),
	upgrade: routes.upgrade.index.href({ book: STORY_BOOK.slug }),
	home: routes.home.href(),
	subscribe: routes.api.subscribe.href(),
};

/** An address on a mistyped provider, and the prompt that answers it. */
export const STORY_TYPO = {
	confirmEmail: "ada@gmial.com",
	error: "Did you mean ada@gmail.com?\nFix the address, or submit it again to keep it as it is.",
};

/** The longest refusal a form shows, in the two lines its controller writes. */
export const STORY_BLOCKED =
	"My upstream provider is blocking you for some reason.\nPlease try with another email address and sorry for the inconvenience.";

/** The assets of a page with nothing of its own to load. */
const STORY_ASSETS: DocumentAssets = {
	stylesheets: [],
	script: { href: "data:text/javascript,", preloads: [], importMap: { imports: {} } },
};

/** The document a controller puts around a page, so a story of one fills its window. */
export function StoryDocument(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<DocumentLayout assets={STORY_ASSETS} title={STORY_BOOK.title} canonical={SITE_URL}>
			{handle.props.children}
		</DocumentLayout>
	);
}

/** The document around one band of a page, which spans the window as it does on its page. */
export function StoryBand(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<StoryDocument>
			<main>{handle.props.children}</main>
		</StoryDocument>
	);
}

/** The document with the header and footer every page of the book has. */
export function StoryBookPage(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<StoryDocument>
			<BookHeader landing={STORY_LINKS.landing} title={STORY_COPY.shortTitle} sample />
			{handle.props.children}
			<BookFooter
				landing={STORY_LINKS.landing}
				title={STORY_COPY.shortTitle}
				tagline={STORY_BOOK.description}
				sample={STORY_LINKS.sample}
				upgrade={STORY_LINKS.upgrade}
				year={STORY_YEAR}
			/>
		</StoryDocument>
	);
}
