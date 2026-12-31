/**
 * Every package's figures in the table the stats page sorts, with one package in focus and with
 * none counted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { pbs } from "@sdxc/u/size";

import { summarizePackage } from "~/app/services/npm-stats";
import { STORY_NPM } from "~/app/test/stats-stories";
import PackageTable from "~/resources/components/package-table";
import { packageRow } from "~/resources/views/stats";

/** The table's rows, built the way the page builds them. */
const ROWS = STORY_NPM.packages.map((entry) => packageRow(summarizePackage(entry)));

/** Keeps the table where the site header leaves it, so its pinned heading row starts in place. */
function underHeader(table: RemixNode) {
	return <div mix={pbs(16)}>{table}</div>;
}

export default {
	byWeek: () =>
		underHeader(<PackageTable rows={ROWS} query={{ range: "30", sort: "week", package: null }} />),
	byNameWithFocus: () =>
		underHeader(
			<PackageTable rows={ROWS} query={{ range: "90", sort: "name", package: "markdown" }} />,
		),
	noPackages: () =>
		underHeader(<PackageTable rows={[]} query={{ range: "30", sort: "week", package: null }} />),
} satisfies Stories;
