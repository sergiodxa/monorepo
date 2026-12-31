/**
 * A titled section of the about page, which every part of the page after its figures is set in,
 * so they share one heading, one note and one rhythm.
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

/** What a titled section of the page is given. */
export namespace Section {
	/** Props of a titled section of the page. */
	export interface Props {
		id: string;
		title: string;
		/** A line under the title, such as how the author answers messages. */
		note?: string;
		children?: RemixNode;
	}
}

/**
 * A section of the page: a heading the page's outline lists, an optional note, and its
 * content. Each anchors on its `id`, so a link can point a reader at one part.
 */
export function Section(handle: Handle<Section.Props>) {
	return () => {
		let { id, title, note, children } = handle.props;
		return (
			<section aria-labelledby={id} id={`${id}-section`} mix={[grid(), gap(5), minIs(0)]}>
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
