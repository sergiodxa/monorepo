/**
 * The showcase: the products in production, the demos the chosen filter leaves, and an invitation
 * to start.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";

import type { ShowcaseFilter, ShowcaseItem } from "~/app/services/case-studies";

import ShowcaseBuild from "~/resources/views/showcase/index/build";
import ShowcaseDemos from "~/resources/views/showcase/index/demos";
import ShowcaseHero from "~/resources/views/showcase/index/hero";
import ShowcaseProduction from "~/resources/views/showcase/index/production";

/** The heading over the grid, by filter, so a narrowed page names what it lists. */
const GRID_TITLES: Record<ShowcaseFilter, string> = {
	all: "Demos",
	production: "In production",
	demo: "Demos",
	app: "App demos",
	landing: "Landing demos",
	docs: "Docs demos",
	blog: "Blog demos",
	personal: "Personal site demos",
};

namespace ShowcaseView {
	export interface Props {
		filter: ShowcaseFilter;
		counts: Record<ShowcaseFilter, number>;
		/** Everything in production, the strongest first. */
		production: ShowcaseItem[];
		packageCounts: ReadonlyMap<string, number>;
		/** The demos the filter leaves. */
		demos: ShowcaseItem[];
	}
}

/** The bands a filter leaves, the anchor of an empty grid kept so its links still land. */
export default function ShowcaseView(handle: Handle<ShowcaseView.Props>) {
	return () => {
		let { counts, demos, filter, packageCounts, production } = handle.props;
		let products = production.filter((item) => item.category === "app");
		let apps = products.length;
		let live = products.filter((item) => item.liveHref !== null).length;
		let landings = production.length - apps;
		let showsProduction = filter === "all" || filter === "production";

		return (
			<main mix={[vstack({ align: "center" }), is("100%")]}>
				<ShowcaseHero filter={filter} counts={counts} apps={apps} live={live} landings={landings} />
				{showsProduction ? (
					<ShowcaseProduction items={production} packageCounts={packageCounts} />
				) : null}
				{demos.length > 0 ? (
					<ShowcaseDemos title={GRID_TITLES[filter]} items={demos} />
				) : (
					<span id="items" />
				)}
				<ShowcaseBuild />
			</main>
		);
	};
}
