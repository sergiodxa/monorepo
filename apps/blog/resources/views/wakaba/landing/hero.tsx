/**
 * The first screen of Wakaba's landing: the promise, the App Store badge, and three of the app's
 * screens with a card floating at each side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { ArrowDownIcon } from "@sdxc/icons";
import { keyframes } from "@sdxc/u/animation";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { block, container, hidden, hstack, shrink, vstack } from "@sdxc/u/layout";
import { at, motionSafe } from "@sdxc/u/responsive";
import { is, pi } from "@sdxc/u/size";
import { font, leading, text, weight } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";
import { LandingHeader, LandingHero, MotionLoop } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { AppStoreCall, copyOf, Mascot, Phone, WAKABA_ASSETS } from "~/resources/views/wakaba/parts";

/**
 * The first viewport: the tagline as the `h1`, who the app is for and what it holds, the App
 * Store call, and three real screens rising out of a vermilion sun.
 *
 * @returns The render function producing the hero.
 */
export function Hero(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<LandingHero id="top" tone="plain">
				<LandingHero.Header layout="center">
					<LandingHeader.Eyebrow>{t.hero.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.hero.title}</LandingHeader.Title>
					{t.hero.description ? (
						<LandingHeader.Description>{t.hero.description}</LandingHeader.Description>
					) : null}
					<LandingHeader.Actions>
						<span
							mix={[
								hstack({ gap: 3, align: "center", justify: "center" }),
								raw({ flexWrap: "wrap" }),
							]}
						>
							<AppStoreCall />
							<LinkButton href="#bonsai" variant="surface" mix={[landingCtaChrome()]}>
								{t.hero.watch}
								<ArrowDownIcon size={16} aria-hidden="true" />
							</LinkButton>
						</span>
					</LandingHeader.Actions>
					<LandingHeader.Note>{t.hero.note}</LandingHeader.Note>
				</LandingHero.Header>
				<LandingHero.Media>
					<HeroStage />
				</LandingHero.Media>
			</LandingHero>
		);
	};
}

/**
 * A slow vertical drift for something floating in the hero, offset by `delay` so neighbours
 * never move together. It runs only for readers who allow motion.
 */
function drift(delay: string) {
	let name = "wakaba-drift";
	return [
		keyframes(name, {
			"0%, 100%": { translate: "0 0" },
			"50%": { translate: "0 -0.5rem" },
		}),
		motionSafe(
			raw({
				animationName: name,
				animationDuration: "6s",
				animationTimingFunction: "ease-in-out",
				animationIterationCount: "infinite",
				animationDelay: delay,
			}),
		),
	];
}

/**
 * The hero's picture: the learning path in front, a flashcard and a practice question fanned
 * behind it once the stage is wide enough, all real screens, over a vermilion sun cropped by
 * the stage's lower edge, with Kitsune and Tanuki beside them. On a wide stage the two
 * widgets' content floats past, paused by the frame's toggle.
 *
 * @returns The render function producing the stage.
 */
function HeroStage(handle: Handle) {
	return () => {
		let t = copyOf(handle).hero;
		return (
			<div mix={[container("wakaba-hero"), is("full"), raw({ marginBlockStart: "-1.5rem" })]}>
				<MotionLoop
					pauseLabel={t.pause}
					mix={[
						raw({
							"--phone": "min(16.5rem, 64cqi)",
							position: "relative",
							isolation: "isolate",
							overflow: "hidden",
							blockSize: "calc(var(--phone) * 1.62)",
							paddingBlockStart: "0.75rem",
							borderRadius: "2rem 2rem 0 0",
						}),
					]}
				>
					<div
						aria-hidden="true"
						mix={[
							raw({
								position: "absolute",
								zIndex: "-1",
								insetInline: "0",
								marginInline: "auto",
								insetBlockStart: "calc(var(--phone) * 0.2)",
								inlineSize: "min(100%, calc(var(--phone) * 2.6))",
								aspectRatio: "1",
								borderRadius: "50%",
								backgroundColor: "var(--app-stage)",
							}),
						]}
					/>
					<div mix={[hstack({ gap: 0, align: "start", justify: "center" })]}>
						<FannedPhone side="start">
							<Phone screen="flashcards-fish" eager />
						</FannedPhone>
						<div mix={[raw({ inlineSize: "var(--phone)", flexShrink: "0", zIndex: "1" })]}>
							<Phone screen="path-progress" eager />
						</div>
						<FannedPhone side="end">
							<Phone screen="practice" eager />
						</FannedPhone>
					</div>
					<div
						mix={[
							raw({
								position: "absolute",
								zIndex: "2",
								insetBlockEnd: "-0.5rem",
								insetInlineStart:
									"max(0rem, calc(50% - var(--phone) * 0.5 - min(9rem, 27cqi) * 0.72))",
								inlineSize: "min(9rem, 27cqi)",
							}),
						]}
					>
						<Mascot pose="kitsune-pointing" size="fill" tilt={-4} />
					</div>
					<div
						mix={[
							raw({
								position: "absolute",
								zIndex: "2",
								insetBlockEnd: "-0.5rem",
								insetInlineEnd:
									"max(0rem, calc(50% - var(--phone) * 0.5 - min(8rem, 24cqi) * 0.72))",
								inlineSize: "min(8rem, 24cqi)",
							}),
						]}
					>
						<Mascot pose="tanuki-wave" size="fill" tilt={5} />
					</div>
					<FloatingCard side="start">
						<picture mix={[block(), shrink(0), raw({ inlineSize: "2.75rem" })]}>
							<source
								media="(prefers-color-scheme: dark)"
								srcSet={`${WAKABA_ASSETS}/bonsai/dark/05-day-030.webp`}
								width={480}
								height={455}
							/>
							<img
								src={`${WAKABA_ASSETS}/bonsai/light/05-day-030.webp`}
								alt=""
								width={480}
								height={455}
								mix={[block(), is("full"), raw({ blockSize: "auto" })]}
							/>
						</picture>
						<span mix={[vstack({ gap: 0, align: "start" })]}>
							<span mix={[text("sm"), weight("semibold"), leading("snug")]}>{t.streak.title}</span>
							<span mix={[text("xs"), fg("neutral")]}>{t.streak.detail}</span>
						</span>
					</FloatingCard>
					<FloatingCard side="end">
						<span lang="ja" mix={[font("serif"), text("3xl"), fg("brand"), leading("none")]}>
							機
						</span>
						<span mix={[vstack({ gap: 0, align: "start" })]}>
							<span mix={[text("xs"), weight("semibold"), fg("brand")]}>{t.word.label}</span>
							<span mix={[text("sm"), weight("semibold"), leading("snug")]}>{t.word.reading}</span>
						</span>
					</FloatingCard>
				</MotionLoop>
			</div>
		);
	};
}

namespace FloatingCard {
	/** Props of a card floating beside the hero's phones. */
	export interface Props {
		/** Which side of the phones it floats on. */
		side: "start" | "end";
		children: RemixNode;
	}
}

/**
 * A raised card drifting beside the phones, shown once the stage is wide enough to hold it
 * clear of the fanned screens. Decorative: the widgets band shows the real captures.
 *
 * @param handle Runtime handle carrying the side and the card's content.
 * @returns The render function producing the card.
 */
function FloatingCard(handle: Handle<FloatingCard.Props>) {
	return () => {
		let start = handle.props.side === "start";
		return (
			<div
				aria-hidden="true"
				mix={[
					raw({
						display: "none",
						position: "absolute",
						zIndex: "3",
						insetBlockStart: start ? "30%" : "52%",
						insetInlineStart: start ? "3%" : "auto",
						insetInlineEnd: start ? "auto" : "3%",
						alignItems: "center",
						gap: "0.75rem",
						"@container wakaba-hero (min-width: 64rem)": { display: "flex" },
					}),
					pi(4),
					raw({
						paddingBlock: "0.75rem",
						borderRadius: "1.25rem",
						backgroundColor: "var(--app-card)",
						boxShadow: "0 0 0 1px rgb(60 40 20 / 0.06), 0 18px 36px -16px rgb(60 40 20 / 0.3)",
					}),
					drift(start ? "-1s" : "-4s"),
				]}
			>
				{handle.props.children}
			</div>
		);
	};
}

namespace FannedPhone {
	/** Props of a phone leaning out from behind the hero's front screen. */
	export interface Props {
		side: "start" | "end";
		children: RemixNode;
	}
}

/**
 * A phone tilted out from behind the front screen, shown from the `md` stage where the three
 * fit side by side; on a phone the front screen stands alone at a readable size.
 *
 * @param handle Runtime handle carrying the side and the phone.
 * @returns The render function producing the tilted phone.
 */
function FannedPhone(handle: Handle<FannedPhone.Props>) {
	return () => {
		let start = handle.props.side === "start";
		return (
			<div
				mix={[
					hidden(),
					at(
						"md",
						"wakaba-hero",
						raw({
							display: "block",
							flexShrink: "0",
							inlineSize: "var(--phone)",
							marginBlockStart: "calc(var(--phone) * 0.18)",
							marginInline: start ? "0 calc(var(--phone) * -0.12)" : "calc(var(--phone) * -0.12) 0",
							scale: "0.86",
							rotate: start ? "-6deg" : "6deg",
							transformOrigin: start ? "100% 0%" : "0% 0%",
						}),
					),
				]}
			>
				{handle.props.children}
			</div>
		);
	};
}
