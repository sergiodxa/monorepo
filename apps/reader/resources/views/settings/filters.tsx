/**
 * The way from the settings to the filters, saying how many the reader holds. Filters are
 * configured once and read back later, which is what every other section here is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { LinkButton } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app/settings-section";

import { SETTINGS_ANCHORS } from "~/resources/components/settings-area";
import routes from "~/routes/web";

export namespace FiltersSection {
	export interface Props {
		intl: I18n;
		/** How many filters the reader holds. */
		filters: number;
	}
}

/**
 * Renders the count and the button onto the filters' own page.
 */
export default function FiltersSection(handle: Handle<FiltersSection.Props>) {
	return () => {
		let { filters, intl } = handle.props;

		return (
			<SettingsSection id={SETTINGS_ANCHORS.filters} save="instant">
				<SettingsSection.Header>
					<SettingsSection.Title>{intl.t("rules.heading")}</SettingsSection.Title>
					<SettingsSection.Description>{intl.t("rules.description")}</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Card>
					<SettingsSection.Row layout="inline-switch">
						<SettingsSection.Label>
							{filters === 0
								? intl.t("rules.empty")
								: intl.t("settings.filters.count", { count: filters })}
						</SettingsSection.Label>
						<SettingsSection.Control>
							<LinkButton
								href={routes.rules.index.href()}
								color="neutral"
								variant="outline"
								size="sm"
							>
								{intl.t("settings.filters.manage")}
							</LinkButton>
						</SettingsSection.Control>
					</SettingsSection.Row>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
