/**
 * Story covers and chapter images: the file in the story media bucket and its row with the
 * size and alt text a page needs to lay it out before it loads. An upload is checked from its
 * header alone, so a file that is not a JPEG, PNG or WebP of a sane size is never stored.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";
import type { Result } from "@sdxc/result";

import { createModel } from "@sdxc/data-model";
import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { webp } from "@sdxc/webp";
import { env } from "cloudflare:workers";
import { inList } from "remix/data-table";

import type { SelectStoryImage } from "~/database/schema";

import { storyMediaKey } from "~/app/services/stories/media";
import { storyImages } from "~/database/schema";

/** The largest file the CMS accepts, in bytes. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** The most pixels an image may have, which keeps a forged header from passing. */
const MAX_IMAGE_PIXELS = 40_000_000;

/** The formats a story image may be, each with the type it is served as. */
const MEDIA_TYPES: Record<string, string> = {
	jpeg: "image/jpeg",
	png: "image/png",
	webp: "image/webp",
};

/** The codecs whose headers the upload is read with. */
const IMAGES = new Images([jpeg, png, webp]);

/** What an upload carries besides the file. */
export interface StoryImageUpload {
	storyId: string;
	file: File;
	alt: string;
	credit?: string | null;
}

export const StoryImages = createModel(storyImages, {
	generateId: generateUUID,

	methods: {
		/** The images with these ids, keyed by id; an id with no image is absent. */
		async byId(ids: ReadonlyArray<string>): Promise<Map<string, SelectStoryImage>> {
			if (ids.length === 0) return new Map();
			let images = await this.query()
				.where(inList("id", [...ids]))
				.all();
			return new Map(images.map((image) => [image.id, image]));
		},

		/**
		 * Saves an image form: a chosen file uploads as a new image, and with no file the current
		 * image keeps its file and takes the new description and credit. With neither a file nor
		 * a current image it is refused, since there is nothing to describe.
		 */
		async save(
			upload: Omit<StoryImageUpload, "file"> & { file: unknown; current: string | null },
		): Promise<Result<SelectStoryImage, Error>> {
			let { file, current, ...text } = upload;
			if (file instanceof File && file.size > 0) return this.upload({ ...text, file });
			if (current === null) return failure(new Error("Choose an image to upload."));
			let described = await this.update(current, {
				alt: text.alt.trim(),
				credit: text.credit?.trim() || null,
			});
			return isFailure(described) ? failure(described.error) : success(described.data);
		},

		/**
		 * Checks the file from its header, stores it and records it. A file over the size limit,
		 * in another format or with an unreadable header is refused with the reason, and nothing
		 * is stored.
		 */
		async upload(upload: StoryImageUpload): Promise<Result<SelectStoryImage, Error>> {
			if (upload.file.size === 0) return failure(new Error("Choose an image to upload."));
			if (upload.file.size > MAX_IMAGE_BYTES) {
				return failure(new Error("The image is over 10 MB."));
			}
			let bytes = new Uint8Array(await upload.file.arrayBuffer());
			let info = IMAGES.probe(bytes);
			if (isFailure(info)) return failure(new Error("The file is not a JPEG, PNG or WebP image."));
			let { format, width, height } = info.data;
			if (width * height > MAX_IMAGE_PIXELS) {
				return failure(new Error(`${width}×${height} is too large.`));
			}

			let id = generateUUID();
			let key = storyMediaKey(`${id}.${format}`);
			await env.STORY_MEDIA.put(key, bytes, {
				httpMetadata: { contentType: MEDIA_TYPES[format] ?? "application/octet-stream" },
			});
			let created = await this.create({
				id,
				story_id: upload.storyId,
				key,
				width,
				height,
				alt: upload.alt.trim(),
				credit: upload.credit?.trim() || null,
				created_at: new Date().toISOString(),
			});
			if (isFailure(created)) {
				await env.STORY_MEDIA.delete(key);
				return failure(created.error);
			}
			return success(created.data);
		},
	},
});

/** A stored image, as reads return it. */
export type StoryImage = ModelRow<typeof StoryImages>;

export default StoryImages;
