/**
 * Live preview for `DocsLayout`: a help docs page with its sidebar docked, the guide in a
 * reading measure and its headings in the rail. On a phone frame the sidebar moves into a
 * drawer and the headings into the sticky bar under the menu button.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocsTree } from "@sdxc/ui/docs";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { DocsLayout, DocsNav } from "@sdxc/ui/docs";

/** The sidebar the shell draws docked and in the drawer. */
const TREE: DocsTree = {
	label: "Documentation",
	sections: [
		{
			title: "Get started",
			items: [
				{ title: "Quickstart", href: "#quickstart" },
				{ title: "Install the CLI", href: "#cli" },
			],
		},
		{
			title: "Alerts",
			items: [
				{ title: "How alerts work", href: "#alerts" },
				{ title: "Escalation policies", href: "#escalation" },
			],
		},
	],
};

/** The guide's sections, each a heading the rail links to and a paragraph under it. */
const SECTIONS = [
	{
		id: "layout-preview-install",
		title: "Install",
		body: "Install the command line with your package manager. It runs on macOS, Linux and Windows.",
	},
	{
		id: "layout-preview-login",
		title: "Log in",
		body: "Run the login command and approve the request in your browser. The session stays on this machine.",
	},
	{
		id: "layout-preview-ci",
		title: "Use it in CI",
		body: "Create an access token in Settings and expose it to the runner as an environment variable.",
	},
];

/** The source the page shows, matching the markup below. */
const CODE = `<DocsLayout toc={anchors} stickyTop="4rem">
	<DocsLayout.Header>
		<SiteHeader>
			<SiteHeader.Brand>
				<a href="/">Acme</a>
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<SiteHeader.Link href="/docs">Docs</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>…</SiteHeader.Actions>
		</SiteHeader>
	</DocsLayout.Header>
	<DocsLayout.Shell>
		<DocsLayout.Sidebar>
			<DocsNav tree={tree} activePath={url.pathname} />
		</DocsLayout.Sidebar>
		<DocsLayout.Content>
			<DocsLayout.Bar>
				<DocsLayout.Menu>Menu</DocsLayout.Menu>
				<DocsLayout.BarOutline>On this page</DocsLayout.BarOutline>
			</DocsLayout.Bar>
			<DocsLayout.Article>
				<h1>Install the CLI</h1>
				…
			</DocsLayout.Article>
		</DocsLayout.Content>
		<DocsLayout.Rail>
			<DocsLayout.Outline>On this page</DocsLayout.Outline>
		</DocsLayout.Rail>
	</DocsLayout.Shell>
	<DocsLayout.Drawer aria-label="Documentation">
		<DocsLayout.DrawerHeader>
			<DocsLayout.DrawerTitle>Documentation</DocsLayout.DrawerTitle>
			<DocsLayout.DrawerClose aria-label="Close menu" />
		</DocsLayout.DrawerHeader>
		<DocsLayout.DrawerContent>
			<DocsNav tree={tree} activePath={url.pathname} />
		</DocsLayout.DrawerContent>
	</DocsLayout.Drawer>
</DocsLayout>`;

/** What the preview registry reads: the source to show, and the shell to draw. */
export default {
	code: CODE,
	flush: true,
	viewports: true,
	render: () => (
		<DocsLayout
			toc={SECTIONS.map((section) => ({ id: section.id, text: section.title, level: 2 }))}
			drawerId="docs-layout-preview-drawer"
		>
			<DocsLayout.Shell>
				<DocsLayout.Sidebar>
					<DocsNav tree={TREE} activePath="#cli" />
				</DocsLayout.Sidebar>
				<DocsLayout.Content>
					<DocsLayout.Bar>
						<DocsLayout.Menu>Menu</DocsLayout.Menu>
						<DocsLayout.BarOutline>On this page</DocsLayout.BarOutline>
					</DocsLayout.Bar>
					<DocsLayout.Article main={false}>
						<div mix={[vstack({ gap: 6 })]}>
							<h1 mix={[m(0), text("3xl"), weight("bold"), fg("neutral.emphasis")]}>
								Install the CLI
							</h1>
							{SECTIONS.map((section) => (
								<section key={section.id} mix={[vstack({ gap: 2 })]}>
									<h2 id={section.id} mix={[m(0), text("xl"), weight("semibold")]}>
										{section.title}
									</h2>
									<p mix={[m(0), fg("neutral")]}>{section.body}</p>
								</section>
							))}
						</div>
					</DocsLayout.Article>
				</DocsLayout.Content>
				<DocsLayout.Rail>
					<DocsLayout.Outline>On this page</DocsLayout.Outline>
				</DocsLayout.Rail>
			</DocsLayout.Shell>
			<DocsLayout.Drawer aria-label="Documentation">
				<DocsLayout.DrawerHeader>
					<DocsLayout.DrawerTitle>Documentation</DocsLayout.DrawerTitle>
					<DocsLayout.DrawerClose aria-label="Close menu" />
				</DocsLayout.DrawerHeader>
				<DocsLayout.DrawerContent>
					<DocsNav tree={TREE} activePath="#cli" />
				</DocsLayout.DrawerContent>
			</DocsLayout.Drawer>
		</DocsLayout>
	),
};
