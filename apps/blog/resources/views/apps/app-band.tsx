/**
 * One app of the showcase as a band: its pitch and its link beside a picture of it at work, on
 * alternating sides down the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { flexWrap, hstack } from "@sdxc/u/layout";
import { LinkButton } from "@sdxc/ui";
import { FeatureBand, LandingHeader } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import type { AppsPage } from "~/app/services/apps-page";

import {
	EncoreStage,
	MalfoidPuzzleStage,
	MalfoidStage,
	ReaderStage,
	UptimeStage,
	WakabaStage,
} from "~/resources/views/apps-previews";

/**
 * The visual each app's band opens with: fanned phone captures for App Store apps, a
 * product window for the web ones.
 */
function mediaFor(app: AppsPage.App, page: AppsPage): RemixNode {
	switch (app.id) {
		case "wakaba":
			return (
				<WakabaStage
					locale={page.locale}
					label={page.labels.stages.wakaba}
					pauseLabel={page.labels.pause}
				/>
			);
		case "encore":
			return (
				<EncoreStage
					locale={page.locale}
					label={page.labels.stages.encore}
					pauseLabel={page.labels.pause}
				/>
			);
		case "malfoid":
			return <MalfoidStage locale={page.locale} label={page.labels.stages.malfoid} />;
		case "malfoid-puzzle":
			return (
				<MalfoidPuzzleStage
					locale={page.locale}
					label={page.labels.stages.malfoidPuzzle}
					pauseLabel={page.labels.pause}
				/>
			);
		case "uptime":
			return <UptimeStage pauseLabel={page.labels.pause} />;
		case "reader":
			return <ReaderStage pauseLabel={page.labels.pause} />;
		default:
			return null;
	}
}

export namespace AppBand {
	export interface Props {
		app: AppsPage.App;
		page: AppsPage;
		/** Zero-based index in the showcase, used to alternate media side and tone. */
		index: number;
	}
}

/**
 * One app as a split band: platform as eyebrow, name as title, pitch and checks beside a
 * screenshot stage that flips sides every band by writing the media first.
 *
 * @returns The render function producing the band.
 */
export function AppBand(handle: Handle<AppBand.Props>) {
	return () => {
		let { app, index, page } = handle.props;
		let mediaOnStart = index % 2 === 1;

		return (
			<FeatureBand
				id={app.id}
				layout="split"
				lean={mediaOnStart ? "copy" : "media"}
				tone={index % 2 === 0 ? "plain" : "tinted"}
			>
				{mediaOnStart ? <FeatureBand.Media>{mediaFor(app, page)}</FeatureBand.Media> : null}
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow variant="quiet">{app.platform}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{app.name}</LandingHeader.Title>
						<LandingHeader.Description>{app.blurb}</LandingHeader.Description>
					</LandingHeader>
					<ul>
						{app.highlights.map((highlight) => (
							<li key={highlight}>{highlight}</li>
						))}
					</ul>
					<span mix={[hstack({ gap: 3, align: "center" }), flexWrap("wrap")]}>
						<LinkButton href={app.href} variant="solid" mix={[landingCtaChrome()]}>
							{app.cta}
						</LinkButton>
					</span>
				</FeatureBand.Copy>
				{mediaOnStart ? null : <FeatureBand.Media>{mediaFor(app, page)}</FeatureBand.Media>}
			</FeatureBand>
		);
	};
}
