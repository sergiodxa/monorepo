/**
 * View for the about page: a portrait beside the greeting, a row of figures, what the author
 * works on now, his story with a timeline of milestones, what he cares about, his open-source
 * projects and the ways to work with him, in either language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { container, gap, grid } from "@sdxc/u/layout";
import { minIs } from "@sdxc/u/size";

import type { AboutPage } from "~/app/services/about-page";

import { BlogLayout } from "~/resources/layouts/blog";
import { Connect } from "~/resources/views/about/connect";
import { Feature } from "~/resources/views/about/feature";
import { Hero } from "~/resources/views/about/hero";
import { Links } from "~/resources/views/about/links";
import { Now } from "~/resources/views/about/now";
import { Projects } from "~/resources/views/about/projects";
import { Stats } from "~/resources/views/about/stats";
import { Story } from "~/resources/views/about/story";
import { Values } from "~/resources/views/about/values";
import routes from "~/routes/web";

/**
 * Types used by the about page renderer.
 */
export namespace AboutView {
	/** Data required to render the page. */
	export interface Model {
		page: AboutPage;
	}
}

/**
 * The page.
 *
 * @returns View function rendering the about page in the model's language.
 */
export function AboutView() {
	return ({ model, assets }: { model: AboutView.Model; assets: DocumentAssets }) => {
		let { page } = model;
		let labels = page.labels;

		return (
			<BlogLayout
				assets={assets}
				locale={page.locale}
				title={page.title}
				description={page.description}
				activePath={routes.about.href()}
				translated
			>
				<main mix={[container("about"), grid(), gap(12), minIs(0)]}>
					<Hero page={page} />

					<Stats stats={page.stats} />

					<Now title={labels.now} now={page.now} />

					<Story page={page} />

					<Feature photo={page.feature} />

					<Values title={labels.values} values={page.values} />

					<Projects title={labels.projects} projects={page.projects} />

					<Connect title={labels.connect} note={labels.connectNote} invitations={page.connect} />

					<Links title={labels.links} links={page.links} />
				</main>
			</BlogLayout>
		);
	};
}
