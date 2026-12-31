/**
 * The first screen of Encore's landing: the promise, the App Store badge, and the game on its
 * stage with two phones fanned behind it and a card at each side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { ArrowDownIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { hidden, hstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is } from "@sdxc/u/size";
import { LinkButton } from "@sdxc/ui";
import { LandingHeader, LandingHero } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { PlayingCard } from "~/resources/views/encore/card";
import { Backdrop } from "~/resources/views/encore/landing/backdrop";
import { AppStoreCall, copyOf, DeckCard, Phone } from "~/resources/views/encore/parts";

/**
 * The first viewport: the campaign's promise as the `h1`, what the game is and what it costs,
 * the App Store badge, and the game on its stage.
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
					<LandingHeader.Description>{t.hero.description}</LandingHeader.Description>
					<LandingHeader.Actions>
						<span
							mix={[
								hstack({ gap: 3, align: "center", justify: "center" }),
								raw({ flexWrap: "wrap" }),
							]}
						>
							<AppStoreCall />
							<LinkButton href="#round" variant="surface" mix={[landingCtaChrome()]}>
								{t.hero.tour}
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
 * The hero's stage: the revealed challenge in front, the face-down card and a combined
 * challenge fanned behind it once the stage is wide enough, on the game's own backdrop; on a
 * wide stage two drawn cards, one face down and one face up, stand on either side.
 *
 * @returns The render function producing the stage.
 */
function HeroStage() {
	return () => (
		<div mix={[raw({ containerType: "inline-size", containerName: "encore-hero" }), is("full")]}>
			<div
				mix={[
					raw({
						"--phone": "min(16.5rem, 64cqi)",
						position: "relative",
						isolation: "isolate",
						overflow: "hidden",
						blockSize: "calc(var(--phone) * 1.62)",
						paddingBlockStart: "1.75rem",
						borderRadius: "2rem",
					}),
				]}
			>
				<Backdrop />
				<div mix={[hstack({ gap: 0, align: "start", justify: "center" })]}>
					<FannedPhone side="start">
						<Phone screen="card-back" eager />
					</FannedPhone>
					<div mix={[raw({ inlineSize: "var(--phone)", flexShrink: "0", zIndex: "1" })]}>
						<Phone screen="challenge" eager />
					</div>
					<FannedPhone side="end">
						<Phone screen="generated" eager />
					</FannedPhone>
				</div>
				<StageCard side="start">
					<PlayingCard faceDown />
				</StageCard>
				<StageCard side="end">
					<DeckCard card="a001" />
				</StageCard>
			</div>
		</div>
	);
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
						"encore-hero",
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

/**
 * A drawn card standing beside the phones, tilted outward, shown only once the stage is wide
 * enough to hold it clear of the fanned screens. Decorative: the phones carry the screens.
 *
 * @param handle Runtime handle carrying the side and the card.
 * @returns The render function producing the card.
 */
function StageCard(handle: Handle<{ side: "start" | "end"; children: RemixNode }>) {
	return () => {
		let start = handle.props.side === "start";
		return (
			<div
				aria-hidden="true"
				mix={[
					raw({
						display: "none",
						position: "absolute",
						zIndex: "2",
						inlineSize: "min(12rem, 15cqi)",
						insetBlockStart: start ? "34%" : "26%",
						insetInlineStart: start ? "4%" : "auto",
						insetInlineEnd: start ? "auto" : "4%",
						rotate: start ? "-9deg" : "8deg",
						"@container encore-hero (min-width: 64rem)": { display: "block" },
					}),
				]}
			>
				{handle.props.children}
			</div>
		);
	};
}
