/**
 * CMS controller for the people who signed in to the blog. It only reads: a person's details are
 * refreshed from the identity provider each time they sign in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createController } from "remix/router";

import { CMSUsersIndexView } from "~/resources/views/cms/users";
import routes from "~/routes/web";

/** The users list, behind the CMS guards the router maps it with. */
export default createController(routes.cms.users, {
	middleware: [],

	actions: {
		/** Every account, with only the fields the list shows. */
		async index(ctx) {
			let users = await ctx.models.users.query().all();
			let items = users.map((user) => ({
				id: user.id,
				name: user.display_name,
				username: user.username,
				email: user.email,
				avatar: user.avatar,
				role: user.role === "admin" ? ("admin" as const) : ("guest" as const),
				joinedAt: user.created_at,
			}));
			return ctx.render(CMSUsersIndexView, { url: ctx.url, items });
		},
	},
});
