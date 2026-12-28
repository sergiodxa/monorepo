/**
 * How threads look wherever a branch of magic is told apart: the icons of their spells, their circle, their
 * light and the cover of their grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { wide } from "../glows";
import { THREAD } from "../threads";

import type { BranchLook } from "./look";

const NEEDLE: Grid = [
	".............ooo",
	"............oywo",
	"...........oywyo",
	"..........oywyo.",
	".........oywyo..",
	"........oywyo...",
	".......oywyo....",
	"..oooooywYo.....",
	".owiioyoyYo.....",
	"owioooYoYo......",
	"oio..ooYo.......",
	"oioo.oooo.......",
	".owwoowio.......",
	"..ooiwooio......",
	"....ooooio......",
	".......oo.......",
];

const WEB_ICON: Grid = [
	".oooooooooooooo.",
	"oywwwwwwwwwwwwyo",
	"owwwwoobbooooiio",
	"owwowwobo.oiioo.",
	"owwwowwwoooio...",
	"owowwbbwwwoio...",
	"owoowbooowwiio..",
	"owbbwwo.ooowyoo.",
	"owboowooiiiiwwwo",
	"owo.owwoioooooo.",
	"owoooowoio......",
	"owoiiiiwio......",
	"owoiooiywo......",
	"owio..oowo......",
	"oyio...owo......",
	".oo.....o.......",
];

const TIED_FATES: Grid = [
	"......oooo......",
	".....oywwyo.....",
	".....owyyYo.....",
	".....oyyYYo.....",
	"......oYYo......",
	".....oiooio.....",
	"....oio..oio....",
	"....oio..oio....",
	"...oio....oio...",
	"..oio......oio..",
	".ooiooooooooioo.",
	"oywwyoiiiiioywwy",
	"owyyYwooooowwyyY",
	"oyyYYoiiiiioyyYY",
	".oYYoooooooooYYo",
	"..oo........oo..",
];

const GIANT_SPIDER: Grid = [
	"..oo...oo...oo..",
	".oyyoooiioooyyo.",
	"oyyyyiiiiiiyyyyo",
	"oyooiiiyyiiiooyo",
	"oyyoiiiiiiiioyyo",
	"oyyyiiyYYyibyyyo",
	"yyooiiiiiibbooyy",
	"yooooiiyybbooooy",
	"oyyyyyooooyyyyyo",
	"oyooowwwwiioooyo",
	"yyooowowwoioooyy",
	"yooyywowwoiyyooy",
	"o.oyowwwwiioyo.o",
	".oyyoowYYiooyyo.",
	".oyo..oooo..oyo.",
	"..o..........o..",
];

/** The look of threads. */
export const THREAD_LOOK: BranchLook<"threads"> = {
	icons: {
		needle: { grid: NEEDLE, palette: THREAD },
		web: { grid: WEB_ICON, palette: THREAD },
		"tied-fates": { grid: TIED_FATES, palette: THREAD },
		"giant-spider": { grid: GIANT_SPIDER, palette: THREAD },
	},
	circle: { palette: THREAD, floor: "D", line: "b", light: "y", corners: 8, skip: 2 },
	glow: wide("#ffe0c0", 0.8),
	chant: "#f8f0e0",
	aim: "#fff4e0",
	sign: ["x....x", ".x..x.", "..yy..", "xxyyxx", "..yy..", ".x..x.", "x....x"],
	cover: { c: "#2c8088", C: "#184c5c", D: "#0c2c3c", x: "#f8f0e0", y: "#ffd860", z: "#ffffff" },
};
