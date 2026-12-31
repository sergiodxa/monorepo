/**
 * Tests for the response-time sparkline: every point it draws, the only one of a new monitor
 * included, lands whole inside the picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createI18n } from "@sdxc/i18n";
import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import de from "~/resources/locales/de";
import en from "~/resources/locales/en";
import es from "~/resources/locales/es";
import fr from "~/resources/locales/fr";
import it from "~/resources/locales/it";
import ja from "~/resources/locales/ja";
import Sparkline from "~/resources/views/monitors/sparkline";
import sparklines from "~/resources/views/monitors/sparkline.stories";

/** Every point of the line drawn, as x and y. */
async function drawnPoints(story: keyof typeof sparklines): Promise<number[][]> {
	let markup = await renderToString(sparklines[story]());
	let [, points = ""] = /points="([^"]*)"/.exec(markup) ?? [];
	return points.split(" ").map((point) => point.split(",").map(Number));
}

describe("the response-time sparkline", () => {
	test("draws a single check as a level line across the picture", async () => {
		let drawn = await drawnPoints("oneCheck");
		expect(drawn.map(([x]) => x)).toEqual([0, 240]);
		expect(new Set(drawn.map(([, y]) => y)).size).toBe(1);
	});

	test("keeps the whole stroke inside the picture", async () => {
		for (let [, y] of [...(await drawnPoints("flat")), ...(await drawnPoints("spike"))]) {
			expect(y).toBeGreaterThanOrEqual(1);
			expect(y).toBeLessThanOrEqual(31);
		}
	});

	test.each([
		["en", "No recent data yet.", "Response time over the last 4 checks"],
		[
			"es",
			"Todavía no hay datos recientes.",
			"Tiempo de respuesta en las últimas 4 comprobaciones",
		],
		["de", "Noch keine aktuellen Daten.", "Antwortzeit der letzten 4 Prüfungen"],
		["fr", "Pas encore de données récentes.", "Temps de réponse des 4 dernières vérifications"],
		["it", "Ancora nessun dato recente.", "Tempo di risposta degli ultimi 4 controlli"],
		["ja", "最近のデータはまだありません。", "直近4回のチェックの応答時間"],
	])("is described in the page's language: %s", async (locale, empty, label) => {
		let { t } = createI18n({
			locale,
			fallbackLanguage: "en",
			resources: { de, en, es, fr, it, ja },
		});
		let point = { responseTimeMs: 180, timestamp: "2026-12-10T15:30:00Z" };

		expect(await renderToString(<Sparkline points={[]} t={t} />)).toContain(empty);
		expect(
			await renderToString(<Sparkline points={[point, point, point, point]} t={t} />),
		).toContain(`<title>${label}</title>`);
	});
});
