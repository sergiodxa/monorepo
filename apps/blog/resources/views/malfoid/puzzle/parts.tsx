/**
 * The pieces every Malfoid Puzzle page is drawn from: the wordmark and header, the App Store
 * call that stays a "coming soon" note until the listing is live, and the
 * game's screenshots and illustrations, served as WebP from `/apps/malfoid/puzzle/` in `public/`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { block, gap, hstack, shrink } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is, maxIs, mi, pb, pi } from "@sdxc/u/size";
import { focusVisible } from "@sdxc/u/state";
import { font, text, weight } from "@sdxc/u/typography";
import { PhoneFrame, screenCorners } from "@sdxc/ui/landing";

import type { PageLocale } from "~/app/services/page-locale";
import type { PuzzleArtwork, PuzzleCopy, PuzzleScreen } from "~/resources/content/malfoid/puzzle";

import { puzzleAppStoreUrl } from "~/config/malfoid-puzzle";
import { AppStoreBadge } from "~/resources/views/app-pages/app-store-badge";
import { QuietLink } from "~/resources/views/app-pages/footer";
import { inLocale } from "~/resources/views/malfoid/parts";
import routes from "~/routes/web";

/** Where the game's optimised images are served from. */
export const PUZZLE_ASSETS = "/apps/malfoid/puzzle";

/** The screenshot folder of each page language: Spanish pages show the app in Spanish. */
const SCREEN_FOLDERS: Record<PageLocale, string> = { en: "en", "es-AR": "es-AR" };

/**
 * The landing's address in `locale`.
 *
 * @param locale The language to link.
 * @returns The landing's path, bare in English.
 */
export function puzzleHref(locale: PageLocale = "en"): string {
	return inLocale(routes.malfoidPuzzle.landing.href(), locale);
}

namespace Chrome {
	/** Props of the header and wordmark. */
	export interface Props {
		copy: PuzzleCopy;
	}
}

/**
 * The wordmark linking home in the page's language: the game's icon, a tile grid over
 * Malfoid's face, beside its name in the display serif; a phone narrower than 24rem shows
 * the icon alone, so the header never shortens the name to the sticker pack's.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the link.
 */
export function PuzzleWordmark(handle: Handle<Chrome.Props>) {
	return () => (
		<a
			href={puzzleHref(handle.props.copy.locale)}
			aria-label={handle.props.copy.chrome.home}
			mix={[
				hstack({ gap: 2.5, align: "center" }),
				fg("neutral.emphasis"),
				raw({ textDecoration: "none" }),
				font("display"),
				text("xl"),
				weight("semibold"),
				focusVisible(raw({ outline: "2px solid currentColor", outlineOffset: "4px" })),
			]}
		>
			<img
				src={`${PUZZLE_ASSETS}/branding/icon-192.webp`}
				alt=""
				width={36}
				height={36}
				mix={[block(), shrink(0), rounded("md")]}
			/>
			<span mix={[raw({ "@media (max-width: 24rem)": { display: "none" } })]}>Malfoid Puzzle</span>
		</a>
	);
}

/**
 * The header: the wordmark home, then Support and Privacy, which fit beside it at 320px
 * without a menu. Every link keeps the page's language.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the header.
 */
export function PuzzleHeader(handle: Handle<{ copy: PuzzleCopy }>) {
	return () => {
		let { copy } = handle.props;
		return (
			<header mix={[pi(4), at("md", pi(6))]}>
				<nav
					aria-label={copy.chrome.navLabel}
					mix={[
						hstack({ gap: 4, align: "center", justify: "between" }),
						maxIs("72rem"),
						mi("auto"),
						pb(4),
					]}
				>
					<PuzzleWordmark copy={copy} />
					<span mix={[hstack({ gap: 4, align: "center" }), text("sm"), at("sm", gap(5))]}>
						<QuietLink
							href={inLocale(routes.malfoidPuzzle.support.index.href(), copy.locale)}
							label={copy.chrome.support}
						/>
						<QuietLink
							href={inLocale(routes.malfoidPuzzle.privacy.href(), copy.locale)}
							label={copy.chrome.privacy}
						/>
					</span>
				</nav>
			</header>
		);
	};
}

/**
 * The download call: Apple's badge once the listing is live, and before then a quiet
 * "Coming soon" note that reads as a status, so nobody taps a listing that answers 404.
 *
 * @param handle Runtime handle carrying the page's words and, in tests, the listing's URL.
 * @returns The render function producing the badge or the note.
 */
export function PuzzleAppStoreCall(handle: Handle<{ copy: PuzzleCopy; href?: string | null }>) {
	return () => {
		let { copy } = handle.props;
		let href = handle.props.href === undefined ? puzzleAppStoreUrl() : handle.props.href;
		return (
			<AppStoreBadge
				href={href}
				label={href ? copy.appStore.available : copy.appStore.soon}
				language={copy.locale === "es-AR" ? "es-mx" : "en-us"}
			/>
		);
	};
}

namespace PuzzlePhone {
	/** Props of one framed screenshot. */
	export interface Props {
		screen: PuzzleScreen;
		copy: PuzzleCopy;
		/** The `sizes` the browser picks a file with, the phone's rendered width. */
		sizes: string;
	}
}

/**
 * A real, unretouched iPhone screenshot in the phone bezel, in the page's language, at 400 or
 * 800 pixels wide by what the phone's width needs. It loads lazily: no screenshot sits in the
 * first viewport.
 *
 * @param handle Runtime handle carrying the screen, the page's words and the sizes.
 * @returns The render function producing the framed screenshot.
 */
export function PuzzlePhone(handle: Handle<PuzzlePhone.Props>) {
	return () => {
		let { copy, screen, sizes } = handle.props;
		let base = `${PUZZLE_ASSETS}/screenshots/${SCREEN_FOLDERS[copy.locale]}/${screen}`;
		return (
			<PhoneFrame>
				<img
					src={`${base}-800.webp`}
					srcSet={`${base}-400.webp 400w, ${base}-800.webp 800w`}
					sizes={sizes}
					alt={copy.screens[screen]}
					width={800}
					height={1740}
					loading="lazy"
					decoding="async"
					mix={[block(), is("full"), raw({ blockSize: "auto" }), screenCorners()]}
				/>
			</PhoneFrame>
		);
	};
}

namespace PuzzleArt {
	/** Props of one illustration. */
	export interface Props {
		art: PuzzleArtwork;
		copy: PuzzleCopy;
		/** The `sizes` the browser picks a file with, the tile's rendered width. */
		sizes: string;
	}
}

/**
 * One of the game's illustrations as it ships, uncropped and unmirrored, at 360 or 720 pixels
 * wide: a web derivative of the bundled JPEG, never the full-size original.
 *
 * @param handle Runtime handle carrying the illustration, the page's words and the sizes.
 * @returns The render function producing the image.
 */
export function PuzzleArt(handle: Handle<PuzzleArt.Props>) {
	return () => {
		let { art, copy, sizes } = handle.props;
		let base = `${PUZZLE_ASSETS}/artwork/${art}`;
		return (
			<img
				src={`${base}-720.webp`}
				srcSet={`${base}-360.webp 360w, ${base}-720.webp 720w`}
				sizes={sizes}
				alt={copy.scenes.alt[art]}
				width={720}
				height={1200}
				loading="lazy"
				decoding="async"
				mix={[
					block(),
					is("full"),
					raw({ blockSize: "auto", aspectRatio: "3 / 5", objectFit: "cover" }),
					rounded("lg"),
				]}
			/>
		);
	};
}
