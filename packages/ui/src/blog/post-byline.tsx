/**
 * Who wrote a post and when: the author's portrait and name, then the publish date, the
 * update date and the reading time on one line separated by middots. Dates are calendar
 * days, read in UTC, so a post dated the 12th shows the 12th in every reader's time zone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { flex, hstack, items, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { leading, text, textDecoration, weight } from "@sdxc/u/typography";

import { Avatar } from "../components/avatar.js";

/**
 * Prop types for {@link PostByline}.
 */
export namespace PostByline {
	/** The person the byline credits. */
	export interface Author {
		name: string;
		/** Shown in the portrait when there is no `image`, or while it loads. */
		initials?: string;
		/** The portrait's address; the name beside it describes it, so it carries empty alt text. */
		image?: string;
		/** The author's page, which the name links to with `rel="author"`. */
		href?: string;
	}

	/**
	 * The custom properties the facts line reads, set on the byline through `mix` or `style`;
	 * each falls back to the default look.
	 */
	export interface CustomProperties {
		/** The string drawn between two facts, a quoted CSS string; `""` draws none. */
		"--ui-post-byline-separator"?: string;
		/** Space on each side of the separator, so two facts sit twice this apart with `""`. */
		"--ui-post-byline-gap"?: string;
	}

	/** Every native `<div>` attribute, plus the facts the byline states. */
	export interface Props extends Omit<TagProps<"div">, "children"> {
		author?: Author;
		/**
		 * Drawn in place of the avatar built from `author.image` or `author.initials`, such as a
		 * framed photo or a drawn mark.
		 */
		portrait?: RemixNode;
		/** A word set before the publish date, such as "Planted" or "Published". */
		dateLabel?: RemixNode;
		/** More facts beside the dates and reading time, each child element one item. */
		children?: RemixNode;
		/**
		 * Sets `children` before the publish date (`start`), such as a badge that leads the line,
		 * or after the reading time (`end`).
		 *
		 * @default "end"
		 */
		childrenPlacement?: "start" | "end";
		/** The publish day, `YYYY-MM-DD`. */
		date: string;
		/** The day the post last changed, `YYYY-MM-DD`; shown after the publish date. */
		updated?: string;
		/** Reading time in whole minutes. */
		minutes?: number;
		/** @default "en-US" */
		locale?: string;
		/** @default "medium" */
		dateStyle?: "long" | "medium" | "short";
		/**
		 * Follows the minute count.
		 *
		 * @default "min read"
		 */
		minutesLabel?: string;
		/**
		 * Precedes the update date.
		 *
		 * @default "Updated"
		 */
		updatedLabel?: string;
	}
}

/**
 * Formats a `YYYY-MM-DD` day for a reader in `locale`, read as a calendar date in UTC.
 *
 * @example formatDay("2026-11-12", "en-US", "medium") // "Nov 12, 2026"
 */
export function formatDay(
	date: string,
	locale: string,
	dateStyle: PostByline.Props["dateStyle"] = "medium",
): string {
	return new Intl.DateTimeFormat(locale, { dateStyle, timeZone: "UTC" }).format(
		new Date(`${date}T00:00:00Z`),
	);
}

/**
 * Renders the byline as a row: a `portrait`, or an avatar when the author has an image or
 * initials, then a column holding the name and a facts line. The facts wrap on a narrow
 * column, each separator staying with the fact it introduces; restyle the line through
 * {@link PostByline.CustomProperties}.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the byline.
 * @example <PostByline date="2026-11-12" minutes={8} />
 * @example
 * <PostByline
 * 	author={{ name: "Ada Park", initials: "AP", href: "/about" }}
 * 	date="2026-11-12"
 * 	updated="2026-11-20"
 * 	minutes={8}
 * />
 * @example
 * <PostByline date="2026-11-12" dateLabel="Planted">
 * 	<Badge>Evergreen</Badge>
 * </PostByline>
 */
export function PostByline(handle: Handle<PostByline.Props>) {
	return () => {
		let {
			author,
			children,
			childrenPlacement = "end",
			date,
			dateLabel,
			dateStyle,
			locale = "en-US",
			minutes,
			minutesLabel = "min read",
			mix,
			portrait,
			updated,
			updatedLabel = "Updated",
			...rest
		} = handle.props;
		let avatar = author && (author.image !== undefined || author.initials !== undefined);
		return (
			<div
				data-slot="post-byline"
				{...rest}
				mix={mergeMix([hstack({ gap: 3, align: "center" }), text("sm"), leading("snug")], mix)}
			>
				{portrait === undefined ? null : (
					<span data-slot="post-byline-portrait" mix={[raw({ display: "flex", flex: "none" })]}>
						{portrait}
					</span>
				)}
				{portrait === undefined && avatar && author ? (
					<Avatar size="md" data-slot="post-byline-portrait">
						{author.image === undefined ? null : <Avatar.Image src={author.image} alt="" />}
						{author.initials === undefined ? null : (
							<Avatar.Fallback>{author.initials}</Avatar.Fallback>
						)}
					</Avatar>
				) : null}
				<div mix={[vstack({ gap: 0.5, align: "start" }), raw({ minInlineSize: 0 })]}>
					{author ? (
						<p
							data-slot="post-byline-author"
							mix={[m(0), weight("medium"), fg("neutral.emphasis")]}
						>
							{author.href === undefined ? (
								author.name
							) : (
								<a
									href={author.href}
									rel="author"
									mix={[
										fg("inherit"),
										textDecoration("none"),
										rounded("sm"),
										hover([fg("brand"), textDecoration("underline")]),
										focusVisible(outline({ color: "brand.ring", offset: 2 })),
									]}
								>
									{author.name}
								</a>
							)}
						</p>
					) : null}
					<p
						data-slot="post-byline-facts"
						mix={[
							m(0),
							flex(),
							items("baseline"),
							raw({ flexWrap: "wrap", columnGap: "var(--ui-post-byline-gap, 0.5em)" }),
							fg("neutral.muted"),
							when(
								"& > * + *::before",
								raw({
									content: 'var(--ui-post-byline-separator, "·")',
									marginInlineEnd: "var(--ui-post-byline-gap, 0.5em)",
								}),
							),
						]}
					>
						{childrenPlacement === "start" ? children : null}
						<span data-slot="post-byline-date">
							{dateLabel === undefined ? null : <>{dateLabel} </>}
							<time datetime={date}>{formatDay(date, locale, dateStyle)}</time>
						</span>
						{updated === undefined ? null : (
							<span data-slot="post-byline-updated">
								{updatedLabel}{" "}
								<time datetime={updated}>{formatDay(updated, locale, dateStyle)}</time>
							</span>
						)}
						{minutes === undefined ? null : (
							<span data-slot="post-byline-minutes">
								{minutes} {minutesLabel}
							</span>
						)}
						{childrenPlacement === "start" ? null : children}
					</p>
				</div>
			</div>
		);
	};
}
