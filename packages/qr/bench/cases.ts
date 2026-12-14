/**
 * Every case the QR benchmarks time, against qrcode and qrcode-generator at the same error
 * correction level: encoding a URL and an authenticator URI to a module matrix, and a URL to an
 * SVG document and to a PNG file. `bun run bench:images` reads this list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { encode as encodePNG } from "@sdxc/png/encode";
import { isFailure } from "@sdxc/result";
import QRCode from "qrcode";
import qrcodeGenerator from "qrcode-generator";

import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { QR } from "../src/index.js";

/** A device-pairing URL, the short payload most codes carry. */
const URL_TEXT = "https://example.com/device?user_code=WDJB-MJHT";

/** An authenticator enrolment URI, a longer payload with a base32 secret. */
const OTPAUTH_TEXT =
	"otpauth://totp/Example:ada%40example.com?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Example&algorithm=SHA1&digits=6&period=30";

/** Pixels a module, the same for every library that draws. */
const SCALE = 8;

/** Modules of quiet zone, the standard's four, the same for every library that draws. */
const MARGIN = 4;

/** This package's symbol at level M, with no level boost, as the other two encode. */
function symbol(text: string): QR {
	let result = QR.encode(text, { level: "M", boostLevel: false });
	if (isFailure(result)) throw result.error;
	return result.data;
}

/** A qrcode-generator symbol at level M, its version chosen automatically. */
function generatorSymbol(text: string) {
	let qr = qrcodeGenerator(0, "M");
	qr.addData(text);
	qr.make();
	return qr;
}

/** Encoding `text` to a matrix of modules with each library. */
function matrixCase(name: string, text: string): BenchCase {
	return defineCase({
		name,
		input: () => text,
		libraries: [
			{ name: "@sdxc/qr", run: (input) => symbol(input).size },
			{
				name: "qrcode",
				package: "qrcode",
				run: (input) => QRCode.create(input, { errorCorrectionLevel: "M" }).modules.size,
			},
			{
				name: "qrcode-generator",
				package: "qrcode-generator",
				run: (input) => generatorSymbol(input).getModuleCount(),
			},
		],
	});
}

/** Encoding `text` to a standalone SVG document with each library. */
function svgCase(name: string, text: string): BenchCase {
	return defineCase({
		name,
		input: () => text,
		libraries: [
			{
				name: "@sdxc/qr",
				run: (input) => {
					let { d, viewBox } = symbol(input).toSVGPath({ margin: MARGIN });
					return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><rect width="100%" height="100%" fill="#fff"/><path d="${d}"/></svg>`;
				},
			},
			{
				name: "qrcode",
				package: "qrcode",
				run: (input) =>
					QRCode.toString(input, { type: "svg", errorCorrectionLevel: "M", margin: MARGIN }),
			},
			{
				name: "qrcode-generator",
				package: "qrcode-generator",
				run: (input) =>
					generatorSymbol(input).createSvgTag({ cellSize: SCALE, margin: MARGIN * SCALE }),
			},
		],
	});
}

/** Encoding `text` to a PNG file; qrcode-generator writes GIF only, so it sits this one out. */
function pngCase(name: string, text: string): BenchCase {
	return defineCase({
		name,
		encodes: true,
		input: () => text,
		libraries: [
			{
				name: "@sdxc/qr",
				title: "@sdxc/qr + @sdxc/png",
				run: async (input) => {
					let result = await encodePNG(
						symbol(input).toImage({ scale: SCALE, margin: MARGIN }),
					).bytes();
					if (isFailure(result)) throw result.error;
					return result.data;
				},
			},
			{
				name: "qrcode",
				package: "qrcode",
				run: async (input) =>
					new Uint8Array(
						await QRCode.toBuffer(input, {
							type: "png",
							errorCorrectionLevel: "M",
							scale: SCALE,
							margin: MARGIN,
						}),
					),
			},
		],
	});
}

/** The matrix, SVG and PNG cases, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		matrixCase("URL to matrix", URL_TEXT),
		matrixCase("otpauth URI to matrix", OTPAUTH_TEXT),
		svgCase("URL to SVG", URL_TEXT),
		pngCase("URL to PNG, 8 px a module", URL_TEXT),
	],
};
