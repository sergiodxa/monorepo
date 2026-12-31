/**
 * A request from support to open an app as somebody: waiting for the person, allowed, over, and as the
 * administrator who asked reads it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { Button } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { SupportRequestItem as SupportRequestItemTypes } from "~/resources/components/support-request-item";

import { formatMoment } from "~/app/http/view-models/two-step";
import { STORY_CONTEXT, STORY_NOW, STORY_PICTURE } from "~/app/test/stories";
import { SupportRequestItem } from "~/resources/components/support-request-item";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** Who asked and for which app. */
const WHO = { admin: "Grace Hopper", app: "Reader" };

/** A moment this many hours after the stories' own, as the list writes it. */
function hoursFromNow(hours: number): string {
	return formatMoment(STORY_NOW.getTime() + hours * 60 * 60 * 1000, "en");
}

/** A request nobody answered yet, as the person it is about reads it. */
const WAITING: SupportRequestItemTypes.Request = {
	id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e61",
	app: WHO.app,
	logoUrl: STORY_PICTURE,
	title: t("support.titles.waiting", WHO),
	reason: "You wrote that two of the sites you follow stopped updating, and we want to see why.",
	permissions: [t("appScopes.view", { app: WHO.app }), t("appScopes.change.label")],
	facts: [t("support.facts.answerBy", { date: hoursFromNow(36) })],
	status: null,
};

/** The request in its card, with what the reader can do about it. */
function RequestCard(
	handle: Handle<{ request: SupportRequestItemTypes.Request; children?: RemixNode }>,
) {
	return () => (
		<SettingsSection save="none">
			<SettingsSection.Card role="list">
				<SupportRequestItem request={handle.props.request}>
					{handle.props.children}
				</SupportRequestItem>
			</SettingsSection.Card>
		</SettingsSection>
	);
}

export default {
	waiting: () => (
		<RequestCard request={WAITING}>
			<Button color="neutral" variant="surface" size="sm">
				{t("support.actions.decline")}
			</Button>
			<Button color="brand" size="sm">
				{t("support.actions.allow")}
			</Button>
		</RequestCard>
	),
	allowed: () => (
		<RequestCard
			request={{
				...WAITING,
				title: t("support.titles.allowed", WHO),
				facts: [
					t("support.facts.openBy", { date: hoursFromNow(20) }),
					t("support.facts.neverOpened"),
				],
			}}
		>
			<Button color="neutral" variant="surface" size="sm">
				{t("support.actions.end")}
			</Button>
		</RequestCard>
	),
	declined: () => (
		<RequestCard
			request={{
				...WAITING,
				logoUrl: null,
				title: t("support.titles.past", WHO),
				facts: [],
				status: { label: t("support.status.declined"), color: "neutral" },
			}}
		/>
	),
	ended: () => (
		<RequestCard
			request={{
				...WAITING,
				title: t("support.titles.past", WHO),
				facts: [t("support.facts.lastOpened", { date: hoursFromNow(-30) })],
				status: { label: t("support.status.ended"), color: "neutral" },
			}}
		/>
	),
	adminAllowed: () => (
		<RequestCard
			request={{
				...WAITING,
				title: WHO.app,
				facts: [
					t("support.facts.askedBy", { admin: WHO.admin }),
					t("support.facts.openBy", { date: hoursFromNow(20) }),
					t("support.facts.neverOpened"),
				],
				status: { label: t("support.status.allowed"), color: "success" },
			}}
		>
			<Button color="neutral" variant="surface" size="sm">
				{t("admin.support.actions.end")}
			</Button>
			<Button color="brand" size="sm">
				{t("admin.support.actions.open")}
			</Button>
		</RequestCard>
	),
} satisfies Stories;
