/**
 * The reading room: shelves of spines standing on a ledge, each book's catalogue card with
 * why it is kept, and the reviews. Shelves group books by where they live in the house rather
 * than by genre or date.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { HeadingScope, Rating } from "@sdxc/ui";
import { CatalogueCard } from "@sdxc/ui/personal";
import { Bookshelf } from "@sdxc/ui/reading";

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
								<Bookshelf
									aria-label={shelf.title}
									data-slot={index === 1 ? "hesper-vane-shelf" : undefined}
								>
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
						<HeadingScope level={2}>
							<BookCard book={book} shelf={shelf?.title ?? "Unshelved"} />
						</HeadingScope>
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

namespace BookCard {
	export interface Props {
		book: Book;
		shelf: string;
	}
}

/**
 * A book's catalogue card, typed: surname first, the title, the facts, the shelf it is on,
 * and the note in the author's hand.
 */
function BookCard(handle: Handle<BookCard.Props>) {
	return () => {
		let { book, shelf } = handle.props;
		let names = book.author.split(" ");
		let surname = names.at(-1) ?? book.author;
		let given = names.slice(0, -1).join(" ");
		let call = `${surname.slice(0, 3).toUpperCase()} ${book.year % 100}·${book.pages}`;
		return (
			<CatalogueCard data-slot="hesper-vane-card" mix={[raw({ marginInline: "auto" })]}>
				<CatalogueCard.Call>
					<span>{call}</span>
					<span>{shelf}</span>
				</CatalogueCard.Call>
				<CatalogueCard.Heading>
					{surname.toUpperCase()}, {given}.
				</CatalogueCard.Heading>
				<CatalogueCard.Body>
					{book.title}. {book.year}. {book.pages} pp.
				</CatalogueCard.Body>
				{book.note === undefined ? null : <CatalogueCard.Note>{book.note}</CatalogueCard.Note>}
			</CatalogueCard>
		);
	};
}
