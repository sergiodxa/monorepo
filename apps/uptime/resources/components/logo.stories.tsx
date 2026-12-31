/**
 * A team: by initials, by its picture, and by a picture that does not load.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import Logo from "~/resources/components/logo";

/** A picture that needs no file: a plain two-tone square. */
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path fill="#0a7f5a" d="M0 0h8v8H0z"/><path fill="#fff" d="M2 2h4v4H2z"/></svg>',
)}`;

export default {
	initials: () => <Logo src={null} name="Acme" />,
	large: () => <Logo src={null} name="Acme" size={64} />,
	picture: () => <Logo src={PICTURE} name="Acme" size={64} />,
	brokenPicture: () => <Logo src="/missing.png" name="Acme" size={64} />,
} satisfies Stories;
