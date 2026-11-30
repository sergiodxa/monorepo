/**
 * Live preview for `Bookshelf`: a nightstand shelf of nine books in different cloths, heights
 * and thicknesses; on a narrow frame the books wrap and each row stands on its own ledge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Bookshelf } from "@sdxc/ui/reading/bookshelf";

/** Books on the shelf: title, author's surname, cloth, height and page count. */
const BOOKS = [
	{
		title: "The Rings of Saturn",
		author: "Sebald",
		cloth: "oklch(0.36 0.05 250)",
		height: 12.5,
		pages: 296,
	},
	{ title: "Gilead", author: "Robinson", cloth: "oklch(0.82 0.06 85)", height: 11.5, pages: 247 },
	{
		title: "The Summer Book",
		author: "Jansson",
		cloth: "oklch(0.62 0.12 45)",
		height: 10.75,
		pages: 172,
	},
	{
		title: "Train Dreams",
		author: "Johnson",
		cloth: "oklch(0.3 0.03 150)",
		height: 10,
		pages: 116,
	},
	{
		title: "Pilgrim at Tinker Creek",
		author: "Dillard",
		cloth: "oklch(0.7 0.09 140)",
		height: 12,
		pages: 288,
	},
	{ title: "The Peregrine", author: "Baker", cloth: "oklch(0.48 0.1 30)", height: 11, pages: 208 },
	{
		title: "Housekeeping",
		author: "Robinson",
		cloth: "oklch(0.9 0.03 95)",
		height: 11.75,
		pages: 219,
	},
	{
		title: "Austerlitz",
		author: "Sebald",
		cloth: "oklch(0.25 0.02 60)",
		height: 12.75,
		pages: 415,
	},
	{
		title: "A Month in the Country",
		author: "Carr",
		cloth: "oklch(0.55 0.08 200)",
		height: 10.5,
		pages: 135,
	},
];

/** The source the page shows, matching the markup below. */
const CODE = `import { Bookshelf } from "@sdxc/ui/reading";

<Bookshelf aria-label="On the nightstand">
	{books.map((book) => (
		<Bookshelf.Book>
			<Bookshelf.Spine
				href={book.href}
				cloth={book.cloth}
				height={\`\${book.height}rem\`}
				thickness={\`\${1.75 + book.pages / 300}rem\`}
			>
				<span>{book.title}</span>
				<span>{book.author}</span>
			</Bookshelf.Spine>
		</Bookshelf.Book>
	))}
</Bookshelf>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					inlineSize: "100%",
					maxInlineSize: "40rem",
					paddingBlock: "1.5rem",
					paddingInline: "1rem",
				}),
			]}
		>
			<Bookshelf aria-label="On the nightstand">
				{BOOKS.map((book) => (
					<Bookshelf.Book>
						<Bookshelf.Spine
							href="#"
							cloth={book.cloth}
							height={`${book.height}rem`}
							thickness={`${1.75 + book.pages / 300}rem`}
						>
							<span>{book.title}</span>
							<span>{book.author}</span>
						</Bookshelf.Spine>
					</Bookshelf.Book>
				))}
			</Bookshelf>
		</div>
	),
};
