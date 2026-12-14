/**
 * PNG jobs on Chromium's Web Workers, compared with the same jobs inline: the page is not
 * cross-origin isolated, so rows and chunks cross as transferred buffers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describeThreadedPNG } from "./threaded-expectations.cases.js";
import { observe } from "./threaded.cases.js";

describeThreadedPNG("png on threads in a browser", observe);
