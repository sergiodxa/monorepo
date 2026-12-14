/**
 * Image operations on Chromium's Web Workers, compared with the same operations inline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describeOperations } from "./operation-expectations.cases.js";
import { observe } from "./operation.cases.js";

describeOperations("image operations on threads in a browser", observe);
