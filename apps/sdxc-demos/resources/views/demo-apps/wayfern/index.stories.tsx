/**
 * The travel site, one story for each kind of screen: home, stays, stay, flights, trips and cars.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/wayfern/index";

const PAGES = await demoAppPages(demo, "wayfern", [
	"",
	"s",
	"stay/the-canopy",
	"flights?trip=one&from=KSH&to=VLS&depart=2027-01-30&stops=0",
	"trips",
	"cars?pickup=MRW&pickupday=2027-01-30&dropoffday=2027-02-03",
]);

export const frames = PAGES.frames;

export default {
	home: () => PAGES.page(""),
	stays: () => PAGES.page("s"),
	stay: () => PAGES.page("stay/the-canopy"),
	flights: () => PAGES.page("flights?trip=one&from=KSH&to=VLS&depart=2027-01-30&stops=0"),
	trips: () => PAGES.page("trips"),
	cars: () => PAGES.page("cars?pickup=MRW&pickupday=2027-01-30&dropoffday=2027-02-03"),
} satisfies Stories;
