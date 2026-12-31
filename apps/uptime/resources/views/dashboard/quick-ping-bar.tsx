/**
 * The dashboard's quick check: the address to try, and what the last try answered beside it. A phone
 * keeps the address behind a button, and leaves the answer in the header.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { ZapIcon } from "@sdxc/icons";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor } from "@sdxc/u/general";
import { gap, hidden, inlineFlex, items, justify, shrink } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { bs, is, maxIs, p } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { text, whiteSpace } from "@sdxc/u/typography";
import { StatusDot } from "@sdxc/ui";

import type { QuickPingOutcome, QuickPingResult } from "~/app/http/controllers/actions/ping";

import { QUICK_PING_FORM_ID, QuickPingForm } from "~/resources/components/quick-ping-form";
import routes from "~/routes/web";

const RESULT_COLOR: Record<QuickPingResult["status"], "success" | "warning" | "danger"> = {
	up: "success",
	degraded: "warning",
	down: "danger",
};

export namespace QuickPingBar {
	export interface Props {
		/** What the last check answered, or why it never ran; omitted when there is nothing to say. */
		outcome?: QuickPingOutcome;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the button a phone shows, the form, and the answer when there is one. */
export default function QuickPingBar(handle: Handle<QuickPingBar.Props>) {
	return () => {
		let { outcome, team, intl } = handle.props;
		let result = outcome?.kind === "result" ? outcome : undefined;

		/**
		 * The code the target answered with and how long it took, using dedicated
		 * no-response wording when the target never answered at all.
		 */
		let detail: string | undefined;
		if (result) {
			let code =
				result.responseStatus === null
					? intl.t("page.dashboard.quickPing.result.noResponse")
					: `HTTP ${result.responseStatus}`;
			detail =
				result.responseTimeMs === null ? code : `${code} · ${Math.round(result.responseTimeMs)} ms`;
		}

		return (
			<>
				<button
					type="button"
					commandfor={QUICK_PING_FORM_ID}
					command="toggle-popover"
					aria-label={intl.t("page.dashboard.quickPing.action.open")}
					mix={[
						inlineFlex(),
						items("center"),
						justify("center"),
						is("32px"),
						bs("32px"),
						p(0),
						rounded(),
						border("none"),
						bg("transparent"),
						fg("inherit"),
						cursor("pointer"),
						shrink(),
						hover(bg("neutral.bg-tint-hover")),
						media("(min-width: 768px)", hidden()),
					]}
				>
					<ZapIcon size={18} strokeWidth={1.5} />
				</button>

				<QuickPingForm
					action={routes.actions.runPing.href({ team: team.slug })}
					url={result?.url}
					label={intl.t("page.dashboard.quickPing.field.label")}
					placeholder={intl.t("page.dashboard.quickPing.field.placeholder")}
					description={intl.t("page.dashboard.quickPing.description")}
					submit={intl.t("page.dashboard.quickPing.action.submit")}
				/>

				{outcome && (
					/**
					 * The answer sits right after the button that asked for it, where the eye
					 * already is, and stays until the next reload of the bar clears it.
					 */
					<output
						aria-label={intl.t("page.dashboard.quickPing.result.label")}
						mix={[inlineFlex(), items("center"), gap("8px"), text("sm"), maxIs("28rem")]}
					>
						{result && detail ? (
							<>
								<StatusDot color={RESULT_COLOR[result.status]}>
									{intl.t(`page.dashboard.quickPing.result.status.${result.status}`)}
								</StatusDot>
								<span mix={[fg("neutral.muted")]}>{detail}</span>
							</>
						) : null}
						{outcome.kind === "error" ? (
							<StatusDot color="danger" mix={[whiteSpace("normal")]}>
								{intl.t(`page.dashboard.quickPing.error.${outcome.code}`)}
							</StatusDot>
						) : null}
					</output>
				)}
			</>
		);
	};
}
