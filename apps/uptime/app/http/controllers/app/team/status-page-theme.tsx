/**
 * Status page theme editor controller: opens the page's stored theme, or the built-in design
 * as editable Liquid when it has none, on the file `?file=` names and at the font size the
 * editor last used.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound } from "@sdxc/http/response/html";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import appShellData from "~/app/http/middleware/app-shell-data";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import { readThemeEditorSettings, savesData } from "~/app/services/theme-editor-settings";
import ThemeEditorPage from "~/resources/views/status-pages/theme-editor-page";
import routes from "~/routes/web";

/** GET /app/:team/status-pages/:statusPageId/theme — the page's theme editor. */
export default createAction(routes.app.team.statusPages.theme, {
	middleware: [requireUser, requireTeam, appShellData()],
	handler: async (ctx) => {
		let { statusPageId } = s.parse(s.object({ statusPageId: s.string() }), ctx.params);
		let page = await ctx.models.statusPages.inTeam(ctx.team.id).find(statusPageId);
		if (!page) return notFound("Not Found");
		let settings = await readThemeEditorSettings(ctx.request);
		return ctx.render(
			<ThemeEditorPage
				page={page}
				settings={settings}
				saveData={savesData(ctx.request)}
				file={ctx.url.searchParams.get("file")}
			/>,
		);
	},
});
