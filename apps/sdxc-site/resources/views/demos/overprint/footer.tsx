/**
 * The conference page's footer: the line-up letter sign-up ruled across the top, the mark and
 * the page's links in columns, and the name lettered across the whole measure as the last line
 * of the poster.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Button, Heading, TextField } from "@sdxc/ui";
import { SiteFooter } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";
import { css } from "remix/component";

import { BLEND, BLUE, DISPLAY, PINK } from "~/resources/views/demos/overprint/ink";
import ConferenceLogo from "~/resources/views/demos/overprint/logo";

/** A footer link and where it lands. */
interface FooterLink {
	label: string;
	href: string;
}

/** A footer column: a heading over its links. */
interface FooterColumn {
	title: string;
	links: FooterLink[];
}

/** The link columns: four, so a phone sets them two by two and a wide footer in one row. */
const COLUMNS: FooterColumn[] = [
	{
		title: "The day",
		links: [
			{ href: "#schedule", label: "Schedule" },
			{ href: "#speakers", label: "Speakers" },
			{ href: "#tickets", label: "Tickets" },
		],
	},
	{
		title: "Being there",
		links: [
			{ href: "#venue", label: "Venue and access" },
			{ href: "#travel", label: "Travel and hotels" },
			{ href: "#conduct", label: "Code of conduct" },
		],
	},
	{
		title: "Watch",
		links: [
			{ href: "#talks", label: "2026 talks" },
			{ href: "/examples/overprint/videos", label: "Video archive" },
			{ href: "/examples/overprint/feed.xml", label: "Video feed" },
		],
	},
	{
		title: "Organisers",
		links: [
			{ href: "#sponsors", label: "Sponsors" },
			{ href: "/examples/overprint/sponsor", label: "Sponsor pack" },
			{ href: "/examples/overprint/volunteer", label: "Volunteer" },
		],
	},
];

/**
 * The line-up letter: one heading, one line on what arrives and when, the address field
 * beside its button from `sm`, and the note the sign-up's redirect lands on.
 */
function Letter() {
	return () => (
		<div mix={css({ display: "grid", gap: "1rem" })}>
			<div mix={css({ display: "grid", gap: "0.25rem" })}>
				<Heading mix={css({ fontFamily: DISPLAY, fontWeight: "900", textTransform: "uppercase" })}>
					Hear about 2028 first
				</Heading>
				<p mix={css({ margin: "0", fontSize: "0.9375rem" })}>
					Four emails a year: the call for speakers, the line-up, early bird day and the videos.
				</p>
			</div>
			<form method="post" action="/examples/overprint/letter#letter-signed-up">
				<div
					mix={css({
						display: "flex",
						flexDirection: "column",
						gap: "0.75rem",
						"@container (min-width: 40rem)": { flexDirection: "row", alignItems: "end" },
					})}
				>
					<TextField
						type="email"
						name="email"
						autoComplete="email"
						placeholder="you@example.com"
						required
						mix={css({ flex: "1" })}
					>
						<TextField.Label>Email address</TextField.Label>
					</TextField>
					<Button type="submit" color="brand" mix={[landingCtaChrome()]}>
						Sign up
					</Button>
				</div>
				<p
					id="letter-signed-up"
					role="status"
					mix={css({
						display: "none",
						margin: "0.75rem 0 0",
						fontSize: "0.9375rem",
						fontWeight: "600",
						paddingInlineStart: "0.75rem",
						borderInlineStart: `3px solid ${PINK}`,
						scrollMarginBlock: "6rem",
						"&:target": { display: "block" },
					})}
				>
					Signed up: the 2028 call for speakers is the first email. (This is a demo, so no address
					was stored.)
				</p>
			</form>
		</div>
	);
}

/**
 * The name across the full measure in two inks, "Over" in pink and "print" in blue, lettered
 * to a fixed width so it spans the column in whatever condensed face the reader has.
 */
function Wordmark() {
	return () => (
		<svg viewBox="0 0 1000 190" aria-hidden="true">
			<text
				x="0"
				y="160"
				textLength="430"
				lengthAdjust="spacingAndGlyphs"
				font-family={DISPLAY}
				font-size="190"
				font-weight="900"
				fill={PINK}
			>
				OVER
			</text>
			<text
				x="450"
				y="160"
				textLength="550"
				lengthAdjust="spacingAndGlyphs"
				font-family={DISPLAY}
				font-size="190"
				font-weight="900"
				fill={BLUE}
				style={`mix-blend-mode: ${BLEND}`}
			>
				PRINT
			</text>
		</svg>
	);
}

/**
 * Renders the footer.
 *
 * @returns The render function producing the footer.
 */
export default function ConferenceFooter() {
	return () => (
		<SiteFooter mix={css({ marginBlockStart: "auto" })}>
			<SiteFooter.Label>Footer</SiteFooter.Label>
			<SiteFooter.Newsletter>
				<Letter />
			</SiteFooter.Newsletter>
			<SiteFooter.Brand>
				<SiteFooter.Mark>
					<ConferenceLogo />
				</SiteFooter.Mark>
				<SiteFooter.Tagline>
					A one-day conference on the web platform. Rotterdam, Thursday 15 April 2027.
				</SiteFooter.Tagline>
			</SiteFooter.Brand>
			<SiteFooter.Columns>
				{COLUMNS.map((column) => (
					<SiteFooter.Column>
						<SiteFooter.ColumnTitle>{column.title}</SiteFooter.ColumnTitle>
						<SiteFooter.ColumnList>
							{column.links.map((link) => (
								<SiteFooter.ColumnLink href={link.href}>{link.label}</SiteFooter.ColumnLink>
							))}
						</SiteFooter.ColumnList>
					</SiteFooter.Column>
				))}
			</SiteFooter.Columns>
			<SiteFooter.Bottom>
				<SiteFooter.Legal>
					<p mix={css({ margin: "0" })}>© 2026 Stichting Overprint. Printed in two inks.</p>
				</SiteFooter.Legal>
			</SiteFooter.Bottom>
			<SiteFooter.Wordmark>
				<Wordmark />
			</SiteFooter.Wordmark>
		</SiteFooter>
	);
}
