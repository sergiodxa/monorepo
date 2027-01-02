/**
 * The operations dashboard, one story for each kind of screen: overview, loading, failed, services, service and incidents.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/pulse/index";

const PAGES = await demoAppPages(demo, "pulse", [
	"",
	"?state=loading",
	"?state=error",
	"services",
	"services/checkout-api",
	"incidents",
]);

export const frames = PAGES.frames;

export default {
	overview: () => PAGES.page(""),
	loading: () => PAGES.page("?state=loading"),
	failed: () => PAGES.page("?state=error"),
	services: () => PAGES.page("services"),
	service: () => PAGES.page("services/checkout-api"),
	incidents: () => PAGES.page("incidents"),
} satisfies Stories;
