/* @jsxImportSource @remix-run/component */
/**
 * The two components the MDX comparison renders, written as Remix components for the
 * registered-tag side. They draw the same markup the React versions do, so both sides
 * of the comparison produce identical HTML.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Handle, RemixNode } from "@remix-run/component";

/** A block that sets a warning or a note apart from the prose around it. */
export function Callout(handle: Handle<{ type: string; children?: RemixNode }>) {
	return () => <aside class={`callout ${handle.props.type}`}>{handle.props.children}</aside>;
}

/** A short inline label beside a word. */
export function Badge(handle: Handle<{ tone: string; children?: RemixNode }>) {
	return () => <span class={`badge ${handle.props.tone}`}>{handle.props.children}</span>;
}
