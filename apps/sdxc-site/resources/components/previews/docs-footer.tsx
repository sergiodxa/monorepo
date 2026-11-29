/**
 * Live preview for `DocsFooter`: the compact close of a docs page, a byline over one row of
 * legal and site links, as `DocsLayout` draws it beside the pinned sidebar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is, m } from "@sdxc/u/size";
import { DocsFooter } from "@sdxc/ui/docs";

/** The source the page shows, matching the markup below. */
const CODE = `<DocsLayout.Footer>
	<DocsFooter>
		<DocsFooter.Content>
			<p>Written by the Acme team.</p>
		</DocsFooter.Content>
		<DocsFooter.Meta>
			<DocsFooter.Legal>© 2026 Acme. MIT licensed.</DocsFooter.Legal>
			<DocsFooter.Links aria-label="Site">
				<DocsFooter.Link href="/privacy">Privacy</DocsFooter.Link>
				<DocsFooter.Link href="/terms">Terms</DocsFooter.Link>
				<DocsFooter.Link href="/status">Status</DocsFooter.Link>
				<DocsFooter.Link href="https://github.com/acme">GitHub</DocsFooter.Link>
			</DocsFooter.Links>
		</DocsFooter.Meta>
	</DocsFooter>
</DocsLayout.Footer>`;

/** The footer's links, in the order they read. */
const LINKS = [
	{ label: "Privacy", href: "#privacy" },
	{ label: "Terms", href: "#terms" },
	{ label: "Status", href: "#status" },
	{ label: "GitHub", href: "#github" },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full")]}>
			<DocsFooter>
				<DocsFooter.Content>
					<p mix={[m(0)]}>Written by the Acme team.</p>
				</DocsFooter.Content>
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
			</DocsFooter>
		</div>
	),
};
