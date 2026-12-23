/**
 * Every case the PDF benchmarks time, against PDFKit, pdf-lib and react-pdf: a text invoice of
 * 3, 10 and 30 pages and an A2 poster of large JPEG, PNG-with-alpha and WebP images. Each
 * library writes the same document the way its own documentation shows, and returns the file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";
import type { PDFFont, PDFImage, PDFPage } from "pdf-lib";

import fontkit from "@pdf-lib/fontkit";
import {
	Document,
	Font as ReactFont,
	Image as ReactImage,
	Page as ReactPage,
	Text as ReactText,
	View,
	renderToBuffer,
} from "@react-pdf/renderer";
import { defineCase } from "@sdxc/bench";
import { createSlicer } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { PDFDocument as PDFLibDocument, rgb } from "pdf-lib";
import PDFKit from "pdfkit";
import { createElement as h } from "react";

import { PDF } from "../src/index.js";

import type { Fonts, Row } from "./fixtures.js";

import {
	artworkWebP,
	fonts,
	invoiceRows,
	logoPNG,
	money,
	photoJPEG,
	photoPNG,
} from "./fixtures.js";

/** Letter, in points. */
const [PAGE_WIDTH, PAGE_HEIGHT] = [612, 792];

/** The page margin. */
const MARGIN = 40;

/** The table's width between the margins. */
const WIDTH = PAGE_WIDTH - 2 * MARGIN;

/** Left edges (right edges for the numbers) of the table columns. */
const COLUMNS = { description: MARGIN + 30, quantity: MARGIN + 380, unit: MARGIN + 450 };

/** The width a description wraps to. */
const DESCRIPTION_WIDTH = 300;

/** The lowest y a row may reach before the next page starts, leaving room for the footer. */
const BOTTOM = PAGE_HEIGHT - 60;

/** A2 portrait, in points. */
const [POSTER_WIDTH, POSTER_HEIGHT] = [1190.55, 1683.78];

/** The poster's copy. */
const POSTER_BODY =
	"Join us for an evening of long-form talks on building fast software without the frameworks getting in the way. Doors open at six, talks start at seven, and every session is recorded for the archive. ".repeat(
		3,
	);

/** The invoice header lines, left and right. */
const ADDRESSES = [
	["Acme Studio LLC", "1200 Market Street, Suite 400", "San Francisco, CA 94103"],
	["Bill to: Globex Corporation", "500 Industrial Way", "Springfield, OR 97477"],
];

/** What every invoice case hands its library. */
interface InvoiceInput {
	rows: Row[];
	fonts: Fonts;
	logo: Uint8Array;
}

/** What every poster case hands its library: the images it draws, by format. */
interface PosterInput {
	fonts: Fonts;
	images: Array<{ format: "jpeg" | "png" | "webp"; bytes: Uint8Array }>;
}

/**
 * The invoice with this package, laid out and drawn row by row and yielding to the event loop
 * whenever 4 ms of work have passed, so a long invoice never holds the thread for more.
 */
async function sdxcInvoice({ rows, fonts: files, logo: logoBytes }: InvoiceInput) {
	let slicer = createSlicer("pdf", { budget: 4 });
	let pdf = new PDF({ size: "letter", title: "Invoice 2026-0042", lang: "en" });
	let regular = unwrap(pdf.font(files.regular));
	let bold = unwrap(pdf.font(files.bold));
	let logo = unwrap(await pdf.image(logoBytes));
	let pages = 0;
	let page = pdf.page();
	let y = 0;
	let subtotal = 0;

	/** Starts a page with the header, and on the first page the addresses. */
	function header(): void {
		pages += 1;
		page.image(logo, { x: MARGIN, y: MARGIN, width: 96 });
		page.text("INVOICE", { x: MARGIN + WIDTH, y: MARGIN, font: bold, size: 22, align: "right" });
		y = MARGIN + 56;
		if (pages === 1) {
			ADDRESSES.forEach((lines, column) =>
				lines.forEach((line, index) =>
					page.text(line, {
						x: MARGIN + column * 300,
						y: MARGIN + 50 + index * 12,
						font: index === 0 ? bold : regular,
						size: 9,
					}),
				),
			);
			y = MARGIN + 110;
		}
		page.rect({ x: MARGIN, y, width: WIDTH, height: 16, fill: "#eef2f7" });
		page.text("Description", { x: COLUMNS.description, y: y + 4, font: bold, size: 8 });
		page.text("Amount", { x: MARGIN + WIDTH - 4, y: y + 4, font: bold, size: 8, align: "right" });
		y += 20;
	}

	header();
	for (let [index, row] of rows.entries()) {
		let paragraph = pdf.paragraph([{ text: row.description }], {
			width: DESCRIPTION_WIDTH,
			font: regular,
			size: 8,
			lineHeight: 1.15,
		});
		if (y + paragraph.height > BOTTOM) {
			footer(page, (text, x, at, align) =>
				page.text(text, { x, y: at, font: regular, size: 8, align }),
			);
			page = pdf.page();
			header();
		}
		page.text(String(index + 1), { x: MARGIN + 4, y, font: regular, size: 8 });
		let bottom = page.paragraph(paragraph, { x: COLUMNS.description, y });
		page.text(String(row.quantity), {
			x: COLUMNS.quantity,
			y,
			font: regular,
			size: 8,
			align: "right",
		});
		page.text(row.unit, { x: COLUMNS.unit, y, font: regular, size: 8, align: "right" });
		page.text(row.amount, { x: MARGIN + WIDTH - 4, y, font: regular, size: 8, align: "right" });
		subtotal += row.total;
		y = bottom + 4;
		page.line({
			from: [MARGIN, y - 2],
			to: [MARGIN + WIDTH, y - 2],
			width: 0.25,
			color: "#d0d7e2",
		});
		if (slicer.due(0)) unwrap(await slicer.yield());
	}
	page.text(`Total due ${money(subtotal)}`, {
		x: MARGIN + WIDTH - 4,
		y: y + 8,
		font: bold,
		size: 10,
		align: "right",
	});
	footer(page, (text, x, at, align) =>
		page.text(text, { x, y: at, font: regular, size: 8, align }),
	);
	return await pdf.bytes();
}

/** Draws the footer rule's text through `draw`, which each library supplies. */
function footer(
	_page: unknown,
	draw: (text: string, x: number, y: number, align: "left" | "right") => void,
): void {
	draw("Acme Studio LLC · Payment due within 30 days", MARGIN, PAGE_HEIGHT - 38, "left");
	draw("acme.example/pay", MARGIN + WIDTH, PAGE_HEIGHT - 38, "right");
}

/** The invoice with PDFKit, paginating by `heightOfString` before each row. */
async function pdfkitInvoice({ rows, fonts: files, logo }: InvoiceInput): Promise<Uint8Array> {
	let document = new PDFKit({ size: "LETTER", margin: 0, autoFirstPage: false });
	let chunks: Buffer[] = [];
	document.on("data", (chunk: Buffer) => chunks.push(chunk));
	let done = new Promise<void>((resolve) => document.on("end", () => resolve()));
	document.registerFont("regular", Buffer.from(files.regular));
	document.registerFont("bold", Buffer.from(files.bold));
	let logoBuffer = Buffer.from(logo);
	let pages = 0;
	let y = 0;
	let subtotal = 0;

	/** Writes one line of text with its top at `top`, aligned to `x` as named. */
	let text = (
		value: string,
		x: number,
		top: number,
		size: number,
		font: string,
		align = "left",
	) => {
		document.font(font).fontSize(size);
		let width = 200;
		let left = align === "right" ? x - width : x;
		document.text(value, left, top, { width, align: align as "left", lineBreak: false });
	};

	/** Starts a page with the header. */
	let header = () => {
		pages += 1;
		document.addPage();
		document.image(logoBuffer, MARGIN, MARGIN, { width: 96 });
		text("INVOICE", MARGIN + WIDTH, MARGIN, 22, "bold", "right");
		y = MARGIN + 56;
		if (pages === 1) {
			ADDRESSES.forEach((lines, column) =>
				lines.forEach((line, index) =>
					text(
						line,
						MARGIN + column * 300,
						MARGIN + 50 + index * 12,
						9,
						index ? "regular" : "bold",
					),
				),
			);
			y = MARGIN + 110;
		}
		document.rect(MARGIN, y, WIDTH, 16).fill("#eef2f7").fillColor("#000000");
		text("Description", COLUMNS.description, y + 4, 8, "bold");
		text("Amount", MARGIN + WIDTH - 4, y + 4, 8, "bold", "right");
		y += 20;
	};

	header();
	for (let [index, row] of rows.entries()) {
		document.font("regular").fontSize(8);
		let height = document.heightOfString(row.description, {
			width: DESCRIPTION_WIDTH,
			lineGap: 8 * 0.15,
		});
		if (y + height > BOTTOM) {
			footer(null, (value, x, at, align) => text(value, x, at, 8, "regular", align));
			header();
		}
		text(String(index + 1), MARGIN + 4, y, 8, "regular");
		document.font("regular").fontSize(8);
		document.text(row.description, COLUMNS.description, y, {
			width: DESCRIPTION_WIDTH,
			lineGap: 8 * 0.15,
		});
		text(String(row.quantity), COLUMNS.quantity, y, 8, "regular", "right");
		text(row.unit, COLUMNS.unit, y, 8, "regular", "right");
		text(row.amount, MARGIN + WIDTH - 4, y, 8, "regular", "right");
		subtotal += row.total;
		y += height + 4;
		document
			.moveTo(MARGIN, y - 2)
			.lineTo(MARGIN + WIDTH, y - 2)
			.lineWidth(0.25)
			.stroke("#d0d7e2");
	}
	text(`Total due ${money(subtotal)}`, MARGIN + WIDTH - 4, y + 8, 10, "bold", "right");
	footer(null, (value, x, at, align) => text(value, x, at, 8, "regular", align));
	document.end();
	await done;
	return new Uint8Array(Buffer.concat(chunks));
}

/** Greedy word wrapping with pdf-lib's measurements, which pdf-lib leaves to the caller. */
function wrapWords(value: string, font: PDFFont, size: number, width: number): string[] {
	let lines: string[] = [];
	let line = "";
	for (let word of value.split(" ")) {
		let candidate = line === "" ? word : `${line} ${word}`;
		if (line !== "" && font.widthOfTextAtSize(candidate, size) > width) {
			lines.push(line);
			line = word;
		} else line = candidate;
	}
	if (line !== "") lines.push(line);
	return lines;
}

/** The invoice with pdf-lib, wrapping descriptions itself and subsetting both fonts. */
async function pdfLibInvoice({ rows, fonts: files, logo: logoBytes }: InvoiceInput) {
	let document = await PDFLibDocument.create();
	document.registerFontkit(fontkit);
	document.setTitle("Invoice 2026-0042");
	let regular = await document.embedFont(files.regular, { subset: true });
	let bold = await document.embedFont(files.bold, { subset: true });
	let logo: PDFImage = await document.embedPng(logoBytes);
	let page: PDFPage = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
	let pages = 0;
	let y = 0;
	let subtotal = 0;

	/** Writes one line with its top at `top`, aligned to `x` as named. */
	let text = (
		value: string,
		x: number,
		top: number,
		size: number,
		font: PDFFont,
		align = "left",
	) => {
		let left = align === "right" ? x - font.widthOfTextAtSize(value, size) : x;
		page.drawText(value, { x: left, y: PAGE_HEIGHT - top - font.heightAtSize(size), size, font });
	};

	/** Starts a page with the header. */
	let header = () => {
		pages += 1;
		if (pages > 1) page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
		page.drawImage(logo, {
			x: MARGIN,
			y: PAGE_HEIGHT - MARGIN - 32,
			width: 96,
			height: 32,
		});
		text("INVOICE", MARGIN + WIDTH, MARGIN, 22, bold, "right");
		y = MARGIN + 56;
		if (pages === 1) {
			ADDRESSES.forEach((lines, column) =>
				lines.forEach((line, index) =>
					text(line, MARGIN + column * 300, MARGIN + 50 + index * 12, 9, index ? regular : bold),
				),
			);
			y = MARGIN + 110;
		}
		page.drawRectangle({
			x: MARGIN,
			y: PAGE_HEIGHT - y - 16,
			width: WIDTH,
			height: 16,
			color: rgb(0.93, 0.95, 0.97),
		});
		text("Description", COLUMNS.description, y + 4, 8, bold);
		text("Amount", MARGIN + WIDTH - 4, y + 4, 8, bold, "right");
		y += 20;
	};

	header();
	for (let [index, row] of rows.entries()) {
		let lines = wrapWords(row.description, regular, 8, DESCRIPTION_WIDTH);
		let height = lines.length * 8 * 1.15;
		if (y + height > BOTTOM) {
			footer(null, (value, x, at, align) => text(value, x, at, 8, regular, align));
			header();
		}
		text(String(index + 1), MARGIN + 4, y, 8, regular);
		lines.forEach((line, at) => text(line, COLUMNS.description, y + at * 8 * 1.15, 8, regular));
		text(String(row.quantity), COLUMNS.quantity, y, 8, regular, "right");
		text(row.unit, COLUMNS.unit, y, 8, regular, "right");
		text(row.amount, MARGIN + WIDTH - 4, y, 8, regular, "right");
		subtotal += row.total;
		y += height + 4;
		page.drawLine({
			start: { x: MARGIN, y: PAGE_HEIGHT - y + 2 },
			end: { x: MARGIN + WIDTH, y: PAGE_HEIGHT - y + 2 },
			thickness: 0.25,
			color: rgb(0.82, 0.84, 0.89),
		});
	}
	text(`Total due ${money(subtotal)}`, MARGIN + WIDTH - 4, y + 8, 10, bold, "right");
	footer(null, (value, x, at, align) => text(value, x, at, 8, regular, align));
	return await document.save();
}

/** Registers the serif pair with react-pdf once; it keeps registered fonts process-wide. */
let reactFonts = (files: Fonts) => {
	ReactFont.register({
		family: "CMU",
		fonts: [{ src: files.regularPath }, { src: files.boldPath, fontWeight: 700 }],
	});
	reactFonts = () => {};
};

/** The invoice with react-pdf: a fixed header and footer, rows wrapping across pages. */
async function reactInvoice({ rows, fonts: files, logo }: InvoiceInput): Promise<Uint8Array> {
	reactFonts(files);
	let small = { fontSize: 8, lineHeight: 1.15 };
	let subtotal = rows.reduce((sum, row) => sum + row.total, 0);
	let headerRow = h(
		View,
		{ fixed: true, style: { marginBottom: 4 } },
		h(ReactImage, { src: { data: Buffer.from(logo), format: "png" }, style: { width: 96 } }),
		h(ReactText, { style: { fontSize: 22, fontWeight: 700, textAlign: "right" } }, "INVOICE"),
		h(
			View,
			{ style: { flexDirection: "row", backgroundColor: "#eef2f7", padding: 4, marginTop: 8 } },
			h(ReactText, { style: { ...small, fontWeight: 700, width: 380 } }, "Description"),
			h(
				ReactText,
				{ style: { ...small, fontWeight: 700, flexGrow: 1, textAlign: "right" } },
				"Amount",
			),
		),
	);
	let addresses = h(
		View,
		{ style: { flexDirection: "row", marginBottom: 8 } },
		...ADDRESSES.map((lines) =>
			h(
				View,
				{ style: { width: 300 } },
				...lines.map((line) => h(ReactText, { style: { fontSize: 9 } }, line)),
			),
		),
	);
	let body = rows.map((row, index) =>
		h(
			View,
			{
				key: index,
				wrap: false,
				style: { flexDirection: "row", borderBottom: "0.25pt solid #d0d7e2", paddingVertical: 2 },
			},
			h(ReactText, { style: { ...small, width: 30 } }, String(index + 1)),
			h(ReactText, { style: { ...small, width: DESCRIPTION_WIDTH } }, row.description),
			h(ReactText, { style: { ...small, width: 50, textAlign: "right" } }, String(row.quantity)),
			h(ReactText, { style: { ...small, width: 70, textAlign: "right" } }, row.unit),
			h(ReactText, { style: { ...small, flexGrow: 1, textAlign: "right" } }, row.amount),
		),
	);
	let document = h(
		Document,
		{ title: "Invoice 2026-0042", language: "en" },
		h(
			ReactPage,
			{ size: "LETTER", style: { padding: MARGIN, paddingBottom: 60, fontFamily: "CMU" } },
			headerRow,
			addresses,
			...body,
			h(
				ReactText,
				{ style: { fontSize: 10, fontWeight: 700, textAlign: "right", marginTop: 8 } },
				`Total due ${money(subtotal)}`,
			),
			h(
				ReactText,
				{ fixed: true, style: { position: "absolute", bottom: 38, left: MARGIN, fontSize: 8 } },
				"Acme Studio LLC · Payment due within 30 days",
			),
		),
	);
	return new Uint8Array(await renderToBuffer(document));
}

/** The boxes the poster's images fill, top to bottom, each 520 points wide. */
function posterSlots(count: number): Array<{ x: number; y: number; width: number }> {
	return Array.from({ length: count }, (_, index) => ({
		x: 60 + (index % 2) * 560,
		y: 260 + Math.floor(index / 2) * 420,
		width: 520,
	}));
}

/**
 * The poster with this package: every image goes through `pdf.image()` whatever its format,
 * all read at once so their compression runs side by side.
 */
async function sdxcPoster({ fonts: files, images }: PosterInput): Promise<Uint8Array> {
	let pdf = new PDF({ size: [POSTER_WIDTH, POSTER_HEIGHT], title: "Fast Software Night" });
	let regular = unwrap(pdf.font(files.regular));
	let bold = unwrap(pdf.font(files.bold));
	let page = pdf.page();
	page.text("Fast Software Night", { x: 60, y: 80, font: bold, size: 72 });
	let slots = posterSlots(images.length);
	let read = await Promise.all(images.map(({ bytes }) => pdf.image(bytes)));
	for (let [index, image] of read.entries()) {
		if (isFailure(image)) throw image.error;
		let slot = slots[index] ?? { x: 0, y: 0, width: 0 };
		page.image(image.data, { ...slot, height: 360 });
	}
	let body = pdf.paragraph([{ text: POSTER_BODY }], { width: 1070, font: regular, size: 18 });
	page.paragraph(body, { x: 60, y: 1320 });
	return await pdf.bytes();
}

/** The poster with PDFKit, which reads JPEG and PNG and refuses WebP. */
async function pdfkitPoster({ fonts: files, images }: PosterInput): Promise<Uint8Array> {
	if (images.some(({ format }) => format === "webp")) throw new Error("PDFKit cannot read WebP");
	let document = new PDFKit({ size: [POSTER_WIDTH, POSTER_HEIGHT], margin: 0 });
	let chunks: Buffer[] = [];
	document.on("data", (chunk: Buffer) => chunks.push(chunk));
	let done = new Promise<void>((resolve) => document.on("end", () => resolve()));
	document.registerFont("regular", Buffer.from(files.regular));
	document.registerFont("bold", Buffer.from(files.bold));
	document.font("bold").fontSize(72).text("Fast Software Night", 60, 80, { lineBreak: false });
	let slots = posterSlots(images.length);
	for (let [index, { bytes }] of images.entries()) {
		let slot = slots[index] ?? { x: 0, y: 0, width: 0 };
		document.image(Buffer.from(bytes), slot.x, slot.y, { width: slot.width, height: 360 });
	}
	document.font("regular").fontSize(18).text(POSTER_BODY, 60, 1320, { width: 1070 });
	document.end();
	await done;
	return new Uint8Array(Buffer.concat(chunks));
}

/** The poster with pdf-lib, which reads JPEG and PNG and refuses WebP. */
async function pdfLibPoster({ fonts: files, images }: PosterInput): Promise<Uint8Array> {
	if (images.some(({ format }) => format === "webp")) throw new Error("pdf-lib cannot read WebP");
	let document = await PDFLibDocument.create();
	document.registerFontkit(fontkit);
	let regular = await document.embedFont(files.regular, { subset: true });
	let bold = await document.embedFont(files.bold, { subset: true });
	let page = document.addPage([POSTER_WIDTH, POSTER_HEIGHT]);
	page.drawText("Fast Software Night", { x: 60, y: POSTER_HEIGHT - 150, size: 72, font: bold });
	let slots = posterSlots(images.length);
	for (let [index, { format, bytes }] of images.entries()) {
		let image = format === "jpeg" ? await document.embedJpg(bytes) : await document.embedPng(bytes);
		let slot = slots[index] ?? { x: 0, y: 0, width: 0 };
		page.drawImage(image, {
			x: slot.x,
			y: POSTER_HEIGHT - slot.y - 360,
			width: slot.width,
			height: 360,
		});
	}
	wrapWords(POSTER_BODY, regular, 18, 1070).forEach((line, index) =>
		page.drawText(line, { x: 60, y: POSTER_HEIGHT - 1340 - index * 22, size: 18, font: regular }),
	);
	return await document.save();
}

/**
 * The poster with react-pdf. It logs and drops a WebP instead of failing, leaving the slot
 * empty, so the WebP rows count as unsupported rather than timing a poster without its image.
 */
async function reactPoster({ fonts: files, images }: PosterInput): Promise<Uint8Array> {
	if (images.some(({ format }) => format === "webp")) throw new Error("react-pdf drops WebP");
	reactFonts(files);
	let slots = posterSlots(images.length);
	let document = h(
		Document,
		{ title: "Fast Software Night" },
		h(
			ReactPage,
			{ size: [POSTER_WIDTH, POSTER_HEIGHT], style: { fontFamily: "CMU" } },
			h(
				ReactText,
				{ style: { position: "absolute", left: 60, top: 80, fontSize: 72, fontWeight: 700 } },
				"Fast Software Night",
			),
			...images.map(({ format, bytes }, index) => {
				let slot = slots[index] ?? { x: 0, y: 0, width: 0 };
				return h(ReactImage, {
					key: index,
					src: { data: Buffer.from(bytes), format: format === "jpeg" ? "jpg" : "png" },
					style: {
						position: "absolute",
						left: slot.x,
						top: slot.y,
						width: slot.width,
						height: 360,
					},
				});
			}),
			h(
				ReactText,
				{ style: { position: "absolute", left: 60, top: 1320, width: 1070, fontSize: 18 } },
				POSTER_BODY,
			),
		),
	);
	return new Uint8Array(await renderToBuffer(document));
}

/** An invoice of about `pages` letter pages, drawn by every library. */
function invoiceCase(pages: number): BenchCase {
	return defineCase({
		name: `invoice, ${pages} pages`,
		encodes: true,
		input: async (): Promise<InvoiceInput> => ({
			rows: invoiceRows(pages),
			fonts: fonts(),
			logo: await logoPNG(),
		}),
		libraries: [
			{ name: "@sdxc/pdf", run: sdxcInvoice },
			{ name: "PDFKit", package: "pdfkit", run: pdfkitInvoice },
			{ name: "pdf-lib", package: "pdf-lib", run: pdfLibInvoice },
			{ name: "react-pdf", package: "@react-pdf/renderer", run: reactInvoice },
		],
	});
}

/** Resolves on the event loop's next turn. */
function turn(): Promise<void> {
	return new Promise((resolve) => setImmediate(resolve));
}

/** How many times one call draws the JPEG poster, which takes this package about 1 ms. */
const JPEG_TIMES = 10;

/**
 * Draws with `draw` `times` times in sequence, returning the last file. Two turns of the event
 * loop separate two draws, since timers run between the first and the second, so the longest
 * block a call records is one document's.
 */
function repeated(draw: (input: PosterInput) => Promise<Uint8Array>, times: number) {
	return async (input: PosterInput): Promise<Uint8Array> => {
		let file = await draw(input);
		for (let done = 1; done < times; done++) {
			await turn();
			await turn();
			file = await draw(input);
		}
		return file;
	};
}

/**
 * An A2 poster drawing `images()`, with a headline and a paragraph of copy, `times` times per
 * call.
 */
function posterCase(
	name: string,
	images: () => Promise<PosterInput["images"]>,
	times = 1,
): BenchCase {
	return defineCase({
		name,
		encodes: true,
		input: async (): Promise<PosterInput> => ({ fonts: fonts(), images: await images() }),
		libraries: [
			{ name: "@sdxc/pdf", run: repeated(sdxcPoster, times) },
			{ name: "PDFKit", package: "pdfkit", run: repeated(pdfkitPoster, times) },
			{ name: "pdf-lib", package: "pdf-lib", run: repeated(pdfLibPoster, times) },
			{ name: "react-pdf", package: "@react-pdf/renderer", run: repeated(reactPoster, times) },
		],
	});
}

/** The JPEG and PNG of the poster, 4000×3000 and 3000×2000. */
async function posterImages(): Promise<PosterInput["images"]> {
	return [
		{ format: "jpeg", bytes: await photoJPEG(4000, 3000) },
		{ format: "png", bytes: await photoPNG(3000, 2000) },
	];
}

/** Invoices of 3, 10 and 30 pages, then posters of each image format and of all three. */
export const SUITE: Suite = {
	layout: "tables",
	external: ["pdfkit", "pdf-lib", "@pdf-lib/fontkit", "@react-pdf/renderer", "react"],
	blocking: true,
	cases: [
		invoiceCase(3),
		invoiceCase(10),
		invoiceCase(30),
		posterCase(
			`poster, 4000×3000 JPEG ×${JPEG_TIMES}`,
			async () => (await posterImages()).slice(0, 1),
			JPEG_TIMES,
		),
		posterCase("poster, 3000×2000 PNG with alpha", async () => (await posterImages()).slice(1)),
		posterCase("poster, 2400×1029 lossy WebP", async () => [
			{ format: "webp", bytes: artworkWebP() },
		]),
		posterCase("poster, JPEG + PNG + WebP", async () => [
			...(await posterImages()),
			{ format: "webp", bytes: artworkWebP() },
		]),
	],
};
