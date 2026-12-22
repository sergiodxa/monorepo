/**
 * Where kudos load into on a cached chapter page: a frame of the button as this reader sees it,
 * asked for as they near the chapter's end, so the page around it stays the same for everyone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Frame } from "remix/component";

import { KudosForm } from "~/resources/components/stories/kudos-form";

/** The section's id, which a plain form post returns the reader to. */
export const KUDOS_ID = "kudos";

/** The button, working and at its loaded size from the first paint, then with its count. */
export function KudosSection(handle: Handle<{ href: string }>) {
	return () => (
		<section id={KUDOS_ID} class="chapter-kudos" aria-label="Kudos">
			<Frame
				name="kudos"
				src={handle.props.href}
				loading="lazy"
				fallback={<KudosForm action={handle.props.href} count={null} given={false} />}
			/>
		</section>
	);
}
