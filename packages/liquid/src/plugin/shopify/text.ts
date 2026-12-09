/**
 * Shopify's string filters: handles, camel case, pluralization, hashes and HMACs, and
 * weights with their unit. They return plain strings, so what they print stays a value
 * in every renderer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { Hex } from "@sdxc/crypto/encoding";
import { hmac, md5, sha1, sha256 } from "@sdxc/crypto/sync";

import type { Liquid } from "../../index.js";

import { toText } from "../../lib/values.js";

/** A unit `weight_with_unit` converts grams to. */
export type WeightUnit = "g" | "kg" | "lb" | "oz";

/** Grams in one of each unit. */
const GRAMS: Record<WeightUnit, number> = { g: 1, kg: 1000, lb: 453.59237, oz: 28.349523125 };

/**
 * Turns a title into a URL handle: lowercase, accents and quotes dropped, every other
 * run of characters that is not a letter or digit collapsed into one dash.
 */
function handleize(input: unknown): string {
	return toText(input)
		.normalize("NFKD")
		.replace(/\p{M}/gu, "")
		.toLowerCase()
		.replace(/['"]/g, "")
		.replace(/[^\p{L}\p{N}]+/gu, "-")
		.replace(/^-+|-+$/g, "");
}

/** Reads a number the way Shopify's numeric filters do: numeric strings parse, anything else is 0. */
function toNumber(value: unknown): number {
	if (typeof value === "number") return value;
	let parsed = Number(toText(value).trim());
	return Number.isFinite(parsed) ? parsed : 0;
}

/** The string filters by name; `weight_with_unit` converts to `weightUnit` unless given one. */
export function textFilters(weightUnit: WeightUnit): Record<string, Liquid.Filter> {
	return {
		handleize,
		handle: handleize,
		camelize: (input) =>
			toText(input)
				.split(/[-_\s]+/)
				.filter(Boolean)
				.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
				.join(""),
		pluralize: (input, [singular, plural]) =>
			toNumber(input) === 1 ? toText(singular) : toText(plural),
		md5: (input) => Hex.encode(md5(toText(input))),
		sha1: (input) => Hex.encode(sha1(toText(input))),
		sha256: (input) => Hex.encode(sha256(toText(input))),
		hmac_sha1: (input, [key]) => Hex.encode(hmac("sha1", toText(key), toText(input))),
		hmac_sha256: (input, [key]) => Hex.encode(hmac("sha256", toText(key), toText(input))),
		weight_with_unit: (input, [unit]) => {
			let target = toText(unit ?? weightUnit) as WeightUnit;
			if (!Object.hasOwn(GRAMS, target)) target = weightUnit;
			let value = Math.round((toNumber(input) / GRAMS[target]) * 100) / 100;
			return `${value} ${target}`;
		},
	};
}
