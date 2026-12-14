/**
 * Holds every rule's answer on real headers: the benchmark's mix and a string for each rule it
 * leaves untouched, so a faster reader must answer exactly as the one it replaces. Each line is
 * browser, engine, system, device and the bot verdict, with `-` for a part that reads `null`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { BOTS, BROWSERS } from "../bench/agents.js";

import { isBot } from "./bot.js";
import { parse } from "./parse.js";

/** A header beside its one-line reading. */
type Pinned = [header: string, reading: string];

/** Every rule's header, beyond the benchmark's mix, with what it reads as today. */
const RULES: string[] = [
	"",
	"   ",
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.3538.102 Safari/537.36 Edge/18.19045",
	"Opera/9.80 (Windows NT 6.1; WOW64) Presto/2.12.388 Version/12.18",
	"Opera/9.80 (J2ME/MIDP; Opera Mini/9.80 (S60; SymbOS; Opera Mobi/23.348; U; en) Presto/2.5.25 Version/10.54",
	"Mozilla/4.0 (compatible; MSIE 8.0; Windows NT 5.1; Trident/4.0)",
	"Mozilla/5.0 (compatible; MSIE 10.0; Windows NT 6.2; Trident/6.0)",
	"Mozilla/5.0 (Windows NT 6.3; Trident/7.0; rv:11.0) like Gecko",
	"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Ubuntu Chromium/37.0.2062.94 Chrome/37.0.2062.94 Safari/537.36",
	"Mozilla/5.0 (Linux; Android 14; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 DuckDuckGo/5",
	"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Ddg/17.0 Safari/604.1",
	"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) EdgiOS/120.0.2210.150 Version/17.0 Mobile/15E148 Safari/604.1",
	"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) OPiOS/16.0.14.122053 Mobile/15E148 Safari/9537.53",
	"Mozilla/5.0 (iPod touch; CPU iPhone OS 15_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1",
	"Mozilla/5.0 (iPhone; U; CPU like Mac OS X; en) AppleWebKit/420+ (KHTML, like Gecko) Version/3.0 Mobile/1A543a Safari/419.3",
	"Mozilla/5.0 (Windows Phone 10.0; Android 6.0.1; Microsoft; Lumia 950) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/52.0.2743.116 Mobile Safari/537.36 Edge/15.14977",
	"Mozilla/5.0 (compatible; MSIE 9.0; Windows Phone OS 7.5; Trident/5.0; IEMobile/9.0; NOKIA; Lumia 800)",
	"Mozilla/5.0 (Windows; U; Windows CE 5.1; rv:1.8.1a3) Gecko/20060610 Minimo/0.016",
	"Mozilla/5.0 (Windows NT 5.2; rv:52.0) Gecko/20100101 Firefox/52.0",
	"Mozilla/5.0 (Windows NT 6.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/49.0.2623.112 Safari/537.36",
	"Mozilla/5.0 (Windows NT 6.4; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/49.0.2623.112 Safari/537.36",
	"Mozilla/5.0 (X11; CrOS armv7l) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.112 Safari/537.36",
	"Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)",
	"Mozilla/5.0 (Macintosh; PPC Mac OS X; U; en) Opera 8.65",
	"Mozilla/5.0 (Linux; Android 9; AFTMM Build/PS7233) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.3538.110 Mobile Safari/537.36",
	"AppleTV11,1/11.1",
	"Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.88 Safari/537.36 WebAppManager",
	"Mozilla/5.0 (Linux; Android 12; BRAVIA 4K VH2 Build/STT1.211025.001.Z4) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.230 Mobile Safari/537.36 OPR/46.0.2207.0 OMI/4.24",
	"Roku/DVP-9.10 (519.10E04111A)",
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.3538.102 Safari/537.36 Edge/18.19041",
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/48.0.2564.82 Safari/537.36 Edge/20.02",
	"Mozilla/5.0 (Nintendo Switch; WifiWebAuthApplet) AppleWebKit/606.4 (KHTML, like Gecko) NF/6.0.1.15.4 NintendoBrowser/5.1.0.20393",
	"Mozilla/5.0 (PlayStation 4 3.11) AppleWebKit/537.73 (KHTML, like Gecko)",
	"Mozilla/5.0 (Linux; U; en-us; KFAPWI Build/JDQ39) AppleWebKit/535.19 (KHTML, like Gecko) Silk/3.13 Safari/535.19 Silk-Accelerated=true",
	"Mozilla/5.0 (Linux; U; Android 4.0.3; en-us; Kindle Fire Build/IML74K) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Safari/534.30",
	"Mozilla/5.0 (Linux; Android 13; Pixel 7 Pro; rv:109.0) Gecko/118.0 Firefox/118.0",
	"Mozilla/5.0 (Linux; Android; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 12; Redmi Note 11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 11; Mi 10T) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 10; HUAWEI P30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 13; ONEPLUS A6013) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 12; moto g(60)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 12; LM-Q720) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 12; Xperia 5 III) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 9; Nokia 7.2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 8.0.0; HTC U11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 4.4.2; GT-I9505 Build/KOT49H) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
	"Mozilla/5.0 (Linux; Android 11; Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
	"Mozilla/5.0 (Linux; Android 11)",
	"Mozilla/5.0 (Linux; Android 11; Pixel 5 Build/RQ3A.210805.001.A1",
	"Mozilla/5.0 (X11; FreeBSD amd64; rv:120.0) Gecko/20100101 Firefox/120.0",
	"Mozilla/5.0 (Windows) Firefox",
	"Mozilla/5.0 (compatible; Konqueror/4.5; NetBSD 5.0.2; X11; amd64; en_US) KHTML/4.5.4 (like Gecko)",
	"Safari/604.1 Version/17.0",
	"Mozilla/5.0 (Windows NT 10.0) Chrome/120 Edg/120.0 Vivaldi/6.5 OPR/106",
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Agency Monitor/1.0",
	"Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 WhatsApp/2.24",
	"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Chrome-Lighthouse",
	"node-fetch/1.0 (+https://github.com/bitinn/node-fetch)",
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 robot",
	"Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36 abbot/1",
	"UCWEB/2.0 (MIDP-2.0; U; Adr 9.0.0) UCBrowser U2/1.0.0 Gecko/63.0 Firefox/63.0 iPhone/7.1 SearchCraft/2.8.2 baiduboxapp/4.3.0.10 (Baidu; P1 9.0.0)",
];

/** Every header's expected reading, in the order the headers are listed. */
const READINGS: string[] = [
	"Chrome 131.0.0.0 | Blink 537.36 | Windows 10 | desktop - - | human",
	"Chrome 130.0.0.0 | Blink 537.36 | Windows 10 | desktop - - | human",
	"Chrome 131.0.0.0 | Blink 537.36 | macOS 10.15.7 | desktop Apple Mac | human",
	"Safari 18.1 | WebKit 605.1.15 | macOS 10.15.7 | desktop Apple Mac | human",
	"Edge 131.0.0.0 | Blink 537.36 | Windows 10 | desktop - - | human",
	"Firefox 133.0 | Gecko 133.0 | Windows 10 | desktop - - | human",
	"Firefox 133.0 | Gecko 133.0 | macOS 10.15 | desktop Apple Mac | human",
	"Chrome 131.0.0.0 | Blink 537.36 | Linux - | desktop - - | human",
	"Firefox 133.0 | Gecko 133.0 | Linux - | desktop - - | human",
	"Opera 115.0.0.0 | Blink 537.36 | Windows 10 | desktop - - | human",
	"Yandex Browser 24.12.0.0 | Blink 537.36 | Windows 10 | desktop - - | human",
	"Vivaldi 7.0.3495.18 | Blink 537.36 | Windows 10 | desktop - - | human",
	"Chrome 131.0.0.0 | Blink 537.36 | Chrome OS 14541.0.0 | desktop - - | human",
	"Chrome 109.0.0.0 | Blink 537.36 | Windows 7 | desktop - - | human",
	"Internet Explorer 11.0 | Trident 7.0 | Windows 10 | desktop - - | human",
	"Safari 18.1.1 | WebKit 605.1.15 | iOS 18.1.1 | mobile Apple iPhone | human",
	"Safari 17.6 | WebKit 605.1.15 | iOS 17.6.1 | mobile Apple iPhone | human",
	"Chrome 131.0.6778.73 | WebKit 605.1.15 | iOS 18.1 | mobile Apple iPhone | human",
	"Firefox 133.0 | WebKit 605.1.15 | iOS 18.1 | mobile Apple iPhone | human",
	"- - | WebKit 605.1.15 | iOS 18.1 | mobile Apple iPhone | human",
	"- - | WebKit 605.1.15 | iOS 18.1 | mobile Apple iPhone | human",
	"Safari 18.1 | WebKit 605.1.15 | iPadOS 18.1 | tablet Apple iPad | human",
	"Safari 12.1.2 | WebKit 605.1.15 | iOS 12.5.7 | tablet Apple iPad | human",
	"Chrome 131.0.0.0 | Blink 537.36 | Android 10 | mobile - - | human",
	"Chrome 131.0.6778.81 | Blink 537.36 | Android 14 | mobile Google Pixel 8 | human",
	"Samsung Internet 27.0 | Blink 537.36 | Android 14 | mobile Samsung SM-S921B | human",
	"Chrome 131.0.6778.39 | Blink 537.36 | Android 13 | mobile Samsung SM-A536B | human",
	"Chrome 130.0.6723.107 | Blink 537.36 | Android 14 | mobile - 23078RKD5C | human",
	"Firefox 133.0 | Gecko 133.0 | Android 14 | mobile - - | human",
	"Chrome 131.0.0.0 | Blink 537.36 | Android 13 | tablet Samsung SM-X710 | human",
	"Silk 131.3.1 | Blink 537.36 | Android 11 | tablet Amazon KFTRWI | human",
	"UC Browser 13.4.0.1306 | Blink 537.36 | Android 10 | mobile - RMX2185 | human",
	"Edge 131.0.0.0 | Blink 537.36 | Android 14 | mobile Google Pixel 7 | human",
	"Samsung Internet - | Blink 537.36 | Linux - | tv - - | human",
	"Safari 13.0 | WebKit 605.1.15 | - - | console Sony PlayStation 5 | human",
	"- - | - - | - - | - - - | bot",
	"Chrome 131.0.6778.69 | Blink 537.36 | Android 6.0.1 | mobile Google Nexus 5X | bot",
	"Chrome 131.0.0.0 | Blink 537.36 | - - | - - - | bot",
	"- - | WebKit 537.36 | - - | - - - | bot",
	"- - | WebKit 537.36 | - - | - - - | bot",
	"- - | - - | - - | - - - | bot",
	"- - | - - | - - | - - - | bot",
	"Safari 13.1.1 | WebKit 605.1.15 | macOS 10.15.5 | desktop Apple Mac | bot",
	"- - | - - | - - | - - - | bot",
	"- - | - - | - - | - - - | bot",
	"- - | - - | - - | - - - | bot",
	"Chrome 131.0.0.0 | Blink 537.36 | Windows 10 | desktop - - | bot",
	"- - | - - | - - | - - - | bot",
	"- - | - - | - - | - - - | bot",
	"- - | - - | - - | - - - | bot",
	"- - | - - | - - | - - - | bot",
	"- - | - - | - - | - - - | bot",
	"Edge 18.19045 | EdgeHTML 18.19045 | Windows 10 | desktop - - | human",
	"Opera 12.18 | Presto 2.12.388 | Windows 7 | desktop - - | human",
	"Opera 10.54 | Presto 2.5.25 | - - | - - - | human",
	"Internet Explorer 8.0 | Trident 4.0 | Windows XP | desktop - - | human",
	"Internet Explorer 10.0 | Trident 6.0 | Windows 8 | desktop - - | human",
	"Internet Explorer 11.0 | Trident 7.0 | Windows 8.1 | desktop - - | human",
	"Chromium 37.0.2062.94 | Blink 537.36 | Linux - | desktop - - | human",
	"DuckDuckGo 5 | Blink 537.36 | Android 14 | mobile Samsung SM-G991B | human",
	"DuckDuckGo 17.0 | WebKit 605.1.15 | iOS 17.0 | mobile Apple iPhone | human",
	"Edge 120.0.2210.150 | WebKit 605.1.15 | iOS 17.0 | mobile Apple iPhone | human",
	"Opera 16.0.14.122053 | WebKit 605.1.15 | iOS 17.0 | mobile Apple iPhone | human",
	"Safari 15.6 | WebKit 605.1.15 | iOS 15.7 | mobile Apple iPod touch | human",
	"Safari 3.0 | WebKit 420 | iOS - | mobile Apple iPhone | human",
	"Edge 15.14977 | EdgeHTML 15.14977 | Windows Phone 10.0 | mobile - - | human",
	"Internet Explorer 9.0 | Trident 5.0 | Windows Phone 7.5 | mobile - - | human",
	"- - | Gecko 1.8.1 | Windows - | desktop - - | human",
	"Firefox 52.0 | Gecko 52.0 | Windows XP | desktop - - | human",
	"Chrome 49.0.2623.112 | Blink 537.36 | Windows Vista | desktop - - | human",
	"Chrome 49.0.2623.112 | Blink 537.36 | Windows - | desktop - - | human",
	"Chrome 60.0.3112.112 | Blink 537.36 | Chrome OS - | desktop - - | human",
	"- - | WebKit 605.1.15 | macOS - | desktop Apple Mac | human",
	"Opera 8.65 | - - | macOS - | desktop Apple Mac | human",
	"Chrome 70.0.3538.110 | Blink 537.36 | Android 9 | tv Amazon - | human",
	"- - | - - | - - | - - - | human",
	"Chrome 87.0.4280.88 | Blink 537.36 | Linux - | tv - - | human",
	"Opera 46.0.2207.0 | Blink 537.36 | Android 12 | tv - - | human",
	"- - | - - | - - | tv - - | human",
	"Edge 18.19041 | EdgeHTML 18.19041 | Windows 10 | console Microsoft Xbox One | human",
	"Edge 20.02 | EdgeHTML 20.02 | Windows 10 | console Microsoft Xbox | human",
	"- - | WebKit 606.4 | - - | console Nintendo Nintendo Switch | human",
	"- - | WebKit 537.73 | - - | console Sony PlayStation 4 | human",
	"Silk 3.13 | WebKit 535.19 | Linux - | tablet Amazon - | human",
	"Safari 4.0 | WebKit 534.30 | Android 4.0.3 | tablet Amazon Kindle Fire | human",
	"Firefox 118.0 | Gecko 109.0 | Android 13 | tablet Google Pixel 7 Pro | human",
	"Chrome 131.0.0.0 | Blink 537.36 | Android - | mobile - - | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 12 | mobile Xiaomi Redmi Note 11 | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 11 | mobile Xiaomi Mi 10T | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 10 | mobile Huawei HUAWEI P30 | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 13 | mobile OnePlus ONEPLUS A6013 | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 12 | mobile Motorola moto g(60 | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 12 | mobile LG LM-Q720 | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 12 | mobile Sony Xperia 5 III | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 9 | mobile Nokia Nokia 7.2 | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 8.0.0 | mobile HTC HTC U11 | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 4.4.2 | mobile Samsung GT-I9505 | human",
	"Chrome 120.0.0.0 | Blink 537.36 | Android 11 | tablet - - | human",
	"- - | - - | Android 11 | tablet - - | human",
	"- - | - - | Android 11 | tablet - - | human",
	"Firefox 120.0 | Gecko 120.0 | Linux - | desktop - - | human",
	"- - | - - | Windows - | desktop - - | human",
	"- - | - - | Linux - | desktop - - | human",
	"Safari 604.1 | - - | - - | - - - | human",
	"Edge 120.0 | Blink - | Windows 10 | desktop - - | human",
	"Chrome 131.0.0.0 | Blink 537.36 | Windows 10 | desktop - - | bot",
	"Chrome 131.0.0.0 | Blink 537.36 | Android 14 | mobile Samsung SM-S918B | bot",
	"Chrome 120.0.0.0 | Blink 537.36 | macOS 10.15.7 | desktop Apple Mac | bot",
	"- - | - - | - - | - - - | bot",
	"Chrome 131.0.0.0 | Blink 537.36 | Windows 10 | desktop - - | bot",
	"Chrome 131 | Blink 537.36 | Windows 10 | desktop - - | bot",
	"Firefox 63.0 | - - | iOS - | mobile Apple iPhone | human",
];

/** Reads `header` into the one-line form the expectations are written in. */
function reading(header: string): string {
	let { browser, engine, os, device } = parse(header);
	let parts = [
		`${browser.name ?? "-"} ${browser.version ?? "-"}`,
		`${engine.name ?? "-"} ${engine.version ?? "-"}`,
		`${os.name ?? "-"} ${os.version ?? "-"}`,
		`${device.type ?? "-"} ${device.vendor ?? "-"} ${device.model ?? "-"}`,
		isBot(header) ? "bot" : "human",
	];
	return parts.join(" | ");
}

describe("pinned readings", () => {
	let headers = [...BROWSERS, ...BOTS, ...RULES];

	test("lists one reading per header", () => {
		expect(READINGS).toHaveLength(headers.length);
	});

	test.each(headers.map((header, index): Pinned => [header, READINGS[index] ?? ""]))(
		"%s",
		(header, expected) => {
			expect(reading(header)).toBe(expected);
		},
	);
});
