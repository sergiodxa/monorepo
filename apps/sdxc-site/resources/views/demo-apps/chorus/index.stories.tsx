/**
 * The social feed, one story for each kind of screen: feed, post, profile, explore, notifications and conversation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/chorus/index";

const PAGES = await demoAppPages(demo, "chorus", [
	"",
	"post/p-leonids",
	"u/noorhaddad",
	"explore",
	"notifications",
	"messages/anasousa",
]);

export const frames = PAGES.frames;

export default {
	feed: () => PAGES.page(""),
	post: () => PAGES.page("post/p-leonids"),
	profile: () => PAGES.page("u/noorhaddad"),
	explore: () => PAGES.page("explore"),
	notifications: () => PAGES.page("notifications"),
	conversation: () => PAGES.page("messages/anasousa"),
} satisfies Stories;
