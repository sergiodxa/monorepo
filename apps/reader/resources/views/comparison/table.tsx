/**
 * The two readers side by side, fact by fact. Each table holds only the rows confirmed on the
 * other product's own pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppMessages, MessageAt, MessageKey, Messages, Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { weight } from "@sdxc/u/typography";
import { viewReveal } from "@sdxc/ui/animations";
import { Table } from "@sdxc/ui/app";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { ComparisonSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { comparisonCopy } from "~/resources/components/marketing/page-copy";

/** A row the table can hold; each competitor lists the ones its own pages confirm. */
type RowKey =
	| "freePlan"
	| "history"
	| "filters"
	| "fullText"
	| "search"
	| "agents"
	| "export"
	| "apps"
	| "newsletters"
	| "ai"
	| "hosting";

/** A row competitor `Slug`'s own page has a cell for, so its column never shows a raw key. */
type CompetitorRow<Slug extends ComparisonSlug> = Slug extends ComparisonSlug
	? RowKey & MessageKey<MessageAt<AppMessages, `landing.compare.pages.${Slug}.rows`>>
	: never;

/**
 * The competitor's cell for `row`. {@link COMPARISON_ROWS} lists only rows each competitor's
 * page has copy for, which the key is checked against there.
 */
function competitorCell<Slug extends ComparisonSlug>(
	t: LandingTranslate,
	slug: Slug,
	row: CompetitorRow<Slug>,
): string {
	let translate = t as Translate<Messages>;
	return translate(`landing.compare.pages.${slug}.rows.${row}`);
}

/**
 * The rows each comparison holds. A fact the other product's pages did not confirm has no
 * row, so the table never guesses on anybody's behalf.
 */
const COMPARISON_ROWS: { [Slug in ComparisonSlug]: readonly CompetitorRow<Slug>[] } = {
	feedly: ["freePlan", "filters", "agents", "export", "apps", "newsletters", "ai"],
	inoreader: ["freePlan", "filters", "fullText", "search", "agents", "apps", "newsletters", "ai"],
	feedbin: ["freePlan", "history", "agents", "apps", "newsletters", "ai", "hosting"],
	newsblur: ["freePlan", "fullText", "search", "agents", "apps", "ai", "hosting"],
};

export namespace ComparisonTable {
	export interface Props {
		t: LandingTranslate;
		slug: ComparisonSlug;
	}
}

/** Renders the table under the anchor the page's opening links to. */
export default function ComparisonTable(handle: Handle<ComparisonTable.Props>) {
	return () => {
		let { slug, t } = handle.props;
		let page = comparisonCopy(slug);
		let competitor = t(`landing.nav.compare.${slug}`);
		let rows = COMPARISON_ROWS[slug].map((row: CompetitorRow<typeof slug>) => ({
			label: t(`landing.compare.rows.${row}`),
			us: t(`landing.compare.reader.${row}`),
			them: competitorCell(t, slug, row),
		}));

		return (
			<LandingSection id="table" ruled mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.compare.tableEyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t(page("tableTitle"))}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.compare.checked")}</LandingHeader.Description>
				</LandingHeader>
				<Table.Container>
					<Table
						mix={[
							raw({
								"@media (width < 40rem)": {
									"& :is(th, td)": { whiteSpace: "normal", paddingInline: "0.5rem" },
								},
							}),
						]}
						aria-label={t("landing.compare.tableLabel", { competitor })}
					>
						<Table.Header>
							<Table.Row>
								<Table.Column>{t("landing.compare.column")}</Table.Column>
								<Table.Column>{t("app.name")}</Table.Column>
								<Table.Column>{competitor}</Table.Column>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{rows.map((row) => (
								<Table.Row key={row.label}>
									<Table.Cell mix={[weight(500), fg("neutral.emphasis")]}>{row.label}</Table.Cell>
									<Table.Cell mix={[weight(600), fg("brand")]}>{row.us}</Table.Cell>
									<Table.Cell mix={[fg("neutral")]}>{row.them}</Table.Cell>
								</Table.Row>
							))}
						</Table.Body>
					</Table>
				</Table.Container>
			</LandingSection>
		);
	};
}
