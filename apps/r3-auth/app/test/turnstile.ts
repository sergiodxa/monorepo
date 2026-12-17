/**
 * MSW handlers standing in for Cloudflare Turnstile's verification endpoint, so a test decides
 * whether a token is accepted, refused, spent, or never checked because Cloudflare is down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { http, HttpResponse } from "msw";

/** The endpoint a token is verified against. */
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** The field the widget submits its token in. */
export const TOKEN_FIELD = "cf-turnstile-response";

/** The one token {@link turnstile} accepts. */
export const GOOD_TOKEN = "good-token";

/** A token {@link turnstile} answers for as one used before. */
export const SPENT_TOKEN = "spent-token";

/** A token {@link turnstile} answers for as one earned on another site the widget serves. */
export const OTHER_SITE_TOKEN = "other-site-token";

/** A token {@link turnstile} answers for without saying where it was earned. */
export const UNPLACED_TOKEN = "unplaced-token";

/** Answers as Cloudflare does: yes to {@link GOOD_TOKEN} and the two tokens above, no to the rest. */
export function turnstile(onVerify?: (form: FormData) => void) {
	return http.post(SITEVERIFY_URL, async ({ request }) => {
		let form = await request.formData();
		onVerify?.(form);
		let token = form.get("response");
		if (token === GOOD_TOKEN) {
			return HttpResponse.json({ success: true, "error-codes": [], hostname: "auth.example.com" });
		}
		if (token === OTHER_SITE_TOKEN) {
			return HttpResponse.json({ success: true, "error-codes": [], hostname: "app.example.com" });
		}
		if (token === UNPLACED_TOKEN) return HttpResponse.json({ success: true, "error-codes": [] });
		let code = token === SPENT_TOKEN ? "timeout-or-duplicate" : "invalid-input-response";
		return HttpResponse.json({ success: false, "error-codes": [code] });
	});
}

/** Refuses the secret, as Cloudflare does for one that belongs to no widget. */
export function turnstileRefusesSecret() {
	return http.post(SITEVERIFY_URL, () =>
		HttpResponse.json({ success: false, "error-codes": ["invalid-input-secret"] }),
	);
}

/** Answers every verification with a 503, an outage sign-in has to survive. */
export function turnstileUnavailable() {
	return http.post(SITEVERIFY_URL, () => new HttpResponse(null, { status: 503 }));
}
