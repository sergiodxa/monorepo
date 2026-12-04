/**
 * Series: topics drawn as a folder of parts in the Study, an ordered run of articles or
 * tutorials meant to be read in sequence. The reading order is the query's own `order:asc`,
 * so a series needs no metadata beyond its title and description.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { Topics } from "./topics";

export const Series = Topics.extend("series", {});

/** A series, as reads return it. */
export type SeriesTopic = ModelRow<typeof Series>;

export default Series;
