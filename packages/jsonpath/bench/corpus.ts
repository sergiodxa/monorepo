/**
 * The documents the JSONPath benchmarks query: a store catalog of a few thousand products,
 * an OpenAPI description of a few hundred operations, and RFC 9535's own bookstore, each
 * built from a seeded generator and returned as flat JSON so every run reads the same value.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { JSONValue } from "../src/index.js";

/** Product categories, weighted as a general store lists them. */
const CATEGORIES = ["books", "books", "books", "music", "garden", "toys", "kitchen", "tools"];

/** Words product titles and tags are made of. */
const WORDS = [
	"classic",
	"deluxe",
	"compact",
	"wireless",
	"organic",
	"vintage",
	"modern",
	"travel",
	"family",
	"pocket",
	"ceramic",
	"steel",
	"wooden",
	"linen",
	"Rings",
	"garden",
];

/** Warehouses stock is held in. */
const WAREHOUSES = ["east", "west", "north", "south"];

/** HTTP methods an OpenAPI path item declares. */
const METHODS = ["get", "post", "put", "delete", "patch"];

/** Resources an API description has paths for. */
const RESOURCES = ["users", "orders", "invoices", "products", "teams", "projects", "events"];

/**
 * A deterministic generator (mulberry32), so every process builds identical documents.
 *
 * @param seed - The starting state.
 * @returns A function returning numbers in [0, 1).
 */
function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
	};
}

/**
 * An element of `list` picked by `next`.
 *
 * @param list - The choices.
 * @param next - The generator.
 */
function pick<T>(list: readonly T[], next: () => number): T {
	return list[Math.floor(next() * list.length)] as T;
}

/** A value with its ropes flattened, as a caller holding parsed JSON has it. */
function flat(value: unknown): JSONValue {
	return JSON.parse(JSON.stringify(value)) as JSONValue;
}

/**
 * A store catalog: `$.store.products` holds `count` products with nested stock, tags and
 * ratings, beside a few store-level members.
 *
 * @param count - How many products the catalog lists.
 */
export function catalog(count: number): JSONValue {
	let next = random(9535);
	let products: JSONValue[] = [];
	for (let index = 0; index < count; index++) {
		let category = pick(CATEGORIES, next);
		let tags: string[] = [];
		let tagCount = Math.floor(next() * 5);
		for (let tag = 0; tag < tagCount; tag++) tags.push(pick(WORDS, next));
		let ratings: number[] = [];
		let ratingCount = Math.floor(next() * 6);
		for (let rating = 0; rating < ratingCount; rating++) ratings.push(1 + Math.floor(next() * 5));
		let prefix = category === "books" ? "BK" : category.slice(0, 2).toUpperCase();
		products.push({
			id: index + 1,
			sku: `${prefix}-${String(1000 + Math.floor(next() * 9000))}`,
			title: `${pick(WORDS, next)} ${pick(WORDS, next)} ${category}`,
			category,
			price: Math.round(next() * 9000) / 100,
			available: next() > 0.2,
			tags,
			ratings,
			stock: { warehouse: pick(WAREHOUSES, next), quantity: Math.floor(next() * 500) },
		});
	}
	return flat({
		store: {
			name: "General Store",
			currency: "USD",
			products,
			bicycle: { color: "red", price: 399 },
		},
	});
}

/**
 * An OpenAPI 3 description with `count` paths, each with two to four operations whose
 * parameters and responses point at shared schemas through `$ref`.
 *
 * @param count - How many paths the description holds.
 */
export function openApi(count: number): JSONValue {
	let next = random(3_1_0);
	let paths: Record<string, JSONValue> = {};
	let schemas: Record<string, JSONValue> = {};
	for (let resource of RESOURCES) {
		schemas[resource] = {
			type: "object",
			required: ["id"],
			properties: {
				id: { type: "string", format: "uuid" },
				name: { type: "string" },
				createdAt: { type: "string", format: "date-time" },
			},
		};
	}
	for (let index = 0; index < count; index++) {
		let resource = pick(RESOURCES, next);
		let item: Record<string, JSONValue> = {};
		let methods = 2 + Math.floor(next() * 3);
		for (let method of METHODS.slice(0, methods)) {
			item[method] = {
				operationId: `${method}${resource[0]?.toUpperCase()}${resource.slice(1)}${index}`,
				tags: [resource],
				deprecated: next() < 0.1,
				parameters: [
					{ name: "id", in: "path", required: true, schema: { type: "string" } },
					{ name: "limit", in: "query", schema: { type: "integer", maximum: 100 } },
				],
				responses: {
					"200": {
						description: "OK",
						content: {
							"application/json": { schema: { $ref: `#/components/schemas/${resource}` } },
						},
					},
					"404": { description: "Not found" },
				},
			};
		}
		paths[`/${resource}/${index}/{id}`] = item;
	}
	return flat({
		openapi: "3.1.0",
		info: { title: "Generated API", version: "1.0.0" },
		paths,
		components: { schemas },
	});
}

/** RFC 9535's example bookstore (Figure 1), the document most one-shot queries are written against. */
export function bookstore(): JSONValue {
	return flat({
		store: {
			book: [
				{
					category: "reference",
					author: "Nigel Rees",
					title: "Sayings of the Century",
					price: 8.95,
				},
				{ category: "fiction", author: "Evelyn Waugh", title: "Sword of Honour", price: 12.99 },
				{
					category: "fiction",
					author: "Herman Melville",
					title: "Moby Dick",
					isbn: "0-553-21311-3",
					price: 8.99,
				},
				{
					category: "fiction",
					author: "J. R. R. Tolkien",
					title: "The Lord of the Rings",
					isbn: "0-395-19395-8",
					price: 22.99,
				},
			],
			bicycle: { color: "red", price: 399 },
		},
	});
}
