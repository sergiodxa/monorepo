/**
 * The enrol band that ends Centered's page, where every plan's button lands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { weight } from "@sdxc/u/typography";
import { Link, LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { FREE_LESSONS, MODULES } from "~/resources/views/demos/centered/data";
import {
	COHORT_PRICE,
	COHORT_START,
	SEAT_PRICE,
	SELF_PACED_PRICE,
} from "~/resources/views/demos/centered/pricing";

/**
 * The enrol band: the same call as the hero, the three prices in one line, and the free
 * lessons as the way to try first.
 *
 * @returns The render function producing the band.
 */
export function CourseClosing() {
	return () => (
		<ClosingCta id="enroll" tone="inverse" inset>
			<LandingHeader layout="center">
				<LandingHeader.Eyebrow>Enroll</LandingHeader.Eyebrow>
				<LandingHeader.Title>Six modules from now, a jar with a lid that fits</LandingHeader.Title>
				<LandingHeader.Description>
					{`Self-paced $${SELF_PACED_PRICE}, the ${COHORT_START} cohort $${COHORT_PRICE}, team seats $${SEAT_PRICE} each. Every one comes with ${MODULES.length} pieces to make and 30 days to change your mind.`}
				</LandingHeader.Description>
				<LandingHeader.Actions>
					<LinkButton href="#pricing" color="brand" mix={[landingCtaChrome()]}>
						Enroll from ${SELF_PACED_PRICE}
					</LinkButton>
					<Link href="#curriculum" color="neutral" mix={[weight("medium")]}>
						Watch {FREE_LESSONS} lessons free
					</Link>
				</LandingHeader.Actions>
			</LandingHeader>
		</ClosingCta>
	);
}
