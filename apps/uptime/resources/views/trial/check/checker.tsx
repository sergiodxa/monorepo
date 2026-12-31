/**
 * The free check itself: the form while there is nothing to report, then the result with what a
 * visitor can do about it — follow a redirect, open a monitor, or leave an address for the week.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { TurnstileWidget } from "@sdxc/captcha/turnstile/ui";
import { formatDateTime } from "@sdxc/dates";
import { HoneypotFields } from "@sdxc/honeypot/ui";
import { ArrowRightIcon, CheckIcon } from "@sdxc/icons";
import { iife } from "@sdxc/iife";
import { fg } from "@sdxc/u/color";
import { listStyle } from "@sdxc/u/general";
import { flex, flexWrap, gap, grid, items, justify, shrink, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { is, m, maxIs, mbs, mi, minBs, p, pb, pi, pis } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import {
	fontSize,
	leading,
	lineClamp,
	textAlign,
	textDecoration,
	wordBreak,
} from "@sdxc/u/typography";
import {
	Alert,
	Badge,
	Button,
	Card,
	Checkbox,
	Description,
	FieldError,
	Heading,
	HeadingScope,
	LinkButton,
	Text,
	TextField,
} from "@sdxc/ui";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { TrialProbeState } from "~/app/http/controllers/trial/session";
import type { MonitorStatus } from "~/database/schema";
import type {
	TrialLeadError,
	TrialPageView,
	TrialRefusalState,
} from "~/resources/views/trial/check";

import { isRedirectProbe } from "~/app/http/controllers/trial/session";
import {
	TRIAL_EMAIL_CONFIRMED_FIELD,
	TRIAL_URL_FIELD,
	TURNSTILE_FIELD,
} from "~/app/http/validators/trial";
import { FREE_TRIAL_DAYS } from "~/config/pricing";
import routes from "~/routes/web";

/** DOM id tying the marketing opt-in's explanation to the checkbox it explains. */
const CONSENT_NOTE_ID = "trial-consent-note";

/**
 * How many lines of URL the result card's heading shows before clamping. The clamp
 * is visual only: the full URL stays the heading's text, announced, selectable, and
 * copied whole.
 */
const TITLE_MAX_LINES = 3;

/**
 * Inline-start offset that lines a checkbox's description up with its label text rather
 * than with the glyph: `Checkbox`'s 1.25rem box plus the 0.5rem gap of the row it sits in.
 */
const CHECKBOX_LABEL_OFFSET = "1.75rem";

/**
 * Height of the shared public layout's sticky header, measured from the rendered page. The
 * layout exposes no custom property for it, so this is the only place the number
 * lives; a stale value only costs a few pixels of screen, never a broken layout.
 */
const HEADER_BLOCK_SIZE = "65px";

/**
 * How much of whatever comes next stays on screen when the page is nothing but a form.
 * Enough to say the page continues, not enough to compete with the one field on it.
 */
const FIRST_SCREEN_PEEK = "72px";

/**
 * `dvh` tracks the viewport with the browser chrome retracted, so the block always
 * fits the visible screen on a phone. The minimum lets a small screen's overflowing
 * content grow the section past it, keeping the form fully visible.
 */
const FIRST_SCREEN_MIN_BLOCK_SIZE = `calc(100dvh - ${HEADER_BLOCK_SIZE} - ${FIRST_SCREEN_PEEK})`;

/**
 * The result badge, scaled up from `Badge`'s caption-sized default: it is the
 * payload of the whole page, the one thing the visitor came to be told, and the
 * default `xs` size read as a label rather than as the answer.
 */
function resultBadge() {
	return [fontSize("base"), pi(3), pb(1)];
}

/** The badge tone each check outcome reads in: the same three colors the dashboard uses. */
function statusColor(status: MonitorStatus): Badge.Color {
	if (status === "up") return "success";
	if (status === "degraded") return "warning";
	return "danger";
}

/**
 * The one line under the status badge: the code the target answered with and how long it
 * took, or the wording for a target that never answered at all rather than a code it
 * never sent.
 *
 * @param probe - The check that ran.
 * @param t - The request's translator.
 * @returns A finished line, ready to render.
 */
function resultDetail(probe: TrialProbeState, t: Translate): string {
	let code =
		probe.responseStatus === null
			? t("page.trial.result.noResponse")
			: t("page.trial.result.httpStatus", { status: probe.responseStatus });
	if (probe.responseTimeMs === null) return code;

	return `${code} · ${t("page.trial.result.milliseconds", { value: Math.round(probe.responseTimeMs) })}`;
}

/**
 * The sentence a refusal is explained with. Every reason gets its own sentence,
 * because collapsing them would blur facts a visitor needs told apart, and only
 * the rate limit's copy mentions waiting, since it is the one that knows when.
 *
 * @param refusal - What the guard, or the prober, refused with.
 * @param t - The request's translator.
 * @returns The sentence to show.
 */
function refusalMessage(refusal: TrialRefusalState, t: Translate): string {
	if (refusal.code === "rate-limited") {
		if (refusal.retryAfterSeconds === null) return t("page.trial.refusal.rateLimited");
		return t("page.trial.refusal.rateLimitedFor", { seconds: refusal.retryAfterSeconds });
	}
	if (refusal.code === "blocked-target") return t("page.trial.refusal.blockedTarget");
	if (refusal.code === "challenge-incomplete") return t("page.trial.refusal.challengeIncomplete");
	if (refusal.code === "failed-challenge") return t("page.trial.refusal.failedChallenge");
	if (refusal.code === "budget-exhausted") return t("page.trial.refusal.budgetExhausted");
	return t("page.trial.refusal.unavailable");
}

/**
 * The field error for a refused lead address. A `typo` names the likely fix and says how to
 * keep the address as typed, since resubmitting it unchanged is what confirms it.
 *
 * @param error - Why the address was refused.
 * @param t - The request's translator.
 * @returns The sentence to show under the field.
 */
function leadErrorMessage(error: TrialLeadError, t: Translate): string {
	if (error.reason === "disposable") return t("page.trial.lead.email.disposable");
	if (error.reason === "no-mail-server") {
		return t("page.trial.lead.email.noMailServer", { domain: error.domain });
	}
	if (error.reason === "typo" && error.suggestion !== null) {
		return t("page.trial.lead.email.typo", { suggestion: error.suggestion, email: error.email });
	}
	return t("page.trial.lead.email.error");
}

/**
 * Whether a refusal means the form needs finishing, not the request being turned
 * down: the visitor clears it by ticking the box already on the page, so it renders
 * as a field error under the challenge instead of a page-level Alert.
 *
 * @param refusal - The refusal to place, when there is one.
 * @returns Whether it belongs on the field rather than in the Alert.
 */
function isIncompleteForm(refusal: TrialRefusalState | undefined): boolean {
	return refusal?.code === "challenge-incomplete";
}

/**
 * Longest pre-fill accepted from `?url=`. The value is only ever echoed into an input, and
 * JSX escapes it, so this is not an injection guard — it is a cap on how much of somebody
 * else's query string this page will render for them.
 */
const MAX_PREFILL_LENGTH = 2048;

namespace TrialChecker {
	export interface Props {
		view: TrialPageView;
		/** The form's honeypot fields, issued per request; the section shows at most one form. */
		honeypot: HoneypotFields.Props;
		/** The form's challenge, or `null` for a deployment that asks for none. */
		turnstileSiteKey: string | null;
		t: Translate;
		locale: string;
	}
}

/** Renders whichever state `view` describes. */
export default function TrialChecker(handle: Handle<TrialChecker.Props>) {
	return () => {
		let { honeypot, locale, t, turnstileSiteKey, view } = handle.props;
		let { probe, refusal, watching, repeated, leadError, monitorOffer, expired } = view;
		let incomplete = isIncompleteForm(refusal);

		/** The request to send the form again, placed inside whichever form is on the page. */
		let expiredAlert = expired ? (
			<Alert color="warning" live="polite">
				<Alert.Content>
					<Alert.Title>{t("page.trial.expired.title")}</Alert.Title>
					<Alert.Description>{t("page.trial.expired.description")}</Alert.Description>
				</Alert.Content>
			</Alert>
		) : null;

		/**
		 * How long the free report runs for. Interpolated into every line that quotes it, so the
		 * page, the emails and the scheduling that actually stops the watch all read the term from
		 * `~/config/pricing` instead of each spelling out a number of their own.
		 */
		let days = FREE_TRIAL_DAYS;

		let prefill = (view.prefill ?? "").slice(0, MAX_PREFILL_LENGTH);
		let redirected = probe !== undefined && isRedirectProbe(probe);

		let checkedAt = probe
			? formatDateTime(new Date(probe.checkedAt), { locale: locale, timeZone: "UTC" })
			: "";

		/**
		 * What handing over an address actually buys, spelled out before it is asked for:
		 * the address checked, how often, for how long, which emails arrive, and that no
		 * account is needed — each line states only what the run will do.
		 */
		let expectations =
			probe === undefined
				? []
				: [
						t("page.trial.lead.expectations.target", { url: probe.url }),
						t("page.trial.lead.expectations.cadence", { days }),
						t("page.trial.lead.expectations.emails"),
						t("page.trial.lead.expectations.noAccount"),
					];

		/**
		 * With nothing to report, the page is one field and a button, given the full
		 * screen and centred in it. Once a check has run the floor drops, so the answer
		 * sits where the visitor came back for it instead of behind empty space.
		 */
		let firstScreen =
			probe === undefined
				? [minBs(FIRST_SCREEN_MIN_BLOCK_SIZE), vstack({ justify: "center" })]
				: [];

		let resultFollowUp = iife(() => {
			if (probe !== undefined && redirected)
				return (
					<div mix={[vstack({ gap: 4 })]}>
						<div mix={[vstack({ gap: 2 })]}>
							<Heading level={3} mix={[m(0), fontSize("base")]}>
								{t("page.trial.result.redirect.title")}
							</Heading>
							<Text>{t("page.trial.result.redirect.description")}</Text>
						</div>

						{probe.location === null ? (
							<Text mix={[fg("neutral.muted")]}>
								{t("page.trial.result.redirect.unknownDestination")}
							</Text>
						) : (
							<form
								method="post"
								action={routes.trial.check.action.href()}
								mix={[vstack({ gap: 3, align: "start" })]}
							>
								<Text mix={[wordBreak("break-all")]}>
									{t("page.trial.result.redirect.destination", {
										url: probe.location,
									})}
								</Text>
								<HoneypotFields {...honeypot} />
								<input type="hidden" name={TRIAL_URL_FIELD} value={probe.location} />
								<Button type="submit" variant="outline">
									{t("page.trial.result.redirect.action")}
								</Button>
							</form>
						)}
					</div>
				);
			if (monitorOffer !== undefined)
				return (
					<div mix={[vstack({ gap: 4 })]}>
						<div mix={[vstack({ gap: 2 })]}>
							<Heading level={3} mix={[m(0), fontSize("base")]}>
								{t("page.trial.monitor.title")}
							</Heading>
							<Text>
								{monitorOffer.subscribeHref === null
									? t("page.trial.monitor.description")
									: t("page.trial.monitor.subscribeDescription")}
							</Text>
						</div>

						<div mix={[vstack({ gap: 3 })]}>
							<LinkButton href={monitorOffer.createHref} mix={[is("full"), justify("center")]}>
								{t("page.trial.monitor.create")}
								<ArrowRightIcon size={18} strokeWidth={1.5} aria-hidden="true" />
							</LinkButton>
							{monitorOffer.subscribeHref === null ? null : (
								<LinkButton
									href={monitorOffer.subscribeHref}
									color="neutral"
									variant="outline"
									data-rmx-document=""
									mix={[is("full"), justify("center")]}
								>
									{t("page.trial.monitor.subscribe")}
								</LinkButton>
							)}
						</div>
					</div>
				);
			return (
				<div mix={[vstack({ gap: 6 })]}>
					<div mix={[vstack({ gap: 3 })]}>
						<Heading level={3} mix={[m(0), fontSize("base")]}>
							{t("page.trial.lead.title", { days })}
						</Heading>
						<Text>{t("page.trial.lead.description", { days })}</Text>

						<ul
							mix={[
								m(0),
								p(0),
								listStyle("none"),
								grid(),
								gap(2),
								fontSize("sm"),
								leading(1.5),
								fg("neutral"),
							]}
						>
							{expectations.map((item) => (
								<li key={item} mix={[flex(), items("start"), gap(2)]}>
									<CheckIcon
										size={16}
										strokeWidth={2}
										aria-hidden="true"
										mix={[shrink(0), fg("brand"), mbs("2px")]}
									/>
									<span mix={[wordBreak("break-word")]}>{item}</span>
								</li>
							))}
						</ul>
					</div>

					<form method="post" action={routes.trial.lead.href()} mix={[vstack({ gap: 4 })]}>
						<HoneypotFields {...honeypot} />
						<TextField
							name="email"
							type="email"
							placeholder={t("page.trial.lead.email.placeholder")}
							defaultValue={leadError?.email ?? view.leadEmail}
							autoComplete="email"
							required
						>
							<TextField.Label>{t("page.trial.lead.email.label")}</TextField.Label>
							<TextField.Error>
								{leadError ? leadErrorMessage(leadError, t) : undefined}
							</TextField.Error>
						</TextField>
						{leadError?.reason === "typo" ? (
							<input type="hidden" name={TRIAL_EMAIL_CONFIRMED_FIELD} value={leadError.email} />
						) : null}

						<div mix={[vstack({ gap: 1 })]}>
							<Checkbox name="consent" value="true" aria-describedby={CONSENT_NOTE_ID}>
								<span mix={[fontSize("sm")]}>{t("page.trial.lead.consent")}</span>
							</Checkbox>
							<Description id={CONSENT_NOTE_ID} mix={[pis(CHECKBOX_LABEL_OFFSET)]}>
								{t("page.trial.lead.consentNote")}
							</Description>
						</div>

						<Description>{t("page.trial.lead.promise")}</Description>

						{expiredAlert}

						<Button type="submit">{t("page.trial.lead.submit", { days })}</Button>
					</form>
				</div>
			);
		});

		return (
			<LandingSection tone="tinted" spacing="compact" level={1} mix={[...firstScreen]}>
				<div mix={[is("full"), mi("auto"), maxIs("720px")]}>
					<LandingHeader layout="center">
						<LandingHeader.Title>{t("page.trial.heading", { days })}</LandingHeader.Title>
						{probe === undefined ? (
							<LandingHeader.Description>
								{t("page.trial.intro", { days })}
							</LandingHeader.Description>
						) : null}
					</LandingHeader>

					{probe !== undefined ? null : (
						<Card mix={[mbs(8)]}>
							<Card.Content mix={[p(6)]}>
								<form
									method="post"
									action={routes.trial.check.action.href()}
									mix={[vstack({ gap: 4 })]}
								>
									<HoneypotFields {...honeypot} />
									<TextField
										name={TRIAL_URL_FIELD}
										type="url"
										placeholder={t("page.trial.form.url.placeholder")}
										defaultValue={prefill}
										autoComplete="url"
										required
									>
										<TextField.Label>{t("page.trial.form.url.label")}</TextField.Label>
										<TextField.Description>
											{t("page.trial.form.url.description")}
										</TextField.Description>
									</TextField>

									<div mix={[vstack({ gap: 2 })]}>
										{turnstileSiteKey === null ? null : (
											<TurnstileWidget
												siteKey={turnstileSiteKey}
												field={TURNSTILE_FIELD}
												theme="auto"
											/>
										)}
										{refusal !== undefined && incomplete ? (
											<FieldError>{refusalMessage(refusal, t)}</FieldError>
										) : null}
									</div>

									{expiredAlert}

									{refusal === undefined || incomplete ? null : (
										<Alert color="warning" live="polite">
											<Alert.Content>
												<Alert.Title>{t("page.trial.refusal.title")}</Alert.Title>
												<Alert.Description>{refusalMessage(refusal, t)}</Alert.Description>
											</Alert.Content>
										</Alert>
									)}

									<Button type="submit" size="lg">
										{t("page.trial.form.submit")}
									</Button>
								</form>
							</Card.Content>
						</Card>
					)}

					{watching === undefined ? null : (
						<Alert color="success" live="polite" mix={[mbs(6)]}>
							<Alert.Content>
								<Alert.Title>{t("page.trial.watching.title")}</Alert.Title>
								<Alert.Description>
									{t("page.trial.watching.description", { url: watching, days })}
								</Alert.Description>
							</Alert.Content>
						</Alert>
					)}

					{repeated === undefined ? null : (
						<Alert color="brand" live="polite" mix={[mbs(6)]}>
							<Alert.Content>
								<Alert.Title>{t("page.trial.repeated.title")}</Alert.Title>
								<Alert.Description>
									{t("page.trial.repeated.description", { url: repeated })}
								</Alert.Description>
							</Alert.Content>
						</Alert>
					)}

					{probe === undefined ? null : (
						<HeadingScope level={2}>
							<Card mix={[mbs(6)]}>
								<Card.Header>
									<Card.Title
										mix={[
											fontSize("lg"),
											leading(1.3),
											wordBreak("break-all"),
											lineClamp(TITLE_MAX_LINES),
											media("(min-width: 640px)", fontSize("xl")),
										]}
									>
										{probe.url}
									</Card.Title>
								</Card.Header>

								<Card.Content mix={[vstack({ gap: 6 })]}>
									<div mix={[vstack({ gap: 2, align: "start" })]}>
										<div mix={[flex(), flexWrap("wrap"), items("center"), gap(3)]}>
											{redirected ? (
												<Badge color="brand" mix={[...resultBadge()]}>
													{t("page.trial.result.redirect.badge")}
												</Badge>
											) : (
												<Badge color={statusColor(probe.status)} mix={[...resultBadge()]}>
													{t(`page.trial.result.status.${probe.status}`)}
												</Badge>
											)}
											<Text>{resultDetail(probe, t)}</Text>
										</div>
										<Text mix={[fontSize("xs"), fg("neutral.muted")]}>
											{t("page.trial.result.checkedAt", { time: checkedAt })}
										</Text>
									</div>

									{resultFollowUp}
								</Card.Content>
							</Card>
						</HeadingScope>
					)}

					{probe === undefined ? null : (
						<p mix={[m(0), mbs(5), textAlign("center")]}>
							<a
								href={routes.trial.check.index.href()}
								mix={[
									fontSize("sm"),
									fg("neutral.muted"),
									textDecoration("underline"),
									hover(fg("neutral.emphasis")),
								]}
							>
								{t("page.trial.result.checkAnother")}
							</a>
						</p>
					)}
				</div>
			</LandingSection>
		);
	};
}
