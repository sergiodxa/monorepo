/**
 * The line that closes a docs page, with the page's own closing pieces over it and alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { m } from "@sdxc/u/size";

import { DocsFooter } from "./docs-footer.js";

/** The footer's links, in the order they read. */
const LINKS = [
	{ label: "Privacy", href: "/privacy" },
	{ label: "Terms", href: "/terms" },
	{ label: "Status", href: "/status" },
	{ label: "GitHub", href: "https://github.com/acme" },
];

/** The legal line beside the site's links. */
function LegalRow() {
	return () => (
		<DocsFooter.Meta>
			<DocsFooter.Legal>© 2026 Acme. MIT licensed.</DocsFooter.Legal>
			<DocsFooter.Links aria-label="Site">
				{LINKS.map((link) => (
					<DocsFooter.Link key={link.href} href={link.href}>
						{link.label}
					</DocsFooter.Link>
				))}
			</DocsFooter.Links>
		</DocsFooter.Meta>
	);
}

export default {
	withClosingLine: () => (
		<DocsFooter>
			<DocsFooter.Content>
				<p mix={m(0)}>Written by the Acme team.</p>
			</DocsFooter.Content>
			<LegalRow />
		</DocsFooter>
	),
	linksOnly: () => (
		<DocsFooter>
			<LegalRow />
		</DocsFooter>
	),
} satisfies Stories;
