/**
 * Copy beside media: checked claims next to a window that runs off the page's edge, and plain
 * copy next to a wider picture. A narrow column stacks both.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { p } from "@sdxc/u/size";
import { font, text, weight } from "@sdxc/u/typography";

import { Badge } from "../components/badge.js";
import { displayHeading } from "../styles/landing.js";
import { storyPhoto, StoryPage } from "../test/story-page.js";

import { LandingSection } from "./landing-section.js";
import { ProductFrame } from "./product-frame.js";
import { Split } from "./split.js";

/** The incident the window shows, oldest entry first. */
const TIMELINE = [
	{ time: "14:02", event: "Latency above 800 ms p95 from fra and ams" },
	{ time: "14:03", event: "Paged Dana Ruiz (primary on-call)" },
	{ time: "14:05", event: "Acknowledged · status page set to Investigating" },
	{ time: "14:19", event: "Rolled back api@4.18.2 in eu-west" },
] as const;

export default {
	checksAndBleed: () => (
		<StoryPage>
			<LandingSection mix={css({ overflowX: "clip" })}>
				<Split lean="copy">
					<Split.Copy checks>
						<p mix={[text("base"), fg("neutral"), css({ margin: 0 })]}>
							Every incident writes its own timeline, so the postmortem starts half done.
						</p>
						<ul>
							<li>Status changes posted as they happen</li>
							<li>Responders and acknowledgements recorded</li>
							<li>One link to share with customers</li>
						</ul>
					</Split.Copy>
					<Split.Media bleed="end">
						<ProductFrame>
							<ProductFrame.Chrome>
								<ProductFrame.Lights />
								<ProductFrame.Title>Elevated API latency in eu-west</ProductFrame.Title>
							</ProductFrame.Chrome>
							<ProductFrame.Body>
								<div mix={[vstack({ gap: 3, align: "stretch" }), p(5)]}>
									<span>
										<Badge color="warning" variant="secondary">
											Investigating
										</Badge>
									</span>
									<ol
										mix={[
											vstack({ gap: 2, align: "stretch" }),
											css({ listStyle: "none", margin: 0, padding: 0 }),
										]}
									>
										{TIMELINE.map((entry) => (
											<li key={entry.time} mix={hstack({ gap: 3, align: "baseline" })}>
												<span mix={[font("mono"), text("xs"), fg("neutral.muted")]}>
													{entry.time}
												</span>
												<span mix={[text("sm"), weight("medium"), fg("neutral.emphasis")]}>
													{entry.event}
												</span>
											</li>
										))}
									</ol>
								</div>
							</ProductFrame.Body>
						</ProductFrame>
					</Split.Media>
				</Split>
			</LandingSection>
		</StoryPage>
	),
	widerPicture: () => (
		<StoryPage>
			<LandingSection>
				<Split lean="media">
					<Split.Copy>
						<h2 mix={displayHeading(3)}>A cabin two hours from the city</h2>
						<p>
							Wake up over the valley, light the stove, and leave the phone in the drawer by the
							door.
						</p>
					</Split.Copy>
					<Split.Media>
						<img
							src={storyPhoto(150)}
							alt="A valley at dawn"
							mix={css({ display: "block", inlineSize: "100%", borderRadius: "0.75rem" })}
						/>
					</Split.Media>
				</Split>
			</LandingSection>
		</StoryPage>
	),
} satisfies Stories;
