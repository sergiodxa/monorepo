/**
 * Every part of the wiki that works something out for its texts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Area } from "./area";

import { CITY } from "./city";
import { GOVERNMENT } from "./government";
import { GUIDES } from "./guides";
import { PLACES } from "./places";
import { SOCIETY } from "./society";
import { UTILITIES } from "./utilities";

/** The parts, whose numbers and tables are named apart. */
export const AREAS: readonly Area[] = [PLACES, UTILITIES, GOVERNMENT, CITY, SOCIETY, GUIDES];
