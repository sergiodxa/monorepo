/**
 * The avatar with a picture, with initials in its place, and in a group that ran out of room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Avatar } from "./avatar.js";

/** A portrait that loads from the page itself. */
const PORTRAIT = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path fill="#6366f1" d="M0 0h8v8H0z"/><circle cx="4" cy="3" r="1.5" fill="#fff"/><path d="M1 8a3 3 0 0 1 6 0z" fill="#fff"/></svg>',
)}`;

export default {
	picture: () => (
		<Avatar size="lg">
			<Avatar.Image src={PORTRAIT} alt="Ana Souza" />
			<Avatar.Badge />
		</Avatar>
	),
	initials: () => (
		<Avatar size="lg">
			<Avatar.Fallback>AS</Avatar.Fallback>
		</Avatar>
	),
	group: () => (
		<Avatar.Group aria-label="Three reviewers, four more not shown">
			<Avatar>
				<Avatar.Image src={PORTRAIT} alt="Ana Souza" />
			</Avatar>
			<Avatar>
				<Avatar.Fallback>BL</Avatar.Fallback>
			</Avatar>
			<Avatar>
				<Avatar.Fallback>CW</Avatar.Fallback>
			</Avatar>
			<Avatar.Group.Count>+4</Avatar.Group.Count>
		</Avatar.Group>
	),
} satisfies Stories;
