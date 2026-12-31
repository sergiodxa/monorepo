/**
 * The press kit's past talks and interviews, newest first, with the language of each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { borderEdge, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flexWrap, gap, grid, hstack } from "@sdxc/u/layout";
import { m, p, pb } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Badge, Link } from "@sdxc/ui";

import type { PressKit } from "~/app/services/press-kit";

import { Section } from "~/resources/views/press/section";

/** Past talks and interviews, with the language of each. */
export function Appearances(
	handle: Handle<{ title: string; appearances: ReadonlyArray<PressKit.Appearance> }>,
) {
	return () => {
		let { appearances, title } = handle.props;
		return (
			<Section id="appearances" title={title}>
				<ol mix={[m(0), p(0), grid(), raw({ listStyle: "none" })]}>
					{appearances.map((item) => (
						<li
							key={item.href}
							mix={[
								grid(),
								gap(1),
								pb(3),
								borderEdge("block-end", { color: "neutral.border", width: 1, style: "solid" }),
							]}
						>
							<div mix={[hstack({ gap: 2, align: "center" }), flexWrap("wrap")]}>
								<Link href={item.href} mix={[weight("medium")]}>
									{item.title}
								</Link>
								<Badge variant="outline">{item.language}</Badge>
							</div>
							<span mix={[text("sm"), fg("neutral.muted")]}>
								{item.date ? `${item.event} · ${item.date}` : item.event}
							</span>
						</li>
					))}
				</ol>
			</Section>
		);
	};
}
