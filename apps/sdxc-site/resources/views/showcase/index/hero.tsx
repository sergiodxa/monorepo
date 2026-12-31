/**
 * The showcase's first band: how many products run on the packages, how many demos there are, and
 * the filters that narrow the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import type { ShowcaseFilter } from "~/app/services/case-studies";

import Hero from "~/resources/components/hero";
import { ProseHeading, ProseParagraph } from "~/resources/components/prose";
import { ShowcaseFilters } from "~/resources/components/showcase-gallery";

namespace ShowcaseHero {
	export interface Props {
		filter: ShowcaseFilter;
		counts: Record<ShowcaseFilter, number>;
		/** Applications in production, and how many of them have an address to open. */
		apps: number;
		live: number;
		/** Product landings in production. */
		landings: number;
	}
}

/** The page's title, its numbers in a sentence, and the filters. */
export default function ShowcaseHero(handle: Handle<ShowcaseHero.Props>) {
	return () => {
		let { apps, counts, filter, landings, live } = handle.props;
		let closed = apps - live;

		return (
			<Hero>
				<div mix={[vstack({ gap: 6, align: "start" }), maxIs("44rem")]}>
					<ProseHeading level={1}>Showcase</ProseHeading>
					<ProseParagraph>
						{live} {live === 1 ? "application" : "applications"}
						{landings > 0
							? ` and ${landings} product ${landings === 1 ? "landing" : "landings"}`
							: ""}{" "}
						{live + landings === 1 ? "runs" : "run"} in production on these packages
						{closed > 0
							? ` (${closed} more ${closed === 1 ? "application is" : "applications are"} source only)`
							: ""}
						, and {counts.demo} demos for invented products show what @sdxc/ui builds: apps, landing
						pages, documentation sites, blogs and personal sites, each in its own art direction.
						Every one has a case study of what it demonstrates and what it is built from.
					</ProseParagraph>
					<ShowcaseFilters current={filter} counts={counts} />
				</div>
			</Hero>
		);
	};
}
