/**
 * The bands that turn interest into a download: what households say, the two plans,
 * the questions people ask before switching, and the closing call with the store badges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ChevronDownIcon, MonitorIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { Accordion, LinkButton } from "@sdxc/ui";
import {
	CheckList,
	CheckRow,
	ClosingCta,
	FaqBand,
	LandingHeader,
	PricingBand,
	TestimonialBand,
} from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { renderNearView } from "~/resources/views/demos/near-view";
import { StoreBadges } from "~/resources/views/demos/rooftree/store-badges";

/** What households say: the first leads large, the rest fill the carousel in order. */
const STORIES = [
	{
		name: "Priya Raman",
		jobTitle: "Parent of three, Leeds",
		avatar: "PR",
		hue: 38,
		quote: (
			<>
				We used to send <strong>forty messages a week</strong> about milk. Now we send none, and
				nobody buys a second bag.
			</>
		),
	},
	{
		name: "Tomás Herrera",
		jobTitle: "Shares a flat with four",
		avatar: "TH",
		hue: 235,
		quote: (
			<>
				The rota ended the bathroom argument. It just says whose week it is and{" "}
				<strong>everyone accepts the app</strong>.
			</>
		),
	},
	{
		name: "Hannah Brooks",
		jobTitle: "Cares for her father",
		avatar: "HB",
		hue: 160,
		quote: (
			<>
				My brother lives two hours away and still sees the pharmacy list.{" "}
				<strong>We finally split the load</strong> without keeping score.
			</>
		),
	},
	{
		name: "Kofi Mensah",
		jobTitle: "Android in an iPhone family",
		avatar: "KM",
		hue: 92,
		quote: (
			<>
				Every shared-list app I tried left me out. This one works the same on my phone as on theirs.
			</>
		),
	},
	{
		name: "Elif Demir",
		jobTitle: "Plans dinners for six",
		avatar: "ED",
		hue: 0,
		quote: (
			<>
				I plan Sunday night, tap once, and the list is done.{" "}
				<strong>That tap saves me an hour</strong> every week.
			</>
		),
	},
	{
		name: "Sam Whitaker",
		jobTitle: "Dad and occasional cook",
		avatar: "SW",
		hue: 292,
		quote: <>The evening summary is the only notification I haven't turned off.</>,
	},
] as const;

/** Questions people ask before switching, split into the two accordion columns. */
const QUESTIONS = [
	[
		[
			"Does everyone need an account?",
			"Each person signs in once, with an email or a phone number. Children under 13 join through a parent and get a kid account with no email of its own.",
		],
		[
			"What happens to our lists if we stop paying?",
			"Nothing is deleted. You move back to the free plan, keep every list and rota, and meal plans become read-only until you renew.",
		],
		[
			"Can we use it without signal?",
			"Yes. Rooftree keeps the household's data on each device and syncs the changes when the connection returns. Two people editing the same item offline are merged by the latest tick.",
		],
	],
	[
		[
			"Is Rooftree really end-to-end encrypted?",
			"Lists, rotas, plans and calendar entries are encrypted on your devices with the household key. Our servers relay and store only ciphertext they cannot read.",
		],
		[
			"How do we move over from paper or another app?",
			"Paste any list and Rooftree splits it into rows, or import a calendar file. Most households are fully moved over within an evening.",
		],
		[
			"Do you offer a family discount?",
			"Plus is priced per household, not per person, so a family of six pays the same as a couple. Students and shared flats get the yearly plan at half price.",
		],
	],
] as const;

/**
 * A speaker's initials on a pastel disc in their own hue, filling the band's avatar circle,
 * with deep ink of the same hue so the letters clear 6:1.
 *
 * @param handle Runtime handle carrying the initials and hue.
 * @returns The render function producing the disc.
 */
function StoryAvatar(handle: Handle<{ initials: string; hue: number }>) {
	return () => (
		<span
			mix={[
				raw({
					display: "grid",
					placeItems: "center",
					inlineSize: "100%",
					blockSize: "100%",
					fontWeight: "700",
					color: `oklch(0.33 0.1 ${handle.props.hue})`,
					backgroundColor: `oklch(0.87 0.085 ${handle.props.hue})`,
				}),
			]}
		>
			{handle.props.initials}
		</span>
	);
}

/**
 * The testimonials band: the strongest story set large on the inverted card, then the
 * other five in a row that scrolls and snaps sideways, the way a store's reviews read;
 * the row's cards take a lift shallow enough that the scrolling track never clips it.
 *
 * @returns The render function producing the band.
 */
export function Stories() {
	let [lead, ...rest] = STORIES;
	return () => (
		<TestimonialBand id="stories" mix={[renderNearView(670)]} tone="tinted" layout="carousel">
			<LandingHeader>
				<LandingHeader.Eyebrow>Households</LandingHeader.Eyebrow>
				<LandingHeader.Title>Fewer messages about milk</LandingHeader.Title>
				<LandingHeader.Description>
					What people told us after their first month of sharing one list.
				</LandingHeader.Description>
			</LandingHeader>
			<TestimonialBand.Quote variant="featured">
				<TestimonialBand.Text>{lead.quote}</TestimonialBand.Text>
				<TestimonialBand.Caption>
					<TestimonialBand.Avatar>
						<StoryAvatar initials={lead.avatar} hue={lead.hue} />
					</TestimonialBand.Avatar>
					<TestimonialBand.Name>{lead.name}</TestimonialBand.Name>
					<TestimonialBand.JobTitle>{lead.jobTitle}</TestimonialBand.JobTitle>
				</TestimonialBand.Caption>
			</TestimonialBand.Quote>
			<TestimonialBand.Quotes
				aria-label="More household stories"
				mix={[
					raw({
						"--ui-shadow-surface":
							"0 0 0 1px oklch(0.3 0.1 290 / 0.06), 0 1px 2px oklch(0.3 0.1 290 / 0.08)",
					}),
				]}
			>
				{rest.map((story) => (
					<TestimonialBand.Quote key={story.name}>
						<TestimonialBand.Text>{story.quote}</TestimonialBand.Text>
						<TestimonialBand.Caption>
							<TestimonialBand.Avatar>
								<StoryAvatar initials={story.avatar} hue={story.hue} />
							</TestimonialBand.Avatar>
							<TestimonialBand.Name>{story.name}</TestimonialBand.Name>
							<TestimonialBand.JobTitle>{story.jobTitle}</TestimonialBand.JobTitle>
						</TestimonialBand.Caption>
					</TestimonialBand.Quote>
				))}
			</TestimonialBand.Quotes>
		</TestimonialBand>
	);
}

/**
 * The pricing band: a free plan that covers a small household for good, and Plus,
 * priced per household rather than per person.
 *
 * @returns The render function producing the band.
 */
export function Pricing() {
	return () => (
		<PricingBand id="pricing" mix={[renderNearView(730, 1160)]} tone="tinted" columns={2}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Pricing</LandingHeader.Eyebrow>
				<LandingHeader.Title>Free for most homes</LandingHeader.Title>
				<LandingHeader.Description>
					Start free and stay there if it fits. <strong>Plus is priced per household</strong>,
					however many people live in it.
				</LandingHeader.Description>
			</LandingHeader>
			<PricingBand.Plans>
				<PricingBand.Plan>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Free</PricingBand.Name>
					</PricingBand.PlanHeader>
					<PricingBand.Price>
						$0<PricingBand.Period>forever</PricingBand.Period>
					</PricingBand.Price>
					<PricingBand.Description>
						Everything a couple or a small flat needs to share.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>Up to 4 people</CheckRow>
						<CheckRow>Unlimited lists and chores</CheckRow>
						<CheckRow>Shared calendar</CheckRow>
						<CheckRow>Works offline on every device</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<LinkButton href="#download" variant="surface" mix={[landingCtaChrome()]}>
							Download free
						</LinkButton>
					</PricingBand.Action>
				</PricingBand.Plan>
				<PricingBand.Plan featured>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Plus</PricingBand.Name>
						<span>Most households</span>
					</PricingBand.PlanHeader>
					<PricingBand.Price>
						$4<PricingBand.Period>/month, billed yearly</PricingBand.Period>
					</PricingBand.Price>
					<PricingBand.Description>
						For bigger families and homes that plan the whole week.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>Unlimited people and kid accounts</CheckRow>
						<CheckRow>Meal plans that fill the list</CheckRow>
						<CheckRow>Reminders by place</CheckRow>
						<CheckRow>Two years of history and receipts</CheckRow>
						<CheckRow>Priority help from a person</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<LinkButton href="#download" color="brand" mix={[landingCtaChrome()]}>
							Try Plus free for 30 days
						</LinkButton>
					</PricingBand.Action>
				</PricingBand.Plan>
			</PricingBand.Plans>
		</PricingBand>
	);
}

/**
 * The questions band: six answers as soft cards in two accordion columns whose items
 * share a name per column, so opening one question closes the one before it.
 *
 * @returns The render function producing the band.
 */
export function Questions() {
	return () => (
		<FaqBand id="faq" columns={2} mix={[raw({ "--ui-landing-faq-gap": "0.75rem" })]}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Questions</LandingHeader.Eyebrow>
				<LandingHeader.Title>Before you switch</LandingHeader.Title>
			</LandingHeader>
			<FaqBand.Questions>
				{QUESTIONS.map((column, index) => (
					<Accordion
						key={index}
						mix={[
							raw({
								"--ui-neutral-border": "transparent",
								display: "flex",
								flexDirection: "column",
								gap: "var(--ui-landing-faq-gap)",
							}),
						]}
					>
						{column.map(([question, answer]) => (
							<Accordion.Item
								key={question}
								name={`rooftree-faq-${index}`}
								mix={[
									raw({
										paddingInline: "1.25rem",
										borderRadius: "1.25rem",
										backgroundColor: "var(--ui-surface-raised)",
										boxShadow: "var(--ui-shadow-surface)",
									}),
								]}
							>
								<Accordion.Trigger>
									{question}
									<ChevronDownIcon data-slot="icon" aria-hidden="true" />
								</Accordion.Trigger>
								<Accordion.Content>
									<p>{answer}</p>
								</Accordion.Content>
							</Accordion.Item>
						))}
					</Accordion>
				))}
			</FaqBand.Questions>
		</FaqBand>
	);
}

/**
 * The closing call on an inset brand panel: both store badges and the desktop download,
 * the last thing a reader sees before the footer.
 *
 * @returns The render function producing the band.
 */
export function Download() {
	return () => (
		<ClosingCta id="download" tone="brand" inset>
			<LandingHeader layout="center">
				<LandingHeader.Title>Bring everyone onto one list tonight</LandingHeader.Title>
				<LandingHeader.Description>
					Download it, invite the household with a link, and the next shop is already shared.
				</LandingHeader.Description>
				<LandingHeader.Actions>
					<StoreBadges align="center">
						<LinkButton href="#platforms" variant="surface" mix={[landingCtaChrome()]}>
							<MonitorIcon size={16} /> Mac & Windows
						</LinkButton>
					</StoreBadges>
				</LandingHeader.Actions>
			</LandingHeader>
		</ClosingCta>
	);
}
