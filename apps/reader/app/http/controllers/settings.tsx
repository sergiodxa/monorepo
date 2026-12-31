/**
 * Settings controller for `GET /settings`: what the account does on the reader's behalf,
 * and the two ways their subscription list travels. How often feeds are checked is said
 * here rather than chosen here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Confetti } from "@sdxc/confetti/ui";
import { redirect } from "@sdxc/http/response";
import { iife } from "@sdxc/iife";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import type { AppContext } from "~/app/initializers/router";
import type { UserStore } from "~/app/models/user-store";
import type { SectionNote } from "~/resources/views/settings/section-note";

import { APPEARANCE_PARAM } from "~/app/http/controllers/appearance";
import { BILLING_PARAM } from "~/app/http/controllers/billing/outcome";
import { chrome } from "~/app/http/controllers/chrome";
import { FIRST_IMPORT_FLASH, IMPORTED_PARAM } from "~/app/http/controllers/feeds/import";
import { CHANNELS_PARAM } from "~/app/http/controllers/notifications/channels";
import { FORGET_PARAM } from "~/app/http/controllers/notifications/forget";
import { QUIET_PARAM } from "~/app/http/controllers/notifications/quiet-hours";
import { exactDate, shortDate } from "~/app/http/controllers/timeline-entries";
import { agentEndpoint, tokenNote } from "~/app/http/controllers/tokens/section";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { writePresentation } from "~/app/initializers/cookies";
import { vapidPublicKey } from "~/app/initializers/vapid";
import { userStore } from "~/app/models/user-store";
import { accountPortalUrl } from "~/app/services/account-portal";
import { BRAND_COLOR } from "~/config/brand";
import AppLayout from "~/resources/layouts/app";
import AppearanceSection from "~/resources/views/settings/appearance";
import CadenceSection from "~/resources/views/settings/cadence";
import FiltersSection from "~/resources/views/settings/filters";
import NotificationsSections from "~/resources/views/settings/notifications";
import PlanSection from "~/resources/views/settings/plan";
import ProfileSection from "~/resources/views/settings/profile";
import SettingsPage from "~/resources/views/settings/settings";
import TokensSection from "~/resources/views/settings/tokens";
import TransferSection from "~/resources/views/settings/transfer";
import routes from "~/routes/web";

/**
 * One count off an import's redirect, which reads as zero for a parameter that is absent
 * or is something other than a count.
 *
 * @param params - The query the page was asked for with.
 * @param name - The parameter holding the count.
 */
function importedCount(params: URLSearchParams, name: string): number {
	let value = params.get(name);
	if (value === null || !/^\d+$/.test(value)) return 0;
	return Number.parseInt(value, 10);
}

/**
 * The copy and tone for the outcome an import redirect carries, or `null` for an ordinary
 * view of the page and for a value this page has no sentence for.
 *
 * @param ctx - The request's dictionary and the query it arrived with.
 */
function importNote(ctx: AppContext): SectionNote.Note | null {
	let imported = ctx.url.searchParams.get(IMPORTED_PARAM);

	if (imported === "done") {
		let following = importedCount(ctx.url.searchParams, "following");
		let failed = importedCount(ctx.url.searchParams, "failed");

		let sentences = [
			ctx.intl.t("feeds.transfer.import.added", {
				count: importedCount(ctx.url.searchParams, "added"),
			}),
		];

		if (following > 0) {
			sentences.push(ctx.intl.t("feeds.transfer.import.alreadyFollowing", { count: following }));
		}

		if (failed > 0) {
			sentences.push(ctx.intl.t("feeds.transfer.import.failed", { count: failed }));
		}

		/** Left out by the plan rather than by the site, which is the one a reader can change. */
		let overLimit = importedCount(ctx.url.searchParams, "overLimit");
		if (overLimit > 0) {
			sentences.push(ctx.intl.t("feeds.transfer.import.overLimit", { count: overLimit }));
		}

		return { message: sentences.join(" "), color: overLimit > 0 ? "warning" : "success" };
	}

	/** A document that holds no subscriptions left the reader where they were, intact. */
	if (imported === "empty") {
		return { message: ctx.intl.t("feeds.transfer.import.empty"), color: "warning" };
	}

	/** The upload was refused outright, which is the one outcome that cost the reader a step. */
	if (imported === "unreadable") {
		return { message: ctx.intl.t("feeds.transfer.import.unreadable"), color: "danger" };
	}

	/** Refused on size alone, so the message says what a subscription list actually weighs. */
	if (imported === "too-large") {
		return { message: ctx.intl.t("feeds.transfer.import.tooLarge"), color: "danger" };
	}

	/** The form is a file short, which the reader fixes by choosing one below. */
	if (imported === "missing") {
		return { message: ctx.intl.t("feeds.transfer.import.missing"), color: "warning" };
	}

	return null;
}

/**
 * The copy and tone for whatever a notification submission left in the query, filed under
 * the section the submission came from, so each outcome is read beside its own form.
 *
 * @param ctx - The request's dictionary and the query it arrived with.
 */
function notificationNotes(ctx: AppContext): {
	channels: SectionNote.Note | null;
	quiet: SectionNote.Note | null;
	devices: SectionNote.Note | null;
} {
	let params = ctx.url.searchParams;

	let channels = iife((): SectionNote.Note | null => {
		if (params.get(CHANNELS_PARAM) === "saved") {
			return { message: ctx.intl.t("notifications.channels.saved"), color: "success" };
		}
		/** The plan and the switch disagreed, so the page says so rather than drawing nothing. */
		if (params.get(CHANNELS_PARAM) === "not-entitled") {
			return { message: ctx.intl.t("notifications.channels.notEntitled"), color: "warning" };
		}
		return null;
	});

	let quiet: SectionNote.Note | null =
		params.get(QUIET_PARAM) === "saved"
			? { message: ctx.intl.t("notifications.quiet.saved"), color: "success" }
			: null;

	let devices = iife((): SectionNote.Note | null => {
		if (params.get(FORGET_PARAM) === "forgotten") {
			return { message: ctx.intl.t("notifications.devices.forgotten"), color: "success" };
		}
		if (params.get(FORGET_PARAM) === "missing") {
			return { message: ctx.intl.t("notifications.devices.missing"), color: "warning" };
		}
		return null;
	});

	return { channels, quiet, devices };
}

/**
 * Renders the page.
 *
 * @param ctx - The request being answered, whose query says what an import made of the document it was handed.
 * @param settings - The reader's stored preferences, or `null` before a sign-in wrote them.
 * @param entitlement - What their plan allows, and where they stand against it.
 * @param notifications - How they are reached, when they are left alone, and on what.
 * @param tokens - Every token they minted for an agent, newest first.
 * @param filters - How many filters they hold.
 */
async function settingsPage(
	ctx: AppContext,
	settings: UserStore.Settings | null,
	entitlement: UserStore.Entitlement,
	notifications: UserStore.Notifications,
	tokens: UserStore.AgentToken[],
	filters: number,
) {
	let filtersOn = entitlement.can.rules.apply;
	let params = ctx.url.searchParams;
	let now = Date.now();

	/**
	 * The row wins. This page and the sign-in callback are the two places both are read, so
	 * this is where a cookie that has drifted — cleared, or written before a choice made on
	 * another machine — is put back to what is stored.
	 */
	let current = settings?.presentation ?? ctx.presentation;

	let correction =
		settings !== null &&
		(settings.presentation.theme !== ctx.presentation.theme ||
			settings.presentation.face !== ctx.presentation.face)
			? { "Set-Cookie": await writePresentation(settings.presentation) }
			: undefined;

	/**
	 * How long ago the schedule above last ran, in the words every other date in the app is
	 * read in, with the exact one a pointer's breath away.
	 */
	let lastRefreshed =
		settings?.lastRefreshedAt == null
			? { short: ctx.intl.t("settings.neverRefreshed"), exact: undefined }
			: {
					short: ctx.intl.t("settings.lastRefreshed", {
						date: shortDate(settings.lastRefreshedAt, ctx.locale, now),
					}),
					exact: ctx.intl.t("settings.lastRefreshed", {
						date: exactDate(settings.lastRefreshedAt, ctx.locale),
					}),
				};

	return ctx.render(
		<AppLayout
			assets={ctx.assets}
			documentTitle={ctx.intl.t("settings.title")}
			heading={ctx.intl.t("settings.heading")}
			locale={ctx.locale}
			{...await chrome(ctx)}
		>
			<SettingsPage intl={ctx.intl} current={null} filters={filtersOn}>
				<PlanSection
					intl={ctx.intl}
					entitlement={entitlement}
					billingFailed={params.get(BILLING_PARAM) === "failed"}
				/>

				<ProfileSection
					intl={ctx.intl}
					accountHref={accountPortalUrl(new URL(routes.settings.href(), ctx.url))}
				/>

				<AppearanceSection
					intl={ctx.intl}
					current={current}
					saved={params.get(APPEARANCE_PARAM) === "saved"}
				/>

				<NotificationsSections
					intl={ctx.intl}
					locale={ctx.locale}
					now={now}
					notifications={notifications}
					notes={notificationNotes(ctx)}
					vapidPublicKey={vapidPublicKey() ?? ""}
				/>

				<CadenceSection intl={ctx.intl} lastRefreshed={lastRefreshed} />

				{/**
				 * With filters switched off `/rules` only sends a reader on to the queue, so the
				 * section is left out with the page it points at.
				 */}
				{filtersOn && <FiltersSection intl={ctx.intl} filters={filters} />}

				<TokensSection
					intl={ctx.intl}
					locale={ctx.locale}
					now={now}
					tokens={tokens}
					entitled={entitlement.can.agent.connect}
					endpoint={agentEndpoint(ctx)}
					note={tokenNote(ctx)}
				/>

				<TransferSection intl={ctx.intl} note={importNote(ctx)} />
			</SettingsPage>

			{ctx.get(Session).get(FIRST_IMPORT_FLASH) === true && <Confetti colors={BRAND_COLOR} />}
		</AppLayout>,
		correction && { headers: correction },
	);
}

/** GET /settings — what the account does on the reader's behalf, and their OPML transfers. */
export default createAction(routes.settings, {
	middleware: [requireUser],
	async handler(ctx) {
		let viewer = getViewer();

		/** The guard has already answered an anonymous request, so this holds a reader's id. */
		if (!viewer) return redirect(routes.home.href(), { status: redirect.Status.SeeOther });

		let store = userStore(viewer.id);

		let [settings, entitlement, notifications, tokens, rules] = await Promise.all([
			store.getSettings(),
			store.entitlement(),
			store.notifications(),
			store.listAgentTokens(),
			store.listRules(),
		]);

		return await settingsPage(ctx, settings, entitlement, notifications, tokens, rules.length);
	},
});
