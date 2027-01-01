/**
 * The page for a sign-in step that cannot go on: its request is gone from this browser, or the
 * last step failed. Starting again is always safe, and someone who is signed in already goes
 * straight to their account from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";

import DocumentLayout from "~/resources/layouts/document";
import NoticeView from "~/resources/views/notice";
import routes from "~/routes/web";

/** Why the sign-in stopped: its request is gone, or finishing it did not work. */
export type SignInProblem = "expired" | "failed";

/** Answers `400` with what happened and a button that starts again; the log holds the reason. */
export function signInProblemPage(
	ctx: AppContext,
	problem: SignInProblem,
): Response | Promise<Response> {
	let t = ctx.intl.t;
	let title = t(`authorize.problem.${problem}.title`);

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={title}>
			<NoticeView
				title={title}
				description={t(`authorize.problem.${problem}.description`)}
				action={{
					label: t(`authorize.problem.${problem}.action`),
					href: routes.authorize.href(),
				}}
			/>
		</DocumentLayout>,
		{ status: 400 },
	);
}
