/**
 * A picture over the initial that stands in for it: a photo that fills its frame, a logo shown whole,
 * and one that fails to load and leaves the initial.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Avatar, Logo } from "@sdxc/ui";

import { STORY_PICTURE } from "~/app/test/stories";
import FallbackImage from "~/resources/components/fallback-image";

/** A logo twice as wide as it is tall, so its frame shows around it. */
const WIDE_LOGO = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 1"><path fill="#c2553a" d="M0 0h2v1H0z"/></svg>',
)}`;

/** An address that holds no picture. */
const BROKEN = "data:image/png;base64,AAAA";

export default {
	photo: () => (
		<Avatar size="lg">
			<FallbackImage src={STORY_PICTURE} />
			<Avatar.Fallback aria-hidden="true">A</Avatar.Fallback>
		</Avatar>
	),
	logo: () => (
		<Logo size="lg">
			<FallbackImage whole src={WIDE_LOGO} />
			<Logo.Fallback aria-hidden="true">R</Logo.Fallback>
		</Logo>
	),
	broken: () => (
		<Logo size="lg">
			<FallbackImage whole src={BROKEN} />
			<Logo.Fallback aria-hidden="true">R</Logo.Fallback>
		</Logo>
	),
} satisfies Stories;
