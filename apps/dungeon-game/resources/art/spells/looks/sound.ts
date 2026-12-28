/**
 * How sound looks wherever a branch of magic is told apart: the icons of its spells, its circle, its lights and
 * the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { wide } from "../glows";
import { SOUND } from "../sound";

import type { BranchLook } from "./look";

const ECHO: Grid = [
	"ooo.............",
	"onNo............",
	"onNo.oo.........",
	"onNoowwo..oo....",
	"onNo.oitooyyo...",
	"onNo..otTooyYo..",
	"onNo..oitToYYo..",
	"onNooo.otTooyYo.",
	"onNooo.otTooyYo.",
	"onNo..oitToYYo..",
	"onNo..otTooyYo..",
	"onNo.oitooyyo...",
	"onNoowwo..oo....",
	"onNo.oo.........",
	"onNo............",
	"ooo.............",
];

const BOOM: Grid = [
	"......oooo......",
	"...ooottttooo...",
	"..ottToooottTo..",
	".otTo......otTo.",
	".oTo..oyyo..oTo.",
	".oo.oyyooYYo.oo.",
	"oto.oyo..oYo.oto",
	"oto.oo.ww.oo.oTo",
	"oto.oo.ww.oo.oTo",
	"oto.oyo..oYo.oTo",
	".oo.oyYooYYo.oo.",
	".oto..oYYo..oTo.",
	".ottoo....ooTTo.",
	"..otttooooTTTo..",
	"...ooottTTooo...",
	"......oooo......",
];

const RESONANCE: Grid = [
	"......oooo......",
	".....oy..yo.....",
	"......oyYo......",
	"t....oyyyYo....t",
	".t..oywyyyYo..t.",
	"t.t.oywyyyYo.t.t",
	"t.t.oywyyyYo.t.t",
	"t.t.oyyyyyYo.t.t",
	"t.t.oyyyyyYo.t.t",
	".t.oyyyyyyyYo.t.",
	"t.oyyyyyyyyYYo.t",
	"..oYYYYYYYYYYo..",
	"...oooottooooo..",
	".....oottToo....",
	"......oTTo......",
	".......oo.......",
];

const LLAMA: Grid = [
	"..oo..oo........",
	".onNoonNo.......",
	".onNnnnNo.......",
	".onnnwnno.......",
	"ooiiowonoo......",
	"oiiinnnnno......",
	"oTiinynnno......",
	".oooonnnnNo.....",
	"....onwnnNooooo.",
	"....onnnnnnnnnNo",
	"....onnynnwnnnNo",
	"....onnnnnnnynNo",
	"....oNnwnnnnnNNo",
	"....oNNoooooNNNo",
	"....onNo...onNo.",
	"....oyYo...oyYo.",
];

/** The look of sound. */
export const SOUND_LOOK: BranchLook<"sound"> = {
	icons: {
		"echo-wave": { grid: ECHO, palette: SOUND },
		boom: { grid: BOOM, palette: SOUND },
		resonance: { grid: RESONANCE, palette: SOUND },
		"celestial-llama": { grid: LLAMA, palette: SOUND },
	},
	circle: { palette: SOUND, floor: "D", line: "t", light: "y", corners: 8, skip: 3 },
	glow: wide("#30d0d0", 0.8),
	chant: "#48dcd4",
	aim: "#b8fff4",
	sign: ["..xx..", ".x..x.", "x.yy.x", "x.yy.x", ".x..x.", "..xx..", "zz..zz"],
	cover: { c: "#187c98", C: "#104c74", D: "#0c2c50", x: "#48dcd4", y: "#ffe07c", z: "#ffffff" },
};
