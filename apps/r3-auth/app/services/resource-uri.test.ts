/**
 * Tests of the one written form an app's MCP address has, which registration, requests and
 * tokens are all compared in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { normalizeResource } from "~/app/services/resource-uri";

describe("normalizeResource", () => {
	test.each([
		["https://uptime.example.com/mcp", "https://uptime.example.com/mcp"],
		["https://uptime.example.com/mcp/", "https://uptime.example.com/mcp"],
		["https://UPTIME.example.com:443", "https://uptime.example.com"],
		["https://uptime.example.com/mcp?team=1", "https://uptime.example.com/mcp?team=1"],
		["http://localhost:3000/mcp", "http://localhost:3000/mcp"],
	])("writes %s as %s", (value, expected) => {
		expect(normalizeResource(value)).toBe(expected);
	});

	test.each([
		"http://uptime.example.com/mcp",
		"https://uptime.example.com/mcp#tools",
		"https://jane:secret@uptime.example.com/mcp",
		"urn:uptime:mcp",
		"/mcp",
		"",
	])("refuses %s", (value) => {
		expect(normalizeResource(value)).toBeNull();
	});
});
