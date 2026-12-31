/**
 * The page on theming the UI package: every variable by the role it belongs to, and what the
 * light and dark schemes set each one to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font, nowrap, text, tracking, weight } from "@sdxc/u/typography";
import { CodeBlock } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";

import type { ThemeDeclaration, ThemeReference } from "~/app/services/theming";

import { pkgHref } from "~/app/services/package-sites";
import { CODE_LABELS } from "~/resources/components/docs-labels";
import { EntryContent, EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import ReferenceSection from "~/resources/components/reference-section";
import ReferenceTable from "~/resources/components/reference-table";

/** The fragment one band of the contract is linked by. */
export function tokensAnchor(title: string): string {
	return `tokens-${title.replace(/\s+/g, "-")}`;
}

/** One scheme printed back as the rule that declares it. */
function block(selector: string, declarations: ThemeDeclaration[]): string {
	let body = declarations
		.map((declaration) => `\t${declaration.name}: ${declaration.value};`)
		.join("\n");

	return `${selector} {\n${body}\n}`;
}

namespace ThemingView {
	export interface Props {
		title: string;
		theme: ThemeReference;
		href: string;
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
	}
}

/** The roles, then the two schemes as the CSS that declares them. */
export default function ThemingView(handle: Handle<ThemingView.Props>) {
	return () => {
		let { href, markdownHref, markdownUrl, sourceUrl, theme, title } = handle.props;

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
							<DocsPageHeader.Crumb current>{title}</DocsPageHeader.Crumb>
						</DocsPageHeader.Crumbs>
						<DocsPageHeader.Title>
							<EntryTitle href={href}>{title}</EntryTitle>
						</DocsPageHeader.Title>
						<DocsPageHeader.Description>
							<EntrySummary>
								Every color a component draws comes from a variable, and every variable belongs to a
								role. Redefine the variables and the whole catalogue moves with them.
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
					<ReferenceSection
						id="roles"
						title="Semantic roles"
						lead="A component picks a role — brand, neutral, success, warning, danger — and the role resolves to a fill, the text on that fill, a border and a focus ring. That pairing is the convention: a component never names a color, only the part of a role it needs."
					>
						<div mix={[vstack({ gap: 8, align: "stretch" })]}>
							{theme.groups.map((group) => (
								<section key={group.title} mix={[vstack({ gap: 3, align: "stretch" })]}>
									<h3
										id={tokensAnchor(group.title)}
										mix={[m(0), text("base"), weight("semibold"), tracking("tight")]}
									>
										{group.title}
									</h3>
									<p mix={[m(0), text("sm"), fg("neutral")]}>{group.description}</p>

									<ReferenceTable
										label={`${group.title} variables`}
										columns={["Token", "What it controls", "Components that read it"]}
										rows={group.tokens.map((token) => [
											<code mix={[font("mono"), text("sm"), fg("neutral.emphasis"), nowrap()]}>
												{token.name}
											</code>,
											<span mix={[text("sm"), fg("neutral")]}>{token.controls}</span>,
											<span mix={[text("sm"), fg("neutral")]}>
												{token.components.length > 0 ? token.components.join(", ") : "—"}
											</span>,
										])}
									/>
								</section>
							))}
						</div>
					</ReferenceSection>

					<ReferenceSection
						id="light"
						title="Light"
						lead="What a document resolves to with no scheme class on it."
					>
						<CodeBlock labels={CODE_LABELS} code={block(":root", theme.light)} language="css" />
					</ReferenceSection>

					<ReferenceSection
						id="dark"
						title="Dark"
						lead="The same names, redefined under a dark ancestor. Add `.dark` to force it, or `.system` to follow the reader's own setting."
					>
						<CodeBlock
							labels={CODE_LABELS}
							code={block(":is(.dark, .dark *)", theme.dark)}
							language="css"
						/>
					</ReferenceSection>
				</EntryContent>
			</article>
		);
	};
}
