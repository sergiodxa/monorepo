/**
 * The reference page of a mixin, behavior, animation or style the UI package exports, with the
 * events, constants and types it is used with.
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

import type { PropRow } from "~/app/services/components";
import type { UiSymbol, UiExportReference } from "~/app/services/ui-exports";

import { toHeadline } from "~/app/services/headline";
import { pkgHref } from "~/app/services/package-sites";
import { UI_SUBPATH_TITLES } from "~/app/services/ui-subpaths";
import { CODE_LABELS } from "~/resources/components/docs-labels";
import { EntryContent, EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import PropsReference from "~/resources/components/props-reference";
import ReferenceProse from "~/resources/components/reference-prose";
import ReferenceSection from "~/resources/components/reference-section";
import ReferenceTable from "~/resources/components/reference-table";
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

/** The fragment a companion is linked by. */
export function companionAnchor(name: string): string {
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
						id={companionAnchor(symbol.name)}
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

namespace UiExportView {
	export interface Props {
		reference: UiExportReference;
		/** The specifier its import line shows. */
		importedFrom: string;
		/** The prose under the headline, absent when the headline already says it all. */
		usage?: string;
		href: string;
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
		/** The live preview that leads the page, for an export that has one. */
		previewSlug?: string;
	}
}

/** The reference, then the exports its subject is used with. */
export default function UiExportView(handle: Handle<UiExportView.Props>) {
	return () => {
		let {
			href,
			importedFrom,
			markdownHref,
			markdownUrl,
			previewSlug,
			reference,
			sourceUrl,
			usage,
		} = handle.props;
		let { companions, symbol } = reference;

		return (
			<article mix={[mf("h-entry"), vstack({ gap: 10, align: "stretch" })]}>
				<header mix={[vstack({ gap: 4, align: "stretch" })]}>
					<DocsPageHeader>
						<DocsPageHeader.Crumbs>
							<DocsPageHeader.Crumb href={pkgHref.index()}>Packages</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb href={pkgHref.site("ui")}>@sdxc/ui</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb href={pkgHref.list("ui", reference.subpath)}>
								{UI_SUBPATH_TITLES[reference.subpath]}
							</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb current>{reference.name}</DocsPageHeader.Crumb>
						</DocsPageHeader.Crumbs>
						<DocsPageHeader.Title mono>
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
					<CodeBlock
						language="tsx"
						labels={CODE_LABELS}
						code={`import { ${importedName(symbol)} } from "${importedFrom}";`}
					/>
				</header>

				<EntryContent>
					{previewSlug ? (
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
								<CodeBlock labels={CODE_LABELS} code={symbol.signature} language="typescript" />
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
									<CodeBlock language="tsx" labels={CODE_LABELS} key={example} code={example} />
								))}
							</div>
						</ReferenceSection>
					) : null}

					{companions.length > 0 ? (
						<ReferenceSection
							id="related"
							title="Used with it"
							lead={`The events, constants and types its module publishes, each imported from ${importedFrom} too.`}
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
		);
	};
}
