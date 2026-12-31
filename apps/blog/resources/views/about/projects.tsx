/**
 * The about page's projects: what the author maintains, since when, and what each is for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { borderEdge, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, hstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, p, pb } from "@sdxc/u/size";
import { weight } from "@sdxc/u/typography";
import { Badge, Link } from "@sdxc/ui";

import type { AboutPage } from "~/app/services/about-page";

import { Section } from "~/resources/views/about/section";

/** The projects the author maintains, since when, and what each is for. */
export function Projects(
	handle: Handle<{ title: string; projects: ReadonlyArray<AboutPage.Project> }>,
) {
	return () => {
		let { projects, title } = handle.props;
		return (
			<Section id="projects" title={title}>
				<ul mix={[m(0), p(0), grid(), raw({ listStyle: "none" })]}>
					{projects.map((project) => (
						<li
							key={project.name}
							mix={[
								grid(),
								gap(1),
								pb(3),
								m(0),
								borderEdge("block-end", { color: "neutral.border", width: 1, style: "solid" }),
								at("md", gridTemplate({ columns: "13rem minmax(0, 1fr)" })),
								at("md", gap(4)),
							]}
						>
							<div mix={[hstack({ gap: 2, align: "center" })]}>
								<Link href={project.href} mix={[weight("semibold")]}>
									{project.name}
								</Link>
								<Badge variant="outline">{project.since}</Badge>
							</div>
							<span mix={[fg("neutral.muted")]}>{project.description}</span>
						</li>
					))}
				</ul>
			</Section>
		);
	};
}
