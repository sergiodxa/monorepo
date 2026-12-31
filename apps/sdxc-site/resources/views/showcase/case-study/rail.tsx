/**
 * The column beside a case study: the item's facts and links, and every section of the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import type { Anchor } from "~/app/services/article";
import type { ShowcaseItem } from "~/app/services/case-studies";
import type { ShowcaseUsage } from "~/scripts/showcase-usage";

import { kindLabel } from "~/app/services/showcase-kinds";

namespace CaseStudyRail {
	export interface Props {
		item: ShowcaseItem;
		usage: ShowcaseUsage;
		anchors: Anchor[];
	}
}

/**
 * The facts beside the story: what kind of thing it is, how much of the collection it uses,
 * where to open it, and every section by the id a shared link can name. It sticks while the
 * reader scrolls on a wide screen and sits under the story on a narrow one.
 */
export default function CaseStudyRail(handle: Handle<CaseStudyRail.Props>) {
	return () => {
		let { anchors, item, usage } = handle.props;
		let facts: Array<{ label: string; value: RemixNode }> = [
			{ label: "Kind", value: kindLabel(item) },
			{ label: "Packages", value: `${usage.packages.length} from @sdxc` },
			{ label: "Components", value: `${usage.components.length} from @sdxc/ui` },
			...(item.liveHref === null
				? []
				: [
						{
							label: item.kind === "demo" ? "Demo" : "Live",
							value: <a href={item.liveHref}>Open it</a>,
						},
					]),
			{ label: "Source", value: <a href={item.sourceHref}>GitHub</a> },
		];
		return (
			<aside
				aria-label="About this case study"
				mix={[
					vstack({ gap: 8, align: "stretch" }),
					text("sm"),
					media(
						"(min-width: 64rem)",
						raw({ position: "sticky", insetBlockStart: "6rem", alignSelf: "start" }),
					),
				]}
			>
				<dl mix={[m(0), grid(), gridTemplate({ columns: "auto 1fr" }), gap(2, 4)]}>
					{facts.map((fact) => (
						<>
							<dt key={`${fact.label}-term`} mix={[fg("neutral")]}>
								{fact.label}
							</dt>
							<dd key={`${fact.label}-value`} mix={[m(0), weight("medium")]}>
								{fact.value}
							</dd>
						</>
					))}
				</dl>
				<nav aria-label="On this page" mix={[vstack({ gap: 2, align: "start" })]}>
					<p mix={[m(0), fg("neutral"), weight("medium")]}>On this page</p>
					<ul mix={[vstack({ gap: 1.5, align: "start" }), m(0), p(0), raw({ listStyle: "none" })]}>
						{anchors.map((anchor) => (
							<li key={anchor.id}>
								<a href={`#${anchor.id}`}>{anchor.text}</a>
							</li>
						))}
					</ul>
				</nav>
			</aside>
		);
	};
}
