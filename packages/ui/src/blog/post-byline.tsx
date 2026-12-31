/**
 * Who wrote a post and when, as pieces a caller arranges: a portrait, the author's name and a
 * facts line of dates, reading time and any other fact, separated by middots. Dates are
 * calendar days, read in UTC, so a post dated the 12th shows the 12th in every time zone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { flex, items } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { spacing } from "@sdxc/u/tokens";
import { leading, text, textDecoration, weight } from "@sdxc/u/typography";

import { Avatar } from "../components/avatar.js";

import { gapAfterMark, resetInnerGap } from "./styles/inner-gap.js";

/** The marker attribute the byline's layout selects its parts by. */
const PART = "data-post-byline-part";

/** Prop types for {@link PostByline} and its parts. */
export namespace PostByline {
	/** How long a formatted day reads. */
	export type DateStyle = "long" | "medium" | "short";

	/** What the byline resolves once for every date it holds. */
	export interface Context {
		locale: string;
		dateStyle: DateStyle;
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

	/** Every native `<div>` attribute, plus how its dates read. */
	export interface Props extends TagProps<"div"> {
		/** @default "en-US" */
		locale?: string;
		/** @default "medium" */
		dateStyle?: DateStyle;
	}

	/** Every native `<span>` attribute, plus what the default avatar draws. */
	export interface PortraitProps extends TagProps<"span"> {
		/** The avatar's address; the name beside it describes it, so it carries empty alt text. */
		image?: string;
		/** Shown in the avatar when there is no `image`, or while it loads. */
		initials?: string;
	}

	/** Every native `<p>` attribute, plus the author's page. */
	export interface AuthorProps extends TagProps<"p"> {
		/** The author's page, which the name links to with `rel="author"`. */
		href?: string;
	}

	/** Every native `<p>` attribute. */
	export interface FactsProps extends TagProps<"p"> {}

	/** Every native `<span>` attribute, plus the day it states. */
	export interface DateProps extends TagProps<"span"> {
		/** The day, `YYYY-MM-DD`. */
		date: string;
	}

	/** Every native `<span>` attribute, plus the minute count. */
	export interface MinutesProps extends TagProps<"span"> {
		/** Reading time in whole minutes. */
		minutes: number;
	}

	/** Every native `<span>` attribute. */
	export interface FactProps extends TagProps<"span"> {}
}

/** The values a part reads when no byline surrounds it. */
const DEFAULT_CONTEXT: PostByline.Context = { locale: "en-US", dateStyle: "medium" };

/**
 * Formats a `YYYY-MM-DD` day for a reader in `locale`, read as a calendar date in UTC.
 *
 * @example formatDay("2026-11-12", "en-US", "medium") // "Nov 12, 2026"
 */
export function formatDay(
	date: string,
	locale: string,
	dateStyle: PostByline.DateStyle = "medium",
): string {
	return new Intl.DateTimeFormat(locale, { dateStyle, timeZone: "UTC" }).format(
		new Date(`${date}T00:00:00Z`),
	);
}

/**
 * Renders the byline: a `.Portrait` beside the `.Author` and `.Facts` stacked and centred on
 * it, or the text alone without one. Every date inside reads `locale` and `dateStyle`.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props and providing the context.
 * @returns The render function producing the byline.
 * @example
 * <PostByline>
 * 	<PostByline.Portrait initials="AP" />
 * 	<PostByline.Author href="/about">Ada Park</PostByline.Author>
 * 	<PostByline.Facts>
 * 		<PostByline.Date date="2026-11-12" />
 * 		<PostByline.Minutes minutes={8} />
 * 	</PostByline.Facts>
 * </PostByline>
 */
export function PostByline(handle: Handle<PostByline.Props, PostByline.Context>) {
	return () => {
		let { dateStyle = "medium", locale = "en-US", mix, ...rest } = handle.props;
		handle.context.set({ locale, dateStyle });
		return (
			<div
				data-slot="post-byline"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							alignContent: "center",
							columnGap: spacing(3),
							rowGap: spacing(0.5),
						}),
						text("sm"),
						leading("snug"),
						when(
							`&:has(> [${PART}=portrait])`,
							raw({ gridTemplateColumns: "auto minmax(0, 1fr)" }),
						),
						when(
							`&:has(> [${PART}=author]):has(> [${PART}=facts])`,
							raw({ gridTemplateRows: "auto auto" }),
						),
						when(
							`& > [${PART}=portrait]`,
							raw({ gridColumn: "1", gridRow: "1 / -1", alignSelf: "center" }),
						),
						when(`& > :not([${PART}=portrait])`, raw({ gridColumn: "-2", minInlineSize: 0 })),
						when(`& > [${PART}=author]:has(~ [${PART}=facts])`, raw({ alignSelf: "end" })),
						when(`& > [${PART}=author] ~ [${PART}=facts]`, raw({ alignSelf: "start" })),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The author's picture: an avatar from `image` or `initials`, or the children in its place,
 * such as a framed photo or a drawn mark.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the portrait.
 * @example <PostByline.Portrait image="/ada.jpg" initials="AP" />
 * @example <PostByline.Portrait><img src="/mark.svg" alt="" /></PostByline.Portrait>
 */
PostByline.Portrait = function PostBylinePortrait(handle: Handle<PostByline.PortraitProps>) {
	return () => {
		let { children, image, initials, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="post-byline-portrait"
				{...rest}
				data-post-byline-part="portrait"
				mix={mergeMix([raw({ display: "flex", flex: "none" })], mix)}
			>
				{children ?? (
					<Avatar size="md">
						{image === undefined ? null : <Avatar.Image src={image} alt="" />}
						{initials === undefined ? null : <Avatar.Fallback>{initials}</Avatar.Fallback>}
					</Avatar>
				)}
			</span>
		);
	};
};

/**
 * The author's name, a link to their page with `rel="author"` when given an `href`.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the name.
 * @example <PostByline.Author href="/about">Ada Park</PostByline.Author>
 */
PostByline.Author = function PostBylineAuthor(handle: Handle<PostByline.AuthorProps>) {
	return () => {
		let { children, href, mix, ...rest } = handle.props;
		return (
			<p
				data-slot="post-byline-author"
				{...rest}
				data-post-byline-part="author"
				mix={mergeMix([m(0), weight("medium"), fg("neutral.emphasis")], mix)}
			>
				{href === undefined ? (
					children
				) : (
					<a
						href={href}
						rel="author"
						mix={[
							fg("inherit"),
							textDecoration("none"),
							rounded("sm"),
							hover([fg("brand"), textDecoration("underline")]),
							focusVisible(outline({ color: "brand.ring", offset: 2 })),
						]}
					>
						{children}
					</a>
				)}
			</p>
		);
	};
};

/**
 * The facts as one wrapping line, each child element an item and every item after the first
 * led by the separator, which stays with the fact it introduces when the line wraps. Restyle
 * it through {@link PostByline.CustomProperties} on the byline.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the line.
 * @example
 * <PostByline.Facts>
 * 	<PostByline.Date date="2026-11-12" />
 * 	<PostByline.Fact>Evergreen</PostByline.Fact>
 * </PostByline.Facts>
 */
PostByline.Facts = function PostBylineFacts(handle: Handle<PostByline.FactsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="post-byline-facts"
				{...rest}
				data-post-byline-part="facts"
				mix={mergeMix(
					[
						m(0),
						flex(),
						items("baseline"),
						raw({ flexWrap: "wrap", columnGap: "var(--ui-post-byline-gap, 0.5em)" }),
						resetInnerGap(),
						fg("neutral.muted"),
						when(
							"& > * + *::before",
							raw({
								content: 'var(--ui-post-byline-separator, "·")',
								marginInlineEnd: gapAfterMark("var(--ui-post-byline-gap, 0.5em)"),
							}),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The publish day as a `<time>` in the byline's locale, after the children, such as a word
 * like "Planted".
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the date.
 * @example <PostByline.Date date="2026-11-12" />
 * @example <PostByline.Date date="2026-11-12">Planted</PostByline.Date>
 */
PostByline.Date = function PostBylineDate(handle: Handle<PostByline.DateProps>) {
	return () => {
		let { children, date, ...rest } = handle.props;
		let context =
			(handle.context.get(PostByline) as PostByline.Context | undefined) ?? DEFAULT_CONTEXT;
		return (
			<span data-slot="post-byline-date" {...rest}>
				{children === undefined ? null : <>{children} </>}
				<time datetime={date}>{formatDay(date, context.locale, context.dateStyle)}</time>
			</span>
		);
	};
};

/**
 * The day the post last changed as a `<time>`, after the children, "Updated" by default.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the update date.
 * @example <PostByline.Updated date="2026-11-20" />
 * @example <PostByline.Updated date="2026-11-20">Actualizado</PostByline.Updated>
 */
PostByline.Updated = function PostBylineUpdated(handle: Handle<PostByline.DateProps>) {
	return () => {
		let { children = "Updated", date, ...rest } = handle.props;
		let context =
			(handle.context.get(PostByline) as PostByline.Context | undefined) ?? DEFAULT_CONTEXT;
		return (
			<span data-slot="post-byline-updated" {...rest}>
				{children} <time datetime={date}>{formatDay(date, context.locale, context.dateStyle)}</time>
			</span>
		);
	};
};

/**
 * The reading time: the minute count, then the children, "min read" by default.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the reading time.
 * @example <PostByline.Minutes minutes={8} />
 * @example <PostByline.Minutes minutes={8}>min de lectura</PostByline.Minutes>
 */
PostByline.Minutes = function PostBylineMinutes(handle: Handle<PostByline.MinutesProps>) {
	return () => {
		let { children = "min read", minutes, ...rest } = handle.props;
		return (
			<span data-slot="post-byline-minutes" {...rest}>
				{minutes} {children}
			</span>
		);
	};
};

/**
 * Any other fact on the line, such as a badge or a word count, led by the separator like the
 * dates.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the fact.
 * @example <PostByline.Fact><Badge>Evergreen</Badge></PostByline.Fact>
 */
PostByline.Fact = function PostBylineFact(handle: Handle<PostByline.FactProps>) {
	return () => <span data-slot="post-byline-fact" {...handle.props} />;
};
