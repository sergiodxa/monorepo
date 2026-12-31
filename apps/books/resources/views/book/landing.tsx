/**
 * A book's landing, set as a printed page: the flat cover beside the promise, the free chapter,
 * the full contents, the flow the book teaches, its code, the author, both packages at live
 * prices, the questions, a last page. Each band is its own component; this one orders them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Book } from "~/config/books";
import type { Product } from "~/config/products";
import type { BookCopy } from "~/resources/content/books";
import type { PriceView } from "~/resources/views/book/landing/pricing";

import Author from "~/resources/views/book/landing/author";
import Closing from "~/resources/views/book/landing/closing";
import Contents from "~/resources/views/book/landing/contents";
import Flow from "~/resources/views/book/landing/flow";
import Hero from "~/resources/views/book/landing/hero";
import Inside from "~/resources/views/book/landing/inside";
import Pricing from "~/resources/views/book/landing/pricing";
import Questions from "~/resources/views/book/landing/questions";
import Sample from "~/resources/views/book/landing/sample";

export namespace BookLanding {
	/** The URLs the page links to, so the view never builds a path itself. */
	export interface Links {
		/** Where the sample form posts, when the book has a free chapter. */
		sample?: string;
		/** The upgrade page, when the book has an upgrade path. */
		upgrade?: string;
		/** The checkout URL for each package the book sells. */
		checkout: Partial<Record<Product, string>>;
	}

	export interface Props {
		book: Book;
		copy: BookCopy;
		/** Each package's formatted price. */
		prices: Partial<Record<Product, PriceView>>;
		/** The lowest price a reader can pay today, quoted on the hero's buy button. */
		from: string;
		links: Links;
	}
}

/**
 * Renders the landing's `<main>`. The hero carries the only `h1`; every band titles at
 * `h2` and its cards at `h3`, so the outline follows the bands in order.
 *
 * @param handle Runtime handle carrying the book, its copy, prices and links.
 * @returns The render function producing the page's main content.
 */
export default function BookLanding(handle: Handle<BookLanding.Props>) {
	return () => {
		let { book, copy, from, links, prices } = handle.props;
		let sample = Boolean(links.sample);

		return (
			<main>
				<Hero
					copy={copy.hero}
					Cover={copy.Cover}
					quote={copy.quote}
					pages={book.pages}
					from={from}
					sample={sample}
				/>
				{links.sample && <Sample copy={copy.sample} action={links.sample} />}
				<Contents copy={copy.contents} />
				<Flow copy={copy.flow} />
				<Inside copy={copy.inside} pages={book.pages} />
				<Author author={copy.author} />
				<Pricing
					copy={copy.pricing}
					products={book.packages}
					packages={copy.packages}
					prices={prices}
					checkout={links.checkout}
					upgrade={links.upgrade ? { ...copy.upgrade, href: links.upgrade } : undefined}
				/>
				<Questions questions={copy.faq} />
				<Closing copy={copy.closing} from={from} sample={sample} />
			</main>
		);
	};
}
