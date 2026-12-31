/**
 * A titled section of the press kit, which every part of the page between its cover and its form
 * is set in, so they share one heading, one note and one rhythm.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { gap, grid } from "@sdxc/u/layout";
import { m, minIs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Heading } from "@sdxc/ui";

/** What a titled section of the kit is given. */
export namespace Section {
	/** Props of a titled section of the kit. */
	export interface Props {
		id: string;
		title: string;
		/** A line under the title saying how to use the section. */
		note?: string;
		children?: RemixNode;
	}
}

/**
 * A section of the kit: a heading the page's outline lists, an optional note on how to use
 * it, and its content. Each anchors on its `id`, so a link can point an organizer at one part.
 */
export function Section(handle: Handle<Section.Props>) {
	return () => {
		let { id, title, note, children } = handle.props;
		return (
			<section aria-labelledby={id} id={`${id}-section`} mix={[grid(), gap(4), minIs(0)]}>
				<div mix={[grid(), gap(1)]}>
					<Heading level={2} id={id} mix={[m(0), text("2xl")]}>
						{title}
					</Heading>
					{note ? <p mix={[m(0), fg("neutral.muted")]}>{note}</p> : null}
				</div>
				{children}
			</section>
		);
	};
}
