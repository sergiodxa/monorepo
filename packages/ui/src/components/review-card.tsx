/**
 * One customer review, built from parts: the stars and a title, the words, any photos, then
 * a footer of who wrote it and when, a verified mark, what they bought, and room for a "Was
 * this helpful?" form. Reviews stack in a list separated by hairlines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { CircleCheckIcon } from "@sdxc/icons";
import { mergeMix, raw } from "@sdxc/u/general";

import { Rating } from "./rating.js";

/** Prop types for {@link ReviewCard} and its parts. */
export namespace ReviewCard {
	/** Every native `<article>` attribute. */
	export interface Props extends TagProps<"article"> {}

	/** Every native `<div>` attribute. */
	export interface DivProps extends TagProps<"div"> {}

	/** Every {@link Rating} prop but its size. */
	export interface RatingProps extends Omit<Rating.Props, "size"> {}

	/** Every native `<p>` attribute. */
	export interface TitleProps extends TagProps<"p"> {}

	/** Every native `<footer>` attribute. */
	export interface FooterProps extends TagProps<"footer"> {}

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}
}

/**
 * Renders the review as an `<article>` stacking whichever parts it holds, closed by a hairline.
 *
 * @param handle Runtime handle carrying the host `<article>`'s props.
 * @returns The render function producing the card.
 * @example
 * <ReviewCard>
 * 	<ReviewCard.Header>
 * 		<ReviewCard.Rating value={5} />
 * 		<ReviewCard.Title>Better in person</ReviewCard.Title>
 * 	</ReviewCard.Header>
 * 	<ReviewCard.Body><p>The paper is heavy and the colours are rich.</p></ReviewCard.Body>
 * 	<ReviewCard.Footer>
 * 		<ReviewCard.Author>Maya R.</ReviewCard.Author>
 * 		<ReviewCard.Date>2 weeks ago</ReviewCard.Date>
 * 		<ReviewCard.Verified>Verified buyer</ReviewCard.Verified>
 * 	</ReviewCard.Footer>
 * </ReviewCard>
 */
export function ReviewCard(handle: Handle<ReviewCard.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<article
				{...rest}
				data-slot="review-card"
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gap: "0.625rem",
							paddingBlock: "1.25rem",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
							color: "var(--ui-neutral-fg)",
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The stars and the title, set close together above the words.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the header.
 */
ReviewCard.Header = function ReviewCardHeader(handle: Handle<ReviewCard.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="review-card-header"
				{...rest}
				mix={mergeMix([raw({ display: "grid", gap: "0.375rem" })], mix)}
			/>
		);
	};
};

/**
 * The stars the reviewer gave, drawn small.
 *
 * @param handle Runtime handle carrying the rating's props.
 * @returns The render function producing the stars.
 * @example <ReviewCard.Rating value={4} />
 */
ReviewCard.Rating = function ReviewCardRating(handle: Handle<ReviewCard.RatingProps>) {
	return () => <Rating {...handle.props} size="sm" />;
};

/**
 * The review's own headline.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the title.
 */
ReviewCard.Title = function ReviewCardTitle(handle: Handle<ReviewCard.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="review-card-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontSize: "1rem",
							fontWeight: "650",
							lineHeight: "1.35",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The words, in reading size; paragraphs inside are spaced apart.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the body.
 */
ReviewCard.Body = function ReviewCardBody(handle: Handle<ReviewCard.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="review-card-body"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontSize: "0.9375rem",
							lineHeight: "1.6",
							"& > p": { margin: "0" },
							"& > p + p": { marginBlockStart: "0.75em" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Photos the reviewer added, laid out by the caller.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the media box.
 */
ReviewCard.Media = function ReviewCardMedia(handle: Handle<ReviewCard.DivProps>) {
	return () => <div data-slot="review-card-media" {...handle.props} />;
};

/**
 * The small muted row closing the card, wrapping its parts; a {@link ReviewCard.Helpful} is
 * pushed to its end.
 *
 * @param handle Runtime handle carrying the host `<footer>`'s props.
 * @returns The render function producing the footer.
 */
ReviewCard.Footer = function ReviewCardFooter(handle: Handle<ReviewCard.FooterProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<footer
				data-slot="review-card-footer"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							columnGap: "0.75rem",
							rowGap: "0.375rem",
							fontSize: "0.8125rem",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Who wrote it, set in the emphasis colour.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the name.
 */
ReviewCard.Author = function ReviewCardAuthor(handle: Handle<ReviewCard.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="review-card-author"
				{...rest}
				mix={mergeMix([raw({ fontWeight: "600", color: "var(--ui-neutral-fg-emphasis)" })], mix)}
			/>
		);
	};
};

/**
 * When it was written, such as a `<time>` or a relative date.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the date.
 */
ReviewCard.Date = function ReviewCardDate(handle: Handle<ReviewCard.SpanProps>) {
	return () => <span data-slot="review-card-date" {...handle.props} />;
};

/**
 * The mark of a confirmed purchase, such as "Verified buyer", after a check in the success colour.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the mark.
 */
ReviewCard.Verified = function ReviewCardVerified(handle: Handle<ReviewCard.SpanProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="review-card-verified"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "inline-flex",
							alignItems: "center",
							gap: "0.25rem",
							color: "var(--ui-success-fg)",
							"& > svg": { inlineSize: "0.875rem", blockSize: "0.875rem" },
						}),
					],
					mix,
				)}
			>
				<CircleCheckIcon aria-hidden="true" />
				{children}
			</span>
		);
	};
};

/**
 * What the reviewer bought, such as "Size: 50×70 · Oak frame".
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the line.
 */
ReviewCard.Meta = function ReviewCardMeta(handle: Handle<ReviewCard.SpanProps>) {
	return () => <span data-slot="review-card-meta" {...handle.props} />;
};

/**
 * Room at the footer's end, such as a POST form voting the review helpful.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the box.
 */
ReviewCard.Helpful = function ReviewCardHelpful(handle: Handle<ReviewCard.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="review-card-helpful"
				{...rest}
				mix={mergeMix([raw({ marginInlineStart: "auto" })], mix)}
			/>
		);
	};
};
