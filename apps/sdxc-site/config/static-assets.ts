/**
 * Which sdxc.dev requests stay on the Worker once bundle pages are files of the deploy.
 * A matching HTML file is served without invoking the Worker, so every live path is named
 * here and unknown paths fall through to `404.html`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Path patterns Cloudflare runs the Worker for before it looks at a stored file.
 * Query strings do not change the match, so `/showcase` stays on the Worker for `?kind=`.
 */
export const RUN_WORKER_FIRST = [
	"/stats",
	"/stats.json",
	"/stats.md",
	"/search",
	"/docs/contact",
	"/docs/feedback",
	"/mcp",
	"/health",
	"/frames",
	"/frames/*",
	"/examples",
	"/examples/*",
	"/webhooks/*",
	"/reports/*",
	"/showcase",
	"/showcase/*/demo",
	"/showcase/*/demo/*",
	"/showcase/media/*",
	"/demo",
	"/demo/*",
	"/api",
	"/api/*",
	"/docs/packages",
	"/docs/packages/*",
	"/pkg/icons/gallery",
	"/pkg/icons/gallery.md",
	"/*.png",
	"/*/*.png",
	"/*/*/*.png",
	"/*/*/*/*.png",
	"/*/*/*/*/*.png",
] as const;

/**
 * Whether a prerender crawl should store this path as a file of the deploy.
 *
 * @param pathname The path without a query string.
 */
export function isStaticPath(pathname: string): boolean {
	if (pathname === "/showcase") return false;
	if (pathname === "/docs/contact") return false;
	if (pathname === "/search" || pathname.startsWith("/search?")) return false;
	if (pathname === "/stats" || pathname.startsWith("/stats.")) return false;
	if (pathname === "/mcp" || pathname === "/health") return false;
	if (pathname.startsWith("/frames/")) return false;
	if (pathname.startsWith("/examples")) return false;
	if (pathname.startsWith("/webhooks/")) return false;
	if (pathname.startsWith("/reports/")) return false;
	if (pathname.startsWith("/demo")) return false;
	if (/^\/showcase\/[^/]+\/demo(?:\/|$)/.test(pathname)) return false;
	if (pathname.startsWith("/showcase/media/")) return false;
	if (pathname.startsWith("/api")) return false;
	if (pathname.startsWith("/docs/packages")) return false;
	if (pathname === "/pkg/icons/gallery" || pathname === "/pkg/icons/gallery.md") return false;
	if (pathname.endsWith(".png")) return false;
	return true;
}

/**
 * The file a stored path is written as, under the client asset directory.
 *
 * @param pathname The path without a query string.
 */
export function staticFilePath(pathname: string): string {
	if (pathname === "/") return "index.html";
	if (pathname.endsWith("/")) return `${pathname.slice(1)}index.html`;
	let leaf = pathname.slice(1);
	if (/\.[a-z0-9]+$/i.test(leaf)) return leaf;
	return `${leaf}.html`;
}
