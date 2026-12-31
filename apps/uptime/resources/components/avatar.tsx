/**
 * Client island per the approved-islands list: a circular user avatar, composing
 * `@sdxc/ui`'s compound `Avatar` for its fallback/image layering.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { is, bs } from "@sdxc/u/size";
import { fontSize } from "@sdxc/u/typography";
import { Avatar as UIAvatar } from "@sdxc/ui";
import { clientEntry, on, ref } from "remix/component";

import { hasFailedToLoad } from "~/app/services/image-failure";

/** Props are declared as a `type` alias to satisfy `SerializableProps`. */
type AvatarProps = { src: string | null; name: string; size?: number };

function getInitials(name: string): string {
	let words = name.split(" ").filter(Boolean);
	if (words.length === 0) return "?";
	return words
		.slice(0, 2)
		.map((word) => word[0])
		.join("")
		.toUpperCase();
}

/** Takes a failed picture away, which leaves the initials behind it in view. */
function hide(image: HTMLImageElement) {
	image.style.display = "none";
}

/** Renders `src` if given, falling back to {@link getInitials} when there's no image or it fails to load. */
export const Avatar = clientEntry(import.meta.url, function Avatar(handle: Handle<AvatarProps>) {
	return () => {
		let { src, name, size = 24 } = handle.props;
		let initials = getInitials(name);

		return (
			<UIAvatar mix={[is(`${size}px`), bs(`${size}px`), fontSize(`${Math.round(size * 0.42)}px`)]}>
				<UIAvatar.Fallback>{initials}</UIAvatar.Fallback>
				{src && (
					<UIAvatar.Image
						src={src}
						alt={name}
						width={size}
						height={size}
						mix={[
							on<HTMLImageElement>("error", (event) => hide(event.currentTarget)),
							ref((node) => {
								if (hasFailedToLoad(node)) hide(node);
							}),
						]}
					/>
				)}
			</UIAvatar>
		);
	};
});

export default Avatar;
