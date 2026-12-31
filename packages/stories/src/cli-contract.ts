/**
 * The `sdxc-stories` command line as a contract: browsing an app's stories is the program
 * itself, and `check` renders each of them once. Both work on the app in the current folder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "@remix-run/data-schema";
import { command, commands, flag } from "@sdxc/cli";

/** Everything `sdxc-stories` takes. */
export const STORIES_COMMANDS = commands({
	description: "sdxc-stories — browse the *.stories.tsx files of the app in this folder",
	flags: {
		port: flag.number("port", {
			short: "p",
			valueName: "N",
			default: 4000,
			schema: s
				.number()
				.refine((n) => Number.isInteger(n) && n >= 0 && n < 65_536, "expects a port"),
			description: "Port to listen on, on this machine only; 0 picks a free one",
		}),
	},
	check: command({
		description: "Render every story once and list the ones that fail",
		flags: {
			json: flag.boolean("json", { description: "Print the report as JSON" }),
		},
	}),
});
