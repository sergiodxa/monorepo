/**
 * The trust page's content: who runs the service, where its code and its own status live, the
 * regions checks run from, and what happens to a check, a result and an outage. The policies stay
 * prose, since they are read in full.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import ClosingBand from "~/resources/components/marketing/closing-band";
import TrustAccountability from "~/resources/views/marketing/trust/accountability";
import TrustHero from "~/resources/views/marketing/trust/hero";
import TrustPolicies from "~/resources/views/marketing/trust/policies";
import TrustRegions from "~/resources/views/marketing/trust/regions";

namespace TrustView {
	export interface Props {
		isSignedIn: boolean;
		t: Translate;
	}
}

/** Renders the facts a reader can check first, then the policies in full. */
export default function TrustView(handle: Handle<TrustView.Props>) {
	return () => {
		let { isSignedIn, t } = handle.props;

		return (
			<>
				{" "}
				<TrustHero t={t} />
				<TrustAccountability t={t} />
				<TrustRegions t={t} />
				<TrustPolicies t={t} />
				<ClosingBand
					id="start"
					isSignedIn={isSignedIn}
					title={t("landing.marketingPage.finalCtaTitle")}
					description={t("landing.finalCta.body")}
					startLabel={t("landing.header.nav.cta.out")}
					dashboardLabel={t("landing.header.nav.cta.in")}
				/>
			</>
		);
	};
}
