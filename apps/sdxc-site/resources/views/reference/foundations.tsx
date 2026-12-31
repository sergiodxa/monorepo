/**
 * The page that introduces one namespace of the UI package: when to reach for it, the ideas its
 * components share, and the CSS variables it reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { font, leading, nowrap, text, weight } from "@sdxc/u/typography";
import { CodeBlock, Typeset } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";

import type { Foundations } from "~/resources/content/foundations";

import { pkgHref } from "~/app/services/package-sites";
import { CODE_LABELS } from "~/resources/components/docs-labels";
import { EntryContent, EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import ReferenceSection from "~/resources/components/reference-section";
import ReferenceTable from "~/resources/components/reference-table";
import routes from "~/routes/web";

/** The namespaces whose demos the gallery lists, so their intro points readers at them. */
const DEMOED_MODULES = new Set<Foundations["module"]>(["landing", "docs", "app"]);

/** The id a variables group's heading takes, from its title. */
export function variablesAnchor(title: string): string {
	return `variables-${title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "")}`;
}

namespace InlineCode {
	export interface Props {
		/** Prose that marks code between backticks, as the Foundations records write it. */
		text: string;
	}
}

/**
 * Draws a line of Foundations prose with every backticked span set as code, so a component,
 * prop or variable name reads as something to type.
 */
function InlineCode(handle: Handle<InlineCode.Props>) {
	return () =>
		handle.props.text.split("`").map((part, index) =>
			index % 2 === 1 ? (
				<code
					mix={[
						font("mono"),
						raw({
							fontSize: "0.875em",
							paddingInline: "0.25em",
							whiteSpace: "nowrap",
							borderRadius: "0.25rem",
							backgroundColor: "var(--ui-neutral-bg-tint)",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					]}
				>
					{part}
				</code>
			) : (
				part
			),
		);
}

namespace FoundationsView {
	export interface Props {
		foundations: Foundations;
		href: string;
		themingHref: string;
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
	}
}

/** The introduction, then the shared ideas and every variable. */
export default function FoundationsView(handle: Handle<FoundationsView.Props>) {
	return () => {
		let { foundations, href, markdownHref, markdownUrl, sourceUrl, themingHref } = handle.props;

		return (
			<article mix={[mf("h-entry"), vstack({ gap: 10, align: "stretch" })]}>
				<header mix={[vstack({ gap: 4, align: "stretch" })]}>
					<DocsPageHeader>
						<DocsPageHeader.Crumbs>
							<DocsPageHeader.Crumb href={pkgHref.index()}>Packages</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb href={pkgHref.site("ui")}>@sdxc/ui</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb href={pkgHref.list("ui", "guides")}>
								Guides
							</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb current>{foundations.title}</DocsPageHeader.Crumb>
						</DocsPageHeader.Crumbs>
						<DocsPageHeader.Title>
							<EntryTitle href={href}>{foundations.title}</EntryTitle>
						</DocsPageHeader.Title>
						<DocsPageHeader.Description>
							<EntrySummary>{foundations.summary}</EntrySummary>
						</DocsPageHeader.Description>
						<DocsPageHeader.Meta>
							<PageActions
								markdownHref={markdownHref}
								markdownUrl={markdownUrl}
								sourceUrl={sourceUrl}
							/>
						</DocsPageHeader.Meta>
					</DocsPageHeader>
				</header>

				<EntryContent>
					<Typeset preset="docs">
						{foundations.intro.map((paragraph) => (
							<p key={paragraph}>{paragraph}</p>
						))}
						{DEMOED_MODULES.has(foundations.module) ? (
							<p>
								See the components assembled into whole sites in the{" "}
								<a href={routes.showcase.index.href(null, { searchParams: { kind: "demo" } })}>
									showcase
								</a>
								.
							</p>
						) : null}
					</Typeset>

					<CodeBlock
						labels={CODE_LABELS}
						code={`import "@sdxc/ui/theme.css";\nimport { … } from "${foundations.importPath}";`}
						language="typescript"
					/>

					<ReferenceSection id="when" title="When to reach for it">
						<Typeset preset="docs">
							<ul>
								{foundations.reachFor.map((line) => (
									<li key={line}>
										<InlineCode text={line} />
									</li>
								))}
							</ul>
						</Typeset>
					</ReferenceSection>

					<ReferenceSection id="ideas" title="Shared ideas">
						<ul
							mix={[
								m(0),
								p(0),
								raw({ listStyle: "none" }),
								grid(),
								gap(4),
								gridTemplate({ columns: "repeat(auto-fill, minmax(min(100%, 16rem), 1fr))" }),
							]}
						>
							{foundations.ideas.map((idea) => (
								<li
									key={idea.title}
									mix={[
										vstack({ gap: 1, align: "stretch" }),
										p(4),
										rounded("lg"),
										border({ color: "neutral.border", width: 1, style: "solid" }),
									]}
								>
									<span mix={[text("sm"), weight("semibold"), fg("neutral.emphasis")]}>
										{idea.title}
									</span>
									<span mix={[text("sm"), leading("relaxed"), fg("neutral")]}>
										<InlineCode text={idea.body} />
									</span>
								</li>
							))}
						</ul>
					</ReferenceSection>

					<ReferenceSection
						id="variables"
						title="CSS variables"
						lead="Every custom property the namespace reads or declares, with its default and what it controls."
					>
						<p mix={[m(0), text("sm"), fg("neutral")]}>
							<InlineCode text={foundations.roles} /> The roles are documented on{" "}
							<a href={themingHref}>Theming</a>.
						</p>
						{foundations.variables.map((group) => (
							<section key={group.title} mix={[vstack({ gap: 3, align: "stretch" })]}>
								<h3
									id={variablesAnchor(group.title)}
									mix={[m(0), text("lg"), fg("neutral.emphasis")]}
								>
									{group.title}
								</h3>
								{group.lead ? (
									<p mix={[m(0), text("sm"), fg("neutral")]}>
										<InlineCode text={group.lead} />
									</p>
								) : null}
								<ReferenceTable
									label={`${foundations.title}: ${group.title}`}
									columns={["Variable", "Default", "What it controls"]}
									rows={group.variables.map((variable) => [
										<code mix={[font("mono"), text("sm"), fg("neutral.emphasis")]}>
											{variable.name.split(", ").map((name, index) => (
												<>
													{index > 0 ? ", " : null}
													<span mix={[nowrap()]}>{name}</span>
												</>
											))}
										</code>,
										<code
											mix={[
												font("mono"),
												text("sm"),
												fg("neutral"),
												raw({ overflowWrap: "break-word", wordBreak: "normal" }),
											]}
										>
											{variable.default}
										</code>,
										<span mix={[text("sm"), fg("neutral")]}>
											<InlineCode text={variable.controls} />
										</span>,
									])}
								/>
							</section>
						))}
					</ReferenceSection>
				</EntryContent>
			</article>
		);
	};
}
