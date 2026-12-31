/**
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { utility } from "../internal/descriptor.js";

/**
 * Truncates text via the `-webkit-line-clamp` trick. The count travels as a `var()` fallback, so
 * the clamp holds when a stylesheet is rebuilt from `cssText`, as hydration does: WebKit writes a
 * literal count as `line-clamp: 2 -webkit-legacy`, a form it cannot parse back.
 *
 * @example u.lineClamp(3)
 * @example css({ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: "var(--u-line-clamp, 3)", overflow: "hidden" })
 */
export function lineClamp<Node extends Element = Element>(lines: number) {
	return utility<Node>(() => ({
		display: "-webkit-box",
		WebkitBoxOrient: "vertical",
		WebkitLineClamp: `var(--u-line-clamp, ${lines})`,
		overflow: "hidden",
	}));
}
