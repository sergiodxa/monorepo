/**
 * What the app does on the reader's behalf, said in the place they would have come looking for
 * a switch: how often their feeds are checked and when that last happened.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { SettingsSection } from "@sdxc/ui/app/settings-section";

import { POLL_FLOOR_MS } from "~/database/feed-schema";
import { formatInterval } from "~/resources/components/marketing/scenes";
import { SETTINGS_ANCHORS } from "~/resources/components/settings-area";

export namespace CadenceSection {
	export interface Props {
		intl: I18n;
		/** When the schedule last ran, in short and, once it has, in full. */
		lastRefreshed: { short: string; exact?: string };
	}
}

/**
 * Renders the schedule. The sentence points at the check they can ask for on a feed's own
 * page, which is the whole of what is left to act on here.
 */
export default function CadenceSection(handle: Handle<CadenceSection.Props>) {
	return () => {
		let { intl, lastRefreshed } = handle.props;

		return (
			<SettingsSection id={SETTINGS_ANCHORS.cadence} save="instant">
				<SettingsSection.Header>
					<SettingsSection.Title>{intl.t("settings.cadence.legend")}</SettingsSection.Title>
					<SettingsSection.Description>
						{intl.t("settings.cadence.description", {
							floor: formatInterval(POLL_FLOOR_MS),
						})}
					</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Card>
					{/**
					 * When the feeds were last brought up to date is the schedule's own news, so it
					 * is the section's one row, with the exact date in the tooltip behind it.
					 */}
					<SettingsSection.Row layout="stacked">
						<SettingsSection.Label>
							<span title={lastRefreshed.exact}>{lastRefreshed.short}</span>
						</SettingsSection.Label>
					</SettingsSection.Row>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
