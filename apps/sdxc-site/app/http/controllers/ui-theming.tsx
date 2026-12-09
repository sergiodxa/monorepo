/**
 * `GET /pkg/ui/guides/theming` — the theme contract: every `--ui-*` variable, what it
 * controls, and which components read it, then the two schemes over the same names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font, nowrap, text, tracking, weight } from "@sdxc/u/typography";
import { CodeBlock } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";

import type { AppContext } from "~/app/initializers/router";
import type { Anchor } from "~/app/services/article";
import type { NavTree } from "~/app/services/navigation";
import type { ThemeDeclaration } from "~/app/services/theming";

import { withBundleCache } from "~/app/http/caching";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { THEMING_SUMMARY, THEMING_TITLE } from "~/app/services/catalogue-markdown";
import { CATALOGUE_SOURCE_BASE } from "~/app/services/catalogue-pages";
import { pkgHref, pkgMarkdownHref } from "~/app/services/package-sites";
import { readTheme, THEMING_SLUG } from "~/app/services/theming";
import { absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import { CODE_LABELS } from "~/resources/components/docs-labels";
import { EntryContent, EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import ReferenceSection from "~/resources/components/reference-section";
import ReferenceTable from "~/resources/components/reference-table";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";

/**
 * Renders the theming page.
 *
 * @param ctx - The request being answered.
 * @param tree - The `@sdxc/ui` site's tree, so the shell around the page still navigates.
 * @returns The rendered page, with the cache policy every generated page carries.
 */
export default async function themingPage(ctx: AppContext, tree: NavTree) {
	let theme = await readTheme();
	let markdownHref = pkgMarkdownHref.item("ui", "guides", THEMING_SLUG);

	let anchors: Anchor[] = [
		{ id: "roles", text: "Semantic roles", level: 2 },
		...theme.groups.map((group) => ({ id: anchorFor(group.title), text: group.title, level: 3 })),
		{ id: "light", text: "Light", level: 2 },
		{ id: "dark", text: "Dark", level: 2 },
	];

	let activePath = pkgHref.item("ui", "guides", THEMING_SLUG);
	let canonical = seo.canonical(ctx.url);

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`${THEMING_TITLE} — @sdxc/ui`}
					description={THEMING_SUMMARY}
					canonical={ctx.url.href}
					schema={[
						pageSchema({
							name: THEMING_TITLE,
							description: THEMING_SUMMARY,
							url: canonical,
							cardTitle: `${THEMING_TITLE} — @sdxc/ui`,
						}),
						trailSchema(
							[
								{ name: "Packages", url: pkgHref.index() },
								{ name: "@sdxc/ui", url: pkgHref.site("ui") },
							],
							{ name: THEMING_TITLE, url: canonical },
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
										<DocsPageHeader.Crumb href={pkgHref.list("ui", "guides")}>
											Guides
										</DocsPageHeader.Crumb>
										<DocsPageHeader.Crumb current>{THEMING_TITLE}</DocsPageHeader.Crumb>
									</DocsPageHeader.Crumbs>
									<DocsPageHeader.Title>
										<EntryTitle href={activePath}>{THEMING_TITLE}</EntryTitle>
									</DocsPageHeader.Title>
									<DocsPageHeader.Description>
										<EntrySummary>
											Every color a component draws comes from a variable, and every variable
											belongs to a role. Redefine the variables and the whole catalogue moves with
											them.
										</EntrySummary>
									</DocsPageHeader.Description>
									<DocsPageHeader.Meta>
										<PageActions
											markdownHref={markdownHref}
											markdownUrl={absoluteUrl(markdownHref)}
											sourceUrl={`${CATALOGUE_SOURCE_BASE}ui/src/theme.css`}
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
													id={anchorFor(group.title)}
													mix={[m(0), text("base"), weight("semibold"), tracking("tight")]}
												>
													{group.title}
												</h3>
												<p mix={[m(0), text("sm"), fg("neutral")]}>{group.description}</p>

												<ReferenceTable
													label={`${group.title} variables`}
													columns={["Token", "What it controls", "Components that read it"]}
													rows={group.tokens.map((token) => [
														<code
															mix={[font("mono"), text("sm"), fg("neutral.emphasis"), nowrap()]}
														>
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
									<CodeBlock
										labels={CODE_LABELS}
										code={block(":root", theme.light)}
										language="css"
									/>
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
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}

/** The fragment one band of the contract is linked by. */
function anchorFor(title: string): string {
	return `tokens-${title.replace(/\s+/g, "-")}`;
}

/** One scheme printed back as the rule that declares it. */
function block(selector: string, declarations: ThemeDeclaration[]): string {
	let body = declarations
		.map((declaration) => `\t${declaration.name}: ${declaration.value};`)
		.join("\n");

	return `${selector} {\n${body}\n}`;
}
