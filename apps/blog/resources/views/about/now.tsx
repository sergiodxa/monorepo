/**
 * The about page's list of what the author is busy with, apart from the page so a story can show
 * it with links and without them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { pretty, text, weight } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";

import type { AboutPage } from "~/app/services/about-page";

import { Section } from "~/resources/views/about/section";

/** What the author is busy with these days, a card each. */
export function Now(handle: Handle<{ title: string; now: ReadonlyArray<AboutPage.Focus> }>) {
	return () => {
		let { now, title } = handle.props;
		return (
			<Section id="now" title={title}>
				<ul
					mix={[
						m(0),
						p(0),
						grid(),
						gap(3),
						at("md", gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") })),
						raw({ listStyle: "none" }),
					]}
				>
					{now.map((focus) => (
						<li
							key={focus.title}
							mix={[
								grid(),
								gap(1),
								p(5),
								rounded("lg"),
								border({ width: 1, color: "neutral" }),
								raw({ alignContent: "start" }),
							]}
						>
							{focus.href ? (
								<Link href={focus.href} mix={[weight("semibold"), text("lg")]}>
									{focus.title}
								</Link>
							) : (
								<span mix={[weight("semibold"), text("lg")]}>{focus.title}</span>
							)}
							<span mix={[fg("neutral.muted"), pretty()]}>{focus.detail}</span>
						</li>
					))}
				</ul>
			</Section>
		);
	};
}
