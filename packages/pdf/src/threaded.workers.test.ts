/**
 * Documents on workerd, which has no threads: `thread: true` runs every image inline, in slices,
 * and writes the same bytes as `thread: false`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describeThreadedPDF } from "./threaded-expectations.cases.js";
import { observe } from "./threaded.cases.js";

describeThreadedPDF("pdf on workerd, inline whatever thread says", observe, false);
