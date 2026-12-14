/**
 * The resumable JPEG decoder: bytes are pushed in as they arrive, and each `step` does one unit
 * of work — a marker segment, a row of MCUs, or a row of output — so a caller can yield between
 * units and write each row of pixels as soon as it is final.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageError, ImageInfo } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { exifTiff, readExifOrientation } from "@sdxc/image";
import { success } from "@sdxc/result";

import type { ReaderSnapshot } from "./bit-reader.js";
import type { Frame, Tables } from "./frame.js";
import type { JPEG } from "./jpeg.js";
import type { ColorTransform, Output } from "./output.js";
import type { ScanState } from "./scan.js";
import type { SequentialScan } from "./sequential.js";

import { BitReader } from "./bit-reader.js";
import { fail } from "./error.js";
import {
	allocateCoefficients,
	createTables,
	isFrameMarker,
	parseFrame,
	parseHuffman,
	parseQuantization,
	parseScan,
} from "./frame.js";
import { inverseDCT } from "./idct.js";
import { END_OF_IMAGE, START_OF_SCAN, hex, readSegment } from "./markers.js";
import { createOutput, slotOffset, writeRows } from "./output.js";
import { decodeScanRow, startScan } from "./scan.js";
import { createSequentialScan, decodeSequentialRow, isSequentialWhole } from "./sequential.js";
import { sniff } from "./sniff.js";

/** The most scans one file may hold, bounding the work a forged progressive file causes. */
const MAX_SCANS = 1000;

/** The identifier that opens an `APP2` segment carrying a piece of an ICC profile. */
const ICC_TAG = "ICC_PROFILE\0";

/** The identifier that opens an `APP1` segment carrying an XMP packet. */
const XMP_TAG = "http://ns.adobe.com/xap/1.0/\0";

/** Component identifiers `R`, `G`, `B`, which mark an RGB file that has no `APP14`. */
const RGB_IDENTIFIERS = [0x52, 0x47, 0x42];

/**
 * What one `step` did: read a segment (`"progress"`), read the frame header (`"header"`), made
 * more rows writable (`"rows"`), needs bytes that have not arrived (`"more"`), or finished.
 */
export type Step = "progress" | "header" | "rows" | "more" | "done";

/** Where the decoder is in the file. */
type Phase = "markers" | "sequential" | "scan" | "reconstruct" | "done";

/** Pushes bytes through a JPEG and hands back rows of pixels as they become final. */
export class Decoder {
	/** The bytes that have arrived, at the start of a buffer that grows as they do. */
	bytes: Uint8Array;
	/** How many bytes of `bytes` have arrived. */
	length: number;
	/** Whether every byte of the file has arrived. */
	final = false;
	frame: Frame | undefined;
	orientation: JPEG.Orientation | undefined;
	/**
	 * Whether a four-component frame's rows are written as C, M, Y, K ink (0 none, 255 full)
	 * rather than RGB, for a caller converting them through the file's ICC profile. Set it
	 * before the first scan, once the `"header"` step has reported the frame.
	 */
	ink = false;
	#exif: Uint8Array | undefined;
	#xmp: Uint8Array | undefined;
	/** The `APP2` pieces of the ICC profile by sequence number, and how many there are. */
	#iccPieces: Uint8Array[] = [];
	#iccCount = 0;
	/** MCU rows whose pixels may be written. */
	ready = 0;
	/** MCU rows whose pixels have been written. */
	written = 0;
	/** Pixels the last `step` covered, which a slicer counts toward its budget. */
	work = 0;
	#position = 2;
	#phase: Phase = "markers";
	#tables: Tables = createTables();
	#restartInterval = 0;
	#adobeTransform: number | undefined;
	#jfif = false;
	#scans = 0;
	#output: Output | undefined;
	#reader: BitReader | undefined;
	#sequential: SequentialScan | undefined;
	#scan: ScanState | undefined;
	/** The next MCU row the current scan or reconstruction works on. */
	#row = 0;
	#snapshot: ReaderSnapshot = { position: 0, buffer: 0, count: 0, padding: 0, marker: -1 };
	#predictions = new Int32Array(4);
	/** Whether the whole-frame sequential scan has been read, so later scans are skipped. */
	#complete = false;
	/** Whether `bytes` is the decoder's own buffer rather than the first chunk pushed. */
	#owned = false;

	/** The caller's limit, checked against the `SOFn` frame before it is allocated. */
	#maxPixels: number;

	/**
	 * Starts with no bytes; {@link push} them as they arrive and {@link end} the file.
	 *
	 * @param maxPixels - The largest frame to decode
	 */
	constructor(maxPixels: number) {
		this.bytes = new Uint8Array(0);
		this.length = 0;
		this.#maxPixels = maxPixels;
	}

	/**
	 * Appends bytes that arrived. The first chunk is read in place, so a whole file costs no
	 * copy; later ones go into a buffer of the decoder's own that grows by doubling.
	 */
	push(chunk: Uint8Array): void {
		if (chunk.length === 0) return;
		let needed = this.length + chunk.length;
		if (this.length === 0) this.bytes = chunk;
		else {
			if (!this.#owned || needed > this.bytes.length) {
				let grown = new Uint8Array(Math.max(needed, this.bytes.length * 2, 1 << 16));
				grown.set(this.bytes.subarray(0, this.length));
				this.bytes = grown;
				this.#owned = true;
			}
			this.bytes.set(chunk, this.length);
		}
		this.length = needed;
		if (this.#reader) {
			this.#reader.bytes = this.bytes;
			this.#reader.limit = needed;
		}
	}

	/** Marks the end of the file. */
	end(): void {
		this.final = true;
		if (this.#reader) this.#reader.final = true;
	}

	/** Does one unit of work. */
	step(): Result<Step, ImageError> {
		let phase = this.#phase;
		let frame = this.frame;
		this.work = frame && phase !== "markers" ? frame.width * this.mcuHeight : 0;
		if (phase === "sequential") return this.#sequentialRow();
		if (phase === "scan") return this.#scanRow();
		if (phase === "reconstruct") return this.#reconstructRow();
		if (phase === "done") return success("done");
		return this.#segment();
	}

	/**
	 * Writes MCU row `this.written` into `target`, whose first row is image row `targetRow`,
	 * and counts it written; call while `written < ready`, before the next `step`.
	 *
	 * @returns The image rows written
	 */
	write(target: Uint8ClampedArray, target32: Uint32Array, targetRow: number): number {
		let output = this.#output;
		if (!output) return 0;
		let rows = writeRows(output, this.written, target, target32, targetRow);
		this.written += 1;
		return rows;
	}

	/** Image rows per MCU row, once the frame header has been read. */
	get mcuHeight(): number {
		return (this.frame?.maxVertical ?? 1) * 8;
	}

	/** Reads one marker segment, or reports that its bytes have not all arrived. */
	#segment(): Result<Step, ImageError> {
		if (this.length < 3 && !this.final) return success("more");
		if (this.#position === 2 && !sniff(this.bytes))
			return fail("format", "The bytes do not start with the JPEG SOI marker");
		let bytes = this.bytes.subarray(0, this.length);
		let segment = readSegment(bytes, this.#position);
		if (segment.status === "failure") {
			if (!this.final && segment.error.code === "truncated") return success("more");
			if (this.#endsEarly()) return this.#finish();
			return segment;
		}
		let { marker, payload, end } = segment.data;
		if (marker === END_OF_IMAGE) return this.#finish();
		if (marker === START_OF_SCAN) return this.#startScan(payload, end);
		let hadFrame = this.frame !== undefined;
		let applied = this.#apply(marker, payload);
		if (applied.status === "failure") return applied;
		this.#position = end;
		return success(!hadFrame && this.frame ? "header" : "progress");
	}

	/** Records what one segment defines; application segments the decoder has no use for are skipped. */
	#apply(marker: number, payload: Uint8Array): Result<null, ImageError> {
		if (isFrameMarker(marker)) {
			if (this.frame) return fail("corrupt", "The file holds a second SOF frame header");
			let frame = parseFrame(marker, payload, this.#maxPixels);
			if (frame.status === "failure") return frame;
			this.frame = frame.data;
			return success(null);
		}
		if (marker === 0xc4) return parseHuffman(payload, this.#tables);
		if (marker === 0xdb) return parseQuantization(payload, this.#tables);
		if (marker === 0xdd) {
			if (payload.length !== 2) return fail("corrupt", "The DRI segment is not 2 bytes long");
			this.#restartInterval = ((payload[0] ?? 0) << 8) | (payload[1] ?? 0);
			return success(null);
		}
		if (marker === 0xd8) return fail("corrupt", "A second SOI marker inside the image");
		if (marker === 0xde || marker === 0xdf)
			return fail("unsupported", `Hierarchical JPEG (FF${hex(marker)})`);
		let tag = String.fromCharCode(...payload.subarray(0, 5));
		if (marker === 0xe0 && tag === "JFIF\0") this.#jfif = true;
		if (marker === 0xe1) this.#readApp1(payload);
		if (marker === 0xe2) this.#readIccPiece(payload);
		if (marker === 0xee && tag === "Adobe" && payload.length >= 12)
			this.#adobeTransform = payload[11];
		return success(null);
	}

	/**
	 * The Exif, ICC and XMP blocks the segments read so far carry. An ICC profile split over
	 * `APP2` segments is joined in sequence order, and left out while a piece is missing.
	 */
	metadata(): ImageInfo.Metadata {
		let metadata: ImageInfo.Metadata = {};
		if (this.#exif) metadata.exif = this.#exif;
		let icc = this.#icc();
		if (icc) metadata.icc = icc;
		if (this.#xmp) metadata.xmp = this.#xmp;
		return metadata;
	}

	/** Takes the first Exif block, and its orientation, and the first XMP packet from `APP1`. */
	#readApp1(payload: Uint8Array): void {
		if (!this.#exif) {
			let tiff = exifTiff(payload);
			if (tiff && tiff.byteOffset > payload.byteOffset) {
				this.#exif = tiff.slice();
				this.orientation = readExifOrientation(tiff);
			}
		}
		if (!this.#xmp && startsWith(payload, XMP_TAG)) {
			this.#xmp = payload.slice(XMP_TAG.length);
		}
	}

	/** Keeps one `APP2` piece of the ICC profile; a piece that disagrees on the count is dropped. */
	#readIccPiece(payload: Uint8Array): void {
		if (!startsWith(payload, ICC_TAG) || payload.length < ICC_TAG.length + 2) return;
		let sequence = payload[ICC_TAG.length] ?? 0;
		let count = payload[ICC_TAG.length + 1] ?? 0;
		if (sequence < 1 || sequence > count) return;
		if (this.#iccCount === 0) this.#iccCount = count;
		if (count !== this.#iccCount || this.#iccPieces[sequence - 1]) return;
		this.#iccPieces[sequence - 1] = payload.slice(ICC_TAG.length + 2);
	}

	/** The ICC profile joined from its pieces, once every one has arrived. */
	#icc(): Uint8Array | undefined {
		let pieces: Uint8Array[] = [];
		for (let index = 0; index < this.#iccCount; index++) {
			let piece = this.#iccPieces[index];
			if (!piece) return undefined;
			pieces.push(piece);
		}
		if (pieces.length === 0) return undefined;
		if (pieces.length === 1) return pieces[0];
		let joined = new Uint8Array(pieces.reduce((total, piece) => total + piece.length, 0));
		let offset = 0;
		for (let piece of pieces) {
			joined.set(piece, offset);
			offset += piece.length;
		}
		return joined;
	}

	/** Parses an `SOS` header and sets up the decoding of its data. */
	#startScan(payload: Uint8Array, end: number): Result<Step, ImageError> {
		let frame = this.frame;
		if (!frame) return fail("corrupt", "An SOS scan comes before the SOF frame header");
		if (!this.#canStart(frame, payload)) return success("more");
		this.#scans += 1;
		if (this.#scans > MAX_SCANS)
			return fail("corrupt", `The file holds more than ${MAX_SCANS} scans`);
		let scan = parseScan(payload, frame, this.#tables);
		if (scan.status === "failure") return scan;
		let reader = new BitReader(this.bytes, end, this.length, this.final);
		this.#reader = reader;
		this.#row = 0;
		this.#position = end;
		if (this.#complete) return this.#skipScan();
		if (this.#scans === 1 && isSequentialWhole(frame, scan.data)) {
			let output = createOutput(frame, this.#colorTransform(frame), this.ink);
			this.#output = output;
			this.#sequential = createSequentialScan(
				frame,
				scan.data,
				reader,
				output,
				this.#restartInterval,
			);
			this.#phase = "sequential";
			return success("progress");
		}
		allocateCoefficients(frame);
		this.#scan = startScan(frame, scan.data, reader, this.#restartInterval);
		this.#phase = "scan";
		return success("progress");
	}

	/**
	 * Whether the scan whose header is `payload` may start before the file has all arrived:
	 * only the whole-frame sequential scan, decoded row by row. Any other frame decodes scan by
	 * scan into coefficients, so it waits for the whole file rather than redo a partial scan.
	 */
	#canStart(frame: Frame, payload: Uint8Array): boolean {
		if (this.final || this.#complete) return true;
		return this.#scans === 0 && !frame.progressive && payload[0] === frame.components.length;
	}

	/** Moves past a scan of a sequential frame whose every component was already read. */
	#skipScan(): Result<Step, ImageError> {
		let end = this.#reader?.end() ?? -1;
		if (end < 0) return success("more");
		this.#position = end;
		this.#phase = "markers";
		return success("progress");
	}

	/** Decodes one MCU row of the whole-frame sequential scan, redoing it when bytes run out. */
	#sequentialRow(): Result<Step, ImageError> {
		let scan = this.#sequential;
		let reader = this.#reader;
		if (!scan || !reader) return fail("corrupt", "No scan is being decoded");
		if (this.#row >= scan.mcuRows) return this.#endScan(reader);
		if (!this.final) {
			reader.save(this.#snapshot);
			this.#predictions.set(scan.predictions);
		}
		decodeSequentialRow(scan, this.#row);
		if (reader.status !== "ok") {
			if (
				!this.final &&
				(reader.status === "starved" || (reader.marker < 0 && reader.padding > 0))
			) {
				reader.restore(this.#snapshot);
				scan.predictions.set(this.#predictions.subarray(0, scan.predictions.length));
				return success("more");
			}
			return this.#scanFailure(reader);
		}
		this.#row += 1;
		this.ready = this.#row === scan.mcuRows ? this.#row : this.#row - 1;
		return success("rows");
	}

	/** Decodes one MCU row of a scan into coefficients. */
	#scanRow(): Result<Step, ImageError> {
		let scan = this.#scan;
		let reader = this.#reader;
		if (!scan || !reader) return fail("corrupt", "No scan is being decoded");
		if (this.#row >= scan.mcuRows) return this.#endScan(reader);
		decodeScanRow(scan, this.#row);
		if (reader.status !== "ok") return this.#scanFailure(reader);
		this.#row += 1;
		return success("progress");
	}

	/** Finds the marker after a scan's data and returns to reading segments. */
	#endScan(reader: BitReader): Result<Step, ImageError> {
		let end = reader.end();
		if (end < 0) return success("more");
		this.#position = end;
		if (this.#phase === "sequential") this.#complete = true;
		this.#phase = "markers";
		return success("progress");
	}

	/** The failure a scan's reader status stands for. */
	#scanFailure(reader: BitReader): Result<Step, ImageError> {
		let scans = this.#scans;
		if (reader.status === "truncated" || reader.status === "starved")
			return fail("truncated", `The file ends inside scan ${scans}`);
		if (reader.status === "corrupt")
			return fail("corrupt", `Scan ${scans} holds an invalid Huffman code or run`);
		return fail(
			"corrupt",
			`Marker FF${hex(reader.marker)} interrupts scan ${scans} before its last MCU`,
		);
	}

	/** Runs the inverse DCT over one MCU row of coefficients, making the row before it writable. */
	#reconstructRow(): Result<Step, ImageError> {
		let frame = this.frame;
		let output = this.#output;
		if (!frame || !output) return fail("corrupt", "The image has no SOF frame header");
		let row = this.#row;
		for (let plane of output.planes) {
			let { component, stride, samples, quantization } = plane;
			for (let v = 0; v < component.vertical; v++) {
				let blockRow = row * component.vertical + v;
				let at = slotOffset(plane, row, v);
				let block = blockRow * component.blocksPerLine * 64;
				for (let column = 0; column < component.blocksPerLine; column++) {
					inverseDCT(
						component.coefficients,
						block + column * 64,
						quantization,
						samples,
						at + column * 8,
						stride,
						output.workspace,
					);
				}
			}
		}
		this.#row += 1;
		let last = this.#row === frame.mcusPerColumn;
		this.ready = last ? this.#row : this.#row - 1;
		if (last) this.#phase = "done";
		return success("rows");
	}

	/**
	 * Whether a file that ends without `EOI` still holds a whole image: a sequential frame whose
	 * every component was scanned. A progressive file cut between scans may be missing detail.
	 */
	#endsEarly(): boolean {
		let frame = this.frame;
		if (!frame || frame.progressive) return false;
		return frame.components.every((component) => component.quantization !== undefined);
	}

	/** Checks every component was scanned, then reconstructs a frame decoded scan by scan. */
	#finish(): Result<Step, ImageError> {
		let frame = this.frame;
		if (!frame) return fail("corrupt", "The image has no SOF frame header");
		let unscanned = frame.components.find((component) => component.quantization === undefined);
		if (unscanned) return fail("corrupt", `Component ${unscanned.id} appears in no scan`);
		if (this.#complete) {
			this.#phase = "done";
			return success("done");
		}
		this.#output = createOutput(frame, this.#colorTransform(frame), this.ink);
		this.#row = 0;
		this.#phase = "reconstruct";
		return success("progress");
	}

	/**
	 * How the components map to RGB, by count, then in libjpeg's order: four are YCCK unless
	 * Adobe's transform flag is absent or 0; three are YCbCr under a JFIF marker, then as the
	 * Adobe flag says, then as their IDs say.
	 */
	#colorTransform(frame: Frame): ColorTransform {
		let count = frame.components.length;
		if (count === 1) return "gray";
		if (count === 4) {
			if (this.#adobeTransform === undefined) return "cmyk";
			return this.#adobeTransform === 0 ? "inverted-cmyk" : "ycck";
		}
		if (this.#jfif) return "ycbcr";
		if (this.#adobeTransform !== undefined) return this.#adobeTransform === 0 ? "rgb" : "ycbcr";
		let rgb = frame.components.every((component, index) => component.id === RGB_IDENTIFIERS[index]);
		return rgb ? "rgb" : "ycbcr";
	}
}

/** Whether `bytes` start with the Latin-1 characters of `tag`. */
function startsWith(bytes: Uint8Array, tag: string): boolean {
	if (bytes.length < tag.length) return false;
	for (let index = 0; index < tag.length; index++) {
		if (bytes[index] !== tag.charCodeAt(index)) return false;
	}
	return true;
}
