/**
 * A camp's fire put out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The same fire burnt out, on the same stones and with two pixels for each unit. */
export const EMBERS = Bitmap.parse(
	[
		".............oooo..........oooo.............",
		"............occsso........occsso............",
		"...........ocssssto......ocssssto...........",
		"......ooo..ossstaaaaaaaaaaaasttSo..ooo......",
		"....ooccsoo.aaoooaaaqqqaaaaaoooa.ooccsoo....",
		"...occsssaaaaonnnooooaaaoooonnnoaaassssso...",
		"...ossssaaaaaokkknnnnoooonnnkkkoaaaasstto...",
		"...osssaaaaaaokkkkkkknnnnooookkoaaaaattto...",
		"...ossaaaaaoooKKKkkkkRrkRrnnnooooqaaaGSSo...",
		"...ooooaooonnoKKKKKKKkRrkkkkknnnnoooGoooo...",
		"..occssooonkkkRrRrKKKKKKKKKRrkkkkooooccsso..",
		".ocsssssoeokkkkKKooooKKKKKKKKRrkoppocssssso.",
		"osssssSttooKKKKKKKKKoooooKKKKKKKoposssssstto",
		"ossssStttoooooooooooGGGGGooooooooposssstttto",
		".osstStSoooccssooGGooooooGGooccssooosstttSo.",
		"..ottSSooccssssstoocccsssooccsssSstoottSSo..",
		"...oooo.ossssstttocsssssstossssSttto.oooo...",
		"........ossstttSSosssstttSossstStSSo........",
		".........oottSSoo.otttSSSo.oottSSoo.........",
		"...........oooo....oooooo....oooo...........",
	],
	{
		palettes: {
			default: {
				o: "#24161c",
				n: "#74646c",
				k: "#564850",
				K: "#382c34",
				p: "#8c7c80",
				e: "#6c5c62",
				c: "#c6c2d6",
				s: "#9a96b0",
				t: "#7a7592",
				S: "#4e4866",
				a: "#96929e",
				G: "#6c6874",
				q: "#c0bcc8",
				R: "#ff9a3c",
				r: "#d84c28",
			},
		},
	},
);
