---
title: Build a landing page
description: Assemble a landing page from @sdxc/ui's landing patterns, give it your brand through tokens, and drop to the primitives when a band needs its own shape.
section:
    title: Interface
    order: 4.5
order: 2
lastUpdated: 2026-11-13
outcomes:
    - "How to stack a landing from hero, proof, feature, FAQ and closing bands"
    - "How to give the bands your brand through the landing tokens"
    - "How to build a band of your own from the landing primitives"
---

A landing page is a stack of full-width bands: a hero, a strip of proof, a few feature bands,
the questions people ask, and a closing call to action. [`@sdxc/ui`](/pkg/ui) ships each of
those as a pattern, plus the primitives they are built from, so a page is mostly choosing
bands and passing them copy. The library ships no copy of its own: every string on the page
is a prop or a child you pass.

```bash
npm add @sdxc/icons @sdxc/ui remix
```

The bands use the same stylesheets as every other `@sdxc/ui` component, imported once from the
document layout. [Build the interface with remix/component](/docs/building-remix-apps/interface-with-remix-ui)
sets those up; this guide starts from a page that already renders `@sdxc/ui` components.

## Three layers

| Layer       | Import from        | What it gives you                                                                                                        |
| ----------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Patterns    | `@sdxc/ui/landing` | Whole bands: `LandingHero`, `ProofStrip`, `FeatureBand`, `PricingBand`, `TestimonialBand`, `FaqBand`, `ClosingCta`       |
| Primitives  | `@sdxc/ui`         | The parts bands are made of: `LandingSection`, `LandingHeader`, `Split`, `StatStrip`, `LogoCloud`, `Feature`, `CtaGroup` |
| Foundations | `@sdxc/ui/styles`  | Tokens and style factories: `landingCtaChrome()`, `landingBandTone()`, and the `--ui-landing-*` variables                |

Reach for a pattern first. When none fits, build the band from primitives, as the last
section shows.

## Stack the page

The hero renders the page's `<h1>`, every band after it titles at `<h2>`, and the cards inside a
band at `<h3>`. Each band sets its own level, so the outline stays sequential with no level or
scope placed by hand.

```tsx {% title="resources/components/landing.tsx" %}
import { Button, LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader, LandingHero } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { Faq } from "~/resources/components/landing/faq";
import { Features } from "~/resources/components/landing/features";
import { HeroShot } from "~/resources/components/landing/hero-shot";
import { Proof } from "~/resources/components/landing/proof";

export function Landing() {
	return () => (
		<main>
			<LandingHero>
				<LandingHero.Header layout="center">
					<LandingHeader.Eyebrow href="/changelog">
						Status pages are here
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						Know it is down before your users do
					</LandingHeader.Title>
					<LandingHeader.Description>
						Checks from six regions, alerts that only fire when{" "}
						<strong>two regions agree</strong>, and a status page your
						customers trust.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={[landingCtaChrome()]}>
							Start free
						</Button>
						<LinkButton
							href="/pricing"
							variant="surface"
							mix={[landingCtaChrome()]}
						>
							See pricing
						</LinkButton>
					</LandingHeader.Actions>
					<LandingHeader.Note>
						Five monitors free, no card required.
					</LandingHeader.Note>
				</LandingHero.Header>
				<LandingHero.Media>
					<HeroShot />
				</LandingHero.Media>
			</LandingHero>

			<Proof />
			<Features />
			<Faq />
			<ClosingCta inset>
				<LandingHeader layout="center">
					<LandingHeader.Title>
						Start watching your endpoints today
					</LandingHeader.Title>
					<LandingHeader.Description>
						Five monitors and a status page, free for as long as you need
						them.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={[landingCtaChrome()]}>
							Create an account
						</Button>
						<LinkButton
							href="/contact"
							variant="surface"
							mix={[landingCtaChrome()]}
						>
							Talk to us
						</LinkButton>
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
		</main>
	);
}
```

Render `<Landing />` from the page's controller inside your document layout, like any other
page. Nothing on it hydrates: the FAQ is `<details>`, and tabbed bands switch with radio
inputs and CSS. Actions take the 40px landing size from the `CtaGroup` that
`LandingHeader.Actions` draws, and `landingCtaChrome()` gives both the brand's corner radius and a tactile edge; the
`surface` variant is a secondary that still reads as a button beside a solid primary.

Here is that page, live. Switch between Desktop and Phone to see each band rearrange itself
for the width it has:

<frame src="/frames/guides/landing-pages/landing">
The assembled landing: a centered hero over a staged status page, the proof band, three
feature bands, the questions, and an inset closing call to action.
</frame>

## The hero

`LandingHero.Header` is a display-size `LandingHeader`: it stacks the `.Eyebrow`, `.Title`,
`.Description`, `.Actions` and a `.Note` in a set rhythm, and `LandingHero.Media` goes under
the copy at the full measure. That suits a text-led hero; for a product-led one, where the
media is taller than the copy, `layout="split"` on the hero sets it beside the copy and
steps the headline down one size. `<LandingHero.Media variant="background">` lays it behind
the statement instead. The eyebrow is a quiet pill, and its `href` turns it into a link to
the announcement it names.

Frame the product with `ProductFrame` so it reads as the product rather than as a loose
image. `stage="panel"` sets the frame on a tinted panel, the way a product shot is staged:

```tsx {% title="resources/components/landing/hero-shot.tsx" %}
import { ProductFrame } from "@sdxc/ui/landing";

export function HeroShot() {
	return () => (
		<ProductFrame stage="panel">
			<ProductFrame.Chrome>
				<ProductFrame.Lights />
				<ProductFrame.Title>Status</ProductFrame.Title>
				<ProductFrame.Url>status.example.com</ProductFrame.Url>
			</ProductFrame.Chrome>
			<ProductFrame.Body>
				<img
					src="/images/monitors.png"
					alt="Monitors dashboard with six regions passing"
				/>
			</ProductFrame.Body>
		</ProductFrame>
	);
}
```

A rendered component works as well as an image, and stays sharp at every width.
`ProductFrame variant="device"` draws a phone instead, `shadow="tinted"` lifts a frame off a
brand band, and `CodeStage variant="slab"` frames a code sample when the product is a tool.

When the hero is a phone capture rather than a desktop window, reach for `PhoneFrame`: an ink
bezel around the screen, with the capture carrying its own status bar. Mix `screenCorners()`
onto the image or live UI so the picture clips with the bezel. Set `bezel` for one phone, or
`--app-bezel` once for every phone on the page.

```tsx {% title="resources/components/landing/hero-phone.tsx" %}
import { PhoneFrame, screenCorners } from "@sdxc/ui/landing";

export function HeroPhone() {
	return () => (
		<PhoneFrame bezel="#1a0830">
			<img
				src="/images/app-home.png"
				alt="Home screen with today's lists"
				mix={[screenCorners()]}
			/>
		</PhoneFrame>
	);
}
```

Three screens that belong together go in `PhoneFan`: pass `start`, `front` and `end` as
`PhoneFrame` children, with a `label` for the stage and an optional `pauseLabel` for the
motion toggle. Side phones hide on a narrow column and fan out once the stage is wide enough;
`MotionLoop` keeps the bob pausable and still under reduced motion.

```tsx {% title="resources/components/landing/hero-phones.tsx" %}
import { PhoneFan, PhoneFrame, screenCorners } from "@sdxc/ui/landing";

export function HeroPhones() {
	return () => (
		<PhoneFan
			label="Three screens of the app"
			pauseLabel="Pause the phone animation"
		>
			<PhoneFan.Start>
				<PhoneFrame>
					<img src="/images/lists.png" alt="" mix={[screenCorners()]} />
				</PhoneFrame>
			</PhoneFan.Start>
			<PhoneFan.Front>
				<PhoneFrame>
					<img src="/images/home.png" alt="Home" mix={[screenCorners()]} />
				</PhoneFrame>
			</PhoneFan.Front>
			<PhoneFan.End>
				<PhoneFrame>
					<img src="/images/meals.png" alt="" mix={[screenCorners()]} />
				</PhoneFrame>
			</PhoneFan.End>
		</PhoneFan>
	);
}
```

## Proof

`ProofStrip` is the ruled band right after the hero. Give it a `LogoCloud`, a `StatStrip`, or
both:

```tsx {% title="resources/components/landing/proof.tsx" %}
import { LogoCloud, StatStrip, ProofStrip } from "@sdxc/ui/landing";

export function Proof() {
	return () => (
		<ProofStrip>
			<LogoCloud layout="spread" muted>
				<LogoCloud.Label>Trusted by on-call teams at</LogoCloud.Label>
				<LogoCloud.Marks>
					<img src="/logos/northwind.svg" alt="Northwind" />
					<img src="/logos/voltage.svg" alt="Voltage" />
					<img src="/logos/layerline.svg" alt="Layerline" />
					<img src="/logos/fernway.svg" alt="Fernway" />
					<img src="/logos/quadrant.svg" alt="Quadrant" />
				</LogoCloud.Marks>
			</LogoCloud>
			<StatStrip>
				<StatStrip.Item>
					<StatStrip.Figure>4.2M</StatStrip.Figure>
					<StatStrip.Label>Checks run every day</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>6</StatStrip.Figure>
					<StatStrip.Label>Probe regions</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>38s</StatStrip.Figure>
					<StatStrip.Label>Median alert latency</StatStrip.Label>
				</StatStrip.Item>
			</StatStrip>
		</ProofStrip>
	);
}
```

`LogoCloud` sizes every mark to one height, large enough to recognize, and `muted` draws them
in one ink (an image goes grayscale), so no customer's logo outshouts the others.
`layout="spread"` runs the marks edge to edge across the measure, and `layout="grid"` sets them
in ruled cells. `StatStrip` puts every figure on one row once the band is wide enough, and on a
phone gives an odd last figure the whole row.

<frame src="/frames/guides/landing-pages/proof">
The proof band: five muted wordmarks spread across the measure over three figures.
</frame>

## Feature bands

`FeatureBand` is the band a landing repeats. A `LandingHeader` opens it, and its `layout`
decides how the rest is laid out:

- `"split"` sets a `FeatureBand.Copy` beside a `FeatureBand.Media`. The header and the claims
  go in the copy, where a `<ul>` renders as checked claims. The column written first leads:
  copy then media, or media first with `lean="copy"` to keep the wide track on the copy.
  Alternate the order down a stack of product bands so the page reads as a zigzag rather
  than one repeated layout.
- `"grid"` lays the `Feature` cards in `FeatureBand.Body` in `columns`, two on a tablet and all
  of them on a wide band.
- `"steps"` numbers the `StepList.Item` children of `FeatureBand.Body` for a "how it works"
  band.
- `"stage"` lists `TabbedStage.Item` children down a rail beside a sticky stage that shows the
  selected one's media; `stageLabel` names it.
- `"timeline"` sets `StepList.Item` children on a vertical rule, each with a `meta` line and
  optional `media`.

```tsx {% title="resources/components/landing/features.tsx" %}
import { BellRingIcon, GaugeIcon, GlobeIcon } from "@sdxc/icons";
import {
	Feature,
	FeatureBand,
	LandingHeader,
	ProductFrame,
	StepList,
} from "@sdxc/ui/landing";

export function Features() {
	return () => (
		<>
			<FeatureBand layout="split">
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>Incidents</LandingHeader.Eyebrow>
						<LandingHeader.Title>
							Incidents write their own record
						</LandingHeader.Title>
						<LandingHeader.Description>
							Every state change lands on the timeline as it happens, so
							the <strong>post-mortem is already written</strong> when
							the page clears.
						</LandingHeader.Description>
					</LandingHeader>
					<ul>
						<li>Status changes posted as they happen</li>
						<li>Responders and acknowledgements recorded</li>
						<li>One link to share with customers</li>
					</ul>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<ProductFrame>
						<ProductFrame.Chrome>
							<ProductFrame.Lights />
							<ProductFrame.Title>Incident #482</ProductFrame.Title>
						</ProductFrame.Chrome>
						<ProductFrame.Body>
							<img src="/images/incident.png" alt="Incident timeline" />
						</ProductFrame.Body>
					</ProductFrame>
				</FeatureBand.Media>
			</FeatureBand>

			<FeatureBand layout="grid" tone="brand" inset columns={3}>
				<LandingHeader>
					<LandingHeader.Eyebrow>On-call</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						Built for the 3 a.m. page
					</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<Feature>
						<Feature.Icon>
							<GlobeIcon />
						</Feature.Icon>
						<Feature.Title>Six probe regions</Feature.Title>
						<Feature.Description>
							Every check runs from <strong>three continents</strong>,
							so a local outage never hides behind a healthy one.
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon>
							<BellRingIcon />
						</Feature.Icon>
						<Feature.Title>Alerts that agree</Feature.Title>
						<Feature.Description>
							A page fires only when <strong>two regions</strong> see
							the failure, which keeps flaky networks off your phone.
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon>
							<GaugeIcon />
						</Feature.Icon>
						<Feature.Title>Latency per region</Feature.Title>
						<Feature.Description>
							Response time is charted per region, so you see{" "}
							<strong>slow before down</strong>.
						</Feature.Description>
					</Feature>
				</FeatureBand.Body>
			</FeatureBand>

			<FeatureBand layout="steps">
				<LandingHeader>
					<LandingHeader.Eyebrow>Setup</LandingHeader.Eyebrow>
					<LandingHeader.Title>Live in three steps</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<StepList.Item>
						<StepList.Title>Add a monitor</StepList.Title>
						<StepList.Body>
							Paste the URL you want watched and pick the regions that
							check it.
						</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Title>Pick who gets paged</StepList.Title>
						<StepList.Body>
							Route alerts to a rotation, a channel, or a single phone.
						</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Title>Share the status page</StepList.Title>
						<StepList.Body>
							Customers subscribe and hear about incidents before they
							ask.
						</StepList.Body>
					</StepList.Item>
				</FeatureBand.Body>
			</FeatureBand>
		</>
	);
}
```

Alternate `tone` between bands (`"plain"`, `"tinted"`, `"grid"`, `"brand"`) so a reader can
tell where one ends and the next begins, and add `inset` to float a toned band as a rounded
panel inside the page. Leave `"inverse"` for the closing band, which uses it by default. A
`<strong>` in a description draws in the heading ink at the copy's weight, which gives a reader
scanning the band a second level without turning anything bold.

<frame src="/frames/guides/landing-pages/features">
The three feature bands: checked claims beside an incident timeline, an inset brand band of
three feature cards, and three numbered steps.
</frame>

## Questions

`FaqBand` opens on a `LandingHeader` and lays out `FaqBand.Questions`: one `Accordion`, or two
for a pair of columns that stack into one list on a narrow screen:

```tsx {% title="resources/components/landing/faq.tsx" %}
import { ChevronDownIcon } from "@sdxc/icons";
import { Accordion } from "@sdxc/ui";
import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

const QUESTIONS = [
	[
		"How often do checks run?",
		"Every thirty seconds on paid plans and every three minutes on the free one. Each check runs from every region you pick, so one slow network never decides the result on its own.",
	],
	[
		"Can I use my own domain?",
		"Yes. Point a CNAME at your status page and the certificate is issued for you within a few minutes. Subscribers keep their emails when you switch domains.",
	],
	[
		"Is there a free plan?",
		"Five monitors and one status page, free for as long as you need them. No card is required, and upgrading keeps every check's history.",
	],
] as const;

export function Faq() {
	return () => (
		<FaqBand>
			<LandingHeader>
				<LandingHeader.Eyebrow>FAQ</LandingHeader.Eyebrow>
				<LandingHeader.Title>Questions, answered</LandingHeader.Title>
			</LandingHeader>
			<FaqBand.Questions>
				<Accordion>
					{QUESTIONS.map(([question, answer]) => (
						<Accordion.Item key={question} name="faq">
							<Accordion.Trigger>
								{question}
								<ChevronDownIcon
									data-slot="icon"
									aria-hidden="true"
								/>
							</Accordion.Trigger>
							<Accordion.Content>
								<p>{answer}</p>
							</Accordion.Content>
						</Accordion.Item>
					))}
				</Accordion>
			</FaqBand.Questions>
		</FaqBand>
	);
}
```

A shared `name` makes the items exclusive, so opening one question closes the one before.

<frame src="/frames/guides/landing-pages/faq">
The questions band, with three questions that open one at a time.
</frame>

## Header and footer

`SiteHeader` is the sticky bar above the hero, and `SiteFooter` closes the page. Both are
built from parts. You write the header's parts once and it draws them twice: in the bar on a
wide screen, and in a full-screen phone sheet behind the menu button. A `SiteHeader.Group`
opens a mega panel on a wide screen and a disclosure in the sheet. A primary
`SiteHeader.Action` stays in the bar at every width and repeats full width at the foot of the
sheet. Panels and the sheet open through the Popover API and `<dialog>`, so they work before
any script loads.

```tsx {% title="resources/components/landing/header.tsx" %}
import { SiteHeader } from "@sdxc/ui/landing";

export function Header() {
	return () => (
		<SiteHeader>
			<SiteHeader.Brand>
				<a href="/" aria-label="Beacon home">
					<BeaconLogo />
				</a>
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<SiteHeader.Group>
					<SiteHeader.GroupTrigger>Product</SiteHeader.GroupTrigger>
					<SiteHeader.Panel>
						<SiteHeader.Column>
							<SiteHeader.ColumnTitle>Monitor</SiteHeader.ColumnTitle>
							<SiteHeader.ColumnList>
								<SiteHeader.ColumnLink href="/uptime">
									Uptime
								</SiteHeader.ColumnLink>
							</SiteHeader.ColumnList>
						</SiteHeader.Column>
					</SiteHeader.Panel>
				</SiteHeader.Group>
				<SiteHeader.Link href="/pricing">Pricing</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>
				<SiteHeader.Action href="/login">Log in</SiteHeader.Action>
				<SiteHeader.Action href="/signup" variant="primary">
					Start free
				</SiteHeader.Action>
			</SiteHeader.Actions>
		</SiteHeader>
	);
}
```

The bar starts transparent and fills once the page scrolls under it; `variant="floating"`
holds it off the edges as a rounded bar. On a one-page site, where the links are anchors on the
same page, put `<DialogDismiss />` from `@sdxc/ui` in `SiteHeader.Sheet`: it closes the sheet
when a link is followed or the backdrop is pressed. It is a client island, so the browser entry
imports `@sdxc/ui/dialog-dismiss` for it. `SiteFooter` takes a `SiteFooter.Brand`, a
`SiteFooter.Columns` of titled columns, a `SiteFooter.Bottom` row for the legal and social
links, and an optional full-width `SiteFooter.Wordmark`. It picks a column count that never
leaves a short last row.

## Motion and more bands

Motion is opt-in and honors `prefers-reduced-motion`. `entrance({ order })` from
`@sdxc/ui/animations` staggers the hero's parts on load, and `viewReveal()` fades a band in as it
scrolls into view. `Marquee` scrolls a logo row, `RotatingText` cycles a word in a headline,
and `MotionLoop` wraps any longer loop. Each looping piece carries a pause toggle and holds still
for a visitor who asks for less motion.

The rest of the patterns cover bands most landings reach for sooner or later:

- `ChangelogStrip`: the latest releases on a ruled line, dated.
- `SponsorWall`: sponsor tiers in ruled grids, then an avatar cloud of individual backers.
- `AuthorBand`: a portrait beside the author's statement, with socials and an intro video.
- `Curriculum`: course parts with expandable lessons, totals and a "Free" badge.
- `SegmentedStage`: a pill switcher over hero media, so one stage shows several views.
- `PhoneFrame` and `PhoneFan`: ink phone chrome, alone or as a three-phone stage.
- `Rails` and `Crosshair`: frame the content column with hairline rails and "+" marks.
- `LogoSentence`: customer marks set inline in one line of prose.
- `FlowDiagram`: an animated run, a trigger and then each step passing along a rail, for a
  pipeline or a scheduled check shown in the product's own syntax.
- `ContributorWall`: an open-source project's contributors as a mosaic of square tiles, ending
  on one that counts everyone left out.
- `Countdown`: the days, hours and minutes to a launch or an event, rendered from the request's
  time; add `live` and map `@sdxc/ui/landing/countdown` to keep it ticking.
- `PriceList`: a menu or price list, names joined to prices by dotted leaders, in as many
  columns as the band holds.
- `CaseStudy`: one client project as a full-bleed scene with the result it earned.
- `ScrollScene`: a pinned stage that plays as the reader scrolls past it, with `sceneMotion()`
  driving each part's keyframes, all in CSS.
- `TypedTerminal`: a command or spec typing itself out; `variant="code"` plays it on the page's
  own light code card.
- `EpisodePlayer`: an audio episode with chapters and a transcript; see
  [Play audio and video](/docs/building-remix-apps/audio-and-video).
- `UsageEstimate`: a usage-pricing calculator that prices on the server; see
  [Build a pricing calculator](/docs/building-remix-apps/pricing-calculator).

So the bands on one page don't all share a shape, most of them come in more than one:

- `LogoCloud` takes `layout="tiles"`, `"ruled"` or `"marquee"`.
- `FeatureBand` leads with media when `FeatureBand.Media` is written before
  `FeatureBand.Copy`, and takes `lean` when the default track width is wrong for that shot.
- `Feature.Grid` takes `variant="list"` for claims without cards, and a `Feature` takes
  `span={2}` to widen it.
- `LandingHeader` takes `layout="split"`, a `.Title` with `tone="statement"`, a `.Subtitle`
  inside the title, or an `.Action` at the row's end.
- `TestimonialBand` takes `layout="carousel"`, and a `variant="featured"` quote written before
  its `.Quotes` spans the band above them.
- `AccentText` takes `variant="sheen"`, `"pill"` or `"chip"`.
- `LandingHero` takes an `entrance`, and its header a `LandingHeader.Release` pin.
- `PhoneFrame` and `PhoneFan` stage phone captures the way `ProductFrame` stages a desktop
  window; pair them with `screenCorners()` on the screen itself.

## Your brand

The bands read their measure, spacing, type and CTA shape from `--ui-landing-*` variables
that `@sdxc/ui/theme.css` declares. Override them after the theme, in the same stylesheet as
your palette:

```css {% title="resources/css/marketing.css" %}
:root {
	--ui-landing-measure: 76rem;
	--ui-landing-cta-radius: 9999px;
	--ui-landing-display-max: 6rem;
	--ui-landing-lead-weight: 500;
	--ui-font-display: "Inter Display", var(--ui-font-sans);
}
```

That gives a wider column, pill-shaped calls to action, a larger top step for the hero
headline, heavier leads, and a display face for headlines. Sizes and band spacing are fluid in
the width of the band, so a phone gets the tight end of each without a breakpoint of yours.
Colors stay on your palette's `brand` and `neutral` scales, so the landing and the app share
them. [Landing foundations](/pkg/ui/guides/landing-foundations) lists every token.

## A band of your own

When no pattern fits, build the band from the primitives the patterns use. `LandingSection`
paints the band and centers its column; `LandingHeader` gives it a title; `Split`, `Bento`
or anything else fills it:

```tsx {% title="resources/components/landing/pricing-teaser.tsx" %}
import { CtaGroup, LinkButton } from "@sdxc/ui";
import {
	CheckList,
	CheckRow,
	CodeStage,
	LandingHeader,
	LandingSection,
	Split,
} from "@sdxc/ui/landing";
import { viewReveal } from "@sdxc/ui/animations";

export function PricingTeaser() {
	return () => (
		<LandingSection tone="tinted" ruled mix={[viewReveal()]}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Pricing</LandingHeader.Eyebrow>
				<LandingHeader.Title>Pay for what you watch</LandingHeader.Title>
				<LandingHeader.Description>
					One price per monitor, billed monthly.
				</LandingHeader.Description>
			</LandingHeader>
			<Split lean="copy">
				<Split.Copy>
					<CheckList>
						<CheckRow>Free for five monitors</CheckRow>
						<CheckRow>No card required</CheckRow>
					</CheckList>
					<CtaGroup>
						<LinkButton href="/pricing" color="brand">
							Compare plans
						</LinkButton>
					</CtaGroup>
				</Split.Copy>
				<Split.Media>
					<CodeStage variant="terminal">
						<CodeStage.Header>
							<CodeStage.Title>~</CodeStage.Title>
						</CodeStage.Header>
						<CodeStage.Body>
							$ beacon monitors add https://api.example.com
						</CodeStage.Body>
					</CodeStage>
				</Split.Media>
			</Split>
		</LandingSection>
	);
}
```

`viewReveal()` from `@sdxc/ui/animations` brings a band in as it scrolls into view, and drops
the movement for a visitor who asks for reduced motion. It works on any band, patterns included,
through their `mix` prop.

<frame src="/frames/guides/landing-pages/pricing-teaser">
The pricing band: a tinted section with two checked claims and a link beside a terminal.
</frame>

## Test the outline

The page renders on the server, so a test renders it to a string and reads the headings.
It holds the outline to one `<h1>`, first, with every heading after it at most one level
deeper than the one before. A page nested under its own heading, such as a landing inside a
docs article, wraps itself in a `HeadingScope` at that article's level and every heading
shifts down with it:

```tsx {% title="resources/components/landing.test.tsx" %}
import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { Landing } from "~/resources/components/landing";

test("opens with one h1 and never skips a heading level", async () => {
	let html = await renderToString(<Landing />);
	let levels = [...html.matchAll(/<h([1-6])\b/g)].map((match) => Number(match[1]));

	expect(levels[0]).toBe(1);
	expect(levels.filter((level) => level === 1)).toHaveLength(1);
	for (let [index, level] of levels.slice(1).entries()) {
		expect(level).toBeLessThanOrEqual((levels[index] ?? 1) + 1);
	}
});
```

## Where to go next

- The [showcase](/showcase?kind=demo) — a SaaS, an app and a book landing built only from these bands,
  each with its own palette and type.
- The Landing group in the [`@sdxc/ui`](/pkg/ui) catalogue — a live demo and the full props
  of each band and primitive.
- [Translate your app](/docs/building-remix-apps/translate-your-app) — replace the literal
  copy above with messages, since every string is already a prop.
