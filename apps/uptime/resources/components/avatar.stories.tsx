/**
 * A person: by initials, by one name, by none, and larger.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import Avatar from "~/resources/components/avatar";

/** A picture that needs no file: a plain two-tone square. */
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path fill="#0a7f5a" d="M0 0h8v8H0z"/><path fill="#fff" d="M2 2h4v4H2z"/></svg>',
)}`;

export default {
	initials: () => <Avatar src={null} name="Ana Torres" />,
	oneName: () => <Avatar src={null} name="Ana" />,
	noName: () => <Avatar src={null} name="" />,
	large: () => <Avatar src={null} name="Ana Torres" size={64} />,
	picture: () => <Avatar src={PICTURE} name="Ana Torres" size={64} />,
} satisfies Stories;
