/**
 * The support inbox, one story for each kind of screen: inbox, conversation, contacts, contact, reports and settings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/relay/index";

const PAGES = await demoAppPages(demo, "relay", [
	"",
	"inbox/2048",
	"contacts",
	"contacts/maya-chen",
	"reports",
	"settings/assignment",
]);

export const frames = PAGES.frames;

export default {
	inbox: () => PAGES.page(""),
	conversation: () => PAGES.page("inbox/2048"),
	contacts: () => PAGES.page("contacts"),
	contact: () => PAGES.page("contacts/maya-chen"),
	reports: () => PAGES.page("reports"),
	settings: () => PAGES.page("settings/assignment"),
} satisfies Stories;
