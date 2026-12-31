/**
 * The four kinds of callout, one with its own title, as they sit in the text of a guide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { Callout } from "./callout.js";

export default {
	kinds: () => (
		<div mix={[vstack({ gap: 4, align: "stretch" }), maxIs("42rem")]}>
			<Callout kind="note">
				<Callout.Title>Note</Callout.Title>
				<p>Checks run from the region closest to the monitor, so times differ between regions.</p>
			</Callout>
			<Callout kind="tip" aria-label="Tip: Faster local runs">
				<Callout.Title>Faster local runs</Callout.Title>
				<p>
					Pass <code>--watch</code> and only the tests touching a changed file run again.
				</p>
			</Callout>
			<Callout kind="warning">
				<Callout.Title>Warning</Callout.Title>
				<p>
					Rotating the signing key logs every user out. Deploy the new key before you remove the old
					one.
				</p>
			</Callout>
			<Callout kind="danger">
				<Callout.Title>Danger</Callout.Title>
				<p>
					<code>db reset</code> drops every table of the database it points at, production included.
				</p>
			</Callout>
		</div>
	),
} satisfies Stories;
