/**
 * Authentication controller for `/auth`: the POST starts the OIDC authorization-code flow
 * and the GET completes the callback. A first successful callback is also the sign-up: it
 * opens the reader's own storage and arms their refresh schedule, then lands on the queue.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { IdToken } from "@sdxc/auth/id-token";
import type { I18n } from "@sdxc/i18n";
import type { RemixNode } from "remix/component";
import type { Renderer } from "remix/middleware/render";

import { AuthError, AuthErrorCode } from "@sdxc/auth/auth-error";
import { contextOf } from "@sdxc/auth/remix/context";
import { redirect } from "@sdxc/http/response";
import { isFailure, wrap } from "@sdxc/result";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { maxIs, mi, minBs, p } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { fontSize, textAlign, textDecoration } from "@sdxc/u/typography";
import { Heading, Text } from "@sdxc/ui";
import { createController } from "remix/router";
import { Session } from "remix/session";

import type { AppContext } from "~/app/initializers/router";

import { RETURN_TO_COOKIE, writePresentation } from "~/app/initializers/cookies";
import { relyingParty } from "~/app/initializers/relying-party";
import { openSupportVisit } from "~/app/models/registry";
import { userStore } from "~/app/models/user-store";
import { reconcileSubject } from "~/app/services/billing-sync";
import { visitLanding } from "~/app/services/support/reach";
import { isVisit, toVisitSession, visitOf } from "~/app/services/support/visit";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/** The slice of `remix/router`'s `RequestContext` the sign-in failure page renders from. */
interface AuthErrorContext {
	assets: DocumentAssets;
	render: Renderer<RemixNode>;
	intl: I18n;
	locale: string;
}

/** Renders the sign-in failure page, showing `message` verbatim as supplied by the caller. */
function authError(ctx: AuthErrorContext, message: string) {
	let title = ctx.intl.t("auth.error.title");

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={title} locale={ctx.locale}>
			<main
				mix={[
					vstack({ gap: 3, align: "center", justify: "center" }),
					minBs("100dvh"),
					maxIs("36rem"),
					mi("auto"),
					p(8),
					textAlign("center"),
				]}
			>
				<Heading level={1}>{title}</Heading>
				<Text mix={[fontSize("sm"), fg("neutral.muted")]}>{message}</Text>
				<a
					href={routes.home.href()}
					mix={[fg("brand"), textDecoration("none"), hover(textDecoration("underline"))]}
				>
					{ctx.intl.t("notFound.goBackHome")}
				</a>
			</main>
		</DocumentLayout>,
		{ status: 400 },
	);
}

/**
 * Finishes the sign-in of a support visit: records it and opens the first page the reader
 * allowed. The reader's account stays as they left it, so nothing their own sign-in writes is
 * written here. A visit with nothing to open, or missing a claim, signs nobody in.
 */
async function startVisit(ctx: AppContext, idToken: IdToken): Promise<Response> {
	let visit = visitOf(idToken);
	if (isFailure(visit)) {
		ctx.log.warn("support.visit_invalid", { message: visit.error.message });
		ctx.get(Session)?.destroy();
		return authError(ctx, ctx.intl.t("auth.error.generic"));
	}

	ctx.log.set({ actor: { id: visit.data.actor_id, visit: visit.data.id } });

	let landing = visitLanding(toVisitSession(visit.data).permissions);
	if (landing === null || !(await userStore(visit.data.subject_id).hasReader())) {
		ctx.get(Session)?.destroy();
		return authError(ctx, ctx.intl.t("visit.noPage"));
	}

	await openSupportVisit(visit.data);
	ctx.log.note("support.visit_started", { permissions: visit.data.permissions });

	return redirect(landing, { status: redirect.Status.SeeOther });
}

export default createController(routes.auth, {
	actions: {
		/**
		 * POST /auth — starts the OIDC authorization-code flow, moving any pending `returnTo`
		 * out of its cookie and into the session-backed login transaction the callback reads,
		 * then clearing the cookie so a later sign-in cannot inherit a stale destination.
		 */
		async action(ctx) {
			let cookieReturnTo = await RETURN_TO_COOKIE.parse(ctx.request.headers.get("Cookie"));

			let response = await relyingParty(ctx.url).authorize(contextOf(ctx), {
				returnTo: cookieReturnTo,
			});

			response.headers.append("Set-Cookie", await RETURN_TO_COOKIE.serialize("", { maxAge: 0 }));

			return response;
		},

		/**
		 * GET /auth — completes the OIDC callback and establishes the session. A refused
		 * callback renders the failure page rather than redirecting, so the reason stays on
		 * screen instead of being lost to a redirect.
		 */
		async index(ctx) {
			let finished = await wrap(() => relyingParty(ctx.url).callback(contextOf(ctx)));

			if (isFailure(finished)) {
				let error = finished.error;

				ctx.log.warn("auth.callback_failed", {
					code: error instanceof AuthError ? error.code : null,
					message: error.message,
					oauth_error: ctx.url.searchParams.get("error"),
					oauth_error_description: ctx.url.searchParams.get("error_description"),
				});

				if (AuthError.is(error, AuthErrorCode.MissingIdToken)) {
					return authError(ctx, ctx.intl.t("auth.error.missingIdToken"));
				}

				return authError(ctx, ctx.intl.t("auth.error.generic"));
			}

			/**
			 * Set here rather than by the auth middleware, which ran before this request had a
			 * session to resolve anybody from, so the record that establishes a session is
			 * attributed to the subject it established it for.
			 */
			let subject = finished.data.idToken.subject;
			ctx.log.set({ user: { id: subject } });

			if (isVisit(finished.data.idToken)) return await startVisit(ctx, finished.data.idToken);

			/**
			 * Idempotent, and run on every sign-in rather than once: there is no user table and
			 * no sign-up step, so a first login is what creates a reader, and every login after
			 * it finds the row already there.
			 */
			let reader = await userStore(subject).ensureUser(subject, finished.data.idToken.email);

			/**
			 * A webhook that never arrived is repaired here, before anything is rendered: a
			 * reader who paid and did not get what they paid for fixes it by reloading, which
			 * is what they will try first anyway.
			 */
			await reconcileSubject(subject, reader.tierCheckedAt);

			/**
			 * A preference living only in a cookie is a preference per browser, so the stored
			 * answer is written onto this machine here: a reader signing in on a second one
			 * finds their own scheme on the first page they are sent to rather than the default
			 */
			return redirect(routes.reading.index.href(), {
				status: redirect.Status.SeeOther,
				headers: {
					"Set-Cookie": await writePresentation(reader.presentation),
				},
			});
		},
	},
});
