/**
 * The pool in Chromium, through the Web Worker variant the `browser` condition selects: module
 * workers started from a `blob:` URL import the handler files the page serves. The test page is
 * not cross-origin isolated, so it shares no memory with its threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { observe } from "./pool.cases.js";
import { describeThreaded } from "./threaded.cases.js";

describeThreaded("Pool in a browser", observe, {
	variant: "web",
	sharedMemory: globalThis.crossOriginIsolated,
});
