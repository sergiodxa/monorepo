/**
 * A whole page drawn inside a window and inside a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import ViewportDemo from "~/resources/components/viewport-demo";

/** A page small enough to travel in its own address. */
const PAGE = `data:text/html,${encodeURIComponent(
	'<body style="margin:0;font:16px sans-serif;background:#eef"><div data-frame-root style="padding:3rem;block-size:32rem"><h1>A page of its own</h1><p>Drawn at the size of the screen it is shown on.</p></div>',
)}`;

export default {
	desktop: () => <ViewportDemo name="story-desktop" src={PAGE} />,
	phone: () => (
		<div data-story-press='input[value="phone"]'>
			<ViewportDemo name="story-phone" src={PAGE} />
		</div>
	),
} satisfies Stories;
