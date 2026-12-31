/**
 * Every published package, filed by what it is for, as the packages page lists them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import PackageGroups from "~/resources/components/package-groups";

export default {
	everyPackage: () => <PackageGroups source="registry">{null}</PackageGroups>,
} satisfies Stories;
