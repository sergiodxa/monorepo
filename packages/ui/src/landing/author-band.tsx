/**
 * The about-the-author band, assembled from parts: a 3:4 portrait beside a chapter statement,
 * bio, credentials, byline with signature and social links, and an intro-video card, so a
 * visitor meets the real person behind a course, book or library before deciding to buy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "remix/component";

import { PlayIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { combine, mergeMix, raw } from "@sdxc/u/general";
import { container, vstack } from "@sdxc/u/layout";
import { at, motionSafe } from "@sdxc/u/responsive";
import { m } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { leading, text, weight } from "@sdxc/u/typography";

import { displayHeading } from "../styles/landing.js";

import { LandingSection } from "./landing-section.js";

/** Container the band's split and the portrait's phone cap query. */
const CONTAINER = "ui-landing-author-band";

/** The inset hairline that keeps a photo's edge visible on a matching background. */
const IMAGE_OUTLINE = "1px solid var(--ui-image-outline, rgb(0 0 0 / 0.1))";

/** Corner radius of the portrait and the video card. */
const RADIUS = "var(--ui-landing-radius-surface, 1rem)";

/** The marker attribute the band's layout selects its parts by. */
const PART = "data-author-band-part";

/**
 * Prop types for {@link AuthorBand} and its parts.
 */
export namespace AuthorBand {
	/** Props accepted by {@link AuthorBand}. */
	export interface Props extends Omit<LandingSection.Props, "align"> {}

	/** Every native `<figure>` attribute of the portrait frame. */
	export interface PortraitProps extends TagProps<"figure"> {}

	/** Every native `<div>` attribute of a column or group. */
	export interface GroupProps extends TagProps<"div"> {}

	/** Every native `<p>` attribute of a byline line. */
	export interface LineProps extends TagProps<"p"> {}

	/** Every native `<ul>` attribute of the social row. */
	export interface SocialProps extends TagProps<"ul"> {}

	/** Every native `<a>` attribute of a profile link; `aria-label` names the network. */
	export type SocialLinkProps = TagProps<"a"> & {
		/** The profile URL. */
		href: string;
	};

	/** Every native `<figure>` attribute of the intro-video card. */
	export interface VideoProps extends TagProps<"figure"> {}

	/** Every native `<a>` attribute of the linked still. */
	export type VideoLinkProps = TagProps<"a"> & {
		/** Where the video plays. */
		href: string;
	};

	/** Every native `<span>` attribute of the title overlaid on the still. */
	export interface VideoTitleProps extends TagProps<"span"> {}

	/** Every native `<figcaption>` attribute of the line under the still. */
	export interface VideoCaptionProps extends TagProps<"figcaption"> {}
}

/**
 * Renders the band's split: one column on a phone with the portrait above, then a 5/7 split
 * from the `lg` container with an {@link AuthorBand.Portrait} beside the
 * {@link AuthorBand.Copy}, both starting at the same top edge. Without a portrait the copy
 * takes the full measure.
 *
 * @param handle Runtime handle carrying the band's props.
 * @returns The render function producing the band's markup.
 * @example
 * <AuthorBand>
 * 	<AuthorBand.Portrait><img src={portrait} alt="Odile Varga at her drafting table" /></AuthorBand.Portrait>
 * 	<AuthorBand.Copy>
 * 		<LandingHeader eyebrow={t("author.eyebrow")} description={t("author.bio")}>{t("author.title")}</LandingHeader>
 * 		<AuthorBand.Byline><AuthorBand.Name>Odile Varga</AuthorBand.Name></AuthorBand.Byline>
 * 	</AuthorBand.Copy>
 * </AuthorBand>
 */
export function AuthorBand(handle: Handle<AuthorBand.Props>) {
	return () => {
		let { children, mix, ...rest } = handle.props;

		return (
			<LandingSection data-slot="author-band-section" {...rest} mix={mix}>
				<div data-slot="author-band" mix={[container(CONTAINER), raw({ inlineSize: "100%" })]}>
					<div data-slot="author-band-layout" mix={[layout()]}>
						{children}
					</div>
				</div>
			</LandingSection>
		);
	};
}

/**
 * The author's photo or illustration: an `<img>` or inline SVG cropped to 3:4, capped at
 * 20rem on a phone and filling its column from `lg`.
 *
 * @param handle Runtime handle carrying the frame's props.
 * @returns The render function producing the portrait.
 */
AuthorBand.Portrait = function AuthorBandPortrait(handle: Handle<AuthorBand.PortraitProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<figure
				data-slot="author-band-portrait"
				{...rest}
				data-author-band-part="portrait"
				mix={mergeMix([portraitFrame()], mix)}
			/>
		);
	};
};

/**
 * The copy column, stacking its parts 2rem apart in the order written: usually a
 * {@link LandingHeader}, credentials such as a `CheckList`, the
 * {@link AuthorBand.Byline} and an {@link AuthorBand.Video}. A header in it leaves no space under itself.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the column.
 */
AuthorBand.Copy = function AuthorBandCopy(handle: Handle<AuthorBand.GroupProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="author-band-copy"
				{...rest}
				data-author-band-part="copy"
				mix={mergeMix(
					[vstack({ gap: 8, align: "stretch" }), raw({ "--ui-landing-header-end": "0" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The byline: an {@link AuthorBand.Signature}, the {@link AuthorBand.Name} with the
 * {@link AuthorBand.JobTitle} close under it, and {@link AuthorBand.Social} links, 0.75rem apart.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the byline.
 */
AuthorBand.Byline = function AuthorBandByline(handle: Handle<AuthorBand.GroupProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="author-band-byline"
				{...rest}
				mix={mergeMix(
					[
						vstack({ gap: 3, align: "start" }),
						when(
							`& > [${PART}=name] + [${PART}=job-title]`,
							raw({ "--ui-author-band-job-title-pull": "-0.625rem" }),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A handwritten signature as inline SVG drawn in `currentColor`, 8rem wide in the heading ink.
 *
 * @param handle Runtime handle carrying the frame's props.
 * @returns The render function producing the signature frame.
 */
AuthorBand.Signature = function AuthorBandSignature(handle: Handle<AuthorBand.GroupProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div data-slot="author-band-signature" {...rest} mix={mergeMix([signatureFrame()], mix)} />
		);
	};
};

/**
 * The author's name in the byline, large in the heading ink.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the name.
 */
AuthorBand.Name = function AuthorBandName(handle: Handle<AuthorBand.LineProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="author-band-name"
				{...rest}
				data-author-band-part="name"
				mix={mergeMix([m(0), text("lg"), weight("semibold"), fg("neutral.emphasis")], mix)}
			/>
		);
	};
};

/**
 * The author's role or credential line, such as "Type designer, Lisbon", muted and set
 * close under the {@link AuthorBand.Name}.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the job title.
 */
AuthorBand.JobTitle = function AuthorBandJobTitle(handle: Handle<AuthorBand.LineProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="author-band-job-title"
				{...rest}
				data-author-band-part="job-title"
				mix={mergeMix(
					[
						text("sm"),
						fg("neutral.muted"),
						raw({
							marginInline: "0",
							marginBlock: "var(--ui-author-band-job-title-pull, 0) 0",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The social row: each {@link AuthorBand.SocialLink} a 2.75rem square, so every icon has a
 * 44px hit area, with the row pulled back by the icon's inset so the first glyph lines up
 * with the name above.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the row.
 */
AuthorBand.Social = function AuthorBandSocial(handle: Handle<AuthorBand.SocialProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <ul data-slot="author-band-social" {...rest} mix={mergeMix([socialList()], mix)} />;
	};
};

/**
 * One profile link as an icon button, its glyph drawn in `currentColor` at 1.25rem. Name it
 * with `aria-label`, and `title` for a hover hint, since the glyph alone carries no text.
 *
 * @param handle Runtime handle carrying the anchor's props.
 * @returns The render function producing the list item and its link.
 * @example <AuthorBand.SocialLink href="https://github.com/odile" aria-label="GitHub" title="GitHub"><GitHubIcon /></AuthorBand.SocialLink>
 */
AuthorBand.SocialLink = function AuthorBandSocialLink(handle: Handle<AuthorBand.SocialLinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li>
				<a data-slot="author-band-social-link" {...rest} mix={mix} />
			</li>
		);
	};
};

/**
 * The intro-video card, at most 24rem wide: an {@link AuthorBand.VideoLink} over an
 * {@link AuthorBand.VideoCaption}.
 *
 * @param handle Runtime handle carrying the figure's props.
 * @returns The render function producing the card.
 */
AuthorBand.Video = function AuthorBandVideo(handle: Handle<AuthorBand.VideoProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<figure
				data-slot="author-band-video"
				{...rest}
				mix={mergeMix(
					[m(0), vstack({ gap: 2, align: "stretch" }), raw({ maxInlineSize: "24rem" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The video as a 16:9 linked still: the first child (an `<img>` or SVG) fills it, an
 * {@link AuthorBand.VideoTitle} sits over a dark fade at its foot, and a round play button
 * marks its centre, growing on hover.
 *
 * @param handle Runtime handle carrying the anchor's props.
 * @returns The render function producing the linked still.
 */
AuthorBand.VideoLink = function AuthorBandVideoLink(handle: Handle<AuthorBand.VideoLinkProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<a data-slot="author-band-video-link" {...rest} mix={mergeMix([videoLink()], mix)}>
				{children}
				<span
					data-slot="author-band-video-play"
					aria-hidden="true"
					mix={[
						raw({
							position: "absolute",
							insetBlockStart: "50%",
							insetInlineStart: "50%",
							translate: "-50% -50%",
							zIndex: "1",
							display: "grid",
							placeItems: "center",
							inlineSize: "3.5rem",
							blockSize: "3.5rem",
							borderRadius: "9999px",
							backgroundColor: "rgb(255 255 255 / 0.92)",
							color: "rgb(0 0 0 / 0.85)",
							boxShadow: "0 4px 16px rgb(0 0 0 / 0.25)",
						}),
						when(
							"& > svg",
							raw({
								inlineSize: "1.5rem",
								blockSize: "1.5rem",
								marginInlineStart: "0.1875rem",
								fill: "currentColor",
							}),
						),
					]}
				>
					<PlayIcon />
				</span>
			</a>
		);
	};
};

/**
 * The video's title in white display type over the still's foot.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the overlaid title.
 */
AuthorBand.VideoTitle = function AuthorBandVideoTitle(handle: Handle<AuthorBand.VideoTitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="author-band-video-title"
				{...rest}
				mix={mergeMix(
					[
						raw({ "--ui-neutral-fg-emphasis": "#fff" }),
						displayHeading(3),
						raw({
							position: "absolute",
							insetInline: "1rem",
							insetBlockEnd: "0.875rem",
							zIndex: "1",
							textShadow: "0 1px 2px rgb(0 0 0 / 0.4)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The line under the still, small and muted, such as the title with the runtime.
 *
 * @param handle Runtime handle carrying the caption's props.
 * @returns The render function producing the caption.
 */
AuthorBand.VideoCaption = function AuthorBandVideoCaption(
	handle: Handle<AuthorBand.VideoCaptionProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<figcaption
				data-slot="author-band-video-caption"
				{...rest}
				mix={mergeMix([text("sm"), leading("snug"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * The band's grid in one rule: a single column on a phone, then, when a portrait is there,
 * a 5/7 split from the `lg` container, both columns pinned to the top so the portrait and the
 * eyebrow start on one line.
 */
function layout() {
	return combine([
		raw({
			display: "grid",
			gridTemplateColumns: "minmax(0, 1fr)",
			alignItems: "start",
			gap: "2.5rem",
		}),
		at(
			"lg",
			CONTAINER,
			when(
				`&:has(> [${PART}=portrait])`,
				raw({ gridTemplateColumns: "minmax(0, 5fr) minmax(0, 7fr)", columnGap: "4rem" }),
			),
		),
	]);
}

/**
 * The portrait's frame: 3:4 at the surface radius with an inset hairline over the photo's
 * edge, full width capped at 20rem on a phone and filling its column from `lg`.
 */
function portraitFrame() {
	return combine([
		raw({
			margin: "0",
			inlineSize: "100%",
			maxInlineSize: "20rem",
			aspectRatio: "3 / 4",
			borderRadius: RADIUS,
			overflow: "hidden",
			backgroundColor: "var(--ui-neutral-bg-tint)",
			outline: IMAGE_OUTLINE,
			outlineOffset: "-1px",
		}),
		at("lg", CONTAINER, raw({ maxInlineSize: "none" })),
		when(
			"& > :is(img, svg, picture, video)",
			raw({ display: "block", inlineSize: "100%", blockSize: "100%", objectFit: "cover" }),
		),
	]);
}

/** The signature's frame: 8rem wide in the heading ink, scaling the SVG to fit. */
function signatureFrame() {
	return combine([
		raw({ inlineSize: "8rem", color: "var(--ui-neutral-fg-emphasis)" }),
		when("& > svg", raw({ display: "block", inlineSize: "100%", blockSize: "auto" })),
	]);
}

/**
 * The social row: each link a 2.75rem square, so every icon has a 44px hit area, with the
 * row pulled back by the icon's inset so the first glyph lines up with the name above.
 */
function socialList() {
	return combine([
		raw({
			listStyle: "none",
			margin: "0",
			marginInlineStart: "-0.75rem",
			padding: "0",
			display: "flex",
			flexWrap: "wrap",
		}),
		when(
			"& a",
			raw({
				display: "grid",
				placeItems: "center",
				inlineSize: "2.75rem",
				blockSize: "2.75rem",
				borderRadius: "0.5rem",
				color: "var(--ui-neutral-fg-muted)",
			}),
		),
		when("& a:is(:hover, :focus-visible)", raw({ color: "var(--ui-neutral-fg-emphasis)" })),
		when("& a > svg", raw({ inlineSize: "1.25rem", blockSize: "1.25rem" })),
	]);
}

/**
 * The video link's frame: a 16:9 still at the surface radius with the inset hairline, and a
 * fade from transparent to 55% black over its lower part so the white title reads on any frame.
 */
function videoLink() {
	return combine([
		raw({
			position: "relative",
			display: "block",
			aspectRatio: "16 / 9",
			borderRadius: RADIUS,
			overflow: "hidden",
			backgroundColor: "var(--ui-neutral-bg-tint)",
			textDecoration: "none",
			outlineOffset: "2px",
		}),
		when(
			"& > :is(img, svg, picture):first-child",
			raw({
				display: "block",
				inlineSize: "100%",
				blockSize: "100%",
				objectFit: "cover",
			}),
		),
		when(
			"&::after",
			raw({
				content: '""',
				position: "absolute",
				inset: "0",
				borderRadius: "inherit",
				backgroundImage: "linear-gradient(transparent 40%, rgb(0 0 0 / 0.55))",
				boxShadow: `inset 0 0 0 1px var(--ui-image-outline, rgb(0 0 0 / 0.1))`,
			}),
		),
		when(
			'& > [data-slot="author-band-video-play"]',
			motionSafe(raw({ transition: "scale 200ms" })),
		),
		when(
			'&:is(:hover, :focus-visible) > [data-slot="author-band-video-play"]',
			raw({ scale: "1.06" }),
		),
	]);
}
