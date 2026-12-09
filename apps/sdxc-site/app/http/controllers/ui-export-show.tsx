/**
 * `GET /pkg/ui/:subpath/:slug` — one mixin, behavior class, animation or style recipe
 * of `@sdxc/ui`. Every block is read from the module that declares it: the signature
 * from its types, the tables from its parameters and members, and below them the eve
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font, text, textTransform, tracking, weight } from "@sdxc/u/typography";
import { CodeBlock } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";
import { Frame } from "remix/component";

import type { AppContext } from "~/app/initializers/router";
import type { Anchor } from "~/app/services/article";
import type { PropRow } from "~/app/services/components";
import type { PackageSite } from "~/app/services/package-sites";
import type { UiSymbol } from "~/app/services/ui-exports";
import type { UiSubpath } from "~/app/services/ui-subpaths";

import { withBundleCache } from "~/app/http/caching";
import notFound from "~/app/http/controllers/docs-not-found";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { CATALOGUE_SOURCE_BASE } from "~/app/services/catalogue-pages";
import { toHeadline } from "~/app/services/headline";
import { buildPackageSiteNav } from "~/app/services/navigation";
import { pkgHref, pkgMarkdownHref } from "~/app/services/package-sites";
import { readUiExport, uiExportImportPath } from "~/app/services/ui-exports";
import { UI_SUBPATH_TITLES } from "~/app/services/ui-subpaths";
import { absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import { CODE_LABELS } from "~/resources/components/docs-labels";
import { EntryContent, EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import { findPreview } from "~/resources/components/preview-registry.server";
import PropsReference from "~/resources/components/props-reference";
import ReferenceProse from "~/resources/components/reference-prose";
import ReferenceSection from "~/resources/components/reference-section";
import ReferenceTable from "~/resources/components/reference-table";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/** How a companion's kind is labelled above its name. */
const KIND_LABELS: Record<UiSymbol["kind"], string> = {
	mixin: "Mixin",
	function: "Function",
	class: "Class",
	event: "Event",
	constant: "Constant",
	interface: "Interface",
	type: "Type",
};

/**
 * Renders one export's page inside the `@sdxc/ui` site.
 *
 * @param site - The `@sdxc/ui` site, whose sidebar the page draws.
 * @param subpath - The subpath the export is imported from, which is its kind segment.
 * @param slug - The export's name in kebab case, as the URL carries it.
 */
export default async function uiExportPage(
	ctx: AppContext,
	site: PackageSite,
	subpath: UiSubpath,
	slug: string,
) {
	let tree = await buildPackageSiteNav(site);

	let reference = await readUiExport(subpath, slug);
	if (reference === null) return notFound(ctx, tree);

	let { symbol, companions } = reference;
	let module = uiExportImportPath(reference);
	let markdownHref = pkgMarkdownHref.item("ui", subpath, slug);
	/** A description of one sentence is already the headline, so it is not printed twice. */
	let usage =
		symbol.description.replace(/\s+/g, " ") === reference.summary ? "" : symbol.description;

	let anchors: Anchor[] = [
		usage ? { id: "usage", text: "Usage", level: 2 } : null,
		symbol.signature ? { id: "signature", text: "Signature", level: 2 } : null,
		symbol.parameters.length > 0 ? { id: "parameters", text: "Parameters", level: 2 } : null,
		symbol.members.length > 0 ? { id: "properties", text: "Properties", level: 2 } : null,
		symbol.methods.length > 0 ? { id: "methods", text: "Methods", level: 2 } : null,
		symbol.examples.length > 0 ? { id: "examples", text: "Examples", level: 2 } : null,
		companions.length > 0 ? { id: "related", text: "Used with it", level: 2 } : null,
		...companions.map((companion) => ({
			id: anchorFor(companion.name),
			text: companion.name,
			level: 3,
		})),
	].filter((anchor): anchor is Anchor => anchor !== null);

	let activePath = pkgHref.item("ui", subpath, slug);
	let previewSlug = uiExportPreviewSlug(reference.subpath, slug);
	let preview = findPreview(previewSlug);
	let canonical = seo.canonical(ctx.url);
	let title = `${reference.name} — ${module}`;

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={title}
					description={reference.summary}
					canonical={ctx.url.href}
					schema={[
						pageSchema({
							name: reference.name,
							description: reference.summary,
							url: canonical,
							cardTitle: title,
						}),
						trailSchema(
							[
								{ name: "Packages", url: pkgHref.index() },
								{ name: "@sdxc/ui", url: pkgHref.site("ui") },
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
										<DocsPageHeader.Crumb href={pkgHref.index()}>Packages</DocsPageHeader.Crumb>
										<DocsPageHeader.Crumb href={pkgHref.site("ui")}>@sdxc/ui</DocsPageHeader.Crumb>
										<DocsPageHeader.Crumb href={pkgHref.list("ui", subpath)}>
											{UI_SUBPATH_TITLES[subpath]}
										</DocsPageHeader.Crumb>
										<DocsPageHeader.Crumb current>{reference.name}</DocsPageHeader.Crumb>
									</DocsPageHeader.Crumbs>
									<DocsPageHeader.Title mono>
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
											sourceUrl={`${CATALOGUE_SOURCE_BASE}ui/src/${reference.subpath}/${reference.module}.ts`}
										/>
									</DocsPageHeader.Meta>
								</DocsPageHeader>
								<CodeBlock
									language="tsx"
									labels={CODE_LABELS}
									code={`import { ${importedName(symbol)} } from "${module}";`}
								/>
							</header>

							<EntryContent>
								{preview ? (
									<Frame src={routes.frames.preview.href({ component: previewSlug })} />
								) : null}

								{usage ? (
									<ReferenceSection id="usage" title="Usage">
										<p mix={[m(0), text("base"), fg("neutral")]}>
											<ReferenceProse>{usage}</ReferenceProse>
										</p>
									</ReferenceSection>
								) : null}

								{symbol.signature ? (
									<ReferenceSection id="signature" title="Signature">
										<div mix={[vstack({ gap: 3, align: "stretch" })]}>
											<CodeBlock
												labels={CODE_LABELS}
												code={symbol.signature}
												language="typescript"
											/>
											{symbol.returns ? (
												<p mix={[m(0), text("sm"), fg("neutral")]}>
													<ReferenceProse>{`Returns ${lowerFirst(symbol.returns)}`}</ReferenceProse>
												</p>
											) : null}
										</div>
									</ReferenceSection>
								) : null}

								{symbol.parameters.length > 0 ? (
									<ReferenceSection id="parameters" title="Parameters">
										<RowTable
											label={`${symbol.name} parameters`}
											first="Parameter"
											rows={symbol.parameters}
										/>
									</ReferenceSection>
								) : null}

								{symbol.members.length > 0 ? (
									<ReferenceSection id="properties" title="Properties">
										<RowTable
											label={`${symbol.name} properties`}
											first="Property"
											rows={symbol.members}
										/>
									</ReferenceSection>
								) : null}

								{symbol.methods.length > 0 ? (
									<ReferenceSection id="methods" title="Methods">
										<MethodTable symbol={symbol} />
									</ReferenceSection>
								) : null}

								{symbol.examples.length > 0 ? (
									<ReferenceSection id="examples" title="Examples">
										<div mix={[vstack({ gap: 4, align: "stretch" })]}>
											{symbol.examples.map((example) => (
												<CodeBlock
													language="tsx"
													labels={CODE_LABELS}
													key={example}
													code={example}
												/>
											))}
										</div>
									</ReferenceSection>
								) : null}

								{companions.length > 0 ? (
									<ReferenceSection
										id="related"
										title="Used with it"
										lead={`The events, constants and types its module publishes, each imported from ${module} too.`}
									>
										<div mix={[vstack({ gap: 8, align: "stretch" })]}>
											{companions.map((companion) => (
												<Companion key={companion.name} symbol={companion} />
											))}
										</div>
									</ReferenceSection>
								) : null}
							</EntryContent>
						</article>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}

/** The fragment a companion is linked by. */
function anchorFor(name: string): string {
	return `export-${name.replace(/\./g, "-").toLowerCase()}`;
}

/**
 * The name the page's import line brings in. A type nested in a namespace is reached
 * through the namespace, so the namespace is what gets imported.
 */
function importedName(symbol: UiSymbol): string {
	return symbol.name.split(".")[0] ?? symbol.name;
}

/** A `@returns` sentence continued after "Returns", keeping a leading code run as written. */
function lowerFirst(sentence: string): string {
	return /^[A-Z](?![A-Z])/.test(sentence)
		? sentence[0]?.toLowerCase() + sentence.slice(1)
		: sentence;
}

namespace RowTable {
	export interface Props {
		label: string;
		/** What the first column names: a parameter, a property, a member. */
		first: string;
		rows: PropRow[];
	}
}

/** Parameters, properties or members as one props table, its first column named for which. */
function RowTable(handle: Handle<RowTable.Props>) {
	return () => {
		let { first, label, rows } = handle.props;

		return <PropsReference label={label} nameLabel={first} rows={rows} />;
	};
}

namespace MethodTable {
	export interface Props {
		symbol: UiSymbol;
	}
}

/** A class's public methods, each as the call a caller writes beside what it does. */
function MethodTable(handle: Handle<MethodTable.Props>) {
	return () => {
		let { symbol } = handle.props;

		return (
			<ReferenceTable
				label={`${symbol.name} methods`}
				columns={["Method", "Description"]}
				rows={symbol.methods.map((method) => [
					<code mix={[font("mono"), text("sm"), fg("neutral.emphasis")]}>{method.signature}</code>,
					<span mix={[text("sm"), fg("neutral")]}>
						<ReferenceProse>{method.description}</ReferenceProse>
					</span>,
				])}
			/>
		);
	};
}

namespace Companion {
	export interface Props {
		symbol: UiSymbol;
	}
}

/**
 * One export the page's subject is used with, drawn compactly under its kind: an event
 * with the fields a listener reads, a constant with its value, a type with its members.
 */
function Companion(handle: Handle<Companion.Props>) {
	return () => {
		let { symbol } = handle.props;

		return (
			<section mix={[vstack({ gap: 3, align: "stretch" })]}>
				<div mix={[vstack({ gap: 1, align: "stretch" })]}>
					<span
						mix={[
							font("mono"),
							text("xs"),
							textTransform("uppercase"),
							tracking("widest"),
							fg("neutral"),
						]}
					>
						{KIND_LABELS[symbol.kind]}
					</span>
					<h3
						id={anchorFor(symbol.name)}
						mix={[m(0), font("mono"), text("base"), weight("semibold")]}
					>
						{symbol.name}
					</h3>
				</div>

				{symbol.description ? (
					<p mix={[m(0), text("sm"), fg("neutral")]}>
						<ReferenceProse>{symbol.description}</ReferenceProse>
					</p>
				) : null}

				{symbol.signature ? (
					<CodeBlock labels={CODE_LABELS} code={symbol.signature} language="typescript" />
				) : null}

				{symbol.parameters.length > 0 && symbol.kind !== "event" ? (
					<RowTable
						label={`${symbol.name} parameters`}
						first="Parameter"
						rows={symbol.parameters}
					/>
				) : null}

				{symbol.members.length > 0 ? (
					<RowTable
						label={`${symbol.name} ${symbol.kind === "interface" ? "members" : "properties"}`}
						first={symbol.kind === "interface" ? "Member" : "Property"}
						rows={symbol.members}
					/>
				) : null}

				{symbol.methods.length > 0 ? <MethodTable symbol={symbol} /> : null}

				{symbol.examples.map((example) => (
					<CodeBlock language="tsx" labels={CODE_LABELS} key={example} code={example} />
				))}
			</section>
		);
	};
}

/**
 * The preview slug an export's live demo answers to: its subpath and page slug joined, so a
 * demo module named `previews/mixins-sortable.tsx` leads the `sortable()` page and never shares a
 * slug with a component.
 */
export function uiExportPreviewSlug(subpath: string, slug: string): string {
	return `${subpath}-${slug}`;
}
