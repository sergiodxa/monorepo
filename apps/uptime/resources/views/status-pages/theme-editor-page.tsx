/**
 * The page around a status page's theme editor: the signed-in layout, collapsed to leave the
 * editor the room, with the controls that save the theme, turn it on and discard its edits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { Button, Switch } from "@sdxc/ui";
import { getContext } from "remix/middleware/async-context";

import type { ThemeEditor as ThemeEditorView } from "~/resources/views/status-pages/theme-editor";

import { themeEditorSettings } from "~/app/initializers/cookies";
import { themeReference } from "~/app/services/status-page-theme-reference";
import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import ThemeEditor, {
	DISCARD_ID,
	FORM_ID,
	NARROWEST_PX,
} from "~/resources/views/status-pages/theme-editor";
import routes from "~/routes/web";

export namespace ThemeEditorPage {
	export type Props = Pick<
		ThemeEditorView.Props,
		"page" | "settings" | "saveData" | "file" | "draft"
	>;
}

/** The viewport's width beside the editor's container: the collapsed rail and page margins. */
const SHELL_CHROME_PX = 62;

/**
 * Hides a header control on a screen too narrow for the editor, where the form it submits is
 * hidden too. The header sits outside the editor's container, so it measures the viewport.
 */
function wideOnly() {
	return raw({
		[`@media (max-width: ${NARROWEST_PX + SHELL_CHROME_PX - 0.02}px)`]: { display: "none" },
	});
}

/** Renders the whole document for the theme of one status page. */
export default function ThemeEditorPage(handle: Handle<ThemeEditorPage.Props>) {
	return () => {
		let ctx = getContext();
		let { t } = ctx.intl;
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { page, draft, settings, saveData } = handle.props;
		let enabled = draft?.enabled ?? Boolean(page.theme_enabled);
		let editHref = routes.app.team.statusPages.edit.href({
			team: ctx.team.slug,
			statusPageId: page.id,
		});
		let heading = t("page.themeEditor.heading");

		return (
			<DocumentLayout assets={ctx.assets} title={`${ctx.team.name} · ${page.name} · ${heading}`}>
				<AppShell
					team={ctx.team}
					currentPath={editHref}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					collapsed
					compact
					heading={heading}
					breadcrumbs={[
						{
							label: t("app.layout.sidebar.navigation.items.statusPages"),
							href: routes.app.team.statusPages.index.href({ team: ctx.team.slug }),
						},
						{ label: page.name, href: editHref },
					]}
					actions={
						<span mix={[wideOnly(), hstack({ gap: 3, align: "center" })]}>
							<span data-discard hidden={!draft}>
								<Button
									type="button"
									variant="ghost"
									color="neutral"
									commandfor={DISCARD_ID}
									command="show-modal"
								>
									{t("page.themeEditor.discard.open")}
								</Button>
							</span>
							<Switch form={FORM_ID} name="theme_enabled" value="true" defaultChecked={enabled}>
								{t("page.themeEditor.enabled")}
							</Switch>
						</span>
					}
					primaryAction={
						<span mix={[wideOnly()]}>
							<Button type="submit" form={FORM_ID}>
								{t("page.editStatusPage.theme.save")}
							</Button>
						</span>
					}
				>
					<ThemeEditor
						page={page}
						settings={settings}
						saveData={saveData}
						file={handle.props.file}
						draft={draft}
						reference={themeReference(t)}
						settingsCookie={themeEditorSettings.name}
						team={ctx.team}
						intl={ctx.intl}
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}
