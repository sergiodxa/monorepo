/**
 * The 16-pixel icon of each piece with a name that has a drawing of its own, for the menus and for what lies on
 * the floor. What is held keeps the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { shieldDrawings } from "../gear/shields/named";
import { platesOf } from "../plates";

import { ALADDIN_ICON } from "./icons/aladdin";
import { ARTHUR_ICON } from "./icons/arthur";
import { AYAR_ICON } from "./icons/ayar";
import { BEOWULF_ICON } from "./icons/beowulf";
import { CRYSTAL_SKULL_ICON } from "./icons/crystal";
import { DAGDA_ICON } from "./icons/dagda";
import { DISCOBOLUS_ICON } from "./icons/discobolus";
import { ENKIDU_ICON } from "./icons/enkidu";
import { FREYA_ICON } from "./icons/freya";
import { IRON_MASK_ICON } from "./icons/ironmask";
import { JOYEUSE_ICON } from "./icons/joyeuse";
import { MEDEA_ICON } from "./icons/medea";
import { MERLIN_ICON } from "./icons/merlin";
import { MIDAS_ICON } from "./icons/midas";
import { MOCTEZUMA_ICON } from "./icons/moctezuma";
import { MORGANA_ICON } from "./icons/morgana";
import { NIGHTS_ICON } from "./icons/nights";
import { NUADA_ICON } from "./icons/nuada";
import { OBERON_ICON } from "./icons/oberon";
import { PUSS_ICON } from "./icons/puss";
import { QUIXOTE_ICON } from "./icons/quixote";
import { ROBIN_ICON } from "./icons/robin";
import { ROSETTA_ICON } from "./icons/rosetta";
import { SPARTACUS_ICON } from "./icons/spartacus";
import { TRITON_ICON } from "./icons/triton";

/** The icon of each piece, by its id. */
export const PIECE_ICONS = platesOf({
	medea: MEDEA_ICON,
	spartacus: SPARTACUS_ICON,
	nuada: NUADA_ICON,
	joyeuse: JOYEUSE_ICON,
	dagda: DAGDA_ICON,
	quixote: QUIXOTE_ICON,
	triton: TRITON_ICON,
	ayar: AYAR_ICON,
	discobolus: DISCOBOLUS_ICON,
	enkidu: ENKIDU_ICON,
	merlin: MERLIN_ICON,
	midas: MIDAS_ICON,
	arthur: ARTHUR_ICON,
	nights: NIGHTS_ICON,
	morgana: MORGANA_ICON,
	crystal: CRYSTAL_SKULL_ICON,
	rosetta: ROSETTA_ICON,
	ironmask: IRON_MASK_ICON,
	moctezuma: MOCTEZUMA_ICON,
	beowulf: BEOWULF_ICON,
	puss: PUSS_ICON,
	aladdin: ALADDIN_ICON,
	freya: FREYA_ICON,
	robin: ROBIN_ICON,
	oberon: OBERON_ICON,
	...shieldDrawings("icon"),
});
