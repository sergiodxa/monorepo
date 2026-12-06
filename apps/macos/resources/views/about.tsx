/**
 * The about page. It exists so a link navigates, and so the rendered text says
 * where the HTML came from: a Remix router running inside this process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { text } from "@sdxc/u/typography";
import { css } from "remix/component";

/** Renders the second page. */
export default function AboutView(_handle: Handle) {
	return () => (
		<div mix={[vstack({ gap: 3 })]}>
			<h1 mix={[text("3xl"), heading]}>About</h1>
			<p mix={[copy]}>
				This window is AppKit. The page was rendered by a Remix router running in another WebKit
				view, and the request never left the process.
			</p>
		</div>
	);
}

/** The page heading, without the browser's default margin. */
const heading = css({ margin: "0" });

/** The paragraph under it. */
const copy = css({ margin: "0" });
