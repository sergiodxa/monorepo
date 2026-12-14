/**
 * WebP jobs on Chromium's Web Workers, compared with the same jobs inline: the page is not
 * cross-origin isolated, so rows and chunks cross as transferred buffers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describeThreadedWebP } from "./threaded-expectations.cases.js";
import { observe } from "./threaded.cases.js";

describeThreadedWebP("webp on threads in a browser", observe);
