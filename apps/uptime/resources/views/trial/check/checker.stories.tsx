/**
 * Stories for the free check in every state it can reach: the form, its refusals, each result,
 * the address form and its refusals, and the receipts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { TrialProbeState } from "~/app/http/controllers/trial/session";

import { STORY_LOCALE, STORY_NOW } from "~/app/test/stories";
import { BandPage, STORY_T, STORY_HONEYPOT } from "~/app/test/stories-public";
import TrialChecker from "~/resources/views/trial/check/checker";

/** A check the site answered. */
const UP: TrialProbeState = {
	url: "https://shop.example.com/",
	status: "up",
	responseStatus: 200,
	responseTimeMs: 184,
	location: null,
	checkedAt: STORY_NOW,
};

/** What every state of the check is drawn with. */
const FORM = {
	honeypot: STORY_HONEYPOT,
	turnstileSiteKey: null,
	t: STORY_T,
	locale: STORY_LOCALE,
};

export default {
	"Empty form": () => (
		<BandPage>
			<TrialChecker {...FORM} view={{}} />
		</BandPage>
	),
	"Checked too often": () => (
		<BandPage>
			<TrialChecker
				{...FORM}
				view={{
					prefill: "https://shop.example.com",
					refusal: { code: "rate-limited", retryAfterSeconds: 45 },
				}}
			/>
		</BandPage>
	),
	"Expired form": () => (
		<BandPage>
			<TrialChecker {...FORM} view={{ prefill: "https://shop.example.com", expired: true }} />
		</BandPage>
	),
	"Site is up": () => (
		<BandPage>
			<TrialChecker {...FORM} view={{ probe: UP }} />
		</BandPage>
	),
	"Site is down": () => (
		<BandPage>
			<TrialChecker {...FORM} view={{ probe: { ...UP, status: "down", responseStatus: 503 } }} />
		</BandPage>
	),
	"No answer, long address": () => (
		<BandPage>
			<TrialChecker
				{...FORM}
				view={{
					probe: {
						...UP,
						url: "https://staging.payments-gateway.eu-central-1.internal-services.example.com/health/deep?region=frankfurt&include=database,queue,storage&format=json&verbose=true",
						status: "down",
						responseStatus: null,
						responseTimeMs: null,
					},
				}}
			/>
		</BandPage>
	),
	Redirect: () => (
		<BandPage>
			<TrialChecker
				{...FORM}
				view={{
					probe: {
						...UP,
						status: "down",
						responseStatus: 301,
						location: "https://www.example.com/shop",
					},
				}}
			/>
		</BandPage>
	),
	"Mistyped email": () => (
		<BandPage>
			<TrialChecker
				{...FORM}
				view={{
					probe: UP,
					leadError: {
						reason: "typo",
						email: "ana@gmial.com",
						domain: "gmial.com",
						suggestion: "ana@gmail.com",
					},
				}}
			/>
		</BandPage>
	),
	"Week started": () => (
		<BandPage>
			<TrialChecker {...FORM} view={{ watching: "https://shop.example.com/" }} />
		</BandPage>
	),
	"Week already used": () => (
		<BandPage>
			<TrialChecker {...FORM} view={{ repeated: "https://shop.example.com/" }} />
		</BandPage>
	),
	"Signed in": () => (
		<BandPage>
			<TrialChecker
				{...FORM}
				view={{
					probe: UP,
					monitorOffer: { createHref: "/acme/monitors/new", subscribeHref: null },
				}}
			/>
		</BandPage>
	),
	"Signed in without a subscription": () => (
		<BandPage>
			<TrialChecker
				{...FORM}
				view={{
					probe: UP,
					monitorOffer: {
						createHref: "/acme/monitors/new",
						subscribeHref: "/acme/settings/billing",
					},
				}}
			/>
		</BandPage>
	),
} satisfies Stories;
