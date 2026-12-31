/**
 * Where checks run from and what a region means for the times they report.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { gap, grid, gridTemplate, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is, maxIs, mbs, mi } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { viewReveal } from "@sdxc/ui/animations";
import { CheckList, CheckRow, LandingHeader, LandingSection } from "@sdxc/ui/landing";

/**
 * The nine location hints a monitor can be probed from, in the order the monitor form
 * lists them, so the page enumerates exactly the set the form offers; each id is a
 * `trust.regions.*` copy key.
 */
const PROBE_REGIONS = ["afr", "apac", "eeur", "enam", "me", "oc", "sam", "weur", "wnam"] as const;

namespace TrustRegions {
	export interface Props {
		t: Translate;
	}
}

/** Renders the regions three across, then how to read them. */
export default function TrustRegions(handle: Handle<TrustRegions.Props>) {
	return () => {
		let { t } = handle.props;

		return (
			<LandingSection id="regions" tone="tinted" mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Title>{t("trust.sections.whereChecksRun.title")}</LandingHeader.Title>
					<LandingHeader.Description>
						{t("trust.sections.whereChecksRun.intro")}
					</LandingHeader.Description>
				</LandingHeader>
				<CheckList
					mix={[
						grid(),
						gap(4),
						is("full"),
						mi("auto"),
						maxIs("720px"),
						gridTemplate({ columns: "minmax(0, 1fr)" }),
						at("40rem", gridTemplate({ columns: "repeat(3, minmax(0, 1fr))" })),
					]}
				>
					{PROBE_REGIONS.map((region) => (
						<CheckRow key={region}>{t(`trust.regions.${region}`)}</CheckRow>
					))}
				</CheckList>
				<div mix={[vstack({ gap: 4 }), mbs(12), is("full"), mi("auto"), maxIs("720px")]}>
					<p mix={[text("sm")]}>{t("trust.sections.whereChecksRun.hint")}</p>
					<p mix={[text("sm")]}>{t("trust.sections.whereChecksRun.timing")}</p>
				</div>
			</LandingSection>
		);
	};
}
