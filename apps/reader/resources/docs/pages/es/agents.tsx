/**
 * The Spanish body of the agents guide: signing in from an assistant, what each
 * permission allows, disconnecting it, and the token a client without a sign-in takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TableOfContents } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { Callout } from "@sdxc/ui";
import { Steps, UiLabel, UiPath } from "@sdxc/ui/docs";

import type { DocBody } from "~/resources/docs/blocks";

import { AgentsScene } from "~/resources/components/marketing/scenes";
import { FactTable, Faq, H2Es, Scene } from "~/resources/docs/blocks";

/** The rail's headings, in page order. */
export const TOC: TableOfContents.Item[] = [
	{ id: "what", text: "Qué puede hacer un asistente", level: 2 },
	{ id: "connect", text: "Conecta uno", level: 2 },
	{ id: "permissions", text: "Qué puedes permitir", level: 2 },
	{ id: "disconnect", text: "Desconéctalo", level: 2 },
	{ id: "token", text: "Usa un token en su lugar", level: 2 },
	{ id: "questions", text: "Preguntas", level: 2 },
];

/** The agents guide's body. */
export default function Agents(handle: Handle<DocBody.Props>) {
	return () => {
		let { figures, t } = handle.props;
		return (
			<>
				<H2Es id="what">Qué puede hacer un asistente</H2Es>
				<p>
					Reader responde al Model Context Protocol (MCP), así que un asistente puede leer tus feeds
					sin que abras Reader. Con {figures.toolCount} herramientas puede listar lo que sigues,
					leer tu cola y buscar en ella y, si se lo permites, marcar entradas como leídas,
					guardarlas y seguir o dejar de seguir un feed.
				</p>
				<Scene caption="Un asistente al que le preguntan qué hay de nuevo, respondiendo desde tu cola.">
					<AgentsScene t={t} />
				</Scene>

				<H2Es id="connect">Conecta uno</H2Es>
				<Steps>
					<Steps.Item>
						<Steps.Title>Añade Reader a tu asistente</Steps.Title>
						<p>
							En Claude, ChatGPT u otro asistente, añade un conector o servidor MCP remoto con la
							dirección que muestran las <UiLabel>Preferencias</UiLabel> en{" "}
							<UiLabel>Agentes</UiLabel>, que termina en <code>/mcp</code>.
						</p>
					</Steps.Item>
					<Steps.Item>
						<Steps.Title>Inicia sesión</Steps.Title>
						<p>El asistente abre una página de inicio de sesión. Usa la cuenta con la que lees.</p>
					</Steps.Item>
					<Steps.Item>
						<Steps.Title>Elige qué puede hacer</Steps.Title>
						<p>Revisa lo que pide, quita lo que no quieras que haga y aprueba.</p>
					</Steps.Item>
					<Steps.Item>
						<Steps.Title>Pregunta</Steps.Title>
						<p>Pregúntale a tu asistente qué hay de nuevo. Lee tu cola en lugar de un navegador.</p>
					</Steps.Item>
				</Steps>

				<H2Es id="permissions">Qué puedes permitir</H2Es>
				<FactTable
					caption="Cambiar algo incluye leerlo."
					head={["Permiso", "Qué puede hacer el asistente"]}
					rows={[
						[
							<code>posts:read</code>,
							"Leer tu cola, buscar en ella y leer las entradas que guardaste",
						],
						[<code>posts:write</code>, "Marcar entradas como leídas o no leídas, y guardarlas"],
						[
							<code>feeds:read</code>,
							"Listar los feeds que sigues y cuántas entradas esperan en cada uno",
						],
						[<code>feeds:write</code>, "Seguir feeds nuevos"],
						[
							<code>feeds:delete</code>,
							"Dejar de seguir feeds, lo que se lleva sus entradas no guardadas",
						],
					]}
				/>

				<H2Es id="disconnect">Desconéctalo</H2Es>
				<p>
					Abre tu cuenta en <a href="https://auth.sergiodxa.com">auth.sergiodxa.com</a>, entra en{" "}
					<UiLabel>Authorized apps</UiLabel> y revoca el asistente. Pierde el acceso en 15 minutos
					como mucho.
				</p>

				<H2Es id="token">Usa un token en su lugar</H2Es>
				<p>
					Un script, o un cliente que no puede abrir una página de inicio de sesión, usa un token.
					En{" "}
					<UiPath>
						<UiLabel>Preferencias</UiLabel>
						<UiLabel>Agentes</UiLabel>
					</UiPath>
					, rellena <UiLabel>¿Para qué es?</UiLabel>, elige <UiLabel>Solo lectura</UiLabel> o{" "}
					<UiLabel>Lectura y escritura</UiLabel> y pulsa <UiLabel>Emitir un token</UiLabel>. Cópialo
					antes de salir de la página, porque se muestra una sola vez, y dáselo al cliente como
					bearer token.
				</p>
				<p>
					Las Preferencias listan cada token con la última vez que se usó y cuándo caduca. Pulsa{" "}
					<UiLabel>Revocar</UiLabel> y deja de responder desde la siguiente llamada.
				</p>
				<Callout kind="tip">
					<Callout.Title>Consejo</Callout.Title>
					<p>
						Elige Solo lectura salvo que el cliente necesite actuar. Un token de lectura nunca puede
						marcar, guardar, seguir ni dejar de seguir nada.
					</p>
				</Callout>

				<H2Es id="questions">Preguntas</H2Es>
				<Faq
					items={[
						{
							question: "¿Qué clientes funcionan?",
							answer: (
								<p>
									Cualquier cliente que hable el Model Context Protocol sobre HTTP, tanto si inicia
									tu sesión como si te deja poner un bearer token.
								</p>
							),
						},
						{
							question: "¿Hay algún límite?",
							answer: (
								<p>
									Cada asistente que conectas y cada token tiene {figures.agentCalls} llamadas al
									día, y lo avisa cuando se agotan. Puedes tener {figures.tokenLimit} tokens, y cada
									uno dura {figures.tokenDays} días.
								</p>
							),
						},
					]}
				/>

				<H2Es id="disconnect">Desconéctalo</H2Es>
				<p>
					Abre tu cuenta en <a href="https://auth.sergiodxa.com">auth.sergiodxa.com</a>, entra en{" "}
					<UiLabel>Authorized apps</UiLabel> y revoca el asistente. Pierde el acceso en 15 minutos
					como mucho.
				</p>

				<H2Es id="token">Usa un token en su lugar</H2Es>
				<p>
					Un script, o un cliente que no puede abrir una página de inicio de sesión, usa un token.
					En{" "}
					<UiPath>
						<UiLabel>Preferencias</UiLabel>
						<UiLabel>Agentes</UiLabel>
					</UiPath>
					, rellena <UiLabel>¿Para qué es?</UiLabel>, elige <UiLabel>Solo lectura</UiLabel> o{" "}
					<UiLabel>Lectura y escritura</UiLabel> y pulsa <UiLabel>Emitir un token</UiLabel>. Cópialo
					antes de salir de la página, porque se muestra una sola vez, y dáselo al cliente como
					bearer token.
				</p>
				<p>
					Las Preferencias listan cada token con la última vez que se usó y cuándo caduca. Pulsa{" "}
					<UiLabel>Revocar</UiLabel> y deja de responder desde la siguiente llamada.
				</p>
				<Callout kind="tip">
					<Callout.Title>Consejo</Callout.Title>
					<p>
						Elige Solo lectura salvo que el cliente necesite actuar. Un token de lectura nunca puede
						marcar, guardar, seguir ni dejar de seguir nada.
					</p>
				</Callout>

				<H2Es id="questions">Preguntas</H2Es>
				<Faq
					items={[
						{
							question: "¿Qué clientes funcionan?",
							answer: (
								<p>
									Cualquier cliente que te deje poner un bearer token en su configuración. Un
									cliente que solo puede iniciar sesión mediante un flujo de autorización no tiene
									aquí contra qué iniciarla.
								</p>
							),
						},
						{
							question: "¿Hay algún límite?",
							answer: (
								<p>
									Puedes tener {figures.tokenLimit} tokens. Cada uno dura {figures.tokenDays} días y
									tiene {figures.agentCalls} llamadas al día, y lo avisa cuando se agotan.
								</p>
							),
						},
					]}
				/>
			</>
		);
	};
}
