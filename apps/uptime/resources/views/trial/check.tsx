/**
 * The free check's page in each state it can reach: the empty form, a check that was refused, a
 * result with the offer that follows it, and the receipt for a free week that started or already
 * ran. It is the one page of the free report that sells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { HoneypotFields } from "@sdxc/honeypot/ui";

import type { TrialProbeState } from "~/app/http/controllers/trial/session";
import type { EmailAddressRefusalReason } from "~/app/services/email-address";
import type { TrialRefusalReason } from "~/app/services/trial/guard";

import TrialBenefits from "~/resources/views/trial/check/benefits";
import TrialChecker from "~/resources/views/trial/check/checker";
import TrialClosing from "~/resources/views/trial/check/closing";
import TrialMore from "~/resources/views/trial/check/more";

/**
 * A refused submission, as the page needs to explain it. The guard produces every
 * code but one: `unavailable` covers the Durable Object being unreachable, which
 * reads to a visitor as the same "ours, not yours" sentence as every other code.
 */
export interface TrialRefusalState {
	code: TrialRefusalReason;
	/**
	 * Seconds until a retry could work, when the refusal knows. Only a rate limit does;
	 * everything else carries `null` and the copy says nothing about waiting.
	 */
	retryAfterSeconds: number | null;
}

/**
 * What a signed-in visitor is offered under their result, in place of the email
 * capture: a monitor on the URL they just checked, since an address they already
 * gave us in exchange for a weaker version of what they can have now buys nothing.
 */
export interface TrialMonitorOffer {
	/** The new-monitor form, with the checked URL already in its field. */
	createHref: string;
	/**
	 * Billing, when this viewer's team holds no active subscription and the monitor they
	 * are about to create would sit unscheduled until it does. `null` when it would run.
	 */
	subscribeHref: string | null;
}

/** A refused lead address, with what the form needs to explain it and to be resubmitted. */
export interface TrialLeadError {
	reason: EmailAddressRefusalReason;
	/** The address as submitted, put back in the field so the visitor edits instead of retyping. */
	email: string;
	/** The domain the refusal is about; empty for an address that did not parse. */
	domain: string;
	/** The address the visitor most likely meant, for `typo`. */
	suggestion: string | null;
}

/** Everything that varies between the ways this page can be reached. */
export interface TrialPageView {
	/** The check that ran, when one did. */
	probe?: TrialProbeState;
	/** Why no check ran, when none did. */
	refusal?: TrialRefusalState;
	/** The URL a watch was just opened for, rendered once as a receipt. */
	watching?: string;
	/**
	 * The URL a submission was capped on, rendered once as its own receipt. Set instead of
	 * {@link TrialPageView.watching} when the address already had a free week on that URL
	 * inside the last thirty days, so nothing was started and the report went out instead.
	 */
	repeated?: string;
	/** Why the address just submitted to the email form was refused, when it was. */
	leadError?: TrialLeadError;
	/** Starting value for the URL box, when no probe supplies one. */
	prefill?: string;
	/** The signed-in viewer's offer, which replaces the email capture when present. */
	monitorOffer?: TrialMonitorOffer;
	/**
	 * Set when the submission's honeypot token was missing or failed to verify, as it does for a
	 * page opened before the signing secret changed: the form renders again asking to resend it.
	 */
	expired?: boolean;
	/** The address to put back in the email field when it is resent, keeping what was typed. */
	leadEmail?: string;
}

namespace TrialCheckView {
	export interface Props {
		view: TrialPageView;
		/** The form's honeypot fields, issued per request; a page shows at most one form. */
		honeypot: HoneypotFields.Props;
		/** The form's challenge, or `null` for a deployment that asks for none. */
		turnstileSiteKey: string | null;
		t: Translate;
		locale: string;
	}
}

/** Renders the check, and once it ran, what the free week and the product add to it. */
export default function TrialCheckView(handle: Handle<TrialCheckView.Props>) {
	return () => {
		let { honeypot, locale, t, turnstileSiteKey, view } = handle.props;
		let { monitorOffer, probe } = view;

		return (
			<>
				{" "}
				<TrialChecker
					view={view}
					honeypot={honeypot}
					turnstileSiteKey={turnstileSiteKey}
					t={t}
					locale={locale}
				/>
				{probe === undefined || monitorOffer !== undefined ? null : <TrialBenefits t={t} />}
				{probe === undefined ? null : <TrialMore t={t} />}
				{probe === undefined ? null : <TrialClosing t={t} locale={locale} />}
			</>
		);
	};
}
