/**
 * Folder renaming for `POST /folders/:folderId`. It changes the name a group of
 * subscriptions reads under and returns the reader to that group's own page. It renders
 * nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";
import { createAction } from "remix/router";

import type { UserStore } from "~/app/models/user-store";

import { forgetRailFeeds } from "~/app/http/controllers/chrome";
import { folderPage } from "~/app/http/controllers/folders/create";
import { FOLDER_TITLE_FIELD } from "~/app/http/fields";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { userStore } from "~/app/models/user-store";
import routes from "~/routes/web";

/** The path this route matches, which carries the folder being renamed. */
const Params = s.object({ folderId: s.string() });

/** The name the form submits, which the store trims and holds to its unique index. */
const TitleForm = f.object({ [FOLDER_TITLE_FIELD]: f.field(s.defaulted(s.string(), "")) });

/** What each refusal travels back to the folder's page as. */
const RENAME_OUTCOMES: Record<UserStore.FolderFailure, string> = {
	"duplicate-title": "duplicate",
	"invalid-title": "invalid",
	/** Read by nobody: the page a folder that is gone answers with is its own not-found. */
	"not-found": "missing",
	/** Renaming never asks the plan, so neither refusal reaches this page. */
	"not-entitled": "invalid",
	"switched-off": "invalid",
};

/** POST /folders/:folderId — renames one folder. */
export default createAction(routes.folders.rename, {
	middleware: [requireUser],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { folderId } = s.parse(Params, ctx.params);
		let submitted = s.parse(TitleForm, ctx.formData);

		let renamed = await userStore(viewer.id).renameFolder(folderId, submitted[FOLDER_TITLE_FIELD]);

		/** The rail draws the name, so the list it draws it from is now out of date. */
		if (renamed.ok) await forgetRailFeeds(viewer.id);

		/**
		 * A folder this reader does not have is answered by the page they land on, which
		 * reports a folder that is not there rather than repeating that here.
		 */
		let outcome = renamed.ok ? "renamed" : RENAME_OUTCOMES[renamed.reason];

		return redirect(folderPage(folderId, outcome), { status: redirect.Status.SeeOther });
	},
});
