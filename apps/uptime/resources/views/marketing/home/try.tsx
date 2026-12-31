/**
 * The free check on the home page: a visitor types an address and sees it checked, with no
 * account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { TurnstileWidget } from "@sdxc/captcha/turnstile/ui";
import { HoneypotFields } from "@sdxc/honeypot/ui";
import { flexRow, gap, grow, items, shrink, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { bs, is, mi, maxIs } from "@sdxc/u/size";
import { nowrap, textAlign } from "@sdxc/u/typography";
import { Button, TextField } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { TRIAL_URL_FIELD, TURNSTILE_FIELD } from "~/app/http/validators/trial";
import routes from "~/routes/web";

namespace HomeTry {
	export interface Props {
		/** The form's honeypot fields, issued per request. */
		honeypot: HoneypotFields.Props;
		/** The form's challenge, or `null` for a deployment that asks for none. */
		turnstileSiteKey: string | null;
		t: Translate;
	}
}

/** Renders the form `/try` answers, with its challenge when the deployment asks for one. */
export default function HomeTry(handle: Handle<HomeTry.Props>) {
	return () => {
		let { honeypot, t, turnstileSiteKey } = handle.props;

		return (
			<LandingSection id="try" spacing="compact" tone="tinted" inset mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Title>{t("landing.try.title")}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.try.description")}</LandingHeader.Description>
				</LandingHeader>
				<form
					method="post"
					action={routes.trial.check.action.href()}
					mix={[
						vstack({ gap: 3, align: "center" }),
						mi("auto"),
						is("full"),
						maxIs("560px"),
						media("(min-width: 640px)", [flexRow(), items("end"), gap(3)]),
					]}
				>
					<HoneypotFields {...honeypot} />
					<TextField
						name={TRIAL_URL_FIELD}
						type="url"
						placeholder={t("landing.try.placeholder")}
						autoComplete="url"
						required
						mix={[grow(1), is("full"), textAlign("start")]}
					>
						<TextField.Label>{t("landing.try.label")}</TextField.Label>
					</TextField>
					{turnstileSiteKey === null ? null : (
						<TurnstileWidget siteKey={turnstileSiteKey} field={TURNSTILE_FIELD} theme="auto" />
					)}
					<Button type="submit" mix={[shrink(0), nowrap(), bs(10)]}>
						{t("landing.try.submit")}
					</Button>
				</form>
			</LandingSection>
		);
	};
}
