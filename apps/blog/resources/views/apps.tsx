/**
 * View for `/apps`: a short page opener, then each shipped product as its own band — copy
 * on one side, screenshots or a product window on the other, sides alternating so the page
 * reads as a tour. Renders in either language from the same structured page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { minIs } from "@sdxc/u/size";
import { font, textTransform, tracking } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";
import { AccentText, FeatureBand, LandingHeader, LandingHero } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import type { AppsPage } from "~/app/services/apps-page";

import { GridRhythm } from "~/resources/components/house/grid-rhythm";
import { BlogLayout } from "~/resources/layouts/blog";
import {
	EncoreStage,
	MalfoidStage,
	ReaderStage,
	UptimeStage,
	WakabaStage,
} from "~/resources/views/apps-previews";
import routes from "~/routes/web";

/**
 * Types used by the `/apps` renderer.
 */
export namespace AppsView {
	/** Data required to render the page. */
	export interface Model {
		page: AppsPage;
	}
}

/**
 * Draws `heading` with `accent` wrapped in AccentText when that word appears in it.
 */
function accentTitle(heading: string, accent: string): RemixNode {
	let index = heading.indexOf(accent);
	if (index < 0) return heading;
	return (
		<>
			{heading.slice(0, index)}
			<AccentText>{accent}</AccentText>
			{heading.slice(index + accent.length)}
		</>
	);
}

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
		case "uptime":
			return <UptimeStage pauseLabel={page.labels.pause} />;
		case "reader":
			return <ReaderStage pauseLabel={page.labels.pause} />;
		default:
			return null;
	}
}

/**
 * The page opener: eyebrow, title and pitch only, so the first product band carries the
 * visual rather than a second staged collage above it.
 */
function Hero(handle: Handle<{ page: AppsPage }>) {
	return () => {
		let { page } = handle.props;

		return (
			<LandingHero id="top" tone="plain" spacing="compact">
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="quiet" mix={[font("mono"), textTransform("uppercase")]}>
						{page.eyebrow}
					</LandingHeader.Eyebrow>
					<LandingHeader.Title data-grid-line="title">
						{accentTitle(page.heading, page.accent)}
					</LandingHeader.Title>
					<LandingHeader.Description data-grid-line="text">{page.intro}</LandingHeader.Description>
				</LandingHero.Header>
			</LandingHero>
		);
	};
}

namespace AppBand {
	export interface Props {
		app: AppsPage.App;
		page: AppsPage;
		/** Zero-based index in the showcase, which numbers the drawing and alternates its side. */
		index: number;
	}
}

/**
 * One app as a split band, labelled like a drawing pinned up in the Workshop: its drawing
 * number and platform as a solid label over the grid, its name in drafting type, pitch and checks beside a
 * screenshot stage that flips sides every band by writing the media first. Every band is
 * plain, so the Workshop's grid floor runs unbroken down the page.
 *
 * @returns The render function producing the band.
 */
function AppBand(handle: Handle<AppBand.Props>) {
	return () => {
		let { app, index, page } = handle.props;
		let mediaOnStart = index % 2 === 1;

		return (
			<FeatureBand id={app.id} layout="split" lean={mediaOnStart ? "copy" : "media"} tone="plain">
				{mediaOnStart ? <FeatureBand.Media>{mediaFor(app, page)}</FeatureBand.Media> : null}
				<FeatureBand.Copy data-grid-column="">
					<LandingHeader>
						<LandingHeader.Eyebrow
							variant="numbered"
							index={`DWG-${String(index + 1).padStart(2, "0")}`}
							mix={[
								font("mono"),
								textTransform("uppercase"),
								raw({ backgroundColor: "var(--ui-neutral-bg-tint)" }),
							]}
						>
							{app.platform}
						</LandingHeader.Eyebrow>
						<LandingHeader.Title data-grid-line="title" mix={[font("mono"), tracking("tight")]}>
							{app.name}
						</LandingHeader.Title>
						<LandingHeader.Description data-grid-line="text">{app.blurb}</LandingHeader.Description>
					</LandingHeader>
					<ul>
						{app.highlights.map((highlight) => (
							<li key={highlight} data-grid-line="text">
								{highlight}
							</li>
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

/**
 * The page.
 *
 * @returns View function rendering `/apps` in the page's language.
 */
export function AppsView() {
	return ({ model, assets }: { model: AppsView.Model; assets: DocumentAssets }) => {
		let { page } = model;

		return (
			<BlogLayout
				assets={assets}
				locale={page.locale}
				title={page.title}
				description={page.description}
				activePath={routes.apps.href()}
				room="workshop"
				wide
			>
				<main mix={[vstack({ gap: 0, align: "stretch" }), minIs(0)]}>
					<GridRhythm step={24} />
					<Hero page={page} />
					{page.apps.map((app, index) => (
						<AppBand key={app.id} app={app} page={page} index={index} />
					))}
				</main>
			</BlogLayout>
		);
	};
}
