/**
 * Where story images live: the key of each file in the story media bucket and the public
 * address that serves it. Each upload gets a new id, so a file's address never changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The bucket key of a stored image's file; the public address serves the part after `stories/`.
 *
 * @param file The image's file name, `<id>.<format>`.
 */
export function storyMediaKey(file: string): string {
	return `stories/${file}`;
}

/**
 * The public address of a stored image.
 *
 * @param image The image's bucket key.
 */
export function storyImageSrc(image: { key: string }): string {
	return `/media/${image.key}`;
}
