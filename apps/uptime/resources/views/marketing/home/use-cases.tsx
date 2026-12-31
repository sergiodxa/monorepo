/**
 * What people watch with the product and who they are: a card per use case, and the audiences with a
 * page of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import {
	AppWindowIcon,
	BoxesIcon,
	GlobeIcon,
	HeartPulseIcon,
	ShoppingCartIcon,
	TerminalIcon,
} from "@sdxc/icons";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { mbs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import routes from "~/routes/web";

namespace HomeUseCases {
	export interface Props {
		t: Translate;
	}
}

/** Renders the use cases, then the links to the audiences. */
export default function HomeUseCases(handle: Handle<HomeUseCases.Props>) {
	return () => {
		let { t } = handle.props;
		let useCases = (
			[
				{ key: "websiteMonitoring", slug: "website-monitoring", Icon: GlobeIcon },
				{ key: "apiMonitoring", slug: "api-monitoring", Icon: TerminalIcon },
				{ key: "saas", slug: "saas", Icon: AppWindowIcon },
				{ key: "microservices", slug: "microservices", Icon: BoxesIcon },
				{ key: "healthChecks", slug: "healthcheck", Icon: HeartPulseIcon },
				{ key: "ecommerce", slug: "ecommerce", Icon: ShoppingCartIcon },
			] as const
		).map((useCase) => ({
			icon: <useCase.Icon size={20} strokeWidth={1.5} aria-hidden="true" />,
			href: routes.marketing.useCase.href({ slug: useCase.slug }),
			title: t(`landing.useCases.list.${useCase.key}.title`),
			description: t(`landing.useCases.list.${useCase.key}.description`),
		}));

		/**
		 * The three audiences this row highlights, out of six `/for/:slug` pages — curated so
		 * each reads as a deliberate pick a visitor can act on. The other three stay reachable
		 * through the header's solutions menu, the footer and the sitemap.
		 */
		let audiences = (
			[
				{ key: "agencies", slug: "agencies" },
				{ key: "soloDevelopers", slug: "solo-devs" },
				{ key: "startups", slug: "startups" },
			] as const
		).map((audience) => ({
			href: routes.marketing.audience.href({ slug: audience.slug }),
			label: t(`landing.useCases.audiences.${audience.key}`),
		}));

		return (
			<LandingSection id="use-cases" tone="tinted" mix={[viewReveal()]}>
				<LandingHeader layout="split">
					<LandingHeader.Eyebrow>{t("landing.useCases.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.useCases.title")}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.useCases.description")}</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid columns={3}>
					{useCases.map((useCase) => (
						<Feature key={useCase.href} href={useCase.href}>
							<Feature.Icon>{useCase.icon}</Feature.Icon>
							<Feature.Title>{useCase.title}</Feature.Title>
							<Feature.Description>{useCase.description}</Feature.Description>
							<Feature.Action>
								<Feature.Link href={useCase.href} data-rmx-prefetch="intent">
									{t("landing.useCases.learnMore")}
								</Feature.Link>
							</Feature.Action>
						</Feature>
					))}
				</Feature.Grid>
				<div mix={[vstack({ gap: 4, align: "start" }), mbs(12)]}>
					<p mix={[text("sm")]}>{t("landing.useCases.tailoredFor")}</p>
					<div mix={[hstack({ gap: 3 }), flexWrap()]}>
						{audiences.map((audience) => (
							<LinkButton
								key={audience.href}
								href={audience.href}
								prefetch="intent"
								color="neutral"
								variant="surface"
							>
								{audience.label}
							</LinkButton>
						))}
					</div>
				</div>
			</LandingSection>
		);
	};
}
