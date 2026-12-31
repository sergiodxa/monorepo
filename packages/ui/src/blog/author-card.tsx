/**
 * Who wrote the post, at its end or in a sidebar, as pieces a caller arranges: a portrait,
 * the name, a subtitle and a short bio, links to find more, and a footer for a sign-up form.
 * The card lays out whichever pieces it holds, beside or above the portrait.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, minIs, p, pbs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { spacing } from "@sdxc/u/tokens";
import { leading, pretty, text } from "@sdxc/u/typography";

import { Avatar } from "../components/avatar.js";
import { Link } from "../components/link.js";

/** The marker attribute the card's layout selects its parts by. */
const PART = "data-author-card-part";

/** Prop types for {@link AuthorCard} and its parts. */
export namespace AuthorCard {
	/**
	 * The custom properties the card reads, set on the card through `mix` or `style`; each
	 * falls back to the default look.
	 */
	export interface CustomProperties {
		/** The name's typeface. */
		"--ui-author-card-name-font-family"?: string;
		/** The name's size; the surrounding text's by default. */
		"--ui-author-card-name-font-size"?: string;
		/** The name's weight. */
		"--ui-author-card-name-font-weight"?: string;
		/** The colour of the `plain` card's opening rule. */
		"--ui-author-card-rule-color"?: string;
		/** The width of the `plain` card's opening rule; `0` drops it. */
		"--ui-author-card-rule-width"?: string;
	}

	/** Every native `<aside>` attribute, plus the card's two visual choices. */
	export interface Props extends TagProps<"aside"> {
		/**
		 * `row` sets the portrait beside the details, for the end of a post; `stack` sets it
		 * above, for a narrow sidebar.
		 * @default "row"
		 */
		layout?: "row" | "stack";
		/**
		 * `plain` opens on a rule, the way a post's footer separates its parts; `tinted` sets the
		 * card on a tinted, rounded surface.
		 * @default "plain"
		 */
		variant?: "plain" | "tinted";
	}

	/** Every native `<span>` attribute, plus what the default avatar draws. */
	export interface PortraitProps extends TagProps<"span"> {
		/** The avatar's address; the name beside it describes it. */
		image?: string;
		/** Drawn in the avatar when there is no `image`, or while it loads. */
		initials?: string;
	}

	/** Every native `<div>` attribute. */
	export interface DetailsProps extends TagProps<"div"> {}

	/** Every native `<p>` attribute, plus where the name links. */
	export interface NameProps extends TagProps<"p"> {
		/** The author's page, such as an about page. */
		href?: string;
	}

	/** Every native `<p>` attribute. */
	export interface TextProps extends TagProps<"p"> {}

	/** Every native `<ul>` attribute. */
	export interface LinksProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute, plus the link's address. */
	export interface LinkProps extends TagProps<"li"> {
		href: string;
	}

	/** Every native `<div>` attribute. */
	export interface FooterProps extends TagProps<"div"> {}
}

/**
 * Renders an `<aside>` landmark, named "About the author" unless the caller passes its own
 * `aria-label`. A `.Portrait` sits beside the `.Details` in a `row` and above them in a
 * `stack`; a `.Footer` spans the card under both. Restyle through {@link AuthorCard.CustomProperties}.
 *
 * @param handle Runtime handle carrying the host `<aside>`'s props.
 * @returns The render function producing the card.
 * @example
 * <AuthorCard>
 * 	<AuthorCard.Portrait initials="AB" />
 * 	<AuthorCard.Details>
 * 		<AuthorCard.Name href="/about">Ada Byron</AuthorCard.Name>
 * 		<AuthorCard.Bio>Writes about engines.</AuthorCard.Bio>
 * 	</AuthorCard.Details>
 * 	<AuthorCard.Footer><NewsletterForm action="/subscribe" /></AuthorCard.Footer>
 * </AuthorCard>
 */
export function AuthorCard(handle: Handle<AuthorCard.Props>) {
	return () => {
		let { layout = "row", variant = "plain", mix, ...rest } = handle.props;
		return (
			<aside
				data-slot="author-card"
				aria-label="About the author"
				{...rest}
				data-layout={layout}
				data-variant={variant}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							alignItems: "start",
							gap: spacing(4),
						}),
						variant === "tinted"
							? [p(5), rounded("lg"), bg("neutral.bg-tint-hover")]
							: [
									pbs(5),
									raw({
										borderBlockStartWidth: "var(--ui-author-card-rule-width, 1px)",
										borderBlockStartStyle: "solid",
										borderBlockStartColor:
											"var(--ui-author-card-rule-color, var(--ui-neutral-border))",
									}),
								],
						layout === "row"
							? [
									when(
										`&:has(> [${PART}=portrait])`,
										raw({ gridTemplateColumns: "auto minmax(0, 1fr)" }),
									),
									when(`& > [${PART}=portrait]`, raw({ gridColumn: "1" })),
									when(`& > [${PART}=details]`, raw({ gridColumn: "-2" })),
								]
							: when(`& > [${PART}=portrait]`, raw({ marginBlockEnd: `calc(${spacing(1)} * -1)` })),
						when(`& > [${PART}=portrait]`, raw({ order: "-1" })),
						when(`& > [${PART}=footer]`, raw({ gridColumn: "1 / -1", order: "1" })),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The author's picture: an avatar from `image` or `initials`, or the children in its place,
 * such as a framed photo.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the portrait.
 * @example <AuthorCard.Portrait image="/ada.jpg" initials="AB" />
 */
AuthorCard.Portrait = function AuthorCardPortrait(handle: Handle<AuthorCard.PortraitProps>) {
	return () => {
		let { children, image, initials, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="author-card-portrait"
				{...rest}
				data-author-card-part="portrait"
				mix={mergeMix([raw({ display: "flex", flex: "none" })], mix)}
			>
				{children ?? (
					<Avatar size="lg">
						{image === undefined ? null : <Avatar.Image src={image} alt="" />}
						{initials === undefined ? null : <Avatar.Fallback>{initials}</Avatar.Fallback>}
					</Avatar>
				)}
			</span>
		);
	};
};

/**
 * The column of text beside or under the portrait, stacking the name, subtitle, bio and links
 * in the order written.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the column.
 */
AuthorCard.Details = function AuthorCardDetails(handle: Handle<AuthorCard.DetailsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="author-card-details"
				{...rest}
				data-author-card-part="details"
				mix={mergeMix([vstack({ gap: 1, align: "stretch" }), minIs(0)], mix)}
			/>
		);
	};
};

/**
 * The author's name, a link in the same ink when given an `href`. Restyle its type through
 * {@link AuthorCard.CustomProperties} on the card.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the name.
 * @example <AuthorCard.Name href="/about">Ada Byron</AuthorCard.Name>
 */
AuthorCard.Name = function AuthorCardName(handle: Handle<AuthorCard.NameProps>) {
	return () => {
		let { children, href, mix, ...rest } = handle.props;
		return (
			<p
				data-slot="author-card-name"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						raw({
							fontFamily: "var(--ui-author-card-name-font-family, inherit)",
							fontSize: "var(--ui-author-card-name-font-size, inherit)",
							fontWeight: "var(--ui-author-card-name-font-weight, 600)",
						}),
						fg("neutral.emphasis"),
					],
					mix,
				)}
			>
				{href === undefined ? (
					children
				) : (
					<Link href={href} color="neutral" mix={fg("inherit")}>
						{children}
					</Link>
				)}
			</p>
		);
	};
};

/**
 * A short muted line under the name, such as "Writes about type and the web".
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the line.
 */
AuthorCard.Subtitle = function AuthorCardSubtitle(handle: Handle<AuthorCard.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="author-card-subtitle"
				{...rest}
				mix={mergeMix([m(0), text("sm"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * A sentence or two about the author, set as running text a little apart from the name.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the paragraph.
 */
AuthorCard.Bio = function AuthorCardBio(handle: Handle<AuthorCard.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="author-card-bio"
				{...rest}
				mix={mergeMix(
					[m(0), raw({ marginBlockStart: "0.5rem" }), leading("relaxed"), pretty(), fg("neutral")],
					mix,
				)}
			/>
		);
	};
};

/**
 * The places to read more from the author, as one wrapping row of `.Link`s.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the list.
 * @example
 * <AuthorCard.Links>
 * 	<AuthorCard.Link href="https://ada.example.com">Website</AuthorCard.Link>
 * </AuthorCard.Links>
 */
AuthorCard.Links = function AuthorCardLinks(handle: Handle<AuthorCard.LinksProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="author-card-links"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						p(0),
						hstack({ align: "baseline" }),
						raw({
							marginBlockStart: "0.5rem",
							flexWrap: "wrap",
							columnGap: "1rem",
							rowGap: "0.25rem",
						}),
						listStyle("none"),
						text("sm"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One place to read more from the author, a brand link in a list item.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the item.
 * @example <AuthorCard.Link href="/feed.xml">RSS feed</AuthorCard.Link>
 */
AuthorCard.Link = function AuthorCardLink(handle: Handle<AuthorCard.LinkProps>) {
	return () => {
		let { children, href, ...rest } = handle.props;
		return (
			<li data-slot="author-card-link" {...rest}>
				<Link href={href} color="brand">
					{children}
				</Link>
			</li>
		);
	};
};

/**
 * What closes the card across its width under the portrait and details, such as a
 * `NewsletterForm`.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the footer.
 */
AuthorCard.Footer = function AuthorCardFooter(handle: Handle<AuthorCard.FooterProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="author-card-footer"
				{...rest}
				data-author-card-part="footer"
				mix={mergeMix([minIs(0)], mix)}
			/>
		);
	};
};
