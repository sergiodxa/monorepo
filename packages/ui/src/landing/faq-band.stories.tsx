/**
 * A landing's questions under a chapter header: in two columns with one answer open, and as one
 * list on a tinted band.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { ChevronDownIcon } from "@sdxc/icons";

import { Accordion } from "../components/accordion.js";
import { HeadingScope } from "../components/heading-scope.js";
import { StoryPage } from "../test/story-page.js";

import { FaqBand } from "./faq-band.js";
import { LandingHeader } from "./landing-header.js";

export default {
	twoColumns: () => (
		<StoryPage>
			<HeadingScope>
				<FaqBand columns={2}>
					<LandingHeader>
						<LandingHeader.Title>Questions</LandingHeader.Title>
					</LandingHeader>
					<FaqBand.Questions>
						<Accordion>
							<Accordion.Item name="faq" open>
								<Accordion.Trigger>
									How often do checks run?
									<ChevronDownIcon data-slot="icon" aria-hidden="true" />
								</Accordion.Trigger>
								<Accordion.Content>
									<p>Every thirty seconds on paid plans, every five minutes on the free one.</p>
								</Accordion.Content>
							</Accordion.Item>
							<Accordion.Item name="faq">
								<Accordion.Trigger>
									Where do probes run from?
									<ChevronDownIcon data-slot="icon" aria-hidden="true" />
								</Accordion.Trigger>
								<Accordion.Content>
									<p>Six regions across North America, Europe and Asia.</p>
								</Accordion.Content>
							</Accordion.Item>
						</Accordion>
						<Accordion>
							<Accordion.Item name="faq">
								<Accordion.Trigger>
									Can I use my own domain?
									<ChevronDownIcon data-slot="icon" aria-hidden="true" />
								</Accordion.Trigger>
								<Accordion.Content>
									<p>Yes, point a CNAME at your status page and the certificate follows.</p>
								</Accordion.Content>
							</Accordion.Item>
							<Accordion.Item name="faq">
								<Accordion.Trigger>
									Is there a free plan?
									<ChevronDownIcon data-slot="icon" aria-hidden="true" />
								</Accordion.Trigger>
								<Accordion.Content>
									<p>Five monitors and one status page, with no card required.</p>
								</Accordion.Content>
							</Accordion.Item>
						</Accordion>
					</FaqBand.Questions>
				</FaqBand>
			</HeadingScope>
		</StoryPage>
	),
	oneList: () => (
		<StoryPage>
			<HeadingScope>
				<FaqBand tone="tinted">
					<LandingHeader layout="center">
						<LandingHeader.Eyebrow>Support</LandingHeader.Eyebrow>
						<LandingHeader.Title>Questions</LandingHeader.Title>
					</LandingHeader>
					<FaqBand.Questions>
						<Accordion>
							<Accordion.Item name="faq">
								<Accordion.Trigger>
									How often do checks run?
									<ChevronDownIcon data-slot="icon" aria-hidden="true" />
								</Accordion.Trigger>
								<Accordion.Content>
									<p>Every thirty seconds on paid plans, every five minutes on the free one.</p>
								</Accordion.Content>
							</Accordion.Item>
							<Accordion.Item name="faq">
								<Accordion.Trigger>
									Where do probes run from?
									<ChevronDownIcon data-slot="icon" aria-hidden="true" />
								</Accordion.Trigger>
								<Accordion.Content>
									<p>Six regions across North America, Europe and Asia.</p>
								</Accordion.Content>
							</Accordion.Item>
							<Accordion.Item name="faq">
								<Accordion.Trigger>
									Can I use my own domain?
									<ChevronDownIcon data-slot="icon" aria-hidden="true" />
								</Accordion.Trigger>
								<Accordion.Content>
									<p>Yes, point a CNAME at your status page and the certificate follows.</p>
								</Accordion.Content>
							</Accordion.Item>
							<Accordion.Item name="faq">
								<Accordion.Trigger>
									Is there a free plan?
									<ChevronDownIcon data-slot="icon" aria-hidden="true" />
								</Accordion.Trigger>
								<Accordion.Content>
									<p>Five monitors and one status page, with no card required.</p>
								</Accordion.Content>
							</Accordion.Item>
						</Accordion>
					</FaqBand.Questions>
				</FaqBand>
			</HeadingScope>
		</StoryPage>
	),
} satisfies Stories;
