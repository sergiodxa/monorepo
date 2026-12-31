/**
 * The filter surface for `/rules`: every rule the reader has written, the form that writes
 * another, and the preview of one they are still typing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { UserStore } from "~/app/models/user-store";
import type { SectionNote } from "~/resources/views/settings/section-note";

import { chrome } from "~/app/http/controllers/chrome";
import { timelineEntries } from "~/app/http/controllers/timeline-entries";
import {
	RULE_ACTION_FIELD,
	RULE_FEED_FIELD,
	RULE_PART_FIELD,
	RULE_VALUE_FIELD,
} from "~/app/http/fields";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { features } from "~/app/initializers/flags";
import { userStore } from "~/app/models/user-store";
import { getVisitedViewer, offers } from "~/app/services/support/visited-viewer";
import { RULE_ACTIONS, RULE_FIELDS } from "~/database/schema";
import AppLayout from "~/resources/layouts/app";
import RulesPage from "~/resources/views/settings/rules";
import SettingsPage from "~/resources/views/settings/settings";
import routes from "~/routes/web";

/** The query parameter this page reads the outcome of a rule action out of. */
export const RULE_PARAM = "rule";

/** The query parameter a completed one-off over a previewed page reports its count in. */
export const APPLIED_PARAM = "applied";

/** A rule as every form on this page submits it. */
const RuleForm = f.object({
	[RULE_PART_FIELD]: f.field(s.defaulted(s.string(), "")),
	[RULE_VALUE_FIELD]: f.field(s.defaulted(s.string(), "")),
	[RULE_ACTION_FIELD]: f.field(s.defaulted(s.string(), "")),
	[RULE_FEED_FIELD]: f.field(s.defaulted(s.string(), "")),
});

/**
 * Reads a rule out of a submission, which is the same four fields wherever it came from.
 *
 * @param formData - The submitted body.
 */
export function submittedRule(formData: FormData): UserStore.RuleDraft {
	let submitted = s.parse(RuleForm, formData);
	let feed = submitted[RULE_FEED_FIELD].trim();

	return {
		feedId: feed.length === 0 ? null : feed,
		field: submitted[RULE_PART_FIELD],
		value: submitted[RULE_VALUE_FIELD],
		action: submitted[RULE_ACTION_FIELD],
	};
}

/**
 * The candidate a query carries, or `null` for a plain view of the page. A candidate with
 * no text is not one: the preview is what a reader asked for by typing something.
 *
 * @param params - The query the page was asked for with.
 */
function candidateOf(params: URLSearchParams): UserStore.RuleDraft | null {
	let value = params.get(RULE_VALUE_FIELD) ?? "";
	if (value.trim().length === 0) return null;

	let feed = params.get(RULE_FEED_FIELD) ?? "";

	return {
		feedId: feed.trim().length === 0 ? null : feed,
		field: params.get(RULE_PART_FIELD) ?? RULE_FIELDS[0],
		value,
		action: params.get(RULE_ACTION_FIELD) ?? RULE_ACTIONS[0],
	};
}

/** Where this page is, carrying what just happened on it. */
export function rulesPage(outcome: string, extra: Record<string, string> = {}): string {
	let query = new URLSearchParams({ [RULE_PARAM]: outcome, ...extra });
	return `${routes.rules.index.href()}?${query}`;
}

/**
 * Where a rule submission leaves the reader. With filters switched off there is no page
 * to return to, so they are sent to the queue, which is where this page sends them too.
 *
 * @param outcome - What the reader's object answered, or the success to announce.
 */
export function afterRule(outcome: string): string {
	return outcome === "switched-off" ? routes.reading.index.href() : rulesPage(outcome);
}

/**
 * The copy and tone for the outcome a redirect carries, or `null` for an ordinary view of
 * the page and for a value this page has no sentence for.
 *
 * @param ctx - The request's dictionary and the query it arrived with.
 */
function notice(ctx: AppContext): SectionNote.Note | null {
	let applied = ctx.url.searchParams.get(APPLIED_PARAM);

	if (applied !== null && /^\d+$/.test(applied)) {
		return {
			message: ctx.intl.t("rules.preview.applied", { count: Number.parseInt(applied, 10) }),
			color: "success",
		};
	}

	let outcome = ctx.url.searchParams.get(RULE_PARAM);

	if (outcome === "created")
		return { message: ctx.intl.t("rules.notice.created"), color: "success" };
	if (outcome === "updated")
		return { message: ctx.intl.t("rules.notice.updated"), color: "success" };
	if (outcome === "deleted")
		return { message: ctx.intl.t("rules.notice.deleted"), color: "success" };

	if (outcome === "rule-limit") {
		return { message: ctx.intl.t("rules.notice.limit"), color: "warning" };
	}

	if (outcome === "not-entitled") {
		return { message: ctx.intl.t("rules.notice.notEntitled"), color: "warning" };
	}

	if (outcome === "invalid-value") {
		return { message: ctx.intl.t("rules.notice.invalidValue"), color: "danger" };
	}

	if (outcome === "invalid-field") {
		return { message: ctx.intl.t("rules.notice.invalidField"), color: "danger" };
	}

	if (outcome === "invalid-action") {
		return { message: ctx.intl.t("rules.notice.invalidAction"), color: "danger" };
	}

	if (outcome === "not-following") {
		return { message: ctx.intl.t("rules.notice.notFollowing"), color: "danger" };
	}

	if (outcome === "not-found") {
		return { message: ctx.intl.t("rules.notice.missing"), color: "warning" };
	}

	return null;
}

/** Renders the page, with whatever a candidate in the query would have caught. */
async function rulesView(
	ctx: AppContext,
	held: UserStore.Rule[],
	feeds: UserStore.FeedSummary[],
	entitled: boolean,
	candidate: UserStore.RuleDraft | null,
	preview: UserStore.RulePreview | null,
) {
	/** The rows the preview caught, drawn as the same list every reading surface draws. */
	let previewed =
		preview !== null && preview.ok
			? timelineEntries(
					ctx,
					preview.items,
					new Map(preview.feeds.map((feed) => [feed.id, feed.title])),
				)
			: [];

	let saving = await ctx.flags.get(features.savedPosts);

	return ctx.render(
		<AppLayout
			assets={ctx.assets}
			documentTitle={ctx.intl.t("rules.title")}
			heading={ctx.intl.t("rules.heading")}
			locale={ctx.locale}
			{...await chrome(ctx)}
		>
			{/**
			 * The page answers only while filters are on, so its own link is always in the nav. A
			 * support visitor reads the filters on their own.
			 */}
			<SettingsPage intl={ctx.intl} current="filters" filters nav={getVisitedViewer() === null}>
				<RulesPage
					intl={ctx.intl}
					locale={ctx.locale}
					held={held}
					feeds={feeds}
					entitled={entitled}
					changesFilters={offers("filters:write")}
					changesPosts={offers("posts:write")}
					note={notice(ctx)}
					candidate={candidate}
					preview={preview}
					entries={previewed}
					saving={saving}
					returnTo={`${ctx.url.pathname}${ctx.url.search}`}
				/>
			</SettingsPage>
		</AppLayout>,
	);
}

export default createController(routes.rules, {
	middleware: [requireUser],
	actions: {
		/** GET /rules — the reader's rules, and what a candidate in the query would catch. */
		async index(ctx) {
			let viewer = getViewer();
			if (!viewer) throw new Error("requireUser must run before this handler");

			let store = userStore(viewer.id);

			/** A preview lists posts, so a visitor who may read none is shown the filters alone. */
			let candidate = offers("posts:read") ? candidateOf(ctx.url.searchParams) : null;

			let [held, feeds, entitlement, preview] = await Promise.all([
				store.listRules(),
				store.listFeeds(),
				store.entitlement(),
				candidate === null ? Promise.resolve(null) : store.previewRule(candidate),
			]);

			/**
			 * Applying a preview is offered on every plan, so only the switch refuses it: with
			 * filters off there is nothing here to show and no way to put anything here, and a
			 * reader following a bookmark is sent to the queue rather than shown a page whos
			 */
			if (!entitlement.can.rules.apply) {
				return redirect(routes.reading.index.href(), { status: redirect.Status.SeeOther });
			}

			return await rulesView(ctx, held, feeds, entitlement.can.rules.write, candidate, preview);
		},

		/** POST /rules — writes a rule, which acts on what arrives from now on. */
		async action(ctx) {
			let viewer = getViewer();
			if (!viewer) throw new Error("requireUser must run before this handler");

			let created = await userStore(viewer.id).createRule(submittedRule(ctx.formData));

			return redirect(afterRule(created.ok ? "created" : created.reason), {
				status: redirect.Status.SeeOther,
			});
		},
	},
});
