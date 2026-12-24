/**
 * A section that starts closed under its title, for long tables and details most readers skip. The
 * browser opens it for a press, a link to a heading inside it, or a text search.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { Disclosure } from "@sdxc/ui/disclosure";

import { Prose } from "../prose.js";
import { printOpen } from "../styles.js";

/** Types of {@link Collapsible}. */
export namespace Collapsible {
	/** The attributes of `<collapsible title="Drop table">`. */
	export interface Props {
		title: string;
		children?: RemixNode;
	}
}

/** Draws the closed section. */
export function Collapsible(handle: Handle<Collapsible.Props>) {
	return () => (
		<Disclosure mix={[printOpen()]}>
			<Disclosure.Trigger>
				{handle.props.title}
				<Chevron />
			</Disclosure.Trigger>
			<Disclosure.Panel>
				<Prose>{handle.props.children}</Prose>
			</Disclosure.Panel>
		</Disclosure>
	);
}

/** The arrow of a section's title, which the section turns over while it is open. */
export function Chevron() {
	return () => (
		<svg
			data-slot="icon"
			aria-hidden="true"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			style={{ marginInlineStart: "auto" }}
		>
			<path d="m6 9 6 6 6-6" />
		</svg>
	);
}
