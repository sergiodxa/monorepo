/**
 * Tests for {@link Confirm}'s two modes: the default, where confirming only closes the
 * panel through an Invoker Command, and a `.Form`, which wraps the parts in a real
 * `<form>` and makes the confirming control its submit button, the shape a
 * server-rendered destructive action needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { Confirm } from "./confirm.js";

/** Props {@link Parts} reads. */
interface PartsProps {
	title: string;
	confirm: string;
}

/** The header and footer every prompt here draws. */
function Parts(handle: Handle<PartsProps>) {
	return () => (
		<>
			<Confirm.Header>
				<Confirm.Title>{handle.props.title}</Confirm.Title>
			</Confirm.Header>
			<Confirm.Footer>
				<Confirm.Cancel>Cancel</Confirm.Cancel>
				<Confirm.Action>{handle.props.confirm}</Confirm.Action>
			</Confirm.Footer>
		</>
	);
}

describe(Confirm.name, () => {
	test("closes the panel with a command, and renders no form, by default", async () => {
		let html = await renderToString(
			<Confirm id="confirm-delete">
				<Parts title="Delete project?" confirm="Delete" />
			</Confirm>,
		);

		expect(html).not.toContain("<form");
		expect(html).toContain('command="close"');
		expect(html).toContain('commandfor="confirm-delete"');
	});

	test("wraps its content in a real form and submits it inside a Form", async () => {
		let html = await renderToString(
			<Confirm id="revoke-session">
				<Confirm.Form action="/account/sessions/abc/revoke">
					<Parts title="Revoke this session?" confirm="Revoke" />
				</Confirm.Form>
			</Confirm>,
		);

		expect(html).toContain("<form");
		expect(html).toContain('action="/account/sessions/abc/revoke"');
		expect(html).toContain('method="post"');
		expect(html).toContain('type="submit"');
		expect(html.indexOf("<form")).toBeLessThan(html.indexOf("Revoke this session?"));
		expect(html.indexOf('type="submit"')).toBeLessThan(html.indexOf("</form>"));
	});

	test("submits the hidden fields written inside the form", async () => {
		let html = await renderToString(
			<Confirm id="delete-client">
				<Confirm.Form action="/admin/clients/abc">
					<input type="hidden" name="csrf" value="t0ken" />
					<Parts title="Delete client?" confirm="Delete" />
				</Confirm.Form>
			</Confirm>,
		);

		expect(html).toContain('name="csrf"');
		expect(html).toContain('value="t0ken"');
		expect(html.indexOf('name="csrf"')).toBeLessThan(html.indexOf("Delete client?"));
	});

	test("submits with the method it was given instead of the default", async () => {
		let html = await renderToString(
			<Confirm id="search-again">
				<Confirm.Form action="/search" method="get">
					<Parts title="Run the search again?" confirm="Search" />
				</Confirm.Form>
			</Confirm>,
		);

		expect(html).toContain('method="get"');
		expect(html).not.toContain('method="post"');
	});

	test("keeps cancel a close-command button in a form, so cancelling never submits", async () => {
		let html = await renderToString(
			<Confirm id="revoke-session">
				<Confirm.Form action="/revoke">
					<Parts title="Revoke this session?" confirm="Revoke" />
				</Confirm.Form>
			</Confirm>,
		);

		expect(html).toContain('type="button"');
		expect(html).toContain('command="close"');
		expect(html).toContain('commandfor="revoke-session"');
	});

	test("names the panel by its title and colours the action from the root", async () => {
		let html = await renderToString(
			<Confirm id="publish" color="brand">
				<Parts title="Publish?" confirm="Publish" />
			</Confirm>,
		);
		let titleId = /<h1[^>]*id="([^"]+)"/.exec(html)?.[1];

		expect(titleId).toBeTruthy();
		expect(html).toContain(`aria-labelledby="${titleId}"`);
		expect(html).toContain('data-color="brand"');
	});

	test("draws a part alone with the default colour", async () => {
		let html = await renderToString(<Confirm.Action>Delete</Confirm.Action>);

		expect(html).toContain('data-color="danger"');
		expect(html).toContain("Delete");
	});
});
