/**
 * The people who signed in to the blog: a list with long names and missing pictures, a search with
 * no match, and no one yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage, STORY_PICTURE } from "~/app/test/stories";
import { listUrl } from "~/app/test/stories-cms";
import { CMSUsersIndexView } from "~/resources/views/cms/users";
import routes from "~/routes/web";

const LIST = routes.cms.users.index.href();

const ITEMS: CMSUsersIndexView.Item[] = [
	{
		id: "ada",
		name: "Ada Lovelace",
		username: "ada",
		email: "ada@example.com",
		avatar: STORY_PICTURE,
		role: "admin",
		joinedAt: "2025-03-01T00:00:00.000Z",
	},
	{
		id: "grace",
		name: "Rear Admiral Grace Brewster Murray Hopper",
		username: "grace-brewster-murray-hopper",
		email: "grace.brewster.murray.hopper@navy.compilers.example.com",
		avatar: "",
		role: "guest",
		joinedAt: "2026-10-01T00:00:00.000Z",
	},
	{
		id: "alan",
		name: "Alan Turing",
		username: "alan",
		email: "alan@example.com",
		avatar: STORY_PICTURE,
		role: "guest",
		joinedAt: "2026-09-01T00:00:00.000Z",
	},
];

export default {
	list: () => renderPage(CMSUsersIndexView, { url: listUrl(LIST), items: ITEMS }),
	noMatch: () => renderPage(CMSUsersIndexView, { url: listUrl(LIST, "?q=linus"), items: ITEMS }),
	nobodyYet: () => renderPage(CMSUsersIndexView, { url: listUrl(LIST), items: [] }),
} satisfies Stories;
