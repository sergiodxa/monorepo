/**
 * A post's comments as an ordered list of pieces a caller arranges: each comment's header of
 * avatar, author and permalinked date, its body, a footer for actions, and its replies nested
 * one level in. The post author's own comments can be marked so a reader finds their answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { flex, items } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { leading, text, textDecoration, weight } from "@sdxc/u/typography";

/** Prop types for {@link CommentThread} and its parts. */
export namespace CommentThread {
	/** What a list of comments shares with the comments and replies inside it. */
	export interface Context {
		/** How many reply lists enclose this one: 0 for the thread, 1 for its first replies. */
		depth: number;
	}

	/**
	 * The custom properties the thread's parts read, set on the thread through `mix` or
	 * `style`; each falls back to the default look.
	 */
	export interface CustomProperties {
		/** The space between two comments in one list. */
		"--ui-comment-thread-gap"?: string;
		/** The space between a comment's parts. */
		"--ui-comment-thread-comment-gap"?: string;
		/** The colour of the rule down the start of every reply list. */
		"--ui-comment-thread-rule-color"?: string;
		/**
		 * The space a reply list adds above itself, on top of the comment's own gap, so its first
		 * reply sits as far from the comment's footer as two comments sit apart.
		 */
		"--ui-comment-thread-replies-gap"?: string;
		/** How far a reply list is indented past its rule. */
		"--ui-comment-thread-indent"?: string;
		/** The surface of a comment by the post's author. */
		"--ui-comment-thread-author-bg"?: string;
		/** The corner radius of a comment by the post's author. */
		"--ui-comment-thread-author-radius"?: string;
		/** The padding of a comment by the post's author. */
		"--ui-comment-thread-author-padding"?: string;
		/** The body's typeface, such as the post's reading face. */
		"--ui-comment-thread-body-font-family"?: string;
	}

	/** Every native `<ol>` attribute. */
	export interface Props extends TagProps<"ol"> {}

	/** Every native `<li>` attribute, plus whether the post's author wrote it. */
	export interface CommentProps extends TagProps<"li"> {
		/** Marks a comment by the post's own author with a tinted surface and a leading rule. */
		byAuthor?: boolean;
	}

	/** Every native `<header>` attribute. */
	export interface HeaderProps extends TagProps<"header"> {}

	/**
	 * Every native `<a>` attribute; `href` is the commenter's site, and without one the name
	 * renders as a `<span>`.
	 */
	export type AuthorProps = TagProps<"a"> & { href?: string };

	/** Every native `<a>` attribute, with the comment's own address. */
	export type PermalinkProps = TagProps<"a"> & { href: string };

	/** Every native `<time>` attribute; `dateTime` is the machine-readable moment. */
	export interface DateProps extends TagProps<"time"> {}

	/** Every native `<div>` attribute. */
	export interface BodyProps extends TagProps<"div"> {}

	/** Every native `<footer>` attribute. */
	export interface FooterProps extends TagProps<"footer"> {}

	/** Every native `<ol>` attribute. */
	export interface RepliesProps extends TagProps<"ol"> {}
}

/**
 * The depth of the nearest list around a part: a reply list sits inside the thread, so the
 * nearest {@link CommentThread.Replies} is always closer than the thread itself, and a part
 * with neither around it reads as top-level.
 */
function listDepth<Props, Context>(handle: Handle<Props, Context>): number {
	let replies = handle.context.get(CommentThread.Replies) as CommentThread.Context | undefined;
	if (replies !== undefined) return replies.depth;
	let thread = handle.context.get(CommentThread) as CommentThread.Context | undefined;
	return thread?.depth ?? 0;
}

/**
 * The comment list's stacking: no markers, no indent, a gap only between comments that exist.
 */
function stackedList() {
	return [
		m(0),
		p(0),
		listStyle(),
		raw({
			display: "flex",
			flexDirection: "column",
			gap: "var(--ui-comment-thread-gap, 2.25rem)",
			minInlineSize: 0,
		}),
	];
}

/**
 * Renders the thread: an `<ol>` of {@link CommentThread.Comment}s, stacked with a gap and no
 * markers, so the caller numbers comments in their own ids and links. Restyle every part
 * through {@link CommentThread.CustomProperties} on the thread.
 *
 * @param handle Runtime handle carrying the `<ol>`'s props and providing the context.
 * @returns The render function producing the thread.
 * @example
 * <CommentThread aria-labelledby="comments-heading">
 * 	<CommentThread.Comment id="comment-1">
 * 		<CommentThread.Header>
 * 			<CommentThread.Author href="https://ada.dev">Ada</CommentThread.Author>
 * 			<CommentThread.Permalink href="#comment-1">
 * 				<CommentThread.Date dateTime="2026-11-04T10:05">November 4, 2026</CommentThread.Date>
 * 			</CommentThread.Permalink>
 * 		</CommentThread.Header>
 * 		<CommentThread.Body><p>Lovely post.</p></CommentThread.Body>
 * 	</CommentThread.Comment>
 * </CommentThread>
 */
export function CommentThread(handle: Handle<CommentThread.Props, CommentThread.Context>) {
	return () => {
		let { mix, ...rest } = handle.props;
		handle.context.set({ depth: 0 });
		return <ol data-slot="comment-thread" {...rest} mix={mergeMix(stackedList(), mix)} />;
	};
}

/**
 * One comment, its parts stacked in the order written; `byAuthor` sets it on a brand-tinted
 * surface behind a leading rule. Its `data-depth` says how many reply lists enclose it.
 *
 * @param handle Runtime handle carrying the `<li>`'s props.
 * @returns The render function producing the comment.
 * @example <CommentThread.Comment id="comment-3" byAuthor>…</CommentThread.Comment>
 */
CommentThread.Comment = function CommentThreadComment(handle: Handle<CommentThread.CommentProps>) {
	return () => {
		let { byAuthor = false, mix, ...rest } = handle.props;
		return (
			<li
				data-slot="comment-thread-comment"
				{...rest}
				data-comment-thread-part="comment"
				data-depth={listDepth(handle)}
				data-by-author={byAuthor ? "" : undefined}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexDirection: "column",
							gap: "var(--ui-comment-thread-comment-gap, 0.75rem)",
							minInlineSize: 0,
						}),
						byAuthor
							? raw({
									backgroundColor: "var(--ui-comment-thread-author-bg, var(--ui-brand-bg-tint))",
									borderRadius:
										"var(--ui-comment-thread-author-radius, var(--ui-radius-lg, 0.5rem))",
									padding: "var(--ui-comment-thread-author-padding, 1rem 1.25rem)",
								})
							: null,
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The comment's header line: whatever it holds (an avatar, the author, the permalinked date)
 * on one wrapping line in small muted type, centred on each other.
 *
 * @param handle Runtime handle carrying the `<header>`'s props.
 * @returns The render function producing the header.
 */
CommentThread.Header = function CommentThreadHeader(handle: Handle<CommentThread.HeaderProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<header
				data-slot="comment-thread-header"
				{...rest}
				data-comment-thread-part="header"
				mix={mergeMix(
					[
						flex(),
						items("center"),
						raw({ flexWrap: "wrap", columnGap: "0.5rem", rowGap: "0.25rem" }),
						text("sm"),
						leading("snug"),
						fg("neutral.muted"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The commenter's name in emphasis weight, a link to their site when given an `href`.
 *
 * @param handle Runtime handle carrying the name's props.
 * @returns The render function producing the name.
 * @example <CommentThread.Author href="https://ada.dev">Ada</CommentThread.Author>
 * @example <CommentThread.Author>Anonymous</CommentThread.Author>
 */
CommentThread.Author = function CommentThreadAuthor(handle: Handle<CommentThread.AuthorProps>) {
	return () => {
		let { href, mix, ...rest } = handle.props;
		let look = [weight("semibold"), fg("neutral.emphasis")];
		if (href === undefined) {
			return (
				<span
					data-slot="comment-thread-author"
					{...(rest as TagProps<"span">)}
					data-comment-thread-part="author"
					mix={mergeMix(look, mix as TagProps<"span">["mix"])}
				/>
			);
		}
		return (
			<a
				data-slot="comment-thread-author"
				{...(rest as Extract<TagProps<"a">, { href: string }>)}
				href={href}
				data-comment-thread-part="author"
				mix={mergeMix(
					[
						...look,
						textDecoration("none"),
						rounded("sm"),
						hover(textDecoration("underline")),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The link to the comment itself, usually wrapping its {@link CommentThread.Date}; muted,
 * underlined under the pointer.
 *
 * @param handle Runtime handle carrying the `<a>`'s props.
 * @returns The render function producing the permalink.
 * @example <CommentThread.Permalink href="#comment-3">…</CommentThread.Permalink>
 */
CommentThread.Permalink = function CommentThreadPermalink(
	handle: Handle<CommentThread.PermalinkProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="comment-thread-permalink"
				{...rest}
				data-comment-thread-part="permalink"
				mix={mergeMix(
					[
						fg("neutral.muted"),
						textDecoration("none"),
						rounded("sm"),
						hover(textDecoration("underline")),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * When the comment was posted, as a `<time>`; the children are the words a reader sees and
 * `dateTime` the moment a machine reads.
 *
 * @param handle Runtime handle carrying the `<time>`'s props.
 * @returns The render function producing the date.
 * @example <CommentThread.Date dateTime="2026-11-04T10:05">November 4, 2026</CommentThread.Date>
 */
CommentThread.Date = function CommentThreadDate(handle: Handle<CommentThread.DateProps>) {
	return () => <time data-slot="comment-thread-date" {...handle.props} />;
};

/**
 * What the comment says: its paragraphs spaced apart in the thread's reading face, with no
 * margin outside the first and last.
 *
 * @param handle Runtime handle carrying the `<div>`'s props.
 * @returns The render function producing the body.
 * @example <CommentThread.Body><p>Lovely post.</p></CommentThread.Body>
 */
CommentThread.Body = function CommentThreadBody(handle: Handle<CommentThread.BodyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="comment-thread-body"
				{...rest}
				data-comment-thread-part="body"
				mix={mergeMix(
					[
						leading("relaxed"),
						fg("neutral"),
						raw({
							fontFamily: "var(--ui-comment-thread-body-font-family, inherit)",
							minInlineSize: 0,
							overflowWrap: "anywhere",
						}),
						when("& > *", m(0)),
						when("& > * + *", raw({ marginBlockStart: "0.75em" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The comment's actions, such as a reply link, on one small muted line.
 *
 * @param handle Runtime handle carrying the `<footer>`'s props.
 * @returns The render function producing the footer.
 * @example <CommentThread.Footer><a href="?replyto=3#respond">Reply</a></CommentThread.Footer>
 */
CommentThread.Footer = function CommentThreadFooter(handle: Handle<CommentThread.FooterProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<footer
				data-slot="comment-thread-footer"
				{...rest}
				data-comment-thread-part="footer"
				mix={mergeMix(
					[
						flex(),
						items("center"),
						raw({ flexWrap: "wrap", gap: "0.75rem" }),
						text("sm"),
						fg("neutral.muted"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The replies to a comment, a nested `<ol>` of {@link CommentThread.Comment}s indented past a
 * rule down its start. The comments inside read one more level of depth than the list around it.
 *
 * @param handle Runtime handle carrying the `<ol>`'s props and providing the context.
 * @returns The render function producing the replies.
 * @example
 * <CommentThread.Replies>
 * 	<CommentThread.Comment id="comment-4" byAuthor>…</CommentThread.Comment>
 * </CommentThread.Replies>
 */
CommentThread.Replies = function CommentThreadReplies(
	handle: Handle<CommentThread.RepliesProps, CommentThread.Context>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		let depth = listDepth(handle) + 1;
		handle.context.set({ depth });
		return (
			<ol
				data-slot="comment-thread-replies"
				{...rest}
				data-comment-thread-part="replies"
				data-depth={depth}
				mix={mergeMix(
					[
						...stackedList(),
						raw({
							marginBlockStart: "var(--ui-comment-thread-replies-gap, 1.5rem)",
							paddingInlineStart: "var(--ui-comment-thread-indent, 1rem)",
							borderInlineStart:
								"2px solid var(--ui-comment-thread-rule-color, var(--ui-neutral-border))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
