/**
 * Every command the app's command line answers, declared in one contract: the words typed to
 * reach it, its arguments and its flags. Each handler lives in its own file beside this one,
 * and a folder of handlers is a `commands({ … })` group here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { argument, command, commands, flag } from "@sdxc/cli";
import { DB_COMMAND } from "@sdxc/database-middleware/cli";
import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

/** Runs a command that changes accounts or apps against production. */
const REMOTE_FLAG = flag.boolean("remote", {
	description: "Change the production database instead of the local copy",
});

/** The app's commands; `sdxc make command <name>` declares one here and maps its handler. */
export default commands({
	about: command({
		description: "Print the app's name, its @sdxc/cli and remix versions, and the runtime",
		flags: { json: flag.boolean("json", { description: "Print it as JSON" }) },
	}),
	db: commands({
		console: DB_COMMAND,
		migrate: command({
			description: "Apply the migrations in database/migrations the database lacks",
			flags: {
				remote: flag.boolean("remote", {
					description: "Apply them to the production database instead of the local copy",
				}),
				pending: flag.boolean("pending", {
					description: "Print the ones the database lacks, one per line, and apply nothing",
				}),
			},
			examples: ["db migrate", "db migrate --remote", "db migrate --remote --pending"],
		}),
	}),
	emails: commands({
		preview: command({
			description: "Print a declared email rendered from its template's preview() props",
			arguments: {
				name: argument(s.string(), { description: "The email's name, such as verifyEmail" }),
			},
			flags: {
				locale: flag.string("locale", {
					description: "The language to render it in; the fallback language without one",
				}),
				html: flag.boolean("html", { description: "Print the HTML part instead of the text" }),
			},
			examples: ["emails preview verifyEmail", "emails preview verifyEmail --html"],
		}),
	}),
	deploy: command({
		description: "Upload the build in .cloudflare/output to Cloudflare with cf deploy",
		flags: {
			dryRun: flag.boolean("dry-run", {
				description: "Run cf's checks on the build and upload nothing",
			}),
		},
		examples: ["deploy", "deploy --dry-run"],
	}),
	typegen: command({
		description: "Write the Worker's env types from cloudflare.config.ts",
	}),
	admins: commands({
		grant: command({
			description: "Let somebody who has an account open the admin area",
			arguments: {
				email: argument(s.string().pipe(checks.email()), {
					description: "The email address they sign in with",
				}),
			},
			flags: { remote: REMOTE_FLAG },
			examples: ["admins grant ada@example.com", "admins grant ada@example.com --remote"],
		}),
	}),
	clients: commands({
		create: command({
			description: "Register an app and print its client ID and secret",
			flags: {
				name: flag.string("name", {
					required: true,
					schema: s.string().pipe(checks.minLength(1)),
					description: "The app's name, as people see it when they sign in",
				}),
				description: flag.string("description", {
					description: "What the app does, shown under its name",
				}),
				website: flag.string("website", {
					schema: s
						.string()
						.pipe(checks.url())
						.refine((value) => /^https?:/i.test(value), "Expected a web address"),
					valueName: "url",
					description: "Where people open the app, linked from their list of apps",
				}),
				redirectUri: flag
					.string("redirect-uri", {
						required: true,
						schema: s.string().pipe(checks.url()),
						valueName: "url",
						description: "Where people return after signing in",
					})
					.multiple(),
				logoutUri: flag
					.string("logout-uri", {
						schema: s.string().pipe(checks.url()),
						valueName: "url",
						description: "Where people return after signing out; the app's front page without one",
					})
					.multiple(),
				requireTwoStep: flag.boolean("require-two-step", {
					description: "Ask everyone who opens the app for a code from their authenticator app",
				}),
				remote: REMOTE_FLAG,
				json: flag.boolean("json", { description: "Print the ID and the secret as JSON" }),
			},
			examples: [
				"clients create --name Reader --redirect-uri https://reader.example.com/auth/callback --remote",
			],
		}),
	}),
});
