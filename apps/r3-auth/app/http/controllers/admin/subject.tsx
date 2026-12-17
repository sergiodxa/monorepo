/**
 * GET/POST /admin/subjects/:subjectId — one account with its live sessions and provider
 * links, plus the intents that act on it: revoke one session or all of them, disconnect a
 * provider, or delete the account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { badRequest } from "@sdxc/http/response/json";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { SubjectIntentSchema } from "~/app/http/validators/admin";
import {
	describeSession,
	sessionLabels,
	toSessionRow,
} from "~/app/http/view-models/account-session";
import { toChrome, toSubjectDetail } from "~/app/http/view-models/admin";
import { describeConnection } from "~/app/http/view-models/connection";
import { deleteAvatar } from "~/app/models/avatars";
import { removeConnection } from "~/app/services/connection-removal";
import { forgetPicture } from "~/app/services/image-cache";
import SubjectDetailView from "~/resources/views/admin/subject-detail";
import routes from "~/routes/web";

export default createController(routes.admin.subject, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	actions: {
		/** GET /admin/subjects/:subjectId — renders the profile, sessions and links. */
		index: async (ctx) => {
			let subjectId = ctx.params.subjectId!;
			ctx.log.set({ admin: { subject_id: subjectId } });

			let subject = await ctx.models.subjects.find(subjectId);
			if (!subject) {
				ctx.log.note("admin.subject.not_found");
				return defaultHandler(ctx);
			}

			let [sessions, connections] = await Promise.all([
				ctx.models.sessions.findDevices(subjectId),
				ctx.models.connections.findBySubjectId(subjectId),
			]);

			ctx.log.set({
				sessions: { count: sessions.length },
				connections: { count: connections.length },
			});

			let t = ctx.intl.t;
			let cancel = t("admin.cancel");

			let chrome = toChrome(ctx, {
				documentTitle: subject.display_name,
				heading: subject.display_name,
				section: "subjects",
				parents: [{ label: t("admin.subjects.title"), href: routes.admin.subjects.href() }],
			});

			return ctx.render(
				<SubjectDetailView
					assets={ctx.assets}
					chrome={chrome}
					subject={toSubjectDetail(subject, ctx.locale)}
					sessions={sessions.map((session) => {
						let row = toSessionRow(session, null, ctx.locale);
						let { name, facts, active } = describeSession(ctx, row);

						return {
							id: row.id,
							deviceType: row.deviceType,
							isStale: row.isStale,
							name,
							facts: [...facts, t("sessions.expires", { date: row.expires })],
							active,
							confirmation: {
								title: t("admin.subjects.sessions.confirm.revoke.title"),
								description: t("admin.subjects.sessions.confirm.revoke.description", {
									device: name,
								}),
								confirm: t("admin.subjects.sessions.confirm.revoke.confirm"),
								cancel,
							},
						};
					})}
					connections={connections.map((connection) => {
						let { provider, account, connected, used } = describeConnection(ctx, connection);
						let name = account ? `${provider} (${account})` : provider;

						return {
							id: connection.id,
							provider: connection.provider,
							name: account ? `${provider} · ${account}` : provider,
							facts: [
								connected,
								used,
								t("admin.subjects.connections.externalId", { id: connection.external_id }),
							],
							confirmation: {
								title: t("admin.subjects.connections.disconnect.title"),
								description: t("admin.subjects.connections.disconnect.description", { name }),
								confirm: t("admin.subjects.connections.disconnect.action"),
								cancel,
							},
						};
					})}
					editHref={routes.admin.subjectEdit.index.href({ subjectId })}
					supportHref={routes.admin.subjectSupport.index.href({ subjectId })}
					labels={{
						id: t("admin.subjects.detail.id"),
						emailVerifiedAt: t("admin.subjects.detail.emailVerifiedAt"),
						notVerified: t("admin.subjects.detail.notVerified"),
						createdAt: t("admin.subjects.table.createdAt"),
						locale: t("admin.subjects.detail.locale"),
						timezone: t("admin.subjects.detail.timezone"),
						notSet: t("admin.subjects.detail.notSet"),
						admin: t("admin.subjects.roles.admin"),
						edit: t("admin.subjects.actions.edit"),
						support: t("admin.support.title"),
						copy: {
							label: t("admin.clients.actions.copy"),
							copied: t("admin.clients.actions.copied"),
						},
						sessions: {
							...sessionLabels(ctx),
							title: t("admin.subjects.sessions.title"),
							empty: {
								title: t("admin.subjects.sessions.empty.title"),
								description: t("admin.subjects.sessions.empty.description"),
							},
							revoke: t("admin.subjects.sessions.actions.revoke"),
							revokeAll: t("admin.subjects.sessions.actions.revokeAll"),
							revokeAllConfirm: {
								title: t("admin.subjects.sessions.confirm.revokeAll.title"),
								description: t("admin.subjects.sessions.confirm.revokeAll.description"),
								confirm: t("admin.subjects.sessions.confirm.revokeAll.confirm"),
								cancel,
							},
						},
						connections: {
							title: t("admin.subjects.connections.title"),
							disconnect: t("admin.subjects.connections.disconnect.action"),
							empty: {
								title: t("admin.subjects.connections.empty.title"),
								description: t("admin.subjects.connections.empty.description"),
							},
						},
						danger: {
							title: t("admin.danger"),
							action: t("admin.subjects.delete.action"),
							description: t("admin.subjects.delete.description"),
						},
						confirm: {
							title: t("admin.subjects.delete.title", { name: subject.display_name }),
							description: t("admin.subjects.delete.description"),
							confirm: t("admin.subjects.delete.action"),
							cancel,
						},
					}}
				/>,
			);
		},

		/**
		 * POST /admin/subjects/:subjectId — revokes one or all sessions, disconnects a provider,
		 * or deletes the account. A delete removes sessions, grants and the picture first, so an
		 * interrupted run leaves everything that remains belonging to a subject that still exists.
		 */
		action: async (ctx) => {
			let subjectId = ctx.params.subjectId!;
			ctx.log.set({ admin: { subject_id: subjectId } });

			let result = await validate(ctx.formData, SubjectIntentSchema);
			if (isFailure(result)) {
				ctx.log.warn("admin.subject.intent_invalid");
				return badRequest({ error: "invalid_intent" });
			}

			let intent = result.data;
			let here = routes.admin.subject.index.href({ subjectId });

			if (intent.intent === "revoke-session") {
				await ctx.models.subjects.endHeldSignIns(subjectId, Date.now());
				let revoked = await ctx.models.sessions.deleteBySubjectAndId(subjectId, intent.sessionId);
				ctx.log.set({ sessions: { revoked } });
				ctx.log.note(revoked ? "admin.subject.session_revoked" : "admin.subject.session_not_found");
				return redirect(here, { status: redirect.Status.SeeOther });
			}

			if (intent.intent === "revoke-all-sessions") {
				await ctx.models.subjects.endHeldSignIns(subjectId, Date.now());
				await ctx.models.agentConnections.deleteBySubjectId(subjectId);
				let revoked = await ctx.models.sessions.deleteBySubjectId(subjectId);
				ctx.log.set({ sessions: { revoked } });
				ctx.log.note("admin.subject.sessions_revoked");
				return redirect(here, { status: redirect.Status.SeeOther });
			}

			if (intent.intent === "disconnect") {
				let subject = await ctx.models.subjects.find(subjectId);
				if (subject) await removeConnection(ctx, subject, intent.connectionId, "admin");
				return redirect(here, { status: redirect.Status.SeeOther });
			}

			await ctx.models.agentConnections.deleteBySubjectId(subjectId);
			await ctx.models.sessions.deleteBySubjectId(subjectId);
			await ctx.models.grants.deleteBySubjectId(subjectId);
			await deleteAvatar(subjectId);
			await ctx.models.subjects.delete(subjectId);
			await forgetPicture(subjectId);

			ctx.log.note("admin.subject.deleted");

			return redirect(routes.admin.subjects.href(), { status: redirect.Status.SeeOther });
		},
	},
});
