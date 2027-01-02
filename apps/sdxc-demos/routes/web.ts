/**
 * Route table for the demo host. Every demo kind answers under `/:slug`, so a case study
 * on sdxc.dev can link to `https://demo.sdxc.dev/:slug` and the demo's own screens stay
 * on this origin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { get, post, route } from "remix/routes";

/** Registers the demo host's routes. */
export default route({
	/** Sends the bare host to the showcase of demos on the documentation site. */
	home: get("/"),

	/**
	 * The demo itself, whatever its kind: a landing, a docs site with its pages, search,
	 * feedback and Markdown twins, or an app with its screens.
	 */
	demo: get("/:slug(/*page)"),
	/** Where a demo's forms post: an app's actions, or a docs page's feedback vote. */
	demoAction: post("/:slug(/*page)"),
	/**
	 * One secondary part of a demo screen as an HTML fragment, which the screen streams in
	 * after its shell. It sits under the demo's own path, so the cookies scoped to a demo
	 * reach its frames too.
	 */
	demoFrame: get("/:slug/frames/*part"),
	/** A live part of a demo app's screen as a streamed `text/plain` body, such as a CI log. */
	demoStream: get("/:slug/streams/*part"),
	/** A file a demo app offers to download or subscribe to, such as a calendar's `.ics`. */
	demoFile: get("/:slug/files/*part"),
	/** The demos' video clips, answered with byte ranges. */
	media: get("/media/*file"),
	/** Whether the Worker answers, for an uptime monitor to poll. */
	health: get("/health"),
	/** Keeps every demo out of search engines. */
	robots: get("/robots.txt"),
});
