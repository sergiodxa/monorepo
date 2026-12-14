/**
 * Color management for `@sdxc/image/transform`: `toSRGB` converts an image through its ICC
 * profile, and `ColorProfile` exposes the parsed profile for callers converting pixels
 * themselves, such as a decoder turning CMYK samples into RGB.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { ToSRGBOptions } from "./to-srgb.js";

export { ColorProfile } from "./profile.js";
export { toSRGB } from "./to-srgb.js";
