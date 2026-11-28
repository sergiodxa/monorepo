/**
 * Who wrote the post, at its end or in a sidebar: a portrait, the name, a role and a short
 * bio, links to find more, and room for a sign-up form beneath. The portrait is an image
 * when one is given and the author's initials otherwise.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { iife } from "@sdxc/iife";
import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, minIs, p, pbs } from "@sdxc/u/size";
import { leading, pretty, text } from "@sdxc/u/typography";

import { Avatar } from "../components/avatar.js";
import { Link } from "../components/link.js";

/** Prop types for {@link AuthorCard}. */
export namespace AuthorCard {
	/** A place to read more from the author, such as their site or a profile. */
	export interface AuthorLink {
		label: string;
		href: string;
	}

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

	/** Every native `<aside>` attribute, plus who the author is. */
	export interface Props extends Omit<TagProps<"aside">, "children"> {
		name: string;
		/** A line under the name, such as "Writes about type and the web". */
		subtitle?: string;
		/** A sentence or two about the author, set as running text. */
		bio?: RemixNode;
		/** Drawn in the portrait when there is no `image`, or while it loads. */
		initials?: string;
		/** The portrait's address; the name beside it describes it. */
		image?: string;
		/** Drawn in place of the avatar built from `image` or `initials`, such as a framed photo. */
		portrait?: RemixNode;
		/** Where the name links, such as an about page. */
		href?: string;
		links?: AuthorLink[];
		/** Drawn under the card's text across its width, such as a `NewsletterForm`. */
		children?: RemixNode;
		/** The landmark's accessible name. @default "About the author" */
		label?: string;
		/**
		 * `row` sets the portrait beside the text, for the end of a post; `stack` sets it above,
		 * for a narrow sidebar.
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
}

/**
 * Renders an `<aside>` landmark named by `label`. Every part but the name is optional, so one
 * card serves a post footer with a bio and a sign-up form and a sidebar that links on.
 * Restyle the name and the rule through {@link AuthorCard.CustomProperties}.
 *
 * @example
 * <AuthorCard name="Ada Byron" initials="AB" subtitle="Editor" bio="Writes about engines." href="/about" />
 * @example
 * <AuthorCard name="Ada Byron" initials="AB" bio="Writes about engines.">
 * 	<NewsletterForm action="/subscribe" />
 * </AuthorCard>
 */
export function AuthorCard(handle: Handle<AuthorCard.Props>) {
	return () => {
		let {
			name,
			subtitle,
			bio,
			initials,
			image,
			portrait,
			href,
			links = [],
			children,
			label = "About the author",
			layout = "row",
			variant = "plain",
			mix,
			...rest
		} = handle.props;
		let picture = iife(() => {
			if (portrait !== undefined) {
				return (
					<span data-slot="author-card-portrait" mix={[raw({ display: "flex", flex: "none" })]}>
						{portrait}
					</span>
				);
			}
			if (image === undefined && initials === undefined) return null;
			return (
				<Avatar size="lg" mix={[raw({ flex: "none" })]}>
					{image === undefined ? null : <Avatar.Image src={image} alt="" />}
					{initials === undefined ? null : <Avatar.Fallback>{initials}</Avatar.Fallback>}
				</Avatar>
			);
		});

		return (
			<aside
				data-slot="author-card"
				data-layout={layout}
				data-variant={variant}
				aria-label={label}
				{...rest}
				mix={mergeMix(
					[
						vstack({ gap: 4, align: "stretch" }),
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
					],
					mix,
				)}
			>
				<div
					data-slot="author-card-body"
					mix={
						layout === "row"
							? hstack({ gap: 4, align: "start" })
							: vstack({ gap: 3, align: "start" })
					}
				>
					{picture}
					<div mix={[vstack({ gap: 1, align: "stretch" }), minIs(0)]}>
						<p
							data-slot="author-card-name"
							mix={[
								m(0),
								raw({
									fontFamily: "var(--ui-author-card-name-font-family, inherit)",
									fontSize: "var(--ui-author-card-name-font-size, inherit)",
									fontWeight: "var(--ui-author-card-name-font-weight, 600)",
								}),
								fg("neutral.emphasis"),
							]}
						>
							{href === undefined ? (
								name
							) : (
								<Link href={href} color="neutral">
									{name}
								</Link>
							)}
						</p>
						{subtitle === undefined ? null : (
							<p data-slot="author-card-subtitle" mix={[m(0), text("sm"), fg("neutral.muted")]}>
								{subtitle}
							</p>
						)}
						{bio === undefined ? null : (
							<p
								data-slot="author-card-bio"
								mix={[
									m(0),
									raw({ marginBlockStart: "0.5rem" }),
									leading("relaxed"),
									pretty(),
									fg("neutral"),
								]}
							>
								{bio}
							</p>
						)}
						{links.length === 0 ? null : (
							<ul
								data-slot="author-card-links"
								mix={[
									m(0),
									p(0),
									raw({ marginBlockStart: "0.5rem", flexWrap: "wrap", columnGap: "1rem" }),
									hstack({ gap: 1, align: "baseline" }),
									listStyle("none"),
									text("sm"),
								]}
							>
								{links.map((link) => (
									<li key={link.href}>
										<Link href={link.href} color="brand">
											{link.label}
										</Link>
									</li>
								))}
							</ul>
						)}
					</div>
				</div>
				{children}
			</aside>
		);
	};
}
