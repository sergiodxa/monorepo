/**
 * The band of Wakaba's landing with the small things, each beside the screen that shows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { block, gap, grid, gridTemplate, repeat, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is, m, p, pbe, pbs, pi } from "@sdxc/u/size";
import { font, leading, text, weight } from "@sdxc/u/typography";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { nearView } from "~/resources/views/app-pages/near-view";
import { copyOf, WAKABA_ASSETS } from "~/resources/views/wakaba/parts";

/**
 * The smaller features, each with the real screen that shows it, the block it sits on and the
 * part of the screen the card shows. The languages card shows the app in the page's other
 * language, since a reader already sees their own on every other screen.
 */
const DETAILS = [
	{ key: "kanji-index", screen: "kanji-index", dark: true, tint: "tengu", focus: "0%" },
	{ key: "particle", screen: "particle", dark: true, tint: "kitsune", focus: "0%" },
	{ key: "phrases", screen: "phrases", dark: true, tint: "sky", focus: "0%" },
	{ key: "kana-tables", screen: "hiragana", dark: false, tint: "plum", focus: "0%" },
	{ key: "languages", screen: "flashcards-water", dark: true, tint: "oni", focus: "55%" },
	{ key: "add-word", screen: "add-word", dark: true, tint: "tanuki", focus: "0%" },
] as const;

namespace DetailScreen {
	/** Props of one bento card's screen. */
	export interface Props {
		screen: string;
		/** Whether the screen was shot in both appearances, as `-light` and `-dark` files. */
		dark: boolean;
		/** The folder of the language the capture was shot in. */
		captures: "en" | "es";
		/** Which part of the screen the card shows, as a vertical position. */
		focus: string;
		alt: string;
	}
}

/**
 * The real screen leading a bento card: the top of a full screenshot cropped to one height
 * and fading out below, in the visitor's appearance when the screen was shot in both.
 *
 * @param handle Runtime handle carrying the screen, its crop and its alt text.
 * @returns The render function producing the screen.
 */
function DetailScreen(handle: Handle<DetailScreen.Props>) {
	return () => {
		let { alt, captures, dark, focus, screen } = handle.props;
		let file = `${WAKABA_ASSETS}/screenshots/${captures}/${screen}`;

		return (
			<div mix={[raw({ paddingInline: "12%", paddingBlockStart: "1.5rem" })]}>
				<picture>
					{dark ? (
						<source
							media="(prefers-color-scheme: dark)"
							srcSet={`${file}-dark.webp`}
							width={560}
							height={1218}
						/>
					) : null}
					<img
						src={dark ? `${file}-light.webp` : `${file}.webp`}
						alt={alt}
						width={560}
						height={1218}
						loading="lazy"
						decoding="async"
						mix={[
							block(),
							is("full"),
							raw({
								blockSize: "14rem",
								objectFit: "cover",
								objectPosition: `50% ${focus}`,
								borderRadius: "1.25rem 1.25rem 0 0",
								maskImage: "linear-gradient(to bottom, black 70%, transparent)",
							}),
						]}
					/>
				</picture>
			</div>
		);
	};
}

/** The capture folder of the language a page is not written in. */
function otherCaptures(captures: "en" | "es"): "en" | "es" {
	return captures === "en" ? "es" : "en";
}

/**
 * The small things as a bento: six colour blocks, each led by the top of the real screen
 * that shows the feature, fading out below, and shown at every width so a phone reader sees
 * the screens too.
 *
 * @returns The render function producing the band.
 */
export function Details(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<LandingSection id="details" mix={[nearView(1100)]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t.details.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.details.title}</LandingHeader.Title>
					{t.details.description ? (
						<LandingHeader.Description>{t.details.description}</LandingHeader.Description>
					) : null}
				</LandingHeader>
				<ul
					mix={[
						grid(),
						gap(4),
						m(0),
						p(0),
						raw({ listStyle: "none" }),
						at("md", gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") })),
						at("xl", gridTemplate({ columns: repeat(3, "minmax(0, 1fr)") })),
					]}
				>
					{DETAILS.map((detail) => (
						<li
							key={detail.key}
							mix={[
								vstack({ gap: 2, align: "stretch" }),
								pbe(6),
								rounded("xl"),
								raw({ overflow: "hidden", backgroundColor: `var(--wakaba-${detail.tint})` }),
							]}
						>
							<DetailScreen
								screen={detail.screen}
								dark={detail.dark}
								captures={detail.key === "languages" ? otherCaptures(t.captures) : t.captures}
								focus={detail.focus}
								alt={t.details.items[detail.key].alt}
							/>
							<p
								mix={[
									m(0),
									pi(6),
									pbs(2),
									font("display"),
									text("xl"),
									weight("bold"),
									leading("tight"),
								]}
							>
								{t.details.items[detail.key].title}
							</p>
							<p mix={[m(0), pi(6), text("sm"), fg("neutral"), leading("relaxed")]}>
								{t.details.items[detail.key].body}
							</p>
						</li>
					))}
				</ul>
			</LandingSection>
		);
	};
}
