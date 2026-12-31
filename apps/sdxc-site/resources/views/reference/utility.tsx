/**
 * One style utility's reference page: the calls it takes beside the CSS they emit, live examples,
 * and how to scope and theme it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font, nowrap, text, weight } from "@sdxc/u/typography";
import { CodeBlock } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";
import { Frame } from "remix/component";

import type { UtilityReference } from "~/app/services/utilities";
import type { UtilityExampleSource } from "~/app/services/utility-examples";

import { pkgHref } from "~/app/services/package-sites";
import {
	atWidth,
	customValue,
	onState,
	RESPONSIVE_FAMILY,
	STATE_FAMILY,
} from "~/app/services/utility-calls";
import { themeScales } from "~/app/services/utility-theme";
import { CODE_LABELS } from "~/resources/components/docs-labels";
import { EntryContent, EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import ReferenceProse from "~/resources/components/reference-prose";
import ReferenceSection from "~/resources/components/reference-section";
import ReferenceTable from "~/resources/components/reference-table";
import routes from "~/routes/web";

namespace UtilityView {
	export interface Props {
		reference: UtilityReference;
		/** The examples that run, each in a frame of its own. */
		examples: Array<Pick<UtilityExampleSource, "slug" | "title" | "description">>;
		href: string;
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
	}
}

/** The reference, with the sections on states and widths left out for the utilities that are those. */
export default function UtilityView(handle: Handle<UtilityView.Props>) {
	return () => {
		let { examples, href, markdownHref, markdownUrl, reference, sourceUrl } = handle.props;
		let table = reference.examples.filter((example) => example.output !== null);
		let snippets = reference.examples.filter((example) => example.output === null);
		let scales = themeScales(reference);
		let custom = customValue(reference);

		return (
			<article mix={[mf("h-entry"), vstack({ gap: 10, align: "stretch" })]}>
				<header mix={[vstack({ gap: 4, align: "stretch" })]}>
					<DocsPageHeader>
						<DocsPageHeader.Crumbs>
							<DocsPageHeader.Crumb href={pkgHref.index()}>Packages</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb href={pkgHref.site("u")}>@sdxc/u</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb href={pkgHref.list("u", "utilities")}>
								Utilities
							</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb current>{reference.property}</DocsPageHeader.Crumb>
						</DocsPageHeader.Crumbs>
						<DocsPageHeader.Title>
							<EntryTitle href={href}>{reference.property}</EntryTitle>
						</DocsPageHeader.Title>
						<DocsPageHeader.Description>
							<EntrySummary>
								<ReferenceProse>{reference.summary}</ReferenceProse>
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

					{reference.see.map((link) => (
						<a key={link.href} href={link.href} mix={[m(0), text("sm"), fg("brand")]}>
							{link.label}
						</a>
					))}

					<CodeBlock
						language="tsx"
						labels={CODE_LABELS}
						code={`import { ${reference.name} } from "@sdxc/u/${reference.family}";`}
					/>
				</header>

				<EntryContent>
					{table.length > 0 ? (
						<ReferenceSection
							id="quick-reference"
							title="Quick reference"
							lead="Every documented call, beside the CSS it emits."
						>
							<ReferenceTable
								label={`${reference.name} quick reference`}
								columns={["Call", "CSS"]}
								rows={table.map((example) => [
									<code mix={[font("mono"), text("sm"), fg("neutral.emphasis"), nowrap()]}>
										{example.call}
									</code>,
									<code mix={[font("mono"), text("sm"), fg("neutral")]}>{example.output}</code>,
								])}
							/>
						</ReferenceSection>
					) : null}

					{examples.length > 0 || snippets.length > 0 ? (
						<ReferenceSection id="examples" title="Examples">
							<div mix={[vstack({ gap: 10, align: "stretch" })]}>
								{examples.map((example) => (
									<section key={example.slug} mix={[vstack({ gap: 3, align: "stretch" })]}>
										<h3
											id={`example-${example.slug}`}
											mix={[m(0), fg("neutral.emphasis"), text("lg"), weight("semibold")]}
										>
											{example.title}
										</h3>
										<p mix={[m(0), text("base"), fg("neutral")]}>
											<ReferenceProse>{example.description}</ReferenceProse>
										</p>
										<Frame
											src={routes.frames.utility.href({
												utility: reference.name,
												example: example.slug,
											})}
										/>
									</section>
								))}
								{snippets.map((example) => (
									<CodeBlock
										labels={CODE_LABELS}
										key={example.call}
										code={example.call}
										language="typescript"
									/>
								))}
							</div>
						</ReferenceSection>
					) : null}

					{custom === null ? null : (
						<ReferenceSection
							id="custom-value"
							title="Using a custom value"
							lead="Every scale argument also takes a raw CSS value, which passes through untouched."
						>
							<CodeBlock labels={CODE_LABELS} code={custom} language="typescript" />
						</ReferenceSection>
					)}

					{reference.family === STATE_FAMILY ? null : (
						<ReferenceSection
							id="states"
							title="Applying on a state"
							lead="Wrap the call in a state utility to scope it to one selector."
						>
							<CodeBlock labels={CODE_LABELS} code={onState(reference)} language="typescript" />
						</ReferenceSection>
					)}

					{reference.family === RESPONSIVE_FAMILY ? null : (
						<ReferenceSection
							id="responsive"
							title="Responsive design"
							lead="Wrap the call in a container query to scope it to one width."
						>
							<CodeBlock labels={CODE_LABELS} code={atWidth(reference)} language="typescript" />
						</ReferenceSection>
					)}

					{scales.length > 0 ? (
						<ReferenceSection id="theme" title="Customizing your theme">
							<div mix={[vstack({ gap: 10, align: "stretch" })]}>
								{scales.map((scale) => (
									<section key={scale.id} mix={[vstack({ gap: 3, align: "stretch" })]}>
										<h3
											id={scale.id}
											mix={[m(0), fg("neutral.emphasis"), text("lg"), weight("semibold")]}
										>
											{scale.title}
										</h3>
										<p mix={[m(0), text("base"), fg("neutral")]}>
											<ReferenceProse>{scale.lead}</ReferenceProse>
										</p>
										<CodeBlock labels={CODE_LABELS} code={scale.css} language="css" />
										{scale.declaration === null ? null : (
											<CodeBlock
												labels={CODE_LABELS}
												code={scale.declaration}
												language="typescript"
											/>
										)}
										<p mix={[m(0), text("base"), fg("neutral")]}>
											<ReferenceProse>{scale.usageLead}</ReferenceProse>
										</p>
										<CodeBlock labels={CODE_LABELS} code={scale.usage} language="typescript" />
									</section>
								))}
							</div>
						</ReferenceSection>
					) : null}

					<ReferenceSection id="signature" title="Signature">
						<CodeBlock labels={CODE_LABELS} code={reference.signature} language="typescript" />
					</ReferenceSection>
				</EntryContent>
			</article>
		);
	};
}
