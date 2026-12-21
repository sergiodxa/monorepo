/**
 * `/account/download` — a copy of what this server has about the signed-in person. The page says
 * what is in it, and its button answers with the file. The file holds every place they signed in
 * from, so it asks for a recent sign-in, as deleting the account does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { addressKey } from "@sdxc/rate-limit";
import { unwrap } from "@sdxc/result";
import { createController } from "remix/router";

import subjectAccess from "~/app/http/middleware/access";
import { requireRecentSignIn } from "~/app/http/middleware/require-recent-sign-in";
import { requireSecondStepWhenOn } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { returnHere } from "~/app/http/middleware/return-here";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { packAccountData } from "~/app/services/account-data";
import { spendRateLimit } from "~/app/services/rate-limit";
import AccountLayout from "~/resources/layouts/account";
import DownloadView from "~/resources/views/account/download";
import routes from "~/routes/web";

export default createController(routes.account.download, {
	middleware: [
		returnHere,
		requireSubject,
		subjectAccess,
		requireRecentSignIn,
		requireSecondStepWhenOn,
	],
	actions: {
		/** GET /account/download — what the file has, and the button that downloads it. */
		index: async (ctx) => {
			let t = ctx.intl.t;
			return await ctx.render(
				<AccountLayout
					assets={ctx.assets}
					{...await accountChrome(ctx, {
						current: "profile",
						heading: t("download.title"),
						description: t("download.description"),
						documentTitle: t("download.title"),
						parent: { label: t("profile.title"), href: routes.account.profile.href() },
					})}
				>
					<DownloadView
						title={t("download.contents.title")}
						items={[
							t("download.contents.profile"),
							t("download.contents.signIn"),
							t("download.contents.sessions"),
							t("download.contents.apps"),
							t("download.contents.support"),
							t("download.contents.activity"),
						]}
						secrets={t("download.contents.secrets")}
						apps={t("download.apps")}
						submit={t("download.submit")}
					/>
				</AccountLayout>,
			);
		},

		/** POST /account/download — answers with the file, which no cache keeps. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let now = Date.now();
			let archive = unwrap(await packAccountData(ctx.models, ctx.subject, now));
			ctx.log.note("account.data_downloaded");
			ctx.audit.person("account.data_downloaded", ctx.subject.id);
			let day = new Date(now).toISOString().slice(0, 10);
			return new Response(archive, {
				headers: {
					"Cache-Control": "private, no-store",
					"Content-Disposition": `attachment; filename="auth-data-${day}.zip"`,
					"Content-Type": "application/zip",
					"X-Content-Type-Options": "nosniff",
				},
			});
		},
	},
});
