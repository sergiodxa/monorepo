/**
 * Bands stacked into one ruled grid, with a mark at each corner, under a band without rails so
 * the edges they share are visible.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { text, weight } from "@sdxc/u/typography";

import { HeadingScope } from "../components/heading-scope.js";
import { StoryPage } from "../test/story-page.js";

import { LandingHeader } from "./landing-header.js";
import { LandingSection } from "./landing-section.js";
import { Rails } from "./rails.js";

/** What the row inside the rails lists. */
const FEATURES = [
	{ title: "Six regions", body: "Every URL is probed from six continents every thirty seconds." },
	{ title: "Two to agree", body: "A failure pages someone only when a second region confirms it." },
	{
		title: "One page",
		body: "Incidents post to your status page from the monitor that caught them.",
	},
] as const;

export default {
	stacked: () => (
		<StoryPage>
			<HeadingScope>
				<LandingSection>
					<LandingHeader>
						<LandingHeader.Eyebrow>Platform</LandingHeader.Eyebrow>
						<LandingHeader.Title>Built like infrastructure</LandingHeader.Title>
						<LandingHeader.Description>
							Rails frame the column, marks pin its corners.
						</LandingHeader.Description>
					</LandingHeader>
				</LandingSection>
				<Rails ruled marks="corners">
					<ul
						mix={css({
							display: "grid",
							gridTemplateColumns: "repeat(auto-fit, minmax(14rem, 1fr))",
							gap: "2rem",
							margin: 0,
							padding: 0,
							listStyle: "none",
						})}
					>
						{FEATURES.map((feature) => (
							<li key={feature.title}>
								<strong mix={[weight("medium"), fg("neutral.emphasis")]}>{feature.title}</strong>
								<p mix={[text("sm"), fg("neutral"), css({ margin: "0.25rem 0 0" })]}>
									{feature.body}
								</p>
							</li>
						))}
					</ul>
				</Rails>
				<Rails ruled marks="corners" spacing="compact">
					<p mix={[text("sm"), fg("neutral"), css({ margin: 0 })]}>
						Trusted by 1,200 on-call teams.
					</p>
				</Rails>
			</HeadingScope>
		</StoryPage>
	),
} satisfies Stories;
