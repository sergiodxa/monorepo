/**
 * The theme row of the status page edit screen: whether visitors see the page's Liquid theme
 * or the built-in design, and the way into the theme editor. The row is hidden on a narrow
 * screen, where the editor asks for a wider one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { fontSize } from "@sdxc/u/typography";
import { Badge, LinkButton } from "@sdxc/ui";
import { getContext } from "remix/middleware/async-context";

import type { SelectStatusPage } from "~/database/schema";

import SettingsSection from "~/resources/components/settings-section";
import routes from "~/routes/web";

export namespace ThemeSection {
	export interface Props {
		page: SelectStatusPage;
	}
}

/** Renders the row, its badge naming what visitors see now. */
export default function ThemeSection(handle: Handle<ThemeSection.Props>) {
	return () => {
		let ctx = getContext();
		let { t } = ctx.intl;
		let { page } = handle.props;
		let enabled = Boolean(page.theme_enabled && page.theme_source);

		return (
			<div mix={[raw({ "@media (max-width: 63.999rem)": { display: "none" } })]}>
				<SettingsSection
					id="theme"
					title={t("page.editStatusPage.theme.title")}
					description={t("page.editStatusPage.theme.description")}
				>
					<SettingsSection.Card>
						<SettingsSection.Body>
							<div mix={[hstack({ gap: 3, align: "center", justify: "between" })]}>
								<div mix={[hstack({ gap: 2, align: "center" })]}>
									<Badge color={enabled ? "success" : "neutral"}>
										{enabled
											? t("page.editStatusPage.theme.state.on")
											: t("page.editStatusPage.theme.state.off")}
									</Badge>
									<p mix={[m(0), fontSize("sm"), fg("neutral.muted")]}>
										{enabled
											? t("page.editStatusPage.theme.state.onDescription")
											: t("page.editStatusPage.theme.state.offDescription")}
									</p>
								</div>
								<LinkButton
									href={routes.app.team.statusPages.theme.href({
										team: ctx.team.slug,
										statusPageId: page.id,
									})}
									variant="outline"
								>
									{t("page.editStatusPage.theme.edit")}
								</LinkButton>
							</div>
						</SettingsSection.Body>
					</SettingsSection.Card>
				</SettingsSection>
			</div>
		);
	};
}
