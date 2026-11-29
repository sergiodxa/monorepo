/**
 * `GET /api/ui/:component` — one component's reference, and the theming page that shares
 * the segment with the catalogue.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font, text, weight } from "@sdxc/u/typography";
import { CodeBlock } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";
import { Frame } from "remix/component";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { Anchor } from "~/app/services/article";
import type { PropsTable } from "~/app/services/components";

import { withBundleCache } from "~/app/http/caching";
import notFound from "~/app/http/controllers/docs-not-found";
import foundationsPage from "~/app/http/controllers/ui-foundations";
import themingPage from "~/app/http/controllers/ui-theming";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { THEMING_SLUG, CATALOGUE_SOURCE_BASE } from "~/app/services/catalogue-pages";
import { importPath, readComponent } from "~/app/services/components";
import { toHeadline } from "~/app/services/headline";
import { buildComponentsNav } from "~/app/services/navigation";
import { absoluteUrl } from "~/config/constants";
import CompositionTree from "~/resources/components/composition-tree";
import DemoLinks from "~/resources/components/demo-links";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import { CODE_LABELS } from "~/resources/components/docs-labels";
import { EntryContent, EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import { findPreview, listExamples } from "~/resources/components/preview-registry.server";
import PropsReference from "~/resources/components/props-reference";
import ReferenceProse from "~/resources/components/reference-prose";
import ReferenceSection from "~/resources/components/reference-section";
import ReferenceTable from "~/resources/components/reference-table";
import { findFoundations } from "~/resources/content/foundations";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import { demoAppLinks } from "~/resources/views/demo-apps";
import { demoDocsLinks } from "~/resources/views/demo-docs";
import { demoLandingLinks } from "~/resources/views/demos";
import routes from "~/routes/web";

/** The heading over a namespace's demo links, where it is not "Demo landings". */
const DEMOS_TITLES: Partial<Record<string, string>> = {
	docs: "Demo docs sites",
	app: "Demo apps",
};

/** The install line every component page carries: `@sdxc/ui` brings the components, `remix` renders them. */
const INSTALL = `npm add @sdxc/ui remix`;

/** The stylesheet an app imports once, which every component reads its colors from. */
const THEME_IMPORT = `import "@sdxc/ui/theme.css";`;

/**
 * The guide to owning a copy of a component, which `sdxc ui add` starts. The command copies
 * the general components; a namespace's components install with the package.
 */
const COPY_GUIDE_SLUG = "sdxc/copy-ui-components";

/**
 * Catalogue slugs that moved when the landing kit took its name, answered with a permanent
 * redirect so links and search results to the old pages keep landing on the right one.
 */
const MOVED_SLUGS: Record<string, string> = {
	"marketing-foundations": "landing-foundations",
	"marketing-section": "landing-section",
	"marketing-header": "landing-header",
};

export default createAction(routes.api.component, async (ctx) => {
	let { component } = s.parse(s.object({ component: s.string() }), ctx.params);
	let moved = MOVED_SLUGS[component];
	if (moved) {
		return redirect(routes.api.component.href({ component: moved }), {
			status: redirect.Status.Permanent,
		});
	}
	let tree = await buildComponentsNav();

	if (component === THEMING_SLUG) return await themingPage(ctx, tree);
	let foundations = findFoundations(component);
	if (foundations !== null) return await foundationsPage(ctx, tree, foundations);

	let reference = await readComponent(component);
	if (reference === null) return notFound(ctx, tree);

	let markdownHref = routes.markdown.component.href({ component });
	let preview = findPreview(component);
	let liveExamples = listExamples(component);
	let examples = liveExamples.length > 0 ? [] : reference.examples.slice(preview === null ? 0 : 1);
	let hasExamples = liveExamples.length > 0 || examples.length > 0;

	let demos: Array<{ href: string; title: string; description: string; eyebrow?: string }> = [];
	if (reference.module === "docs") demos = await demoDocsLinks();
	if (reference.module === "landing") demos = await demoLandingLinks();
	if (reference.module === "app") demos = await demoAppLinks();
	let demosTitle = DEMOS_TITLES[reference.module] ?? "Demo landings";

	let anchors: Anchor[] = [
		demos.length > 0 ? { id: "demos", text: demosTitle, level: 2 } : null,
		{ id: "installation", text: "Installation", level: 2 },
		{ id: "usage", text: "Usage", level: 2 },
		reference.parts.length > 0 ? { id: "composition", text: "Composition", level: 2 } : null,
		hasExamples ? { id: "examples", text: "Examples", level: 2 } : null,
		{ id: "props", text: "Props", level: 2 },
		...reference.parts.map((part) => ({ id: anchorFor(part.name), text: part.name, level: 3 })),
	].filter((anchor): anchor is Anchor => anchor !== null);
	let activePath = routes.api.component.href({ component });
	let canonical = seo.canonical(ctx.url);

	let response = ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={`${reference.name} — @sdxc/ui`}
			description={reference.summary}
			canonical={ctx.url.href}
			schema={[
				pageSchema({
					name: reference.name,
					description: reference.summary,
					url: canonical,
					cardTitle: `${reference.name} — @sdxc/ui`,
				}),
				trailSchema(
					[
						{ name: "API", url: routes.api.index.href() },
						{ name: "@sdxc/ui", url: routes.api.show.href({ name: "ui" }) },
					],
					{ name: reference.name, url: canonical },
				),
			]}
			siteFooter={false}
		>
			<DocsLayout
				tree={tree}
				filterQuery={ctx.url.searchParams.get("filter")}
				activePath={activePath}
				anchors={anchors}
				feedback={{ sent: isFeedbackSent(ctx.url) }}
			>
				<article mix={[mf("h-entry"), vstack({ gap: 10, align: "stretch" })]}>
					<header mix={[vstack({ gap: 4, align: "stretch" })]}>
						<DocsPageHeader>
							<DocsPageHeader.Crumbs>
								<DocsPageHeader.Crumb href={routes.api.index.href()}>API</DocsPageHeader.Crumb>
								<DocsPageHeader.Crumb href={routes.api.show.href({ name: "ui" })}>
									@sdxc/ui
								</DocsPageHeader.Crumb>
								<DocsPageHeader.Crumb current>{reference.name}</DocsPageHeader.Crumb>
							</DocsPageHeader.Crumbs>
							<DocsPageHeader.Title>
								<EntryTitle href={activePath}>{reference.name}</EntryTitle>
							</DocsPageHeader.Title>
							<DocsPageHeader.Description>
								<EntrySummary>
									<ReferenceProse>{toHeadline(reference.summary)}</ReferenceProse>
								</EntrySummary>
							</DocsPageHeader.Description>
							<DocsPageHeader.Meta>
								<PageActions
									markdownHref={markdownHref}
									markdownUrl={absoluteUrl(markdownHref)}
									sourceUrl={`${CATALOGUE_SOURCE_BASE}ui/src/${reference.module}/${component}.tsx`}
								/>
							</DocsPageHeader.Meta>
						</DocsPageHeader>
					</header>

					<EntryContent>
						{preview ? <Frame src={routes.frames.preview.href({ component })} /> : null}

						{demos.length > 0 ? (
							<ReferenceSection
								id="demos"
								title={demosTitle}
								lead="Whole pages built only from @sdxc/ui, each for an invented product with its own palette and type. They open in a new tab."
							>
								<DemoLinks links={demos} />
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
											Or{" "}
											<a href={routes.docs.show.href({ slug: COPY_GUIDE_SLUG })}>
												copy it into your project
											</a>{" "}
											to edit it:
										</p>
										<CodeBlock
											labels={CODE_LABELS}
											code={`sdxc ui add ${component}`}
											language="bash"
										>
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
									code={`import { ${reference.name} } from "${importPath(reference.module)}";`}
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
											<Frame
												src={routes.frames.example.href({ component, example: example.slug })}
											/>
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
								{propsBlock(reference.name, reference.props)}

								{reference.parts.map((part) => (
									<section key={part.name} mix={[vstack({ gap: 3, align: "stretch" })]}>
										<h3
											id={anchorFor(part.name)}
											mix={[m(0), font("mono"), text("base"), weight("semibold")]}
										>
											{part.name}
										</h3>
										{propsBlock(part.name, part.props)}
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
										<code mix={[font("mono"), text("sm"), fg("neutral.emphasis")]}>
											{type.name}
										</code>,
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
			</DocsLayout>
		</DocumentLayout>,
	);

	return await withBundleCache(ctx.request, response, adsDayTag());
});

/** The fragment a part's own props are linked by. */
function anchorFor(name: string): string {
	return `props-${name.replace(/\./g, "-").toLowerCase()}`;
}

/**
 * One prop interface as the page prints it. An interface declaring nothing of its own
 * still says something worth reading — that it is the host element's whole attribute
 * surface — so the inherited line stands in for the table rather than beside nothing.
 */
function propsBlock(owner: string, props: PropsTable) {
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
}
