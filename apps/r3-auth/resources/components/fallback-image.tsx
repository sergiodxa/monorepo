/**
 * Client island: an avatar's or logo's picture that steps aside when it cannot load. These
 * images live on other people's servers, so each one is expected to disappear some day, and
 * the initials beneath it take over the moment it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Avatar } from "@sdxc/ui/avatar";
import { imageFallback } from "@sdxc/ui/mixins";
import { clientEntry } from "remix/component";

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client
 * entry's props are checked against.
 */
type FallbackImageProps = {
	/** Absolute URL of the picture. */
	src: string;
};

/**
 * Put it directly before the `Avatar.Fallback` or `Logo.Fallback` it covers. The picture is
 * decorative, since the name it belongs to is always written beside it.
 */
export const FallbackImage = clientEntry(
	import.meta.url,
	function FallbackImage(handle: Handle<FallbackImageProps>) {
		return () => <Avatar.Image src={handle.props.src} alt="" mix={[imageFallback()]} />;
	},
);

export default FallbackImage;
