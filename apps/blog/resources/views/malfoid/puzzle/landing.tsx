/**
 * Malfoid Puzzle's landing at `/apps/malfoid/puzzle`, in English or Argentine Spanish: the
 * illustration leads, then the game shown in real iPhone screenshots, its three boards, the
 * gallery, a handful of its 60 scenes, privacy, and the App Store call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { HeadingScope } from "@sdxc/ui";

import type { PageLocale } from "~/app/services/page-locale";

import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { MalfoidPuzzleLayout } from "~/resources/layouts/malfoid-puzzle";
import { Art } from "~/resources/views/malfoid/puzzle/landing/art";
import { Availability } from "~/resources/views/malfoid/puzzle/landing/availability";
import { Details } from "~/resources/views/malfoid/puzzle/landing/details";
import { Hero } from "~/resources/views/malfoid/puzzle/landing/hero";
import { Play } from "~/resources/views/malfoid/puzzle/landing/play";
import { Privacy } from "~/resources/views/malfoid/puzzle/landing/privacy";
import { Scenes } from "~/resources/views/malfoid/puzzle/landing/scenes";
import routes from "~/routes/web";

/** Types used by the landing's renderer. */
export namespace MalfoidPuzzleLandingView {
	/** Data required to render the page. */
	export interface Model {
		locale: PageLocale;
	}
}

/**
 * The page, band by band, in the reader's language.
 *
 * @returns View function rendering the landing.
 */
export function MalfoidPuzzleLandingView() {
	return ({ model, assets }: { model: MalfoidPuzzleLandingView.Model; assets: DocumentAssets }) => {
		let t = PUZZLE_COPY[model.locale];
		return (
			<MalfoidPuzzleLayout
				assets={assets}
				copy={t}
				title={t.meta.title}
				description={t.meta.description}
				path={routes.malfoidPuzzle.landing.href()}
			>
				<MalfoidPuzzleLandingContent locale={model.locale} />
			</MalfoidPuzzleLayout>
		);
	};
}

/**
 * The landing's `main`, every band in order, apart from the document so a browser test can
 * mount the page's content alone and measure it.
 *
 * @param handle Runtime handle carrying the page's language, English by default.
 * @returns The render function producing the bands.
 */
export function MalfoidPuzzleLandingContent(handle: Handle<{ locale?: PageLocale }>) {
	return () => {
		let t = PUZZLE_COPY[handle.props.locale ?? "en"];
		return (
			<main>
				<HeadingScope>
					<Hero t={t} />
					<Play t={t} />
					<Art t={t} />
					<Scenes t={t} />
					<Details t={t} />
					<Privacy t={t} />
					<Availability t={t} />
				</HeadingScope>
			</main>
		);
	};
}
