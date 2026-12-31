/**
 * Two-step sign-in: off, on, with a reset waiting, a change refused in its dialog, and the one time
 * the recovery codes are shown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatMoment } from "~/app/http/view-models/two-step";
import { STORY_CONTEXT, STORY_NOW } from "~/app/test/stories";
import TwoStepAccountView from "~/resources/views/account/two-step";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** A day in milliseconds, for the dates around the moment of the story. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** Recovery codes in the shape the server issues them. */
const SAMPLE_CODES = Array.from({ length: 10 }, (_, index) => `sampl-${"abcdefghij"[index]}code`);

/** The words of one change and its dialog. */
function describeChange(name: "replace" | "newCodes" | "turnOff") {
	return {
		action: t(`twoStep.account.${name}.action`),
		title: t(`twoStep.account.${name}.title`),
		description: t(`twoStep.account.${name}.description`),
		submit: t(`twoStep.account.${name}.submit`),
	};
}

/** The page with two-step sign-in in use and some codes spent. */
const ON = {
	refusal: null,
	reset: null,
	state: {
		kind: "on" as const,
		app: {
			name: t("twoStep.account.app.name"),
			help: t("twoStep.account.app.help", {
				date: formatMoment(STORY_NOW.getTime() - DAY_MS, "en"),
			}),
		},
		codes: {
			name: t("twoStep.account.codes.name"),
			help: t("twoStep.account.codes.help", { count: 8 }),
		},
		changes: {
			replace: describeChange("replace"),
			newCodes: describeChange("newCodes"),
			turnOff: describeChange("turnOff"),
		},
		code: t("twoStep.account.code"),
		cancel: t("twoStep.account.cancel"),
	},
};

export default {
	off: () => (
		<TwoStepAccountView
			refusal={null}
			reset={null}
			state={{
				kind: "off",
				title: t("twoStep.account.off.title"),
				description: t("twoStep.account.off.description"),
				action: t("twoStep.account.off.action"),
			}}
		/>
	),
	on: () => <TwoStepAccountView {...ON} />,
	resetWaiting: () => (
		<TwoStepAccountView
			{...ON}
			reset={{
				message: t("twoStep.account.reset.message", {
					date: formatMoment(STORY_NOW.getTime() + 2 * DAY_MS, "en"),
				}),
				cancel: t("twoStep.account.reset.cancel"),
			}}
		/>
	),
	turnOffRefused: () => (
		<TwoStepAccountView
			{...ON}
			refusal={{ intent: "turn-off", message: t("twoStep.errors.invalid") }}
		/>
	),
	newCodes: () => (
		<TwoStepAccountView
			refusal={null}
			reset={null}
			state={{
				kind: "codes",
				title: t("twoStep.codes.title"),
				description: t("twoStep.codes.description"),
				codes: SAMPLE_CODES,
				labels: {
					list: t("twoStep.codes.list"),
					copy: t("twoStep.codes.copy"),
					copied: t("twoStep.copied"),
					print: t("twoStep.codes.print"),
					sheet: {
						service: t("twoStep.codes.sheet.service"),
						title: t("twoStep.codes.sheet.title", { address: "ada@example.com" }),
						created: t("twoStep.codes.sheet.created", { date: "December 10, 2026" }),
						instructions: t("twoStep.codes.sheet.instructions"),
					},
					submit: t("twoStep.codes.done"),
				},
			}}
		/>
	),
} satisfies Stories;
