/**
 * Malfoid Stickers' landing at `/apps/malfoid`, in English or Spanish: the pack shown rather
 * than described, led by its real artwork: a hero of five stickers, a conversation she answers
 * without a word, its sets of ten, every sticker in a viewer, privacy, installation and questions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { HeadingScope } from "@sdxc/ui";

import type { PageLocale } from "~/app/services/page-locale";

import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { MalfoidLayout } from "~/resources/layouts/malfoid";
import { Details } from "~/resources/views/malfoid/landing/details";
import { Download } from "~/resources/views/malfoid/landing/download";
import { Gallery } from "~/resources/views/malfoid/landing/gallery";
import { Hero } from "~/resources/views/malfoid/landing/hero";
import { Install } from "~/resources/views/malfoid/landing/install";
import { MeetMalfoid } from "~/resources/views/malfoid/landing/meet";
import { Moods } from "~/resources/views/malfoid/landing/moods";
import { Privacy } from "~/resources/views/malfoid/landing/privacy";
import { Questions } from "~/resources/views/malfoid/landing/questions";
import routes from "~/routes/web";

/** Types used by the landing's renderer. */
export namespace MalfoidLandingView {
	/** Data required to render the page. */
	export interface Model {
		/** The language the page is written in. */
		locale: PageLocale;
	}
}

/**
 * The page, band by band, in the reader's language.
 *
 * @returns View function rendering the landing.
 */
export function MalfoidLandingView() {
	return ({ model, assets }: { model: MalfoidLandingView.Model; assets: DocumentAssets }) => {
		let t = LANDING_COPY[model.locale];
		return (
			<MalfoidLayout
				assets={assets}
				copy={t}
				bilingual
				title={t.meta.title}
				description={t.meta.description}
				path={routes.malfoid.landing.href()}
			>
				<MalfoidLandingContent locale={model.locale} />
			</MalfoidLayout>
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
export function MalfoidLandingContent(handle: Handle<{ locale?: PageLocale }>) {
	return () => {
		let t = LANDING_COPY[handle.props.locale ?? "en"];
		return (
			<main>
				<HeadingScope>
					<Hero t={t} />
					<MeetMalfoid t={t} />
					<Moods t={t} />
					<Gallery t={t} />
					<Details t={t} />
					<Privacy t={t} />
					<Install t={t} />
					<Questions t={t} />
					<Download t={t} />
				</HeadingScope>
			</main>
		);
	};
}
