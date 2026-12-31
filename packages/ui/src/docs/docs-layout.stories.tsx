/**
 * A guide in the whole docs shell, a page too short for an outline, and the menu a phone opens in
 * place of the sidebar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { bg, borderEdge, fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { bs, m, pi } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { CodeBlock } from "../components/code-block.js";
import { Link } from "../components/link.js";
import { StoryPage } from "../test/story-page.js";

import type { DocsTree } from "./utils/docs-tree.js";

import { DocsFooter } from "./docs-footer.js";
import { DocsLayout } from "./docs-layout.js";
import { DocsNav } from "./docs-nav.js";
import { DocsPager } from "./docs-pager.js";

/** The sidebar the shell draws docked and in the drawer. */
const TREE: DocsTree = {
	label: "Documentation",
	sections: [
		{
			title: "Get started",
			items: [
				{ title: "Quickstart", href: "/docs/quickstart" },
				{ title: "Install the CLI", href: "/docs/cli" },
			],
		},
		{
			title: "Alerts",
			items: [
				{ title: "How alerts work", href: "/docs/alerts" },
				{ title: "Escalation policies", href: "/docs/escalation" },
			],
		},
	],
};

/** The guide's sections, each a heading the rail links to, a paragraph and a command. */
const SECTIONS = [
	{
		id: "install",
		title: "Install",
		body: "Install the command line with your package manager. It runs on macOS, Linux and Windows.",
		code: "bun add --global @acme/cli",
	},
	{
		id: "log-in",
		title: "Log in",
		body: "Run the login command and approve the request in your browser. The session stays on this machine.",
		code: "acme login",
	},
	{
		id: "use-it-in-ci",
		title: "Use it in CI",
		body: "Create an access token in Settings and expose it to the runner as an environment variable. The command line reads it before it looks for a session.",
		code: "ACME_TOKEN=$TOKEN acme monitors list",
	},
];

/** Height of the bar over the shell, which the sticky columns sit below. */
const HEADER_HEIGHT = "3.5rem";

/** Props accepted by {@link Guide}. */
interface GuideProps {
	/** Presses the menu button as the story loads. */
	menuOpen?: boolean;
	/** How many of {@link SECTIONS} the page has; one is too few for an outline. */
	sections: number;
	/** What closes the page inside the article. */
	children?: RemixNode;
}

/** A guide in the shell, with the site's bar over it and the footer under it. */
function Guide(handle: Handle<GuideProps>) {
	return () => {
		let sections = SECTIONS.slice(0, handle.props.sections);
		return (
			<StoryPage>
				<DocsLayout
					toc={sections.map((section) => ({ id: section.id, text: section.title, level: 2 }))}
					stickyTop={HEADER_HEIGHT}
				>
					<DocsLayout.Header>
						<div
							mix={[
								hstack({ gap: 6, align: "center", justify: "between" }),
								bs(HEADER_HEIGHT),
								pi(6),
								bg("neutral.bg"),
								borderEdge("block-end", { color: "neutral.border", width: 1, style: "solid" }),
							]}
						>
							<span mix={[weight("semibold"), fg("neutral.emphasis")]}>Acme Docs</span>
							<Link href="/support" mix={text("sm")}>
								Support
							</Link>
						</div>
					</DocsLayout.Header>
					<DocsLayout.Shell>
						<DocsLayout.Sidebar>
							<DocsNav tree={TREE} activePath="/docs/cli" />
						</DocsLayout.Sidebar>
						<DocsLayout.Content>
							<DocsLayout.Bar>
								<DocsLayout.Menu data-story-press={handle.props.menuOpen ? "" : undefined}>
									Menu
								</DocsLayout.Menu>
								<DocsLayout.BarOutline>On this page</DocsLayout.BarOutline>
							</DocsLayout.Bar>
							<DocsLayout.Article>
								<div mix={vstack({ gap: 8, align: "stretch" })}>
									<h1 mix={[m(0), text("3xl"), weight("bold"), fg("neutral.emphasis")]}>
										Install the CLI
									</h1>
									{sections.map((section) => (
										<section key={section.id} mix={vstack({ gap: 3, align: "stretch" })}>
											<h2 id={section.id} mix={[m(0), text("xl"), weight("semibold")]}>
												{section.title}
											</h2>
											<p mix={[m(0), fg("neutral")]}>{section.body}</p>
											<CodeBlock
												language="sh"
												code={section.code}
												labels={{ copy: "Copy code", copied: "Copied" }}
											/>
										</section>
									))}
									{handle.props.children}
								</div>
							</DocsLayout.Article>
						</DocsLayout.Content>
						<DocsLayout.Rail>
							<DocsLayout.Outline>On this page</DocsLayout.Outline>
						</DocsLayout.Rail>
						<DocsLayout.Footer>
							<DocsFooter>
								<DocsFooter.Meta>
									<DocsFooter.Legal>© 2026 Acme. MIT licensed.</DocsFooter.Legal>
									<DocsFooter.Links aria-label="Site">
										<DocsFooter.Link href="/privacy">Privacy</DocsFooter.Link>
										<DocsFooter.Link href="/status">Status</DocsFooter.Link>
									</DocsFooter.Links>
								</DocsFooter.Meta>
							</DocsFooter>
						</DocsLayout.Footer>
					</DocsLayout.Shell>
					<DocsLayout.Drawer aria-label="Documentation">
						<DocsLayout.DrawerHeader>
							<DocsLayout.DrawerTitle>Documentation</DocsLayout.DrawerTitle>
							<DocsLayout.DrawerClose aria-label="Close menu" />
						</DocsLayout.DrawerHeader>
						<DocsLayout.DrawerContent>
							<DocsNav tree={TREE} activePath="/docs/cli" />
						</DocsLayout.DrawerContent>
					</DocsLayout.Drawer>
				</DocsLayout>
			</StoryPage>
		);
	};
}

export default {
	guide: () => (
		<Guide sections={3}>
			<DocsPager aria-label="Pagination">
				<DocsPager.Link direction="previous" href="/docs/quickstart">
					<DocsPager.Label>Previous</DocsPager.Label>
					<DocsPager.Title>Quickstart</DocsPager.Title>
				</DocsPager.Link>
				<DocsPager.Link direction="next" href="/docs/alerts">
					<DocsPager.Label>
						Next
						<DocsPager.Section>Alerts</DocsPager.Section>
					</DocsPager.Label>
					<DocsPager.Title>How alerts work</DocsPager.Title>
				</DocsPager.Link>
			</DocsPager>
		</Guide>
	),
	withoutOutline: () => <Guide sections={1} />,
	menuOpen: () => <Guide sections={3} menuOpen />,
} satisfies Stories;
