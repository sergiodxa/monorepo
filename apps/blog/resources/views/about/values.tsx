/**
 * The about page's values: what the author holds to, as numbered cards.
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
import { leading, pretty, tabularNums, text, weight } from "@sdxc/u/typography";

import type { AboutPage } from "~/app/services/about-page";

import { Section } from "~/resources/views/about/section";

/** What the author holds to, numbered. */
export function Values(handle: Handle<{ title: string; values: ReadonlyArray<AboutPage.Value> }>) {
	return () => {
		let { values, title } = handle.props;
		return (
			<Section id="values" title={title}>
				<ol
					mix={[
						m(0),
						p(0),
						grid(),
						gap(3),
						gridTemplate({ columns: repeat("auto-fit", "minmax(min(100%, 14rem), 1fr)") }),
						raw({ listStyle: "none" }),
					]}
				>
					{values.map((value, index) => (
						<li
							key={value.title}
							mix={[
								grid(),
								gap(2),
								p(5),
								rounded("lg"),
								border({ width: 1, color: "brand" }),
								bg("brand.tint"),
								raw({ alignContent: "start" }),
							]}
						>
							<span
								aria-hidden="true"
								mix={[text("sm"), weight("bold"), tabularNums(), fg("brand.emphasis")]}
							>
								{String(index + 1).padStart(2, "0")}
							</span>
							<span mix={[weight("semibold"), text("lg"), fg("brand.emphasis")]}>
								{value.title}
							</span>
							<span mix={[text("sm"), leading("relaxed"), pretty()]}>{value.detail}</span>
						</li>
					))}
				</ol>
			</Section>
		);
	};
}
