/**
 * Checked claims stacked as a list, in one row, and wrapping in a narrow column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { vstack } from "@sdxc/u/layout";

import { CheckList, CheckRow } from "./check-row.js";

export default {
	stackedAndInARow: () => (
		<div mix={vstack({ gap: 6, align: "start" })}>
			<CheckList>
				<CheckRow>Checks from six regions</CheckRow>
				<CheckRow>Alerts by email, Slack and SMS</CheckRow>
				<CheckRow>Ninety days of response history</CheckRow>
			</CheckList>
			<CheckList orientation="horizontal">
				<CheckRow>Free for five monitors</CheckRow>
				<CheckRow>No card required</CheckRow>
			</CheckList>
		</div>
	),
	longClaims: () => (
		<CheckList mix={css({ maxInlineSize: "18rem" })}>
			<CheckRow>Checks from six regions, with an alert only when two of them agree</CheckRow>
			<CheckRow>Alerts by email, Slack and SMS, following your on-call rotation</CheckRow>
			<CheckRow>No card required</CheckRow>
		</CheckList>
	),
} satisfies Stories;
