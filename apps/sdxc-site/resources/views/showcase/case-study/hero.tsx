/**
 * A case study's first band: its place in the showcase, its headline and summary, and the buttons
 * that open the item and its source.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ArrowUpRightIcon } from "@sdxc/icons";
import { iife } from "@sdxc/iife";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";

import type { ShowcaseItem } from "~/app/services/case-studies";

import { filterOf, showcaseHref } from "~/app/services/case-studies";
import { kindLabel } from "~/app/services/showcase-kinds";
import Hero from "~/resources/components/hero";
import { ProseHeading, ProseParagraph } from "~/resources/components/prose";
import { ShowcaseKindChips } from "~/resources/components/showcase-gallery";
import routes from "~/routes/web";

namespace CaseStudyActions {
	export interface Props {
		item: ShowcaseItem;
	}
}

/** The buttons to open the item and to read its source; one with no deployment links its source alone. */
function CaseStudyActions(handle: Handle<CaseStudyActions.Props>) {
	return () => {
		let { item } = handle.props;
		let external = item.kind === "production";
		return (
			<div mix={[hstack({ gap: 3, align: "center" }), raw({ flexWrap: "wrap" })]}>
				{item.liveHref === null ? null : (
					<LinkButton href={item.liveHref} rel={external ? "noreferrer" : undefined}>
						{iife(() => {
							if (!external) return "Open the demo";
							return item.category === "landing" ? "Open the page" : "Open the app";
						})}
						{external ? <ArrowUpRightIcon size={16} aria-hidden="true" /> : null}
					</LinkButton>
				)}
				<LinkButton href={item.sourceHref} rel="noreferrer" color="neutral" variant="outline">
					View the source
					<ArrowUpRightIcon size={16} aria-hidden="true" />
				</LinkButton>
			</div>
		);
	};
}

namespace CaseStudyHero {
	export interface Props {
		item: ShowcaseItem;
	}
}

/** The headline under the trail that leads back to the item's peers. */
export default function CaseStudyHero(handle: Handle<CaseStudyHero.Props>) {
	return () => {
		let { item } = handle.props;

		return (
			<Hero>
				<div mix={[vstack({ gap: 5, align: "start" }), maxIs("48rem")]}>
					<nav aria-label="Breadcrumb" mix={[text("sm"), fg("neutral")]}>
						<a href={routes.showcase.index.href()}>Showcase</a>
						{" / "}
						<a href={showcaseHref(filterOf(item))}>
							{item.kind === "production" ? "In production" : `${kindLabel(item)}s`}
						</a>
						{" / "}
						<span aria-current="page">{item.title}</span>
					</nav>
					<ShowcaseKindChips item={item} />
					<ProseHeading level={1}>{item.headline}</ProseHeading>
					<ProseParagraph>{item.summary}</ProseParagraph>
					<CaseStudyActions item={item} />
				</div>
			</Hero>
		);
	};
}
