/**
 * Stories for an endpoint of the API reference: its prose and code side by side, its open
 * fields, and one with neither fields nor a request twin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { Typeset } from "@sdxc/ui";

import type { OperationReference } from "~/app/http/openapi/reference";
import type { HandFieldRow } from "~/app/services/docs-api";

import { STORY_T, PublicPart } from "~/app/test/stories-public";
import { apiReferenceComponents } from "~/resources/components/docs-api-reference";

/** What the reference knows about the two operations the stories show. */
const OPERATIONS = new Map<string, OperationReference>([
	[
		"createMonitor",
		{
			auth: { kind: "scopes", scopes: ["monitors:write"] },
			errors: [
				{ status: 401, slug: "unauthorized", title: "The API key is missing or revoked" },
				{ status: 422, slug: "invalid-request", title: "A field of the body is not valid" },
			],
			request: [
				{
					name: "name",
					type: "string",
					required: true,
					description: "What the dashboard calls it.",
				},
				{ name: "url", type: "string", required: true, description: "An `https://` address." },
				{
					name: "intervalSeconds",
					type: "integer",
					default: "600",
					description: "How often it runs.",
				},
				{
					name: "contentCheck",
					type: "object",
					description: "What the body has to say.",
					children: [{ name: "contains", type: "string", description: "Text the body includes." }],
				},
			],
			responses: [{ status: 201, fields: [{ name: "id", type: "string", required: true }] }],
		},
	],
	["getStatus", { auth: { kind: "none" }, errors: [], request: null, responses: [] }],
]);

/** A part by the props its tag carries, which the component map leaves untyped. */
type Part<Props> = (handle: Handle<Props & { children?: RemixNode }>) => () => RemixNode;

const PARTS = apiReferenceComponents({ t: STORY_T, operations: OPERATIONS });
const Endpoint = PARTS.endpoint!;
const Main = PARTS["endpoint-main"]!;
const Code = PARTS["endpoint-code"]!;
const Path = PARTS["endpoint-path"] as Part<{ method: string; path: string }>;
const Operation = PARTS.operation as Part<{ name: string }>;
const Details = PARTS["operation-details"] as Part<{ name: string }>;
const Request = PARTS.request as Part<{ curl: string; fetch?: string }>;
const Fields = PARTS.fields as Part<{ rows: HandFieldRow[] }>;
const Label = PARTS["code-label"] as Part<{ text: string }>;

/** The endpoint that creates a monitor, as its page writes it. */
function CreateMonitor() {
	return () => (
		<Typeset>
			<Endpoint>
				<Main>
					<h2 id="create">Create a monitor</h2>
					<Path method="POST" path="/api/v1/monitors" />
					<Operation name="createMonitor" />
					<p>Starts checking a URL right away and answers with the monitor it created.</p>
					<Details name="createMonitor" />
				</Main>
				<Code>
					<Request
						curl={`curl https://uptime.sergiodxa.com/api/v1/monitors \\\n  -H "Authorization: Bearer $UPTIME_API_KEY" \\\n  -d '{ "name": "API", "url": "https://api.example.com" }'`}
						fetch={`await fetch("https://uptime.sergiodxa.com/api/v1/monitors", {\n\tmethod: "POST",\n\theaders: { Authorization: "Bearer " + key },\n});`}
					/>
					<Label text="Response" />
					<pre>{`{ "id": "monitor_api" }`}</pre>
				</Code>
			</Endpoint>
		</Typeset>
	);
}

export default {
	"Create a monitor": () => (
		<PublicPart>
			<CreateMonitor />
		</PublicPart>
	),
	"Open fields": () => (
		<PublicPart>
			{" "}
			<div data-story-press="details:nth-of-type(2) > summary">
				<CreateMonitor />
			</div>
		</PublicPart>
	),
	"Public endpoint, long path": () => (
		<PublicPart>
			{" "}
			<Typeset>
				<Endpoint>
					<Main>
						<h2 id="status">Read a status page</h2>
						<Path
							method="GET"
							path="/api/v1/status-pages/{slug}/services/{serviceId}/maintenance-windows"
						/>
						<Operation name="getStatus" />
						<Details name="getStatus" />
					</Main>
					<Code>
						<Request curl="curl https://uptime.sergiodxa.com/api/v1/status-pages/acme" />
					</Code>
				</Endpoint>
			</Typeset>
		</PublicPart>
	),
	"Hand-written fields": () => (
		<PublicPart>
			{" "}
			<Fields
				rows={[
					{ name: "limit", type: "integer", description: "How many to answer with, up to `100`." },
					{ name: "cursor", type: "string", required: true, description: "Where the page starts." },
				]}
			/>
		</PublicPart>
	),
} satisfies Stories;
