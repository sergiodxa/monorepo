/**
 * The people who pay for an open-source project: three tiers of companies over a cloud of
 * backers, and the backers alone with their names, set from the start edge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { WordmarkProps } from "../test/wordmark.js";

import { LinkButton } from "../components/link-button.js";
import { landingCtaChrome } from "../styles/landing.js";
import { StoryPage } from "../test/story-page.js";
import { Wordmark } from "../test/wordmark.js";

import { LandingHeader } from "./landing-header.js";
import { LandingSection } from "./landing-section.js";
import { SponsorWall } from "./sponsor-wall.js";

/** The top tier. */
const GOLD: readonly WordmarkProps[] = [
	{ name: "Northwind", glyph: "ring", width: 123 },
	{ name: "Voltage", glyph: "bolt", width: 98 },
];

/** The middle tier. */
const SILVER: readonly WordmarkProps[] = [
	{ name: "Layerline", glyph: "stack", width: 110 },
	{ name: "Fernway", glyph: "leaf", width: 106 },
	{ name: "Quadrant", glyph: "grid", width: 114 },
];

/** The long tail. */
const BRONZE: readonly WordmarkProps[] = [
	{ name: "Halcyon", glyph: "ring", width: 103 },
	{ name: "Brightline", glyph: "bolt", width: 115 },
	{ name: "Strata", glyph: "stack", width: 85 },
	{ name: "Mossbank", glyph: "leaf", width: 121 },
	{ name: "Tessel", glyph: "grid", width: 87 },
	{ name: "Orbital", glyph: "ring", width: 91 },
	{ name: "Kindling", glyph: "bolt", width: 102 },
	{ name: "Lattice", glyph: "grid", width: 91 },
];

/** A backer's portrait over a plain color, as a `data:` address. */
function portrait(color: string): string {
	return `data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="#${color}"/><circle cx="4" cy="3" r="1.5" fill="#fff"/><path d="M1 8a3 3 0 0 1 6 0z" fill="#fff"/></svg>`,
	)}`;
}

/** The backers, sized by how much they give; the ones without a picture show their initials. */
const BACKERS: readonly SponsorWall.PersonProps[] = [
	{ name: "Ana Souza", href: "/ana", src: portrait("6366f1"), size: "lg" },
	{ name: "Bruno Lima", href: "/bruno", src: portrait("16a34a"), size: "md" },
	{ name: "Chen Wei", href: "/chen", src: portrait("db2777"), size: "sm" },
	{ name: "Dana Okafor", href: "/dana", size: "md" },
	{ name: "Elif Kaya", href: "/elif", src: portrait("ea580c"), size: "lg" },
	{ name: "Femi Adeyemi", href: "/femi", src: portrait("0891b2"), size: "sm" },
	{ name: "Greta Holm", href: "/greta", size: "sm" },
	{ name: "Hiro Tanaka", href: "/hiro", src: portrait("7c3aed"), size: "md" },
	{ name: "Ines Duarte", href: "/ines", src: portrait("ca8a04"), size: "sm" },
	{ name: "Jonas Berg", href: "/jonas", src: portrait("475569"), size: "lg" },
	{ name: "Kemal Aydın", href: "/kemal", size: "sm" },
	{ name: "Lea Martin", href: "/lea", src: portrait("be123c"), size: "md" },
];

export default {
	tiersAndBackers: () => (
		<StoryPage>
			<LandingSection>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>Partners</LandingHeader.Eyebrow>
					<LandingHeader.Title>Built with the support of these teams</LandingHeader.Title>
					<LandingHeader.Description>
						Keel is free and open source. These companies and people pay for the time it takes to
						keep it that way.
					</LandingHeader.Description>
				</LandingHeader>
				<SponsorWall>
					<SponsorWall.Tier size="xl">
						<SponsorWall.Label>Gold partners</SponsorWall.Label>
						<SponsorWall.Marks>
							{GOLD.map((mark) => (
								<a key={mark.name} href={`/${mark.name.toLowerCase()}`}>
									<Wordmark {...mark} />
								</a>
							))}
						</SponsorWall.Marks>
					</SponsorWall.Tier>
					<SponsorWall.Tier size="lg">
						<SponsorWall.Label>Silver partners</SponsorWall.Label>
						<SponsorWall.Marks>
							{SILVER.map((mark) => (
								<a key={mark.name} href={`/${mark.name.toLowerCase()}`}>
									<Wordmark {...mark} />
								</a>
							))}
						</SponsorWall.Marks>
					</SponsorWall.Tier>
					<SponsorWall.Tier size="sm">
						<SponsorWall.Label>Sponsors</SponsorWall.Label>
						<SponsorWall.Marks>
							{BRONZE.map((mark) => (
								<Wordmark key={mark.name} {...mark} />
							))}
						</SponsorWall.Marks>
					</SponsorWall.Tier>
					<SponsorWall.Individuals>
						<SponsorWall.Label>Individual backers</SponsorWall.Label>
						<SponsorWall.People>
							{BACKERS.map((backer) => (
								<SponsorWall.Person key={backer.name} {...backer} />
							))}
						</SponsorWall.People>
					</SponsorWall.Individuals>
					<SponsorWall.Actions>
						<LinkButton href="/sponsor" color="brand" mix={landingCtaChrome()}>
							Become a sponsor
						</LinkButton>
					</SponsorWall.Actions>
				</SponsorWall>
			</LandingSection>
		</StoryPage>
	),
	namedBackers: () => (
		<StoryPage>
			<LandingSection>
				<LandingHeader>
					<LandingHeader.Title>Our backers</LandingHeader.Title>
				</LandingHeader>
				<SponsorWall align="start">
					<SponsorWall.Individuals>
						<SponsorWall.People>
							{BACKERS.map((backer) => (
								<SponsorWall.Person key={backer.name} {...backer} size="lg" showName />
							))}
						</SponsorWall.People>
					</SponsorWall.Individuals>
				</SponsorWall>
			</LandingSection>
		</StoryPage>
	),
} satisfies Stories;
