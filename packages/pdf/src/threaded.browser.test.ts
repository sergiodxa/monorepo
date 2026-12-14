/**
 * Documents with their image work on Chromium's Web Workers, compared with the same documents
 * written inline: the page is not cross-origin isolated, so samples cross as transferred buffers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describeThreadedPDF } from "./threaded-expectations.cases.js";
import { observe } from "./threaded.cases.js";

describeThreadedPDF("pdf on threads in a browser", observe);
