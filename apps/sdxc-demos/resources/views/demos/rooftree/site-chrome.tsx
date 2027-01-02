/**
 * Rooftree's own header and footer. The header floats as a rounded bar off the page edges
 * and opens a full-screen sheet on phones that closes when a section link is followed; the
 * footer carries the badges, four link columns and the oversized wordmark that ends the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { hover } from "@sdxc/u/state";
import { leading, text } from "@sdxc/u/typography";
import { DialogDismiss } from "@sdxc/ui";
import { SiteFooter as Footer, SiteHeader as Header } from "@sdxc/ui/landing";

import { Wordmark } from "~/resources/views/demos/rooftree/brand";
import { StoreBadges } from "~/resources/views/demos/rooftree/store-badges";

/** A footer link and the section of this page it lands on. */
interface FooterLink {
	label: string;
	href: string;
}

/** A footer column: a heading over its links. */
interface FooterColumn {
	title: string;
	links: FooterLink[];
}

/** The footer's columns, each a title over links to this page's sections. */
const FOOTER_COLUMNS: FooterColumn[] = [
	{
		title: "Product",
		links: [
			{ label: "Shared lists", href: "#features" },
			{ label: "Chore rota", href: "#features" },
			{ label: "Meal planning", href: "#features" },
			{ label: "Pricing", href: "#pricing" },
		],
	},
	{
		title: "Platforms",
		links: [
			{ label: "iPhone & iPad", href: "#download" },
			{ label: "Android", href: "#download" },
			{ label: "Mac & Windows", href: "#platforms" },
			{ label: "Apple Watch", href: "#platforms" },
		],
	},
	{
		title: "Trust",
		links: [
			{ label: "Privacy", href: "#privacy" },
			{ label: "Encryption", href: "#privacy" },
			{ label: "Reviews", href: "#stories" },
		],
	},
	{
		title: "Help",
		links: [
			{ label: "Questions", href: "#faq" },
			{ label: "Moving from paper", href: "#faq" },
			{ label: "Download", href: "#download" },
		],
	},
];

/**
 * The floating header: the wordmark, four section links in page order and "Sign in" from
 * the `lg` container up, and the pill download call at every width. The phone sheet closes
 * as soon as a section link is followed, so the reader lands on the section, not the menu.
 *
 * @returns The render function producing the header.
 */
export function SiteHeader() {
	return () => (
		<Header variant="floating" collapseAt="lg" navLabel="Sections">
			<Header.Brand>
				<a href="#top" aria-label="Rooftree, back to top" mix={[raw({ textDecoration: "none" })]}>
					<Wordmark />
				</a>
			</Header.Brand>
			<Header.Nav>
				<Header.Link href="#features">Features</Header.Link>
				<Header.Link href="#stories">Stories</Header.Link>
				<Header.Link href="#privacy">Privacy</Header.Link>
				<Header.Link href="#pricing">Pricing</Header.Link>
			</Header.Nav>
			<Header.Actions>
				<Header.Action href="#pricing">Sign in</Header.Action>
				<Header.Action href="#download" variant="primary">
					Get the app
				</Header.Action>
			</Header.Actions>
			<Header.Sheet>
				<DialogDismiss />
			</Header.Sheet>
		</Header>
	);
}

/**
 * The page footer: the wordmark, what Rooftree is and the badges beside four link columns,
 * the legal line, and the name drawn edge to edge as the last thing on the page.
 *
 * @returns The render function producing the footer.
 */
export function SiteFooter() {
	return () => (
		<Footer ruled={false}>
			<Footer.Label>Footer</Footer.Label>
			<Footer.Brand>
				<Footer.Mark>
					<a href="#top" aria-label="Rooftree, back to top" mix={[raw({ textDecoration: "none" })]}>
						<Wordmark />
					</a>
				</Footer.Mark>
				<Footer.Tagline>
					One shared list, rota and calendar for everyone under your roof. Made by a small team in
					Lisbon.
				</Footer.Tagline>
				<Footer.Newsletter>
					<div mix={[vstack({ gap: 3, align: "start" })]}>
						<StoreBadges />
					</div>
				</Footer.Newsletter>
			</Footer.Brand>
			<Footer.Columns>
				{FOOTER_COLUMNS.map((column) => (
					<Footer.Column>
						<Footer.ColumnTitle>{column.title}</Footer.ColumnTitle>
						<Footer.ColumnList>
							{column.links.map((link) => (
								<Footer.ColumnLink href={link.href}>{link.label}</Footer.ColumnLink>
							))}
						</Footer.ColumnList>
					</Footer.Column>
				))}
			</Footer.Columns>
			<Footer.Bottom>
				<Footer.Legal>
					<p mix={[text("sm"), leading("normal")]}>
						© 2026 Rooftree Labs. A demo landing; Rooftree is not a real app.
					</p>
					<a href="#privacy" mix={[fg("neutral"), hover(fg("neutral.emphasis"))]}>
						Privacy
					</a>
					<a href="#faq" mix={[fg("neutral"), hover(fg("neutral.emphasis"))]}>
						Terms
					</a>
				</Footer.Legal>
			</Footer.Bottom>
			<Footer.Wordmark>
				<GiantWordmark />
			</Footer.Wordmark>
		</Footer>
	);
}

/**
 * The product name drawn across the footer's full width in the rounded display face and
 * the brand ink; `textLength` fits the word to the box, so it never overflows or wraps.
 *
 * @returns The render function producing the drawing.
 */
function GiantWordmark() {
	return () => (
		<svg viewBox="0 0 1000 214" fill="currentColor">
			<text
				x="0"
				y="196"
				textLength="1000"
				lengthAdjust="spacingAndGlyphs"
				font-size="262"
				font-weight="800"
				mix={[raw({ fontFamily: "var(--ui-font-display)" })]}
			>
				Rooftree
			</text>
		</svg>
	);
}
