/**
 * Markdown inside a tag. The theme sets the type of a page's own blocks and leaves what is inside a
 * tag alone, so each tag sets its lists, tables and headings itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { Typeset } from "@sdxc/ui/typeset";

/** Sets the blocks of a tag at the size of the text around it. */
export function Prose(handle: Handle<{ children?: RemixNode }>) {
	return () => <Typeset size="1em">{handle.props.children}</Typeset>;
}
