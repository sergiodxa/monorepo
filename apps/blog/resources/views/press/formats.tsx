/**
 * The press kit's formats: the kinds of talk an event can invite the author to, and what travel
 * and recording need.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { content, gap, grid, gridTemplate, repeat } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import type { PressKit } from "~/app/services/press-kit";

import { Section } from "~/resources/views/press/section";

/** The kinds of talk an event can invite the author to, and what travel needs. */
export function Formats(
	handle: Handle<{ title: string; formats: ReadonlyArray<PressKit.Format> }>,
) {
	return () => {
		let { formats, title } = handle.props;
		return (
			<Section id="formats" title={title}>
				<dl
					mix={[
						m(0),
						grid(),
						gap(3),
						gridTemplate({ columns: repeat("auto-fill", "minmax(min(100%, 14rem), 1fr)") }),
					]}
				>
					{formats.map((format) => (
						<div
							key={format.name}
							mix={[
								grid(),
								content("start"),
								gap(1),
								p(4),
								rounded("lg"),
								border({ width: 1, color: "neutral" }),
							]}
						>
							<dt mix={[weight("semibold")]}>{format.name}</dt>
							<dd mix={[m(0), text("sm"), fg("neutral.muted")]}>{format.detail}</dd>
						</div>
					))}
				</dl>
			</Section>
		);
	};
}
