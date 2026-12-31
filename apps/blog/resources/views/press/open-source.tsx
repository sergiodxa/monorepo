/**
 * The press kit's open-source work, for an introduction that wants to name it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { weight } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";

import type { PressKit } from "~/app/services/press-kit";

import { Section } from "~/resources/views/press/section";

/** The open-source work an introduction may mention. */
export function OpenSource(
	handle: Handle<{ title: string; openSource: ReadonlyArray<PressKit.Project> }>,
) {
	return () => {
		let { openSource, title } = handle.props;
		return (
			<Section id="open-source" title={title}>
				<ul mix={[m(0), p(0), grid(), gap(2), raw({ listStyle: "none" })]}>
					{openSource.map((project) => (
						<li
							key={project.name}
							mix={[
								grid(),
								gap(1),
								p(4),
								rounded("lg"),
								border({ width: 1, color: "neutral" }),
								at("md", gridTemplate({ columns: "12rem minmax(0, 1fr)" })),
								at("md", gap(4)),
							]}
						>
							<Link href={project.href} mix={[weight("semibold")]}>
								{project.name}
							</Link>
							<span mix={[fg("neutral.muted")]}>{project.description}</span>
						</li>
					))}
				</ul>
			</Section>
		);
	};
}
