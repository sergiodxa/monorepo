/**
 * The head-to-head table of a comparison page, one row per question a buyer asks of both.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { weight } from "@sdxc/u/typography";
import { viewReveal } from "@sdxc/ui/animations";
import { Table } from "@sdxc/ui/app";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

namespace ComparisonTable {
	export interface Props {
		competitor: string;
		summary: string;
		rows: MarketingContent.ComparisonRow[];
		t: Translate;
	}
}

/** Renders the table under the comparison's one-line summary. */
export default function ComparisonTable(handle: Handle<ComparisonTable.Props>) {
	return () => {
		let { competitor, rows, summary, t } = handle.props;

		return (
			<LandingSection id="compare" mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t("landing.comparison.tableBadge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						{t("landing.comparison.tableTitle", { competitor })}
					</LandingHeader.Title>
					<LandingHeader.Description>{summary}</LandingHeader.Description>
				</LandingHeader>

				<Table.Container>
					<Table aria-label={t("landing.comparison.tableLabel", { competitor })}>
						<Table.Header>
							<Table.Row>
								<Table.Column>{t("landing.comparison.tableCategoryHeader")}</Table.Column>
								<Table.Column>{t("landing.comparison.tableProductHeader")}</Table.Column>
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
