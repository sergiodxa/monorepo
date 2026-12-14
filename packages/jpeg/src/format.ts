/**
 * JPEG's format name and media type, which the encoder's errors and blobs and the codec object
 * all report.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EncodedImage } from "@sdxc/image";

/** What every encode's errors and blob report. */
export const FORMAT: EncodedImage.Format = { format: "jpeg", mimeType: "image/jpeg" };
