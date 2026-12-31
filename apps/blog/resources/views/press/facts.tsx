/**
 * The press kit's quick facts: the name and how to say it, where the author is, and the languages
 * a talk can be given in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { overflowWrap, text, tracking, weight } from "@sdxc/u/typography";

import type { PressKit } from "~/app/services/press-kit";

import { Section } from "~/resources/views/press/section";

/** Quick facts as a grid of small labeled tiles, the label above in small caps. */
function FactList(handle: Handle<{ facts: ReadonlyArray<PressKit.Fact> }>) {
	return () => (
		<dl
			mix={[
				m(0),
				grid(),
				gap(3),
				gridTemplate({ columns: repeat("auto-fill", "minmax(min(100%, 13rem), 1fr)") }),
			]}
		>
			{handle.props.facts.map((fact) => (
				<div
					key={fact.label}
					mix={[
						vstack({ gap: 1 }),
						p(4),
						rounded("lg"),
						border({ width: 1, color: "neutral" }),
						bg("neutral.bg-tint-hover"),
					]}
				>
					<dt
						mix={[
							text("xs"),
							weight("semibold"),
							tracking("wide"),
							fg("neutral.muted"),
							raw({ textTransform: "uppercase" }),
						]}
					>
						{fact.label}
					</dt>
					<dd mix={[m(0), weight("medium"), overflowWrap("break-word")]}>{fact.value}</dd>
				</div>
			))}
		</dl>
	);
}

/** What an event asks before anything else, a tile each. */
export function Facts(handle: Handle<{ title: string; facts: ReadonlyArray<PressKit.Fact> }>) {
	return () => {
		let { facts, title } = handle.props;
		return (
			<Section id="facts" title={title}>
				<FactList facts={facts} />
			</Section>
		);
	};
}
