/**
 * The reading room: shelves of spines standing on a ledge, each book's catalogue card with
 * why it is kept, and the reviews. Shelves group books by where they live in the house rather
 * than by genre or date.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { Rating } from "@sdxc/ui";

import type { Book } from "~/resources/views/demo-personal/hesper-vane/data";
import type { View } from "~/resources/views/demo-personal/hesper-vane/view";

import { readingMinutes } from "~/resources/views/demo-personal/hesper-vane/content";
import { Spine } from "~/resources/views/demo-personal/hesper-vane/covers";
import {
	BOOKS,
	findBook,
	formatDate,
	SHELVES,
} from "~/resources/views/demo-personal/hesper-vane/data";
import {
	Frame,
	inkLink,
	PageTitle,
	pageColumn,
	quietLink,
	SectionHeading,
	siteHref,
	smallCaps,
} from "~/resources/views/demo-personal/hesper-vane/frame";
import { Trail } from "~/resources/views/demo-personal/hesper-vane/pages/library";
import { Prose } from "~/resources/views/demo-personal/hesper-vane/prose";

/** The height a row of spines stands in, ledge included; every spine is shorter. */
const ROW = 228;

/** The ledge's thickness under each row. */
const LEDGE = 9;

namespace Bookshelf {
	export interface Props {
		/** The shelf's accessible name. */
		label: string;
		children: RemixNode;
		slot?: string;
	}

	export interface BookProps {
		children: RemixNode;
	}
}

/**
 * A shelf of standing books on a wooden ledge. Rows wrap on narrow screens and each row gets
 * its own ledge, because the ledge is painted on a repeating background the rows align to.
 */
export function Bookshelf(handle: Handle<Bookshelf.Props>) {
	return () => {
		let { children, label, slot } = handle.props;
		return (
			<ul
				aria-label={label}
				data-slot={slot}
				mix={[
					raw({
						listStyle: "none",
						margin: "0",
						padding: "0 0.75rem",
						display: "flex",
						flexWrap: "wrap",
						alignItems: "flex-end",
						columnGap: "3px",
						rowGap: "0",
						backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${ROW - LEDGE}px, color-mix(in oklch, var(--hv-ink) 72%, oklch(0.5 0.08 55)) ${ROW - LEDGE}px ${ROW - 2}px, color-mix(in oklch, var(--hv-ink) 30%, transparent) ${ROW - 2}px ${ROW}px)`,
					}),
				]}
			>
				{children}
			</ul>
		);
	};
}

/** One standing place on the shelf, as tall as a row so the next row lands on its ledge. */
Bookshelf.Book = function BookshelfBook(handle: Handle<Bookshelf.BookProps>) {
	return () => (
		<li
			mix={[
				raw({
					blockSize: `${ROW}px`,
					display: "flex",
					alignItems: "flex-end",
					paddingBlockEnd: `${LEDGE}px`,
					boxSizing: "border-box",
				}),
			]}
		>
			{handle.props.children}
		</li>
	);
};

namespace ReadingRoomPage {
	export interface Props {
		view: View;
	}
}

/** The reading room: every shelf standing, then the reviews as a list of catalogue entries. */
export function ReadingRoomPage(handle: Handle<ReadingRoomPage.Props>) {
	return () => {
		let { view } = handle.props;
		let reviewed = BOOKS.filter((book) => book.review !== undefined)
			.slice()
			.sort((a, b) => (b.review?.published ?? "").localeCompare(a.review?.published ?? ""));
		return (
			<Frame prefs={view.prefs} current="reading">
				<div mix={[pageColumn("60rem")]}>
					<PageTitle
						eyebrow="The reading room"
						title="What I read, and where it lives"
						dek="Shelves are by room, not by subject: the bedside pile, the year’s finished books, and the ones that never leave the desk. Every book here is as invented as I am."
					/>
					<div mix={[vstack({ gap: 14, align: "stretch" })]}>
						{SHELVES.map((shelf, index) => (
							<section aria-labelledby={`hv-shelf-${shelf.slug}`}>
								<SectionHeading id={`hv-shelf-${shelf.slug}`}>{shelf.title}</SectionHeading>
								<p
									mix={[
										raw({
											margin: "-0.75rem 0 1.5rem",
											fontStyle: "italic",
											color: "var(--hv-soft)",
										}),
									]}
								>
									{shelf.description}
								</p>
								<Bookshelf label={shelf.title} slot={index === 1 ? "hesper-vane-shelf" : undefined}>
									{shelf.books.map((slug) => {
										let book = findBook(slug);
										return book === null ? null : (
											<Bookshelf.Book>
												<Spine book={book} href={siteHref(`reading/${book.slug}`)} />
											</Bookshelf.Book>
										);
									})}
								</Bookshelf>
							</section>
						))}
						<section aria-labelledby="hv-reviews">
							<SectionHeading id="hv-reviews">Reviews</SectionHeading>
							<ol
								mix={[
									raw({
										listStyle: "none",
										margin: "0",
										padding: "0",
										display: "grid",
										gap: "2.25rem",
									}),
								]}
							>
								{reviewed.map((book) => (
									<li
										mix={[
											raw({ display: "grid", gap: "0.375rem" }),
											media(
												"(min-width: 40rem)",
												raw({ gridTemplateColumns: "7rem minmax(0, 1fr)", columnGap: "2rem" }),
											),
										]}
									>
										<p
											mix={[
												smallCaps(),
												raw({ margin: "0", color: "var(--hv-soft)", paddingBlockStart: "0.25rem" }),
											]}
										>
											{formatDate(book.review?.published ?? "", "short")}
										</p>
										<div mix={[vstack({ gap: 1, align: "start" })]}>
											<h3
												mix={[
													raw({
														margin: "0",
														fontWeight: "400",
														fontSize: "1.5rem",
														lineHeight: "1.2",
													}),
												]}
											>
												<a
													href={siteHref(`reading/${book.slug}`)}
													mix={[quietLink(), raw({ fontStyle: "italic" })]}
												>
													{book.title}
												</a>{" "}
												<span mix={[raw({ fontSize: "1.0625rem", color: "var(--hv-soft)" })]}>
													by {book.author}
												</span>
											</h3>
											<Stars value={book.review?.rating ?? 0} />
											<p
												mix={[
													raw({ margin: "0", color: "var(--hv-soft)", maxInlineSize: "36rem" }),
												]}
											>
												{book.review?.dek}
											</p>
										</div>
									</li>
								))}
							</ol>
						</section>
					</div>
				</div>
			</Frame>
		);
	};
}

namespace Stars {
	export interface Props {
		value: number;
	}
}

/** A review's score as the kit's star rating, inked in cinnabar. */
function Stars(handle: Handle<Stars.Props>) {
	return () => (
		<Rating
			value={handle.props.value}
			size="sm"
			label="Rated {value} of {max}"
			mix={[raw({ "--ui-rating-color": "var(--hv-accent)" })]}
		/>
	);
}

namespace BookPage {
	export interface Props {
		view: View;
		book: Book;
	}
}

/** A book's catalogue card, then its review when it has one. */
export function BookPage(handle: Handle<BookPage.Props>) {
	return () => {
		let { book, view } = handle.props;
		let shelf = SHELVES.find((entry) => entry.books.includes(book.slug));
		return (
			<Frame prefs={view.prefs} current="reading">
				<article mix={[pageColumn("48rem")]}>
					<Trail
						items={[{ label: "Reading room", href: siteHref("reading") }, { label: book.title }]}
					/>
					<div mix={[raw({ paddingBlock: "2.5rem" })]}>
						<CatalogueCard book={book} shelf={shelf?.title ?? "Unshelved"} />
					</div>
					{book.review === undefined ? (
						<p mix={[raw({ textAlign: "center", fontStyle: "italic", color: "var(--hv-soft)" })]}>
							No review yet; the card is all there is.{" "}
							<a href={siteHref("reading")} mix={[inkLink()]}>
								Back to the shelves
							</a>
							.
						</p>
					) : (
						<section aria-labelledby="hv-review" data-slot="hesper-vane-review">
							<header
								mix={[
									vstack({ gap: 2, align: "center" }),
									raw({ textAlign: "center", marginBlockEnd: "2.25rem" }),
								]}
							>
								<p mix={[smallCaps(), raw({ margin: "0", color: "var(--hv-accent)" })]}>
									Reviewed {formatDate(book.review.published)} · {readingMinutes(book.review.body)}{" "}
									min
								</p>
								<h1
									id="hv-review"
									mix={[
										raw({
											margin: "0",
											fontWeight: "400",
											fontSize: "clamp(1.75rem, 5vw, 2.5rem)",
											lineHeight: "1.15",
											textWrap: "balance",
										}),
									]}
								>
									<span mix={[raw({ fontStyle: "italic" })]}>{book.title}</span>, by {book.author}
								</h1>
								<p
									mix={[
										raw({
											margin: "0",
											fontStyle: "italic",
											color: "var(--hv-soft)",
											maxInlineSize: "34rem",
										}),
									]}
								>
									{book.review.dek}
								</p>
								<Stars value={book.review.rating} />
							</header>
							<Prose body={book.review.body} prefs={view.prefs} setting="article" />
						</section>
					)}
				</article>
			</Frame>
		);
	};
}

namespace CatalogueCard {
	export interface Props {
		book: Book;
		shelf: string;
	}
}

/**
 * A library catalogue card, typed: surname first, the title, the facts, the shelf it is on,
 * and the note in the author's hand. Ruled like the real thing, with a red margin line.
 */
export function CatalogueCard(handle: Handle<CatalogueCard.Props>) {
	return () => {
		let { book, shelf } = handle.props;
		let names = book.author.split(" ");
		let surname = names.at(-1) ?? book.author;
		let given = names.slice(0, -1).join(" ");
		let call = `${surname.slice(0, 3).toUpperCase()} ${book.year % 100}·${book.pages}`;
		return (
			<div
				data-slot="hesper-vane-card"
				mix={[
					raw({
						position: "relative",
						maxInlineSize: "34rem",
						marginInline: "auto",
						padding: "1.25rem 1.5rem 1.5rem 3.5rem",
						backgroundColor: "color-mix(in oklch, var(--hv-paper) 90%, oklch(0.85 0.06 85))",
						backgroundImage:
							"linear-gradient(to right, transparent 2.75rem, color-mix(in oklch, var(--hv-accent) 55%, transparent) 2.75rem 2.82rem, transparent 2.82rem), repeating-linear-gradient(to bottom, transparent 0 1.6rem, color-mix(in oklch, var(--hv-rule) 80%, transparent) 1.6rem calc(1.6rem + 1px))",
						backgroundPosition: "0 0, 0 1.25rem",
						boxShadow:
							"0 1px 2px oklch(0.2 0.02 60 / 0.15), 0 8px 20px -14px oklch(0.2 0.02 60 / 0.5)",
						borderRadius: "3px",
						fontFamily: "ui-monospace, 'SF Mono', Menlo, 'Courier New', monospace",
						fontSize: "0.875rem",
						lineHeight: "1.6rem",
					}),
				]}
			>
				<span
					aria-hidden="true"
					mix={[
						raw({
							position: "absolute",
							insetBlockEnd: "0.75rem",
							insetInlineStart: "50%",
							inlineSize: "1rem",
							blockSize: "1rem",
							marginInlineStart: "-0.5rem",
							borderRadius: "50%",
							backgroundColor: "var(--hv-paper)",
							boxShadow: "inset 0 1px 2px oklch(0 0 0 / 0.25)",
						}),
					]}
				/>
				<p
					mix={[
						raw({ margin: "0", display: "flex", justifyContent: "space-between", gap: "1rem" }),
					]}
				>
					<span>{call}</span>
					<span>{shelf}</span>
				</p>
				<p mix={[raw({ margin: "0" })]}>
					{surname.toUpperCase()}, {given}.
				</p>
				<p mix={[raw({ margin: "0", paddingInlineStart: "2ch" })]}>
					{book.title}. {book.year}. {book.pages} pp.
				</p>
				{book.note === undefined ? null : (
					<p
						mix={[
							raw({
								margin: "1.6rem 0 0",
								fontFamily: "var(--hv-sans), sans-serif",
								fontStyle: "italic",
								fontSize: "1.0625rem",
								color: "var(--hv-accent)",
								lineHeight: "1.6rem",
							}),
						]}
					>
						{book.note}
					</p>
				)}
			</div>
		);
	};
}
