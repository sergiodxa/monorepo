/**
 * Encore's landing at `/apps/encore`: the game shown rather than described, its cards drawn
 * with the app's own words and ornaments, the round as a tour of its screens, and the Watch
 * remote, in the app's plum-and-gold look on its own shell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { HeadingScope } from "@sdxc/ui";

import type { EncoreLocale } from "~/config/encore";

import { EncorePageSounds } from "~/resources/components/encore-page-sounds";
import { ENCORE_COPY } from "~/resources/content/encore";
import { EncoreLayout } from "~/resources/layouts/encore";
import { Deck } from "~/resources/views/encore/landing/deck";
import { Details } from "~/resources/views/encore/landing/details";
import { Download } from "~/resources/views/encore/landing/download";
import { Hero } from "~/resources/views/encore/landing/hero";
import { Privacy } from "~/resources/views/encore/landing/privacy";
import { Questions } from "~/resources/views/encore/landing/questions";
import { Round } from "~/resources/views/encore/landing/round";
import { WatchBand } from "~/resources/views/encore/landing/watch";
import { YourTurn } from "~/resources/views/encore/landing/your-turn";
import { EncoreLanguage } from "~/resources/views/encore/parts";
import routes from "~/routes/web";

/** Types used by the landing's renderer. */
export namespace EncoreLandingView {
	/** Data required to render the page. */
	export interface Model {
		/** The language the page is written in. */
		locale: EncoreLocale;
		/** The social card's language, from `?lang=` alone. English by default. */
		share?: EncoreLocale;
	}
}

/**
 * The page, band by band: the promise over the game's screens, a card to play, a round as a tour, the deck,
 * the Watch remote, the small things, privacy, the questions a group
 * asks first, and the download once more.
 *
 * @returns View function rendering the landing.
 */
export function EncoreLandingView() {
	return ({ model, assets }: { model: EncoreLandingView.Model; assets: DocumentAssets }) => {
		let copy = ENCORE_COPY[model.locale];
		return (
			<EncoreLayout
				assets={assets}
				locale={model.locale}
				share={model.share}
				title={copy.meta.title}
				description={copy.meta.description}
				path={routes.encore.landing.href()}
				sparkles={64}
			>
				<EncoreLandingContent locale={model.locale} />
			</EncoreLayout>
		);
	};
}

/**
 * The landing's `main`, every band in order, apart from the document so a browser test can
 * mount the page's content alone and measure it.
 *
 * @returns The render function producing the bands.
 */
export function EncoreLandingContent(handle: Handle<{ locale?: EncoreLocale }>) {
	return () => (
		<EncoreLanguage copy={ENCORE_COPY[handle.props.locale ?? "en"]}>
			<main>
				<EncorePageSounds />
				<HeadingScope>
					<Hero />
					<YourTurn />
					<Round />
					<Deck />
					<WatchBand />
					<Details />
					<Privacy />
					<Questions />
					<Download />
				</HeadingScope>
			</main>
		</EncoreLanguage>
	);
}
