/**
 * The trust page's opening line: what the page answers and for whom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { LandingHeader, LandingHero } from "@sdxc/ui/landing";

namespace TrustHero {
	export interface Props {
		t: Translate;
	}
}

/** Renders the heading and its introduction, centered. */
export default function TrustHero(handle: Handle<TrustHero.Props>) {
	return () => {
		let { t } = handle.props;

		return (
			<LandingHero tone="tinted" level={1}>
				<LandingHero.Header layout="center">
					<LandingHeader.Title>{t("trust.heading")}</LandingHeader.Title>
					<LandingHeader.Description>{t("trust.intro")}</LandingHeader.Description>
				</LandingHero.Header>
			</LandingHero>
		);
	};
}
