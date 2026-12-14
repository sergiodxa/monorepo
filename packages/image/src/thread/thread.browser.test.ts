/**
 * Codec jobs on Chromium's Web Workers, which import the handler files the page serves. The
 * test page is not cross-origin isolated, so rows cross as transferred buffers, as they do on
 * every runtime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { observe } from "./observe.cases.js";
import { describeThreading } from "./thread.cases.js";

describeThreading("codec jobs in a browser", observe);
