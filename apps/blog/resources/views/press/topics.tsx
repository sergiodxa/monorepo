/**
 * The press kit's topics: what an event can ask the author to talk about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import type { PressKit } from "~/app/services/press-kit";

import { Section } from "~/resources/views/press/section";

/** What the author can talk about. */
export function Topics(handle: Handle<{ title: string; topics: ReadonlyArray<PressKit.Topic> }>) {
	return () => {
		let { topics, title } = handle.props;
		return (
			<Section id="topics" title={title}>
				<ul
					mix={[
						m(0),
						p(0),
						grid(),
						gap(3),
						gridTemplate({ columns: repeat("auto-fill", "minmax(min(100%, 16rem), 1fr)") }),
						raw({ listStyle: "none" }),
					]}
				>
					{topics.map((topic) => (
						<li
							key={topic.name}
							mix={[
								grid(),
								gap(1),
								p(4),
								rounded("lg"),
								border({ width: 1, color: "brand" }),
								bg("brand.tint"),
							]}
						>
							<span mix={[weight("semibold"), fg("brand.emphasis")]}>{topic.name}</span>
							<span mix={[text("sm")]}>{topic.detail}</span>
						</li>
					))}
				</ul>
			</Section>
		);
	};
}
