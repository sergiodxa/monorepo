/**
 * Live preview for `LandingHero`: the default band — a linked quiet eyebrow, display title,
 * lead, actions, a note, a proof row and a staged status board below — then the
 * product-led layout with the board beside the copy over slowly turning rings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { is } from "@sdxc/u/size";
import { Button, HeadingScope, LinkButton } from "@sdxc/ui";
import { LandingHeader, LandingHero, LogoCloud, ProductFrame } from "@sdxc/ui/landing";
import { landingCtaChrome, landingSlowSpin } from "@sdxc/ui/styles";

import { StatusBoard, Wordmark, WORDMARKS } from "~/resources/components/demo-media";

/** Radii of the rings the product-led hero turns behind its media, in a 100-unit box. */
const RINGS = [20, 30, 40, 49] as const;

/** The source the page shows, matching the markup below. */
const CODE = `<LandingHero>
	<LandingHero.Header>
		<LandingHeader.Eyebrow href="/examples/changelog/status-pages">
			Status pages are here
		</LandingHeader.Eyebrow>
		<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
		<LandingHeader.Description>
			Checks from six regions, alerts that only fire when <strong>two regions agree</strong>,
			and a status page your customers trust.
		</LandingHeader.Description>
		<LandingHeader.Actions>
			<Button color="brand" mix={[landingCtaChrome()]}>Start free</Button>
			<LinkButton href="/examples/pricing" variant="surface" mix={[landingCtaChrome()]}>
				See pricing
			</LinkButton>
		</LandingHeader.Actions>
		<LandingHeader.Note>Five monitors free, no card required.</LandingHeader.Note>
		<LandingHeader.Proof>
			<LogoCloud muted>
				<LogoCloud.Marks>{marks}</LogoCloud.Marks>
			</LogoCloud>
		</LandingHeader.Proof>
	</LandingHero.Header>
	<LandingHero.Media>
		<ProductFrame stage="panel">
			<ProductFrame.Chrome>
				<ProductFrame.Lights />
				<ProductFrame.Title>Status</ProductFrame.Title>
				<ProductFrame.Url>status.example.com</ProductFrame.Url>
			</ProductFrame.Chrome>
			<ProductFrame.Body>
				<StatusBoard />
			</ProductFrame.Body>
		</ProductFrame>
	</LandingHero.Media>
</LandingHero>

<LandingHero layout="split" tone="plain">
	<LandingHero.Header>
		<LandingHeader.Eyebrow variant="pill">New</LandingHeader.Eyebrow>
		<LandingHeader.Title>Every outage, explained in one page</LandingHeader.Title>
		<LandingHeader.Description>…</LandingHeader.Description>
		<LandingHeader.Actions>…</LandingHeader.Actions>
	</LandingHero.Header>
	<LandingHero.Media>
		<LandingHero.Backdrop>
			<svg mix={[landingSlowSpin()]}>{rings}</svg>
		</LandingHero.Backdrop>
		…
	</LandingHero.Media>
</LandingHero>`;

/**
 * Concentric hairline rings for the product-led hero's backdrop; the hero hides them from
 * assistive technology and `landingSlowSpin()` stops their turn under reduced motion.
 *
 * @param _handle Runtime handle; the rings take no props.
 * @returns The render function producing the rings.
 */
function Rings(_handle: Handle<Record<string, never>>) {
	return () => (
		<svg
			viewBox="0 0 100 100"
			fill="none"
			stroke="currentColor"
			stroke-width="0.15"
			mix={[is("full"), fg("neutral.muted"), landingSlowSpin()]}
		>
			{RINGS.map((radius) => (
				<circle key={radius} cx="50" cy="50" r={radius} stroke-dasharray="0.6 1.2" />
			))}
		</svg>
	);
}

/** What the preview registry reads: the source to show, and the heroes to draw. */
export default {
	code: CODE,
	viewports: true,
	render: () => (
		<HeadingScope>
			<LandingHero>
				<LandingHero.Header>
					<LandingHeader.Eyebrow href="/examples/changelog/status-pages">
						Status pages are here
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
					<LandingHeader.Description>
						Checks from six regions, alerts that only fire when <strong>two regions agree</strong>,
						and a status page your customers trust.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={[landingCtaChrome()]}>
							Start free
						</Button>
						<LinkButton href="/examples/pricing" variant="surface" mix={[landingCtaChrome()]}>
							See pricing
						</LinkButton>
					</LandingHeader.Actions>
					<LandingHeader.Note>Five monitors free, no card required.</LandingHeader.Note>
					<LandingHeader.Proof>
						<LogoCloud muted>
							<LogoCloud.Marks>
								{WORDMARKS.slice(0, 4).map((mark) => (
									<Wordmark key={mark.name} name={mark.name} glyph={mark.glyph} />
								))}
							</LogoCloud.Marks>
						</LogoCloud>
					</LandingHeader.Proof>
				</LandingHero.Header>
				<LandingHero.Media>
					<ProductFrame stage="panel">
						<ProductFrame.Chrome>
							<ProductFrame.Lights />
							<ProductFrame.Title>Status</ProductFrame.Title>
							<ProductFrame.Url>status.example.com</ProductFrame.Url>
						</ProductFrame.Chrome>
						<ProductFrame.Body>
							<StatusBoard />
						</ProductFrame.Body>
					</ProductFrame>
				</LandingHero.Media>
			</LandingHero>
			<LandingHero layout="split" tone="plain">
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="pill">New</LandingHeader.Eyebrow>
					<LandingHeader.Title>Every outage, explained in one page</LandingHeader.Title>
					<LandingHeader.Description>
						Incidents post themselves from the monitors that caught them, so customers read{" "}
						<strong>what broke and when it is fixed</strong> without opening a ticket.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={[landingCtaChrome()]}>
							Publish a status page
						</Button>
						<LinkButton href="/examples/status" variant="surface" mix={[landingCtaChrome()]}>
							See a live one
						</LinkButton>
					</LandingHeader.Actions>
				</LandingHero.Header>
				<LandingHero.Media>
					<LandingHero.Backdrop>
						<Rings />
					</LandingHero.Backdrop>
					<ProductFrame stage="panel">
						<ProductFrame.Chrome>
							<ProductFrame.Lights />
							<ProductFrame.Title>Status</ProductFrame.Title>
							<ProductFrame.Url>status.example.com</ProductFrame.Url>
						</ProductFrame.Chrome>
						<ProductFrame.Body>
							<StatusBoard />
						</ProductFrame.Body>
					</ProductFrame>
				</LandingHero.Media>
			</LandingHero>
		</HeadingScope>
	),
};
