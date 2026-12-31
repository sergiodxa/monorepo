/**
 * One guide as a reader sees it: its trail, title and date, what they will have done by the end,
 * then the guide's own text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { MicroTime, mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { Typeset } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";

import { AUTHOR_NAME, AUTHOR_URL } from "~/config/constants";
import { EntrySummary, EntryTitle } from "~/resources/components/entry";
import GuideOutcomes from "~/resources/components/guide-outcomes";
import PageActions from "~/resources/components/page-actions";

/** One step of a guide page's trail; only a step with an `href` is somewhere to go. */
export interface Crumb {
	label: string;
	href?: string;
}

namespace GuideView {
	export interface Props {
		crumbs: Crumb[];
		title: string;
		description: string;
		/** The date as the guide's frontmatter writes it. */
		lastUpdated: string;
		outcomes: string[];
		href: string;
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
		/** The guide's Markdown, already rendered. */
		children: RemixNode;
	}
}

/** The guide under its header. */
export default function GuideView(handle: Handle<GuideView.Props>) {
	return () => {
		let {
			children,
			crumbs,
			description,
			href,
			lastUpdated,
			markdownHref,
			markdownUrl,
			outcomes,
			sourceUrl,
			title,
		} = handle.props;
		let updatedAt = new Date(lastUpdated);
		let dated = !Number.isNaN(updatedAt.getTime());

		return (
			<article mix={[mf("h-entry")]}>
				<header mix={[vstack({ gap: 3 })]}>
					<DocsPageHeader>
						<DocsPageHeader.Crumbs>
							{crumbs.map((crumb, index) => (
								<DocsPageHeader.Crumb
									key={crumb.label}
									href={crumb.href}
									current={index === crumbs.length - 1}
								>
									{crumb.label}
								</DocsPageHeader.Crumb>
							))}
						</DocsPageHeader.Crumbs>
						<DocsPageHeader.Title>
							<EntryTitle href={href}>{title}</EntryTitle>
						</DocsPageHeader.Title>
						<DocsPageHeader.Description>
							<EntrySummary>{description}</EntrySummary>
						</DocsPageHeader.Description>
						<DocsPageHeader.Meta>
							<p mix={[m(0)]}>
								Last updated{" "}
								{dated ? (
									<MicroTime property="dt-updated" value={updatedAt}>
										{formatUpdated(lastUpdated)}
									</MicroTime>
								) : (
									formatUpdated(lastUpdated)
								)}
								{" by "}
								<span mix={[mf("p-author", "h-card")]}>
									<a
										href={AUTHOR_URL}
										mix={[mf("p-name", "u-url"), fg("neutral"), when("&:hover", fg("brand"))]}
									>
										{AUTHOR_NAME}
									</a>
								</span>
							</p>
							<PageActions
								markdownHref={markdownHref}
								markdownUrl={markdownUrl}
								sourceUrl={sourceUrl}
							/>
						</DocsPageHeader.Meta>
					</DocsPageHeader>

					<GuideOutcomes outcomes={outcomes} />
				</header>

				<div mix={[mf("e-content")]}>
					<Typeset preset="docs" mix={[m("2.5rem", 0, 0, 0)]}>
						{children}
					</Typeset>
				</div>
			</article>
		);
	};
}

/**
 * A guide's `lastUpdated` as a reader says it ("Oct 12, 2026"), read in UTC so the day
 * printed is the day written in the frontmatter wherever the Worker runs. A value that is
 * not a date is shown as written.
 */
function formatUpdated(date: string): string {
	let parsed = new Date(date);
	if (Number.isNaN(parsed.getTime())) return date;
	return parsed.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" });
}
