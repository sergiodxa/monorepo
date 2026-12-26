/**
 * The shell every documentation page composes into: the site header kept on screen, the
 * tree pinned on the left opened at the page being read, the page closed by where to go next,
 * its own headings where it has them, and a footer with the author's credit beside the tree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, MixValue, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { relative } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m } from "@sdxc/u/size";
import { before, hover, when } from "@sdxc/u/state";
import { text } from "@sdxc/u/typography";
import { Callout } from "@sdxc/ui";
import { DocsFooter, DocsLayout as Shell, DocsNav, DocsPager, findNeighbours } from "@sdxc/ui/docs";

import type { Anchor } from "~/app/services/article";
import type { NavTree } from "~/app/services/navigation-tree";

import { pickSidebarAd } from "~/app/services/ads";
import { flattenNav, toDocsTree } from "~/app/services/navigation-tree";
import { AUTHOR_NAME, DISCORD_URL } from "~/config/constants";
import AuthorNote from "~/resources/components/author-note";
import DocsFeedbackBlock from "~/resources/components/docs-feedback-block";
import SidebarAd from "~/resources/components/sidebar-ad";
import SiteHeader from "~/resources/components/site-header";
import routes from "~/routes/web";

/** Where the collection is read and its issues are filed. */
const REPOSITORY_HREF = "https://github.com/sergiodxa/monorepo";

/** The year the footer's copyright line names. */
const COPYRIGHT_YEAR = 2026;

/** The site's standing pages, linked from every docs page's footer. */
const FOOTER_LINKS: { label: string; href: string }[] = [
	{ label: "Philosophy", href: routes.philosophy.href() },
	{ label: "Maintenance", href: routes.maintenance.href() },
	{ label: "Security", href: routes.security.href() },
	{ label: "Changelog", href: routes.docs.changelog.href() },
	{ label: "Sponsor", href: routes.sponsors.href() },
	{ label: "Community", href: DISCORD_URL },
	{ label: "GitHub", href: REPOSITORY_HREF },
];

/** The site header: its 4rem bar and 1px rule, which the sticky columns sit below. */
const HEADER_HEIGHT = "calc(4rem + 1px)";

/**
 * A tree with more pages than this folds its groups to the ones holding the current page,
 * so a reader of the component catalogue meets a short list rather than every entry.
 */
const FOLD_THRESHOLD = 40;

/** Indents the sidebar's contact line by the page links' padding, so its text starts where theirs does. */
const CONTACT_ALIGN = "0.5rem";

namespace DocsLayout {
	export interface Props {
		tree: NavTree;
		/** The path being read, which marks one link in the tree as current and seeds the pager. */
		activePath: string;
		children: RemixNode;
		/**
		 * The page's own headings: a rail beside the prose where there is room, and a sticky
		 * "On this page" bar under the header where there is not. Too few draw neither.
		 */
		anchors?: Anchor[];
		/**
		 * Closes the page with "Was this page helpful?"; `sent` swaps it for the thank-you on
		 * the page a vote redirected back to. Index pages leave it out.
		 */
		feedback?: { sent: boolean };
		/** The `?filter=` the page was asked with, which a reader without script submits from the tree's field. */
		filterQuery?: string | null;
		/**
		 * An opening drawn across the full width under the header, before the tree and the
		 * rail start, so the page opens as a landing and reads as docs from the content down.
		 */
		hero?: RemixNode;
		/** Mixins for the layout's outer box, which holds the hero and the page together. */
		mix?: MixValue<HTMLElement>;
	}
}

/**
 * Renders the header, the tree closed by a link to the contact form, and the page between
 * them. The pager stays inside the page's own section, so it follows the path a section was
 * written as rather than crossing into an unrelated one.
 */
export default function DocsLayout(handle: Handle<DocsLayout.Props>) {
	return () => {
		let {
			activePath,
			anchors = [],
			children,
			feedback,
			filterQuery,
			hero,
			mix,
			tree,
		} = handle.props;
		let docsTree = toDocsTree(tree);
		let { next, previous } = findNeighbours(docsTree, activePath, { boundary: "section" });
		let section = previous?.section ?? next?.section;
		let { ad } = pickSidebarAd(activePath);

		let nav = (
			<DocsNav
				tree={docsTree}
				activePath={activePath}
				collapseGroups={flattenNav(tree).length > FOLD_THRESHOLD}
				query={filterQuery ?? undefined}
			>
				<DocsNav.Filter>
					<DocsNav.FilterLabel>Filter pages</DocsNav.FilterLabel>
					<DocsNav.FilterInput placeholder="Filter pages" />
					<DocsNav.FilterEmpty>No page title matches. Try search instead.</DocsNav.FilterEmpty>
				</DocsNav.Filter>
				<DocsNav.Footer>
					<p
						data-docs-contact=""
						mix={[m(0), raw({ marginInlineStart: CONTACT_ALIGN }), text("sm"), fg("neutral.muted")]}
					>
						Can’t find it?{" "}
						<a
							href={routes.docs.contact.index.href()}
							mix={[fg("neutral.emphasis"), hover(fg("brand"))]}
						>
							Contact us
						</a>
					</p>
				</DocsNav.Footer>
			</DocsNav>
		);

		return (
			<Shell dock="md" stickyTop={HEADER_HEIGHT} toc={anchors} mix={mix}>
				<Shell.Header>
					<SiteHeader activePath={activePath} docs />
				</Shell.Header>
				{hero}
				<Shell.Shell>
					<Shell.Sidebar>{nav}</Shell.Sidebar>
					<Shell.Content>
						<Shell.Bar>
							<Shell.Menu>Menu</Shell.Menu>
							<Shell.BarOutline>On this page</Shell.BarOutline>
						</Shell.Bar>
						<Shell.Article>
							<div
								mix={[
									relative(),
									raw({ isolation: "isolate" }),
									hero ? null : gridBackdrop(),
									smoothJumps(),
								]}
							>
								{feedback?.sent ? <FeedbackSent path={activePath} /> : null}
								{children}
								{previous || next ? (
									<DocsPager aria-label="Pagination" mix={[raw({ marginBlockStart: "4rem" })]}>
										{previous ? (
											<DocsPager.Link direction="previous" href={previous.href}>
												<DocsPager.Label>
													Previous
													{previous.section && previous.section !== section ? (
														<DocsPager.Section>{previous.section}</DocsPager.Section>
													) : null}
												</DocsPager.Label>
												<DocsPager.Title>{previous.title}</DocsPager.Title>
											</DocsPager.Link>
										) : null}
										{next ? (
											<DocsPager.Link direction="next" href={next.href}>
												<DocsPager.Label>
													Next
													{next.section && next.section !== section ? (
														<DocsPager.Section>{next.section}</DocsPager.Section>
													) : null}
												</DocsPager.Label>
												<DocsPager.Title>{next.title}</DocsPager.Title>
											</DocsPager.Link>
										) : null}
									</DocsPager>
								) : null}
							</div>
						</Shell.Article>
					</Shell.Content>
					<Shell.Rail>
						<Shell.Outline>On this page</Shell.Outline>
						<SidebarAd ad={ad} />
					</Shell.Rail>
					<Shell.Footer>
						<DocsFooter>
							<DocsFooter.Content>
								{feedback ? <DocsFeedbackBlock path={activePath} sent={feedback.sent} /> : null}
								<AuthorNote />
							</DocsFooter.Content>
							<DocsFooter.Meta>
								<DocsFooter.Legal>
									© {COPYRIGHT_YEAR} {AUTHOR_NAME}. MIT licensed.
								</DocsFooter.Legal>
								<DocsFooter.Links aria-label="Site">
									{FOOTER_LINKS.map((link) => (
										<DocsFooter.Link key={link.href} href={link.href}>
											{link.label}
										</DocsFooter.Link>
									))}
								</DocsFooter.Links>
							</DocsFooter.Meta>
						</DocsFooter>
					</Shell.Footer>
				</Shell.Shell>
				<Shell.Drawer aria-label={tree.label}>
					<Shell.DrawerHeader>
						<Shell.DrawerTitle>{tree.label}</Shell.DrawerTitle>
						<Shell.DrawerClose aria-label="Close menu" />
					</Shell.DrawerHeader>
					<Shell.DrawerContent>{nav}</Shell.DrawerContent>
				</Shell.Drawer>
			</Shell>
		);
	};
}

namespace FeedbackSent {
	export interface Props {
		/** The page the vote was about, which the contact link carries along. */
		path: string;
	}
}

/**
 * The thank-you a vote returns to, at the top of the page: the vote reloads the page at its
 * top, so this is where the reader sees it answered, with the contact form one click away.
 */
function FeedbackSent(handle: Handle<FeedbackSent.Props>) {
	return () => (
		<Callout kind="tip" mix={[raw({ marginBlockEnd: "1.5rem" })]}>
			<Callout.Title>Feedback sent</Callout.Title>
			<p mix={[m(0)]}>
				Thanks for the feedback. Have a question it didn’t answer?{" "}
				<a
					href={`${routes.docs.contact.index.href()}?${new URLSearchParams({ page: handle.props.path })}`}
					mix={[fg("brand")]}
				>
					Contact us
				</a>
				.
			</p>
		</Callout>
	);
}

/**
 * The faint grid the page opens over, fading out from the title's corner, so the top of
 * every docs page shares the landing's texture while the prose below reads on plain ground.
 */
function gridBackdrop() {
	return before(
		raw({
			content: '""',
			position: "absolute",
			insetBlockStart: "-2.5rem",
			insetInline: "calc(-1 * var(--docs-gutter, 1rem))",
			blockSize: "28rem",
			zIndex: -1,
			backgroundImage:
				"linear-gradient(to right, var(--ui-neutral-border) 1px, transparent 1px), linear-gradient(to bottom, var(--ui-neutral-border) 1px, transparent 1px)",
			backgroundSize: "3rem 3rem",
			opacity: 0.45,
			maskImage: "radial-gradient(70% 90% at 30% 0%, black, transparent 75%)",
			WebkitMaskImage: "radial-gradient(70% 90% at 30% 0%, black, transparent 75%)",
			pointerEvents: "none",
		}),
	);
}

/**
 * Glides the document to a heading picked from the rail or a `#` link, so the reader sees
 * which way the page moved; a reader who asked for reduced motion jumps straight there.
 */
function smoothJumps() {
	return media(
		"(prefers-reduced-motion: no-preference)",
		when(":root:has(&)", raw({ scrollBehavior: "smooth" })),
	);
}
