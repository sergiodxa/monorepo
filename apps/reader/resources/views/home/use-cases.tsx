/**
 * Who the app is for, by how they read, with the pages comparing it to another reader under
 * them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { COMPARISON_SLUGS, USE_CASE_SLUGS } from "~/config/marketing";
import routes from "~/routes/web";

export namespace UseCases {
	export interface Props {
		t: LandingTranslate;
	}
}

/** Renders one entry per way of reading, then the row of comparisons. */
export default function UseCases(handle: Handle<UseCases.Props>) {
	return () => {
		let { t } = handle.props;

		return (
			<LandingSection tone="tinted" mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.useCases.eyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.useCases.title")}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.useCases.description")}</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid variant="list" columns={2}>
					{USE_CASE_SLUGS.map((slug) => {
						let href = routes.marketing.useCase.href({ slug });
						return (
							<Feature key={slug} href={href}>
								<Feature.Title>{t(`landing.useCases.cards.${slug}.title`)}</Feature.Title>
								<Feature.Description>
									{t(`landing.useCases.cards.${slug}.description`)}
								</Feature.Description>
								<Feature.Action>
									<Feature.Link href={href} data-rmx-prefetch="intent">
										{t(`landing.nav.useCases.${slug}`)}
									</Feature.Link>
								</Feature.Action>
							</Feature>
						);
					})}
				</Feature.Grid>
				<div
					mix={[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							gap: "0.75rem",
							marginBlockStart: "2.5rem",
						}),
					]}
				>
					<span mix={[raw({ color: "var(--ui-neutral-fg-muted)" })]}>
						{t("landing.useCases.compare")}
					</span>
					{COMPARISON_SLUGS.map((slug) => (
						<LinkButton
							key={slug}
							href={routes.marketing.comparison.href({ slug })}
							variant="surface"
							size="sm"
						>
							{t(`landing.nav.compare.${slug}`)}
						</LinkButton>
					))}
				</div>
			</LandingSection>
		);
	};
}
