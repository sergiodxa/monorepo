/**
 * How this package's stories look: each component sits in the card of `Email.Layout`, so it is
 * drawn with the colors, fonts and dark rules it has in an inbox.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { Email } from "../src/index.js";

/** A story that renders its own `Email.Layout` is a whole document, and skips this one. */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => <Email.Layout>{handle.props.children}</Email.Layout>;
}
