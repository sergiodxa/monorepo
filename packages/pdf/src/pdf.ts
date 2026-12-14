/**
 * The document: one configured `PDF` registers fonts and images, lays out paragraphs, hands
 * out pages to draw on, and writes everything as a PDF 1.7 file. Output depends only on the
 * calls made, so the same calls with the same `createdAt` write the same bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageCodec } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { createSlicer } from "@sdxc/image";
import { isSuccess } from "@sdxc/result";

import type { Canvas } from "./canvas.js";
import type { Color as ColorValue } from "./color.js";
import type { EmbeddedFont } from "./font.js";
import type {
	EmbeddedImage,
	ImageOptions as ImageBox,
	ImageSource as ImageSourceValue,
	LoadOptions,
} from "./image.js";
import type { LinkBox as LinkArea } from "./link.js";
import type { Ref } from "./objects.js";
import type { Page as PageClass } from "./page.js";
import type {
	Paragraph as ParagraphClass,
	ParagraphOptions as ParagraphStyle,
	Run as RunValue,
} from "./paragraph.js";
import type { PDFError } from "./pdf-error.js";
import type { LineOptions as LineStyle, RectOptions as RectStyle } from "./shapes.js";
import type { TextOptions as TextStyle } from "./text.js";

import { embedFont } from "./font.js";
import { loadImage } from "./image.js";
import { linkAnnotation } from "./link.js";
import { Name, ObjectTable, Text, concat, deflate, writeFile } from "./objects.js";
import { Page } from "./page.js";
import { layoutParagraph } from "./paragraph.js";

/** Page sizes by name, in points, portrait. */
const PAGE_SIZES = {
	letter: [612, 792],
	legal: [612, 1008],
	a4: [595.28, 841.89],
	a5: [419.53, 595.28],
} as const;

/** The `Producer` every document names in its information dictionary. */
const PRODUCER = "@sdxc/pdf";

/** Encodes page content, which is ASCII since names and strings escape everything else. */
const ENCODER = new TextEncoder();

/**
 * A PDF document drawn through explicit calls: register fonts and images, add pages, place
 * text, shapes and images on them, then read the file with `stream()` or `bytes()`. The
 * package places nothing on its own and never adds a page by itself.
 *
 * @example let pdf = new PDF({ size: "a4", title: "Invoice" }); let page = pdf.page();
 */
export class PDF {
	#options: PDF.Options;
	#fonts: EmbeddedFont[] = [];
	/** Images by the order `image()` was called in, which names them and orders their objects. */
	#images: (EmbeddedImage | undefined)[] = [];
	#pages: Canvas[] = [];

	/**
	 * @param options - Default page size and the document's metadata.
	 */
	constructor(options: PDF.Options = {}) {
		this.#options = options;
	}

	/**
	 * Registers a TrueType font for embedding. A font is written into the file only when some
	 * page draws with it.
	 *
	 * @param bytes - A `.ttf` file.
	 * @returns The font, or a `PDFError` when it cannot be read or its license forbids embedding.
	 * @example let regular = pdf.font(await file.bytes()); if (isFailure(regular)) return regular;
	 */
	font(bytes: Uint8Array): Result<PDF.Font, PDFError> {
		let result = embedFont(bytes, `F${this.#fonts.length + 1}`);
		if (isSuccess(result)) this.#fonts.push(result.data);
		return result;
	}

	/**
	 * Reads a JPEG, PNG or WebP file, or pixels already decoded, for drawing. A JPEG passes
	 * through unchanged; a lossy WebP is written as a JPEG at `options.quality`; anything else
	 * is compressed without loss, on a thread for a large image and sliced inline otherwise. An
	 * image is written into the file once however many pages draw it.
	 *
	 * @param source - The image file, or a `DecodedImage` from `@sdxc/image` to reuse its pixels.
	 * @param options - The JPEG quality for a lossy WebP or a `DecodedImage`, `maxDpi`, `signal`.
	 * @returns The image with its pixel size, or a `PDFError` naming why it cannot be used.
	 * @example let photo = await pdf.image(await file.bytes(), { quality: 85 });
	 * @example let poster = await pdf.image(bytes, { maxDpi: 300 });
	 */
	async image(
		source: PDF.ImageSource,
		options: PDF.ImageReadOptions = {},
	): Promise<Result<PDF.Image, PDFError>> {
		let index = this.#images.length;
		this.#images.push(undefined);
		let result = await loadImage(source, `Im${index + 1}`, options, this.#options.thread);
		if (isSuccess(result)) this.#images[index] = result.data;
		return result;
	}

	/**
	 * Wraps runs of text to a width without drawing them, so the caller can read the height
	 * and split it at a page break before placing it with `page.paragraph()`.
	 *
	 * @param runs - The text, each run optionally overriding the font, size, color or adding a link.
	 * @param options - Width and the style runs inherit.
	 */
	paragraph(runs: PDF.Run[], options: PDF.ParagraphOptions): PDF.Paragraph {
		return layoutParagraph(runs, options);
	}

	/**
	 * Appends a page and returns it for drawing.
	 *
	 * @param options - The page's own size, overriding the document's.
	 */
	page(options: PDF.PageOptions = {}): PDF.Page {
		let [width, height] = dimensions(options.size ?? this.#options.size ?? "letter");
		let canvas: Canvas = {
			width,
			height,
			ops: [],
			fonts: new Set(),
			images: new Set(),
			extents: new Map(),
			links: [],
		};
		this.#pages.push(canvas);
		return new Page(canvas);
	}

	/**
	 * The finished document as a stream, for a `Response` body. Each object is a chunk of its
	 * own, so the file is never copied into one buffer.
	 */
	stream(): ReadableStream<Uint8Array<ArrayBuffer>> {
		let chunks: Uint8Array<ArrayBuffer>[] | undefined;
		let index = 0;
		return new ReadableStream<Uint8Array<ArrayBuffer>>({
			pull: async (controller) => {
				chunks ??= await this.#write();
				let chunk = chunks[index++];
				if (chunk === undefined) controller.close();
				else controller.enqueue(chunk);
			},
		});
	}

	/** The finished document's bytes. Reflects every page as drawn when it is called. */
	async bytes(): Promise<Uint8Array<ArrayBuffer>> {
		return concat(await this.#write());
	}

	/**
	 * Writes the document as the chunks of its file. Fonts are subset first, so page content
	 * can name the embedded glyph ids; images a `maxDpi` caps are scaled together; each page's
	 * content is built in turn with a yield whenever the budget is spent, and every deflate runs
	 * alongside the rest.
	 */
	async #write(): Promise<Uint8Array<ArrayBuffer>[]> {
		let table = new ObjectTable();
		let catalog = table.allocate();
		let pages = table.allocate();
		let info = table.allocate();
		let slicer = createSlicer("pdf");

		let usedFonts = new Set(this.#pages.flatMap((page) => [...page.fonts]));
		let fontRefs = new Map<EmbeddedFont, Ref>();
		for (let font of this.#fonts) {
			if (usedFonts.has(font)) fontRefs.set(font, await font.write(table));
		}
		let extents = new Map<EmbeddedImage, number>();
		for (let page of this.#pages) {
			for (let [image, extent] of page.extents) {
				extents.set(image, Math.max(extents.get(image) ?? 0, extent));
			}
		}
		let drawn = new Set(this.#pages.flatMap((page) => [...page.images]));
		let used = this.#images.filter(
			(image): image is EmbeddedImage => image !== undefined && drawn.has(image),
		);
		let samples = await Promise.all(
			used.map((image) => image.samples(extents.get(image) ?? 0, this.#options.thread)),
		);
		let imageRefs = new Map<EmbeddedImage, Ref>();
		for (let [index, image] of used.entries()) {
			imageRefs.set(image, image.write(table, samples[index]));
		}

		let contents: Promise<Uint8Array>[] = [];
		for (let page of this.#pages) {
			let content = page.ops.map((op) => (typeof op === "string" ? op : op())).join("\n");
			contents.push(deflate(ENCODER.encode(content)));
			if (slicer.due(0)) await slicer.yield();
		}
		let compressed = await Promise.all(contents);

		let kids: Ref[] = [];
		for (let [index, page] of this.#pages.entries()) {
			let ref = table.allocate();
			kids.push(ref);
			let contentRef = table.add({
				dict: { Filter: new Name("FlateDecode") },
				data: compressed[index] ?? new Uint8Array(0),
			});
			let annots = page.links.map((area) => table.add(linkAnnotation(area)));
			let fonts = Object.fromEntries([...page.fonts].map((f) => [f.resource, fontRefs.get(f)]));
			let images = Object.fromEntries([...page.images].map((i) => [i.resource, imageRefs.get(i)]));
			table.set(ref, {
				Type: new Name("Page"),
				Parent: pages,
				MediaBox: [0, 0, page.width, page.height],
				Resources: {
					Font: page.fonts.size > 0 ? fonts : undefined,
					XObject: page.images.size > 0 ? images : undefined,
				},
				Contents: contentRef,
				Annots: annots.length > 0 ? annots : undefined,
			});
		}

		table.set(pages, { Type: new Name("Pages"), Kids: kids, Count: kids.length });
		let { title, author, subject, keywords, lang, createdAt } = this.#options;
		table.set(catalog, {
			Type: new Name("Catalog"),
			Pages: pages,
			Lang: lang === undefined ? undefined : new Text(lang),
			ViewerPreferences: title === undefined ? undefined : { DisplayDocTitle: true },
		});
		let date = createdAt === undefined ? undefined : new Text(pdfDate(createdAt));
		table.set(info, {
			Title: title === undefined ? undefined : new Text(title),
			Author: author === undefined ? undefined : new Text(author),
			Subject: subject === undefined ? undefined : new Text(subject),
			Keywords: keywords === undefined ? undefined : new Text(keywords.join(", ")),
			Producer: new Text(PRODUCER),
			CreationDate: date,
			ModDate: date,
		});
		return writeFile(table, catalog, info);
	}
}

/**
 * A page size in points.
 *
 * @param size - A named size or `[width, height]`.
 */
function dimensions(size: PDF.Size): [number, number] {
	if (typeof size === "string") return [...PAGE_SIZES[size]];
	return [size[0], size[1]];
}

/**
 * A date as PDF writes it, `D:YYYYMMDDHHmmSSZ`, in UTC so the bytes never depend on the
 * machine's time zone.
 *
 * @param date - The moment.
 */
function pdfDate(date: Date): string {
	let pad = (value: number) => String(value).padStart(2, "0");
	return [
		"D:",
		date.getUTCFullYear(),
		pad(date.getUTCMonth() + 1),
		pad(date.getUTCDate()),
		pad(date.getUTCHours()),
		pad(date.getUTCMinutes()),
		pad(date.getUTCSeconds()),
		"Z",
	].join("");
}

/** The types a `PDF` takes and returns. */
export namespace PDF {
	/** A named page size, or `[width, height]` in points. */
	export type Size = keyof typeof PAGE_SIZES | [number, number];

	/** The document's default page size and metadata. */
	export interface Options {
		/**
		 * The size of every page that sets none of its own.
		 * @default "letter"
		 */
		size?: Size;
		title?: string;
		author?: string;
		subject?: string;
		keywords?: string[];
		/** The document's language as a BCP 47 tag (`"en"`, `"es-AR"`), for screen readers. */
		lang?: string;
		/** Written as the creation and modification date; omitted, the file carries no date and stays byte-stable. */
		createdAt?: Date;
		/**
		 * Where image work runs, in `pdf.image()` and in a `maxDpi` downscale when the file is
		 * written. Unset, an image of a quarter megapixel or more goes to the shared pool from
		 * `@sdxc/threads`; `false` keeps it here in slices, `true` sends every image to the
		 * shared pool, and a `Pool` to that pool. Cloudflare Workers run every image here.
		 */
		thread?: ImageCodec.Thread;
	}

	/** How `pdf.image()` writes a source it compresses itself. */
	export type ImageReadOptions = LoadOptions;
	/** What `pdf.image()` reads: a file's bytes, or a `DecodedImage` from `@sdxc/image`. */
	export type ImageSource = ImageSourceValue;

	/** What `pdf.page()` accepts. */
	export interface PageOptions {
		size?: Size;
	}

	/** A `#rrggbb` color. */
	export type Color = ColorValue;
	/** A font registered with `pdf.font()`, which measures text with the metrics it draws with. */
	export type Font = EmbeddedFont;
	/** An image read by `pdf.image()`, with its size in pixels. */
	export type Image = EmbeddedImage;
	/** A page from `pdf.page()`. */
	export type Page = PageClass;
	/** A paragraph from `pdf.paragraph()`, with its lines and height measured. */
	export type Paragraph = ParagraphClass;
	/** A span of a paragraph in its own font, size, color or link. */
	export type Run = RunValue;
	/** The width and inherited style of a paragraph. */
	export type ParagraphOptions = ParagraphStyle;
	/** Where `page.text()` draws a line. */
	export type TextOptions = TextStyle;
	/** What `page.line()` strokes. */
	export type LineOptions = LineStyle;
	/** What `page.rect()` paints. */
	export type RectOptions = RectStyle;
	/** Where `page.image()` draws an image. */
	export type ImageOptions = ImageBox;
	/** The area `page.link()` makes clickable. */
	export type LinkBox = LinkArea;
}
