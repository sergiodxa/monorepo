/**
 * The fonts and text the font benchmarks read: three fixture faces that cover the lookup
 * paths (a format 12 `cmap` with GPOS class kerning, a format 4 `cmap` with a `kern` table, and
 * CFF outlines), and invoice-like text in Latin, digits and punctuation, and accented and CJK runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";

/** One benchmarked face: its file and what lookup paths it exercises. */
export interface BenchFont {
	/** The row label, e.g. "Inter". */
	name: string;
	bytes: Uint8Array;
}

/** The fixture folder, resolved from this file so the bundled runner finds it too. */
const FIXTURES = new URL("../src/fixtures/", import.meta.url);

/**
 * Inter (format 12 `cmap`, GPOS class-based pair kerning), Open Sans (format 4 `cmap` and a
 * `kern` table) and Source Sans Pro (CFF outlines, format 12 `cmap`, GPOS kerning).
 */
export function fonts(): BenchFont[] {
	return [
		{ name: "Inter", bytes: file("inter-regular.ttf") },
		{ name: "Open Sans", bytes: file("OpenSans/OpenSans-Regular.ttf") },
		{ name: "Source Sans Pro", bytes: file("SourceSansPro/SourceSansPro-Regular.otf") },
	];
}

/** A fixture's bytes, copied so each library gets a buffer of its own. */
function file(path: string): Uint8Array {
	return new Uint8Array(readFileSync(new URL(path, FIXTURES)));
}

/** Prose an invoice carries: addresses, line items, terms and notes. */
const LATIN = [
	"Invoice for professional services rendered during the period ending November 30.",
	"Bill to: Northwind Traders, Attn: Accounts Payable, 1200 Market Street, Suite 400",
	"Description: Web application development, code review and deployment support",
	"Payment terms: Net 30. Please include the invoice number with your remittance.",
	"Thank you for your business. Late payments are subject to a monthly service fee.",
	"Wire transfers: First National Bank, routing and account details on request.",
	"Quantity Unit price Amount Subtotal Tax Total due Balance forward Credit applied",
	"Consulting hours, architecture workshop, travel expenses, software licenses",
];

/** The numeric half of an invoice: ids, dates, amounts, rates and phone numbers. */
const DIGITS = [
	"INV-2026-00142 · PO #88-1047/B · Due 2026-12-31 · Ref: 7f3a-91c2",
	"$12,480.00 + 8.875% = $13,587.60 (incl. $1,107.60 tax); paid: $5,000.00",
	"Qty 14 × $89.95 = $1,259.30 | Qty 3 × €249.00 = €747.00 | 2 @ £19.99",
	"Tel. +1 (415) 555-0142, ext. 207 — Fax: +44 20 7946 0958 [office hours 9–17]",
	"12/01/2026–12/31/2026: 168.5 h @ $145/h; {discount: -5%}; total ≈ $23,256.13",
];

/**
 * Names and places with accents, and a few CJK and symbol characters that a Latin face maps to
 * `.notdef`, the fallback path a renderer takes before switching faces.
 */
const ACCENTED = [
	"Société Générale, 12 rue de l'Église, 75008 Paris — Zürich, Ålesund, Łódź",
	"Señora Núñez, Málaga; Herr Müller, Düsseldorf; Fru Øster, København; Čapek",
	"Crème brûlée, façade, naïve, coöperate, résumé, São Paulo, Kraków, İstanbul",
	"株式会社 東京商事 御中 · 北京市朝阳区 · 서울특별시 · ✓ Approved ★★★★☆",
];

/** The three text mixes, each joined into one run as a paragraph would be measured. */
export const TEXTS = {
	latin: LATIN.join(" "),
	digits: DIGITS.join(" "),
	accented: ACCENTED.join(" "),
} as const;

/** The size every width is measured at, in pixels per em. */
export const SIZE = 12;

/**
 * The lines a paragraph wrapper measures one by one, kept short as a laid-out line is: every
 * line of the three mixes, ten times over, about the lines of a three-page invoice.
 */
export const LINES = Array.from({ length: 10 }, () => [...LATIN, ...DIGITS, ...ACCENTED]).flat();
