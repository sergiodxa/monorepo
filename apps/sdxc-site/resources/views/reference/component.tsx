/**
 * One component's reference page: what it is, how to install and import it, its parts, live
 * examples, and every prop it takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font, text, weight } from "@sdxc/u/typography";
import { CodeBlock } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";
import { Frame } from "remix/component";

import type { PropsTable, ComponentReference } from "~/app/services/components";

import { toHeadline } from "~/app/services/headline";
import { pkgHref } from "~/app/services/package-sites";
import CompositionTree from "~/resources/components/composition-tree";
import DemoLinks from "~/resources/components/demo-links";
import { CODE_LABELS } from "~/resources/components/docs-labels";
import { EntryContent, EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import PropsReference from "~/resources/components/props-reference";
import ReferenceProse from "~/resources/components/reference-prose";
import ReferenceSection from "~/resources/components/reference-section";
import ReferenceTable from "~/resources/components/reference-table";
import routes from "~/routes/web";

/** The install line every component page carries: `@sdxc/ui` brings the components, `remix` renders them. */
const INSTALL = `npm add @sdxc/ui remix`;

/** The stylesheet an app imports once, which every component reads its colors from. */
const THEME_IMPORT = `import "@sdxc/ui/theme.css";`;

/** The fragment a part's own props are linked by. */
export function partAnchor(name: string): string {
	return `props-${name.replace(/\./g, "-").toLowerCase()}`;
}

/**
 * One prop interface as the page prints it. An interface declaring nothing of its own
 * still says something worth reading — that it is the host element's whole attribute
 * surface — so the inherited line stands in for the table rather than beside nothing.
 */
function PropsBlock(handle: Handle<{ owner: string; props: PropsTable }>) {
	return () => {
		let { owner, props } = handle.props;

		return (
			<div mix={[vstack({ gap: 2, align: "stretch" })]}>
				{props.rows.length > 0 ? (
					<PropsReference label={`${owner} props`} nameLabel="Prop" rows={props.rows} />
				) : null}

				{props.inherits.map((inherited) => (
					<p key={inherited} mix={[m(0), text("sm"), fg("neutral")]}>
						Also accepts everything in <code mix={[font("mono")]}>{inherited}</code>.
					</p>
				))}
			</div>
		);
	};
}

namespace ComponentView {
	export interface Props {
		/** The component's slug, which its frames and its copy command name. */
		component: string;
		reference: ComponentReference;
		/** The specifier its import line shows. */
		importedFrom: string;
		href: string;
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
		copyGuideHref: string;
		/** Whether a live preview leads the page. */
		hasPreview: boolean;
		/** Whole pages built with the component's namespace. */
		demos?: {
			title: string;
			links: Array<{ href: string; title: string; description: string; eyebrow?: string }>;
		};
		/** Examples that run, each in a frame of its own. */
		liveExamples: Array<{ slug: string; title: string }>;
		/** Examples shown as code, for a component with none that run. */
		examples: string[];
	}
}

/** The reference, each section drawn only when the component has something for it. */
export default function ComponentView(handle: Handle<ComponentView.Props>) {
	return () => {
		let {
			component,
			copyGuideHref,
			demos,
			examples,
			hasPreview,
			href,
			importedFrom,
			liveExamples,
			markdownHref,
			markdownUrl,
			reference,
			sourceUrl,
		} = handle.props;
		let hasExamples = liveExamples.length > 0 || examples.length > 0;

		return (
			<article mix={[mf("h-entry"), vstack({ gap: 10, align: "stretch" })]}>
				<header mix={[vstack({ gap: 4, align: "stretch" })]}>
					<DocsPageHeader>
						<DocsPageHeader.Crumbs>
							<DocsPageHeader.Crumb href={pkgHref.index()}>Packages</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb href={pkgHref.site("ui")}>@sdxc/ui</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb href={pkgHref.list("ui", "components")}>
								Components
							</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb current>{reference.name}</DocsPageHeader.Crumb>
						</DocsPageHeader.Crumbs>
						<DocsPageHeader.Title>
							<EntryTitle href={href}>{reference.name}</EntryTitle>
						</DocsPageHeader.Title>
						<DocsPageHeader.Description>
							<EntrySummary>
								<ReferenceProse>{toHeadline(reference.summary)}</ReferenceProse>
							</EntrySummary>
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
					{hasPreview ? <Frame src={routes.frames.preview.href({ component })} /> : null}

					{demos ? (
						<ReferenceSection
							id="demos"
							title={demos.title}
							lead="Whole pages built only from @sdxc/ui, each for an invented product with its own palette and type. They open in a new tab."
						>
							<DemoLinks links={demos.links} />
							<p mix={[m(0), text("sm"), fg("neutral")]}>
								Every demo, landings and docs sites alike, is listed in the{" "}
								<a href={routes.showcase.index.href(null, { searchParams: { kind: "demo" } })}>
									showcase
								</a>
								.
							</p>
						</ReferenceSection>
					) : null}

					<ReferenceSection
						id="installation"
						title="Installation"
						lead="An ordinary dependency: install it, import the theme once, and import the component where it is used."
					>
						<div mix={[vstack({ gap: 3, align: "stretch" })]}>
							<CodeBlock labels={CODE_LABELS} code={INSTALL} language="bash">
								<CodeBlock.Header>
									<CodeBlock.Title>Terminal</CodeBlock.Title>
									<CodeBlock.Copy />
								</CodeBlock.Header>
							</CodeBlock>
							<CodeBlock labels={CODE_LABELS} code={THEME_IMPORT} language="typescript" />
							{reference.module === "components" ? (
								<>
									<p mix={[m(0), text("base"), fg("neutral")]}>
										Or <a href={copyGuideHref}>copy it into your project</a> to edit it:
									</p>
									<CodeBlock labels={CODE_LABELS} code={`sdxc ui add ${component}`} language="bash">
										<CodeBlock.Header>
											<CodeBlock.Title>Terminal</CodeBlock.Title>
											<CodeBlock.Copy />
										</CodeBlock.Header>
									</CodeBlock>
								</>
							) : null}
						</div>
					</ReferenceSection>

					<ReferenceSection id="usage" title="Usage">
						<div mix={[vstack({ gap: 3, align: "stretch" })]}>
							<CodeBlock
								labels={CODE_LABELS}
								code={`import { ${reference.name} } from "${importedFrom}";`}
								language="typescript"
							/>
							<p mix={[m(0), text("base"), fg("neutral")]}>
								<ReferenceProse>{reference.description}</ReferenceProse>
							</p>
						</div>
					</ReferenceSection>

					{reference.parts.length > 0 ? (
						<ReferenceSection
							id="composition"
							title="Composition"
							lead="The parts the component publishes, each a static property of the host."
						>
							<CompositionTree host={reference.name} parts={reference.parts} />
						</ReferenceSection>
					) : null}

					{hasExamples ? (
						<ReferenceSection id="examples" title="Examples">
							<div mix={[vstack({ gap: 4, align: "stretch" })]}>
								{liveExamples.map((example) => (
									<section key={example.slug} mix={[vstack({ gap: 3, align: "stretch" })]}>
										<h3 mix={[m(0), text("base"), weight("semibold")]}>{example.title}</h3>
										<Frame src={routes.frames.example.href({ component, example: example.slug })} />
									</section>
								))}
								{examples.map((example) => (
									<CodeBlock language="tsx" labels={CODE_LABELS} key={example} code={example} />
								))}
							</div>
						</ReferenceSection>
					) : null}

					<ReferenceSection
						id="props"
						title="Props"
						lead="Read from the component's own types, so every prop, every default and every allowed value is listed."
					>
						<div mix={[vstack({ gap: 6, align: "stretch" })]}>
							<PropsBlock owner={reference.name} props={reference.props} />

							{reference.parts.map((part) => (
								<section key={part.name} mix={[vstack({ gap: 3, align: "stretch" })]}>
									<h3
										id={partAnchor(part.name)}
										mix={[m(0), font("mono"), text("base"), weight("semibold")]}
									>
										{part.name}
									</h3>
									<PropsBlock owner={part.name} props={part.props} />
								</section>
							))}
						</div>
					</ReferenceSection>

					{reference.types.length > 0 ? (
						<ReferenceSection id="types" title="Types">
							<ReferenceTable
								label={`${reference.name} types`}
								columns={["Name", "Values", "What it decides"]}
								rows={reference.types.map((type) => [
									<code mix={[font("mono"), text("sm"), fg("neutral.emphasis")]}>{type.name}</code>,
									<code mix={[font("mono"), text("sm"), fg("neutral")]}>
										{type.values.join(" | ")}
									</code>,
									<span mix={[text("sm"), fg("neutral")]}>
										<ReferenceProse>{type.description}</ReferenceProse>
									</span>,
								])}
							/>
						</ReferenceSection>
					) : null}

					{reference.related.length > 0 ? (
						<ReferenceSection
							id="related"
							title="Also exported"
							lead="Other components this module publishes."
						>
							<ul mix={[m(0)]}>
								{reference.related.map((entry) => (
									<li key={entry.name} mix={[text("sm")]}>
										<code mix={[font("mono")]}>{entry.name}</code>
									</li>
								))}
							</ul>
						</ReferenceSection>
					) : null}
				</EntryContent>
			</article>
		);
	};
}
