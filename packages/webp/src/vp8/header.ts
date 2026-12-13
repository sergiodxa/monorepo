import type { ImageError } from "@sdxc/image";
/**
 * Reads a VP8 key frame's headers (RFC 6386, sections 9 and 19): the uncompressed frame tag
 * and dimensions, then the boolean-coded segmentation, loop filter, partition layout,
 * quantizers and token probabilities that every macroblock depends on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { corrupt, truncated, unsupported } from "../errors.js";

import { BoolDecoder } from "./bool-decoder.js";
import {
	AC_QUANTIZERS,
	COEFFICIENT_UPDATE_PROBABILITIES,
	DC_QUANTIZERS,
	DEFAULT_COEFFICIENT_PROBABILITIES,
} from "./tables.js";

/** Bytes of frame tag, start code and dimensions before the first partition. */
const FRAME_HEADER_SIZE = 10;

/** Segments a frame may divide its macroblocks into. */
const SEGMENTS = 4;

/** The uncompressed part of a key frame. */
export interface FrameTag {
	width: number;
	height: number;
	/** Bytes of the first partition, which follows the 10-byte header. */
	partitionSize: number;
}

/** Segment-level adjustments the header declares. */
export interface Segmentation {
	enabled: boolean;
	/** Whether macroblocks carry a segment id, read with `probabilities`. */
	updateMap: boolean;
	/** Whether `quantizer` and `filterLevel` replace the frame values instead of adjusting them. */
	absolute: boolean;
	quantizer: Int32Array;
	filterLevel: Int32Array;
	probabilities: Uint8Array;
}

/** The loop filter settings. */
export interface FilterHeader {
	simple: boolean;
	level: number;
	sharpness: number;
	/** Adjustment for intra frames, applied to every macroblock when deltas are on. */
	referenceDelta: number;
	/** Adjustment for macroblocks predicted per 4×4 sub-block. */
	modeDelta: number;
	useDeltas: boolean;
}

/** Everything the macroblock loop needs from the headers. */
export interface FrameHeader extends FrameTag {
	segmentation: Segmentation;
	filter: FilterHeader;
	/** Dequantization factors per segment: Y1 DC, Y1 AC, Y2 DC, Y2 AC, UV DC, UV AC. */
	quantizers: Int32Array[];
	/** Token probabilities indexed `[type][band][context][token]`, 4 × 8 × 3 × 11. */
	probabilities: Uint8Array;
	/** The probability a macroblock has no coefficients, or `undefined` when none is coded. */
	skipProbability: number | undefined;
	/** The first partition, positioned at the per-macroblock modes. */
	modes: BoolDecoder;
	/** The token partitions; macroblock row `y` reads partition `y % partitions.length`. */
	partitions: BoolDecoder[];
}

/** Reads the frame tag, start code and dimensions, which `probe` needs alone. */
export function readFrameTag(data: Uint8Array): Result<FrameTag, ImageError> {
	if (data.length < FRAME_HEADER_SIZE)
		return failure(truncated("VP8 frame header is shorter than 10 bytes"));
	let bits = (data[0] ?? 0) | ((data[1] ?? 0) << 8) | ((data[2] ?? 0) << 16);
	if (bits & 1) return failure(unsupported("VP8 interframes"));
	if (((bits >>> 1) & 7) > 3) return failure(corrupt("VP8 profile is above 3"));
	if (!((bits >>> 4) & 1)) return failure(unsupported("VP8 frames marked not to be shown"));
	if (data[3] !== 0x9d || data[4] !== 0x01 || data[5] !== 0x2a) {
		return failure(corrupt("VP8 start code is not 9d 01 2a"));
	}
	let width = ((data[6] ?? 0) | ((data[7] ?? 0) << 8)) & 0x3fff;
	let height = ((data[8] ?? 0) | ((data[9] ?? 0) << 8)) & 0x3fff;
	if (width === 0 || height === 0) return failure(corrupt("VP8 frame has a zero dimension"));
	return success({ width, height, partitionSize: bits >>> 5 });
}

/** Reads the segmentation header. */
function readSegmentation(decoder: BoolDecoder): Segmentation {
	let segmentation: Segmentation = {
		enabled: decoder.read(128) === 1,
		updateMap: false,
		absolute: true,
		quantizer: new Int32Array(SEGMENTS),
		filterLevel: new Int32Array(SEGMENTS),
		probabilities: Uint8Array.of(255, 255, 255),
	};
	if (!segmentation.enabled) return segmentation;
	segmentation.updateMap = decoder.read(128) === 1;
	if (decoder.read(128)) {
		segmentation.absolute = decoder.read(128) === 1;
		for (let index = 0; index < SEGMENTS; index++)
			segmentation.quantizer[index] = decoder.optionalSigned(7);
		for (let index = 0; index < SEGMENTS; index++)
			segmentation.filterLevel[index] = decoder.optionalSigned(6);
	}
	if (segmentation.updateMap) {
		for (let index = 0; index < 3; index++) {
			segmentation.probabilities[index] = decoder.read(128) ? decoder.literal(8) : 255;
		}
	}
	return segmentation;
}

/** Reads the loop filter header. Only the first reference and mode deltas apply to key frames. */
function readFilter(decoder: BoolDecoder): FilterHeader {
	let filter: FilterHeader = {
		simple: decoder.read(128) === 1,
		level: decoder.literal(6),
		sharpness: decoder.literal(3),
		referenceDelta: 0,
		modeDelta: 0,
		useDeltas: decoder.read(128) === 1,
	};
	if (filter.useDeltas && decoder.read(128)) {
		let deltas = [];
		for (let index = 0; index < 8; index++)
			deltas.push(decoder.read(128) ? decoder.signed(6) : undefined);
		filter.referenceDelta = deltas[0] ?? 0;
		filter.modeDelta = deltas[4] ?? 0;
	}
	return filter;
}

/**
 * Lays out the token partitions after the first one: 3-byte sizes for all but the last, which
 * takes the rest of the frame. A size past the frame's end is clipped to what remains. The
 * decoders read `bytes`, of which `available` have arrived.
 *
 * @param start - Where the partition sizes begin in `bytes`
 * @param end - Where the frame ends in `bytes`
 */
function readPartitions(
	decoder: BoolDecoder,
	bytes: Uint8Array,
	start: number,
	end: number,
	available: number,
): Result<BoolDecoder[], ImageError> {
	let last = (1 << decoder.literal(2)) - 1;
	if (end - start < 3 * last || available < start + 3 * last) {
		return failure(truncated("VP8 partition sizes are cut short"));
	}
	let offset = start + 3 * last;
	let partitions: BoolDecoder[] = [];
	for (let index = 0; index < last; index++) {
		let at = start + index * 3;
		let size =
			(bytes[at] as number) | ((bytes[at + 1] as number) << 8) | ((bytes[at + 2] as number) << 16);
		size = Math.min(size, end - offset);
		partitions.push(new BoolDecoder(bytes, offset, offset + size, available));
		offset += size;
	}
	if (offset >= end) return failure(truncated("VP8 token partitions are cut short"));
	partitions.push(new BoolDecoder(bytes, offset, end, available));
	return success(partitions);
}

/** `value` clamped to `0..max`. */
function clip(value: number, max: number): number {
	if (value < 0) return 0;
	return value > max ? max : value;
}

/** Reads the quantizer indexes and turns them into dequantization factors per segment. */
function readQuantizers(decoder: BoolDecoder, segmentation: Segmentation): Int32Array[] {
	let base = decoder.literal(7);
	let [y1Dc, y2Dc, y2Ac, uvDc, uvAc] = [0, 0, 0, 0, 0].map(() => decoder.optionalSigned(4)) as [
		number,
		number,
		number,
		number,
		number,
	];
	let quantizers: Int32Array[] = [];
	for (let segment = 0; segment < SEGMENTS; segment++) {
		let q = base;
		if (segmentation.enabled) {
			q = segmentation.quantizer[segment] ?? 0;
			if (!segmentation.absolute) q += base;
		}
		let y2AcFactor = Math.max(8, ((AC_QUANTIZERS[clip(q + y2Ac, 127)] ?? 0) * 101581) >> 16);
		quantizers.push(
			Int32Array.of(
				DC_QUANTIZERS[clip(q + y1Dc, 127)] ?? 0,
				AC_QUANTIZERS[clip(q, 127)] ?? 0,
				(DC_QUANTIZERS[clip(q + y2Dc, 127)] ?? 0) * 2,
				y2AcFactor,
				DC_QUANTIZERS[clip(q + uvDc, 117)] ?? 0,
				AC_QUANTIZERS[clip(q + uvAc, 127)] ?? 0,
			),
		);
	}
	return quantizers;
}

/** Reads the token probabilities, each either updated in the header or kept at its default. */
function readProbabilities(decoder: BoolDecoder): Uint8Array {
	let probabilities = new Uint8Array(DEFAULT_COEFFICIENT_PROBABILITIES.length);
	for (let index = 0; index < probabilities.length; index++) {
		probabilities[index] = decoder.read(COEFFICIENT_UPDATE_PROBABILITIES[index] ?? 0)
			? decoder.literal(8)
			: (DEFAULT_COEFFICIENT_PROBABILITIES[index] ?? 0);
	}
	return probabilities;
}

/**
 * Where the first partition and the partition sizes after it end, relative to the payload:
 * the bytes `readFrameHeader` needs, whatever the number of token partitions.
 */
export function headerLength(tag: FrameTag): number {
	return FRAME_HEADER_SIZE + tag.partitionSize + 21;
}

/**
 * Reads every header of a `VP8 ` chunk payload at `start` in `bytes`, `size` bytes long, of
 * which the bytes before `available` have arrived: at least the first partition and the
 * partition sizes, or all of them.
 */
export function readFrameHeader(
	bytes: Uint8Array,
	start: number,
	size: number,
	available: number,
): Result<FrameHeader, ImageError> {
	let end = start + size;
	let tag = readFrameTag(bytes.subarray(start, Math.min(end, available)));
	if (isFailure(tag)) return tag;
	let partitionEnd = start + FRAME_HEADER_SIZE + tag.data.partitionSize;
	if (partitionEnd > Math.min(end, available)) {
		return failure(truncated("VP8 first partition is cut short"));
	}
	let decoder = new BoolDecoder(bytes, start + FRAME_HEADER_SIZE, partitionEnd);
	decoder.literal(2);
	let segmentation = readSegmentation(decoder);
	let filter = readFilter(decoder);
	let partitions = readPartitions(decoder, bytes, partitionEnd, end, available);
	if (isFailure(partitions)) return partitions;
	let quantizers = readQuantizers(decoder, segmentation);
	decoder.read(128);
	let probabilities = readProbabilities(decoder);
	let skipProbability = decoder.read(128) ? decoder.literal(8) : undefined;
	if (decoder.eof) return failure(truncated("VP8 frame header ends early"));
	return success({
		...tag.data,
		segmentation,
		filter,
		quantizers,
		probabilities,
		skipProbability,
		modes: decoder,
		partitions: partitions.data,
	});
}
