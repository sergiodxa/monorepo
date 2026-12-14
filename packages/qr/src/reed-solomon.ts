/**
 * Reed–Solomon error correction over GF(256) with the QR reducing polynomial 0x11D. The
 * division runs on log and antilog tables filled on first use, and each block length's
 * generator polynomial is built once and kept, so importing the module does no work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Powers of α at indexes 0–509, twice round the field so the sum of two logarithms indexes
 * it with no reduction, and the logarithm of every non-zero element; filled by `field()`.
 */
const FIELD = { exp: new Uint8Array(510), log: new Uint8Array(256), ready: false };

/** Generator polynomials by degree, each as the logarithms of its coefficients. */
const DIVISOR_LOGS = new Map<number, Uint8Array>();

/** The product of two field elements, reduced modulo x⁸ + x⁴ + x³ + x² + 1. */
export function gfMultiply(x: number, y: number): number {
	let product = 0;
	for (let bit = 7; bit >= 0; bit--) {
		product = (product << 1) ^ ((product >>> 7) * 0x11d);
		product ^= ((y >>> bit) & 1) * x;
	}
	return product;
}

/**
 * The generator polynomial (x − α⁰)(x − α¹)…(x − α^(degree−1)), coefficients from the
 * highest power down with the leading 1 dropped, as the remainder division expects.
 */
export function reedSolomonDivisor(degree: number): Uint8Array {
	let divisor = new Uint8Array(degree);
	divisor[degree - 1] = 1;
	let root = 1;
	for (let step = 0; step < degree; step++) {
		for (let index = 0; index < degree; index++) {
			let product = gfMultiply(divisor[index] ?? 0, root);
			divisor[index] = index + 1 < degree ? product ^ (divisor[index + 1] ?? 0) : product;
		}
		root = gfMultiply(root, 0x02);
	}
	return divisor;
}

/** The error correction codewords for one block: the remainder of `data` divided by `divisor`. */
export function reedSolomonRemainder(data: Uint8Array, divisor: Uint8Array): Uint8Array {
	let remainder = new Uint8Array(divisor.length);
	writeRemainder(data, divisorLogs(divisor), remainder);
	return remainder;
}

/**
 * Write the error correction for `data` into `target`, whose length is the codeword count,
 * dividing by the cached generator polynomial of that degree.
 */
export function writeErrorCorrection(data: Uint8Array, target: Uint8Array): void {
	let degree = target.length;
	let logs = DIVISOR_LOGS.get(degree);
	if (!logs) {
		logs = divisorLogs(reedSolomonDivisor(degree));
		DIVISOR_LOGS.set(degree, logs);
	}
	target.fill(0);
	writeRemainder(data, logs, target);
}

/**
 * Polynomial division as a shift register: each data byte feeds back through the divisor,
 * whose coefficients are held as logarithms so every product is one table read. A zero
 * coefficient's logarithm is 255, which `exp` never reaches from a non-zero factor's.
 */
function writeRemainder(data: Uint8Array, logs: Uint8Array, remainder: Uint8Array): void {
	let { exp, log } = field();
	let last = remainder.length - 1;
	for (let index = 0; index < data.length; index++) {
		let factor = (data[index] ?? 0) ^ (remainder[0] ?? 0);
		if (factor === 0) {
			remainder.copyWithin(0, 1);
			remainder[last] = 0;
			continue;
		}
		let factorLog = log[factor] ?? 0;
		for (let term = 0; term < last; term++) {
			let coefficient = logs[term] ?? 255;
			remainder[term] =
				(remainder[term + 1] ?? 0) ^
				(coefficient === 255 ? 0 : (exp[coefficient + factorLog] ?? 0));
		}
		let coefficient = logs[last] ?? 255;
		remainder[last] = coefficient === 255 ? 0 : (exp[coefficient + factorLog] ?? 0);
	}
}

/** The logarithms of `divisor`'s coefficients, 255 standing in for a zero coefficient. */
function divisorLogs(divisor: Uint8Array): Uint8Array {
	let { log } = field();
	return divisor.map((coefficient) => (coefficient === 0 ? 255 : (log[coefficient] ?? 0)));
}

/** The log and antilog tables, filled on the first call. */
function field(): typeof FIELD {
	if (FIELD.ready) return FIELD;
	for (let power = 0, element = 1; power < 255; power++) {
		FIELD.exp[power] = element;
		FIELD.exp[power + 255] = element;
		FIELD.log[element] = power;
		element = (element << 1) ^ ((element >>> 7) * 0x11d);
	}
	FIELD.ready = true;
	return FIELD;
}
