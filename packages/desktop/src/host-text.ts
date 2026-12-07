/**
 * The text the Swift host shows on its own, outside the app's config: the standard menus and
 * their items, the Settings window title, alert buttons and startup failures. The build writes
 * it as each shipped language's `DesktopHost.strings`, keyed by the English source text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every host text by its English source, as the Swift host looks it up; `%@` is the app's name. */
export const HOST_TEXT = [
	"File",
	"Edit",
	"View",
	"Window",
	"Help",
	"Services",
	"New Window",
	"Close",
	"Undo",
	"Redo",
	"Cut",
	"Copy",
	"Paste",
	"Select All",
	"Reload",
	"Back",
	"Forward",
	"Actual Size",
	"Zoom In",
	"Zoom Out",
	"Toggle Full Screen",
	"Minimize",
	"Zoom",
	"Bring All to Front",
	"About %@",
	"Settings…",
	"Hide %@",
	"Hide Others",
	"Show All",
	"Quit %@",
	"Find…",
	"Find Next",
	"Find Previous",
	"Merge All Windows",
	"Show Next Tab",
	"Show Previous Tab",
	"Move Tab to New Window",
	"Show Tab Bar",
	"Show All Tabs",
	"Open Recent",
	"Clear Menu",
	"%@ Settings",
	"OK",
	"Cancel",
	"The app could not start its server.",
	"The app could not start its local server.",
] as const;

/** One host text's English source. */
export type HostText = (typeof HOST_TEXT)[number];

/** A language's translation of every host text, keeping each `%@` where the app's name goes. */
export type HostStrings = Record<HostText, string>;

/** The host text this package translates itself, by language; an app adds others through `localize()`. */
export const HOST_TRANSLATIONS: Record<string, HostStrings> = {
	en: Object.fromEntries(HOST_TEXT.map((text) => [text, text])) as HostStrings,
	es: {
		File: "Archivo",
		Edit: "Edición",
		View: "Visualización",
		Window: "Ventana",
		Help: "Ayuda",
		Services: "Servicios",
		"New Window": "Nueva ventana",
		Close: "Cerrar",
		Undo: "Deshacer",
		Redo: "Rehacer",
		Cut: "Cortar",
		Copy: "Copiar",
		Paste: "Pegar",
		"Select All": "Seleccionar todo",
		Reload: "Volver a cargar",
		Back: "Atrás",
		Forward: "Adelante",
		"Actual Size": "Tamaño real",
		"Zoom In": "Ampliar",
		"Zoom Out": "Reducir",
		"Toggle Full Screen": "Activar pantalla completa",
		Minimize: "Minimizar",
		Zoom: "Zoom",
		"Bring All to Front": "Traer todo al frente",
		"About %@": "Acerca de %@",
		"Settings…": "Ajustes…",
		"Hide %@": "Ocultar %@",
		"Hide Others": "Ocultar otros",
		"Show All": "Mostrar todo",
		"Quit %@": "Salir de %@",
		"Find…": "Buscar…",
		"Find Next": "Buscar siguiente",
		"Find Previous": "Buscar anterior",
		"Merge All Windows": "Combinar todas las ventanas",
		"Show Next Tab": "Mostrar pestaña siguiente",
		"Show Previous Tab": "Mostrar pestaña anterior",
		"Move Tab to New Window": "Mover pestaña a una nueva ventana",
		"Show Tab Bar": "Mostrar barra de pestañas",
		"Show All Tabs": "Mostrar todas las pestañas",
		"Open Recent": "Abrir recientes",
		"Clear Menu": "Borrar menú",
		"%@ Settings": "Ajustes de %@",
		OK: "Aceptar",
		Cancel: "Cancelar",
		"The app could not start its server.": "La app no pudo iniciar su servidor.",
		"The app could not start its local server.": "La app no pudo iniciar su servidor local.",
	},
};
