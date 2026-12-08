/**
 * Crawls slice 3 of the package pages the sitemap lists, in a file of its own so it takes a
 * worker apart from the other slices.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describePackagePages } from "~/app/test/package-pages";

describePackagePages(3);
