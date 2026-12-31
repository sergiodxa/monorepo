/**
 * The first screen of a feature, audience or use-case page: its promise and highlights beside a
 * picture of the product. A visitor is led to the free check, a teammate to the dashboard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { flexWrap, gap, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { LinkButton } from "@sdxc/ui";
import { AccentText, CheckList, CheckRow, LandingHeader, LandingHero } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

import InlineCode from "~/resources/components/inline-code";
import AuthCta from "~/resources/components/marketing/auth-cta";
import routes from "~/routes/web";

namespace PageHero {
	export interface Labels {
		start: string;
		dashboard: string;
		pricing: string;
		/** The free check's, naming how long the free week runs. */
		try: string;
	}

	export interface Props {
		content: MarketingContent.Page;
		isSignedIn: boolean;
		labels: PageHero.Labels;
		/** The product area the page leans on. */
		media: RemixNode;
	}
}

/** Renders the page's content under the labels its controller translated. */
export default function PageHero(handle: Handle<PageHero.Props>) {
	return () => {
		let { content, isSignedIn, labels, media } = handle.props;

		return (
			<LandingHero layout="split" tone="tinted" entrance>
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="pill">{content.badge}</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						{content.title} <AccentText>{content.highlight}</AccentText>
					</LandingHeader.Title>
					<LandingHeader.Description>
						<InlineCode text={content.description} />
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<div mix={[vstack({ gap: 4, align: "start" }), is("full")]}>
							<div mix={[inlineFlex(), flexWrap(), items("center"), gap(3)]}>
								{isSignedIn ? (
									<AuthCta
										isSignedIn
										startLabel={labels.start}
										dashboardLabel={labels.dashboard}
										icon={<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />}
									/>
								) : (
									<LinkButton href={routes.trial.check.index.href()} color="brand" size="lg">
										{labels.try}
										<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />
									</LinkButton>
								)}
								<LinkButton
									href={`${routes.home.href()}#pricing`}
									prefetch="intent"
									color="neutral"
									variant="outline"
									size="lg"
								>
									{labels.pricing}
								</LinkButton>
							</div>
							<CheckList orientation="horizontal">
								{content.highlights.map((highlight) => (
									<CheckRow key={highlight}>{highlight}</CheckRow>
								))}
							</CheckList>
						</div>
					</LandingHeader.Actions>
				</LandingHero.Header>
				<LandingHero.Media>{media}</LandingHero.Media>
			</LandingHero>
		);
	};
}
