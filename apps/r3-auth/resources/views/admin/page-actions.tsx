/**
 * What the heading of an admin page links to besides the page itself: registering a client from
 * the list of them, and the pages about the client or person on show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LinkButton } from "@sdxc/ui";

/** Opens the registration form, from the list's heading and from the list while it is empty. */
export function NewClientLink(handle: Handle<{ href: string; label: string }>) {
	return () => (
		<LinkButton href={handle.props.href} color="brand" size="sm">
			{handle.props.label}
		</LinkButton>
	);
}

/** One of the pages about a record. */
interface PageLink {
	href: string;
	label: string;
}

/** Links to the pages about one record, in the order given. */
export function RecordLinks(handle: Handle<{ links: PageLink[] }>) {
	return () => (
		<>
			{handle.props.links.map((link) => (
				<LinkButton key={link.href} href={link.href} color="neutral" variant="surface" size="sm">
					{link.label}
				</LinkButton>
			))}
		</>
	);
}
