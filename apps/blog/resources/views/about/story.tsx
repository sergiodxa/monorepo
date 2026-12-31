/**
 * The about page's story: how the author got here, in paragraphs, and the milestones along the
 * way as a timeline of dated stops.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, borderEdge, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { absolute, flexWrap, gap, grid, hstack, insIs, insTop, relative } from "@sdxc/u/layout";
import { circle, is, m, maxIs, p, pis } from "@sdxc/u/size";
import { leading, pretty, tabularNums, text, weight } from "@sdxc/u/typography";
import { Heading } from "@sdxc/ui";

import type { AboutPage } from "~/app/services/about-page";

import { Section } from "~/resources/views/about/section";

/**
 * The milestones as a vertical line of dated stops, newest last, so the list reads in the
 * order the story above it tells.
 */
function Timeline(handle: Handle<{ milestones: ReadonlyArray<AboutPage.Milestone> }>) {
	return () => (
		<ol
			mix={[
				m(0),
				p(0),
				grid(),
				gap(5),
				pis(6),
				borderEdge("inline-start", { color: "brand.border", width: 2, style: "solid" }),
				raw({ listStyle: "none" }),
			]}
		>
			{handle.props.milestones.map((milestone) => (
				<li key={`${milestone.year}-${milestone.title}`} mix={[relative(), grid(), gap(1)]}>
					<span
						aria-hidden="true"
						mix={[
							absolute(),
							circle(),
							is(3),
							insIs(-7.5),
							insTop(1.5),
							bg("brand.solid"),
							border({ width: 2, color: "neutral.bg-tint" }),
						]}
					/>
					<div mix={[hstack({ gap: 2, align: "baseline" }), flexWrap("wrap")]}>
						<span mix={[weight("bold"), tabularNums(), fg("brand.emphasis")]}>
							{milestone.year}
						</span>
						<span mix={[weight("semibold")]}>{milestone.title}</span>
					</div>
					<span mix={[text("sm"), fg("neutral.muted")]}>{milestone.detail}</span>
				</li>
			))}
		</ol>
	);
}

/** How the author got here: the story in paragraphs, then its milestones as a timeline. */
export function Story(handle: Handle<{ page: AboutPage }>) {
	return () => {
		let { page } = handle.props;
		return (
			<Section id="story" title={page.labels.story}>
				<div mix={[grid(), gap(4), maxIs("65ch")]}>
					{page.story.map((paragraph) => (
						<p mix={[m(0), leading("relaxed"), pretty()]}>{paragraph}</p>
					))}
				</div>
				<div mix={[grid(), gap(4)]}>
					<Heading level={3} mix={[m(0), text("lg")]}>
						{page.labels.timeline}
					</Heading>
					<Timeline milestones={page.timeline} />
				</div>
			</Section>
		);
	};
}
