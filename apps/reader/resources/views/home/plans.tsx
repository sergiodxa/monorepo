/**
 * What each plan allows and costs, compared in one table, with what happens to a reader who
 * goes past theirs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { viewReveal } from "@sdxc/ui/animations";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { Checks, MoreLink } from "~/resources/components/marketing/bands";
import PlansTable from "~/resources/components/marketing/plans-table";
import routes from "~/routes/web";

export namespace Plans {
	export interface Props {
		t: LandingTranslate;
		locale: string;
	}
}

/** Renders the plans under the anchor every pricing link on the public pages points at. */
export default function Plans(handle: Handle<Plans.Props>) {
	return () => {
		let { locale, t } = handle.props;

		return (
			<LandingSection id="plans" mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.plans.eyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.plans.title")}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.plans.description")}</LandingHeader.Description>
				</LandingHeader>
				<PlansTable t={t} locale={locale} />
				<div mix={[raw({ marginBlockStart: "1.5rem" })]}>
					<Checks
						horizontal
						items={[t("landing.plans.notes.grace"), t("landing.plans.notes.nothingDeleted")]}
					/>
				</div>
				<MoreLink
					href={routes.docs.show.href({ slug: "plans" })}
					label={t("landing.plans.notes.more")}
				/>
			</LandingSection>
		);
	};
}
