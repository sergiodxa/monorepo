/**
 * What makes a marked table sortable in the browser, as text for the script every page runs. It reads numbers
 * as the page's language writes them and orders text as that language does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SPOILER_ATTRIBUTE } from "./spoiler-setting.js";
import { COLUMN, SORTABLE_ATTRIBUTE } from "./tags/sortable.js";

/** Marks the buttons, so a table is given them once. */
export const SORT_BUTTON_ATTRIBUTE = "data-wiki-sort";

/**
 * Its part of the script every page runs. A column is numbers when every cell is one and all share what
 * surrounds it, such as `%`; empty cells, and those a spoiler still covers, stay last either way.
 */
export const SORTABLE_SOURCE = String.raw`(() => {
	let selector = "table[${SORTABLE_ATTRIBUTE}]";

	function numberReader(language) {
		let parts = new Intl.NumberFormat(language).formatToParts(1234567.8);
		let separator = (type) => parts.find((part) => part.type === type)?.value.replace(/\s/, " ");
		let group = separator("group") ?? ",";
		let decimal = separator("decimal") ?? ".";
		let figures = Array.from(
			new Intl.NumberFormat(language, { useGrouping: false }).format(9876543210),
		).reverse();

		return (text) => {
			let plain = Array.from(text.replace(/\s/g, " "), (character) => {
				let figure = figures.indexOf(character);
				return figure === -1 ? character : figure;
			}).join("");
			let match = /^(\D*?)((?<![\p{L}])[-−+])?\s*(\d(?:.*\d)?)(\D*)$/u.exec(plain);
			if (match === null) return null;
			let [, prefix, sign, digits, suffix] = match;
			let [whole, fraction = "", ...rest] = digits.split(decimal);
			let groups = whole.split(group);
			let grouped = groups.every((part, index) =>
				index === 0
					? /^\d+$/.test(part) && (groups.length === 1 || part.length < 4)
					: index === groups.length - 1
						? /^\d{3}$/.test(part)
						: /^\d{2,3}$/.test(part),
			);
			if (rest.length > 0 || !grouped || !/^\d*$/.test(fraction)) return null;
			let value = Number(groups.join("") + "." + fraction);
			return {
				value: sign === "-" || sign === "−" ? -value : value,
				unit: prefix.trim() + " " + suffix.trim(),
			};
		};
	}

	function textOf(cell) {
		if (!cell || cell.querySelector("input[${SPOILER_ATTRIBUTE}]:not(:checked)")) return "";
		let text = cell.innerText.trim() || (cell.querySelector("img")?.alt ?? "");
		return /^[-–—?]*$/.test(text) ? "" : text;
	}

	function comparer(texts, language) {
		let read = numberReader(language);
		let numbers = texts.map(read);
		let filled = numbers.filter((_, index) => texts[index] !== "");
		if (filled[0] && filled.every((number) => number?.unit === filled[0].unit)) {
			return (a, b) => numbers[a].value - numbers[b].value;
		}
		let { compare } = new Intl.Collator(language, { numeric: true });
		return (a, b) => compare(texts[a], texts[b]);
	}

	function icon() {
		let svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		svg.setAttribute("viewBox", "0 0 10 16");
		svg.setAttribute("aria-hidden", "true");
		svg.style.cssText = "inline-size: 0.5em; block-size: 0.8em; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round";
		for (let shape of ["M1 6 5 2 9 6", "M1 10 5 14 9 10"]) {
			let path = document.createElementNS("http://www.w3.org/2000/svg", "path");
			path.setAttribute("d", shape);
			svg.append(path);
		}
		return svg;
	}

	function paint(cells) {
		for (let cell of cells) {
			let order = cell.getAttribute("aria-sort");
			let [up, down] = cell.querySelectorAll("[${SORT_BUTTON_ATTRIBUTE}] path");
			if (!down) continue;
			up.style.opacity = order === "ascending" ? 1 : order === null ? 0.5 : 0.2;
			down.style.opacity = order === "descending" ? 1 : order === null ? 0.5 : 0.2;
		}
	}

	function setUp(table) {
		let cells = Array.from(table.tHead?.rows[0]?.cells ?? []);
		let body = table.tBodies[0];
		if (!body || body.rows.length < 2 || table.querySelector("[${SORT_BUTTON_ATTRIBUTE}]")) return;

		let rows = Array.from(body.rows);
		let language = table.closest("[lang]")?.lang || undefined;
		let label = table.getAttribute("${SORTABLE_ATTRIBUTE}");

		cells.forEach((cell, index) => {
			let name = cell.innerText.trim();
			if (name === "") return;

			let button = document.createElement("button");
			button.type = "button";
			button.title = label.replace("${COLUMN}", () => name);
			button.setAttribute("${SORT_BUTTON_ATTRIBUTE}", "");
			button.style.cssText = "display: inline-flex; align-items: center; gap: 0.4em; min-block-size: 1.75rem; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; letter-spacing: inherit; text-align: inherit; cursor: pointer";
			if (cell.querySelector("a, button, input")) {
				button.setAttribute("aria-label", button.title);
				button.style.marginInlineStart = "0.4em";
			} else {
				button.append(...cell.childNodes);
			}
			button.append(icon());
			cell.append(button);

			button.addEventListener("click", () => {
				let descending = cell.getAttribute("aria-sort") === "ascending";
				for (let other of cells) other.removeAttribute("aria-sort");
				cell.setAttribute("aria-sort", descending ? "descending" : "ascending");
				paint(cells);

				let texts = rows.map((row) => textOf(row.cells[index]));
				let compare = comparer(texts, language);
				let order = rows.map((_, row) => row);
				order.sort((a, b) => {
					if (texts[a] === "" || texts[b] === "") return (texts[a] === "") - (texts[b] === "");
					return descending ? compare(b, a) : compare(a, b);
				});
				body.append(...order.map((row) => rows[row]));
			});
		});
		paint(cells);
	}

	function search(root) {
		if (root.matches?.(selector)) setUp(root);
		for (let table of root.querySelectorAll(selector)) setUp(table);
	}

	function start() {
		search(document);
		new MutationObserver((records) => {
			for (let record of records) {
				for (let node of record.addedNodes) if (node.nodeType === 1) search(node);
			}
		}).observe(document.documentElement, { childList: true, subtree: true });
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", start, { once: true });
	} else {
		start();
	}
})();`;
