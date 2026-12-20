/**
 * Every command the blog's command line answers, declared in one contract: the words typed to
 * reach it, its arguments and its flags. Each handler lives in its own file beside this one,
 * and a folder of handlers is a `commands({ … })` group here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { argument, command, commands, flag } from "@sdxc/cli";
import { DB_COMMAND } from "@sdxc/database-middleware/cli";
import * as s from "remix/data-schema";

/** The blog's commands; `sdxc make command <name>` declares one here and maps its handler. */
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
				name: argument(s.string(), { description: "The email's name, such as bookmarks.digest" }),
			},
			flags: {
				locale: flag.string("locale", {
					description: "The language to render it in; the fallback language without one",
				}),
				html: flag.boolean("html", { description: "Print the HTML part instead of the text" }),
			},
			examples: ["emails preview bookmarks.digest", "emails preview bookmarks.digest --html"],
		}),
	}),
	deploy: command({
		description: "Upload the Worker to Cloudflare with wrangler deploy",
		flags: {
			dryRun: flag.boolean("dry-run", {
				description: "Run wrangler's checks on the build and upload nothing",
			}),
		},
		examples: ["deploy", "deploy --dry-run"],
	}),
	typegen: command({
		description: "Write the Worker's env types from wrangler.jsonc",
	}),
	resume: commands({
		pdf: command({
			description: "Typeset the résumé in each language from its content to public/resume",
			flags: {
				out: flag.string("out", {
					description:
						"The directory to write the PDFs to, relative to the app; public/resume without one",
				}),
			},
			examples: ["resume pdf", "resume pdf --out /tmp/resume"],
		}),
	}),
	apps: commands({
		"social-cards": command({
			description: "Draw the Malfoid app pages' social cards from the artwork in public/",
			flags: {
				app: flag.string("app", {
					description: "Draw only this app's cards; every app's without one",
					schema: s.enum_(["stickers", "puzzle"]),
				}),
				out: flag.string("out", {
					description:
						"The directory standing in for public/ to write the cards under, relative to the app",
				}),
			},
			examples: ["apps social-cards", "apps social-cards --app puzzle --out /tmp/cards"],
		}),
	}),
	stories: commands({
		import: command({
			description:
				"Read a Markdown manuscript into a story with no chapters yet, every chapter as a draft",
			arguments: {
				file: argument(s.string(), { description: "The manuscript, relative to the app" }),
			},
			flags: {
				story: flag.string("story", {
					description: "The story's slug; it is created when it does not exist",
					required: true,
				}),
				title: flag.string("title", {
					description: "The story's title, needed when the story does not exist yet",
				}),
				dryRun: flag.boolean("dry-run", {
					description:
						"Print the parts, cast and totals it found, and write nothing; with --remote, also write the SQL file and print its path",
				}),
				remote: flag.boolean("remote", {
					description:
						"Import into the production database through wrangler instead of the local copy",
				}),
			},
			examples: [
				"stories import ~/Desktop/fanfic-tagged.md --story dracaena --title 'Dracaena Malfoy and the Boy Who Lived'",
				"stories import manuscript.md --story dracaena --dry-run",
				"stories import manuscript.md --story dracaena --title 'Dracaena' --remote --dry-run",
			],
		}),
		publish: command({
			description: "Publish a story's drafts up to a chapter, announcing nothing",
			flags: {
				story: flag.string("story", { description: "The story's slug", required: true }),
				through: flag.number("through", {
					description: "The last chapter to publish, by number",
					required: true,
				}),
			},
			examples: ["stories publish --story dracaena --through 85"],
		}),
		recolor: command({
			description: "Give a story's cast new speech colors from its hues, most present first",
			flags: {
				story: flag.string("story", { description: "The story's slug", required: true }),
			},
			examples: ["stories recolor --story dracaena"],
		}),
	}),
});
