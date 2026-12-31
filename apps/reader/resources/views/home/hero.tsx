/**
 * The home's opening: what the app is in one line, the button that signs a visitor in, and the
 * product itself under it, switchable between the queue, a post and a feed's page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { raw } from "@sdxc/u/general";
import { LinkButton } from "@sdxc/ui";
import { AccentText, LandingHeader, LandingHero, SegmentedStage } from "@sdxc/ui/landing";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { Checks } from "~/resources/components/marketing/bands";
import {
	ArticleView,
	FeedView,
	QueueView,
	ReaderWindow,
} from "~/resources/components/marketing/reader-window";
import { SignIn } from "~/resources/layouts/marketing";

export namespace Hero {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
	}
}

/** Renders the claim over the staged product window, which switches views without script. */
export default function Hero(handle: Handle<Hero.Props>) {
	return () => {
		let { intl, t } = handle.props;

		return (
			<LandingHero entrance>
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="mono">{t("landing.hero.eyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						<Trans
							intl={intl}
							i18nKey="landing.hero.title"
							components={{ strong: <AccentText>{""}</AccentText> }}
						/>
					</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.hero.description")}</LandingHeader.Description>
					<LandingHeader.Actions>
						<div mix={[raw({ display: "grid", gap: "1.25rem", justifyItems: "start" })]}>
							<div mix={[raw({ display: "flex", flexWrap: "wrap", gap: "0.75rem" })]}>
								<SignIn label={t("landing.hero.cta")} />
								<LinkButton href="#how" variant="surface" size="lg">
									{t("landing.hero.secondary")}
								</LinkButton>
							</div>
							<Checks
								horizontal
								items={[
									t("landing.hero.checks.anyFeed"),
									t("landing.hero.checks.opml"),
									t("landing.hero.checks.free"),
								]}
							/>
						</div>
					</LandingHeader.Actions>
				</LandingHero.Header>
				<LandingHero.Media>
					<SegmentedStage
						name="reader-hero-views"
						aria-label={t("landing.hero.views.label")}
						align="start"
					>
						<SegmentedStage.Item value="queue" defaultChecked>
							<SegmentedStage.Label>{t("landing.hero.views.queue")}</SegmentedStage.Label>
							<SegmentedStage.Panel>
								<ReaderWindow
									t={t}
									title={t("nav.reading")}
									path="/reading"
									label={t("landing.hero.views.queueAlt")}
								>
									<QueueView t={t} />
								</ReaderWindow>
							</SegmentedStage.Panel>
						</SegmentedStage.Item>
						<SegmentedStage.Item value="article">
							<SegmentedStage.Label>{t("landing.hero.views.article")}</SegmentedStage.Label>
							<SegmentedStage.Panel>
								<ReaderWindow
									t={t}
									title="Field Notes"
									path="/reading/field-notes/walking-the-same-route"
									label={t("landing.hero.views.articleAlt")}
									active="saved"
								>
									<ArticleView t={t} />
								</ReaderWindow>
							</SegmentedStage.Panel>
						</SegmentedStage.Item>
						<SegmentedStage.Item value="feed">
							<SegmentedStage.Label>{t("landing.hero.views.feed")}</SegmentedStage.Label>
							<SegmentedStage.Panel>
								<ReaderWindow
									t={t}
									title="Harbor Daily"
									path="/reading/harbor-daily"
									label={t("landing.hero.views.feedAlt")}
									active="feed"
								>
									<FeedView t={t} />
								</ReaderWindow>
							</SegmentedStage.Panel>
						</SegmentedStage.Item>
					</SegmentedStage>
				</LandingHero.Media>
			</LandingHero>
		);
	};
}
