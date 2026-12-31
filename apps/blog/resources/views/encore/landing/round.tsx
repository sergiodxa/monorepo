/**
 * The band of Encore's landing that explains a round as a guided tour, one move beside the screen
 * it produces.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { PathAutoplay } from "~/resources/components/path-autoplay";
import { GuidedTour } from "~/resources/views/app-pages/guided-tour";
import { nearView } from "~/resources/views/app-pages/near-view";
import { copyOf, Phone } from "~/resources/views/encore/parts";

/** The four moves of a round, each with its radio value and the screen it produces. */
const ROUND = [
	{ value: "reveal", screen: "card-back" },
	{ value: "sing", screen: "challenge" },
	{ value: "swipe", screen: "swipe" },
	{ value: "shuffle", screen: "shuffle" },
] as const;

/**
 * A round as a guided tour: tap, sing, swipe and shake, each beside its screen, the rail
 * advancing on its own while it is on screen.
 *
 * @returns The render function producing the band.
 */
export function Round(handle: Handle) {
	return () => {
		let t = copyOf(handle).tour;
		return (
			<LandingSection id="round" mix={[nearView(900)]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.title}</LandingHeader.Title>
					<LandingHeader.Description>
						{t.description}
						<PathAutoplay />
					</LandingHeader.Description>
				</LandingHeader>
				<GuidedTour
					name="encore-round"
					label={t.stageLabel}
					steps={ROUND.map((step, index) => ({
						value: step.value,
						title: t.steps[index]?.title ?? "",
						body: t.steps[index]?.body ?? "",
						screen: <Phone screen={step.screen} />,
					}))}
				/>
			</LandingSection>
		);
	};
}
