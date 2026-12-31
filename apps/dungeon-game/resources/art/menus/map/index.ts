/**
 * The mark of each thing a room of the map can have, all of one size so any of them takes the same place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Mark } from "~/app/services/play/floor-map";

import { BAG } from "./bag";
import { CAMPFIRE } from "./campfire";
import { CHEST } from "./chest";
import { GUARDIAN } from "./guardian";
import { PASSAGE } from "./passage";
import { REQUEST } from "./request";
import { SANCTUARY } from "./sanctuary";
import { STAIRS_DOWN } from "./stairs-down";
import { STAIRS_UP } from "./stairs-up";

/** The marks by what they stand for. */
export const MARKS: Readonly<Record<Mark, Bitmap<any, any>>> = {
	guardian: GUARDIAN,
	request: REQUEST,
	"stairs-down": STAIRS_DOWN,
	"stairs-up": STAIRS_UP,
	campfire: CAMPFIRE,
	bag: BAG,
	sanctuary: SANCTUARY,
	chest: CHEST,
	passage: PASSAGE,
};
