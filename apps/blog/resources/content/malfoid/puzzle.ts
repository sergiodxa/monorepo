/**
 * Every word on Malfoid Puzzle's landing, support page and shell, in English and Argentine
 * Spanish. The copy follows the game's App Store listing and states only what version 1.0 does,
 * so nothing here promises a feature the app lacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {
	MALFOID_PUZZLE_SUPPORT_PLATFORMS,
	MALFOID_PUZZLE_SUPPORT_TOPICS,
} from "~/app/http/validators/malfoid-puzzle-support";
import type { PageLocale } from "~/app/services/page-locale";
import type { SupportForm } from "~/resources/views/app-pages/support-form";

/** A title and the sentence under it. */
export interface PuzzleItem {
	title: string;
	body: string;
}

/** One of the game's three difficulties, with its board size in columns and rows. */
export interface PuzzleLevel {
	name: string;
	columns: number;
	rows: number;
	body: string;
}

/** An illustration the landing shows, by its file name under `artwork/`. */
export type PuzzleArtwork =
	| "greenhouse-garden"
	| "christmas-hot-cocoa"
	| "weather-seasons-frosty-window"
	| "matsuri-goldfish-scoop"
	| "new-year-midnight-wish"
	| "christmas-gift";

/** A screenshot the landing shows, by its file name under `screenshots/<locale>/`. */
export type PuzzleScreen =
	| "play-at-your-pace"
	| "a-new-challenge"
	| "unlock-the-art"
	| "your-gallery";

/** A support question, its answer as paragraphs, and the anchor it is linked by. */
export interface PuzzleQuestion {
	id: string;
	question: string;
	answer: ReadonlyArray<string>;
}

/** The pages and their shell in one language. */
export interface PuzzleCopy {
	locale: PageLocale;
	meta: {
		title: string;
		description: string;
		supportTitle: string;
		supportDescription: string;
		/** The alt text of each page's social card, which names the page beside its illustration. */
		socialCardAlt: string;
		supportCardAlt: string;
		privacyCardAlt: string;
	};
	chrome: {
		navLabel: string;
		support: string;
		privacy: string;
		home: string;
		download: string;
		moreFrom: string;
		elsewhere: string;
		blog: string;
		tagline: string;
		madeBy: string;
	};
	appStore: { available: string; soon: string };
	/** The facts under the hero's call, short enough for one line on a laptop. */
	promise: string;
	hero: {
		eyebrow: string;
		title: string;
		description: string;
		howItPlays: string;
		heroAlt: string;
		heroCaption: string;
	};
	play: {
		eyebrow: string;
		title: string;
		body: string;
		levelsTitle: string;
		levels: ReadonlyArray<PuzzleLevel>;
		defaultLevel: string;
		boardLabel: (columns: number, rows: number) => string;
		hints: PuzzleItem & { record: string };
	};
	art: {
		eyebrow: string;
		title: string;
		body: string;
		points: ReadonlyArray<PuzzleItem>;
	};
	scenes: {
		eyebrow: string;
		title: string;
		body: string;
		alt: Record<PuzzleArtwork, string>;
	};
	screens: Record<PuzzleScreen, string>;
	details: ReadonlyArray<PuzzleItem>;
	privacy: { eyebrow: string; title: string; facts: ReadonlyArray<string>; link: string };
	closing: {
		title: string;
		description: string;
		liveTitle: string;
		liveDescription: string;
		requirements: string;
		support: string;
		privacy: string;
	};
	support: {
		eyebrow: string;
		title: string;
		lead: string;
		questionsTitle: string;
		questions: ReadonlyArray<PuzzleQuestion>;
		/** Every word the form prints; topic and device labels key on the values it posts. */
		form: SupportForm.Labels & {
			topics: Record<(typeof MALFOID_PUZZLE_SUPPORT_TOPICS)[number], string>;
			platforms: Record<(typeof MALFOID_PUZZLE_SUPPORT_PLATFORMS)[number], string>;
		};
	};
	privacyPage: { forLine: string; viewMarkdown: string };
}

/** The pages in English, the game's primary language. */
const EN: PuzzleCopy = {
	locale: "en",
	meta: {
		title: "Malfoid Puzzle: Cozy Illustrated Sliding Puzzles for iPhone",
		description:
			"Slide the tiles to uncover 60 illustrations of Malfoid. Three difficulties, unlimited hints, a gallery to save or share, and no ads, accounts or tracking.",
		supportTitle: "Malfoid Puzzle Support",
		supportDescription:
			"How to play Malfoid Puzzle, change difficulty or language, open the gallery, save images and set a wallpaper, and how to ask for help.",
		socialCardAlt:
			"Malfoid Puzzle, cozy sliding puzzles: Malfoid reads an emerald book in a sunlit library, cut into sliding tiles with one missing.",
		supportCardAlt:
			"Malfoid Puzzle Support, for how to play, the gallery and saving: Malfoid holds a mug of hot cocoa, cut into sliding tiles.",
		privacyCardAlt:
			"Malfoid Puzzle Privacy Policy: the game collects no data. Malfoid by a frosty window, cut into sliding tiles.",
	},
	chrome: {
		navLabel: "Malfoid Puzzle",
		support: "Support",
		privacy: "Privacy",
		home: "Malfoid Puzzle",
		download: "Download",
		moreFrom: "More from Sergio",
		elsewhere: "Elsewhere",
		blog: "Blog",
		tagline: "Cozy illustrated sliding puzzles for iPhone. Free, offline, with no ads or tracking.",
		madeBy: "Made by",
	},
	appStore: { available: "Download on the App Store", soon: "Coming soon to the" },
	promise: "Free · No ads or purchases · No account · Plays offline",
	hero: {
		eyebrow: "A sliding puzzle for iPhone",
		title: "Cozy art, one tile at a time.",
		description:
			"Take a quiet break with 60 illustrated sliding puzzles. Choose your pace, use unlimited hints, and unlock artwork to save or share.",
		howItPlays: "See how it plays",
		heroAlt:
			"Malfoid, a chibi girl with long platinum hair and a silver snake pin, reads an emerald book in a tufted armchair in a library full of bookshelves, brass lamps and ivy.",
		heroCaption: "Promotional illustration based on one of the game's scenes.",
	},
	play: {
		eyebrow: "How it plays",
		title: "Tap a tile beside the gap, and it slides in.",
		body: "Each puzzle is an illustration cut into tiles with one black gap. Tap any tile next to the gap to move it, and keep going until the picture is whole.",
		levelsTitle: "Three difficulties",
		levels: [
			{ name: "Easy", columns: 2, rows: 3, body: "A small board to start with." },
			{ name: "Relaxed", columns: 3, rows: 5, body: "Settle in with more tiles." },
			{ name: "Challenging", columns: 4, rows: 6, body: "Twenty-four tiles to take on." },
		],
		defaultLevel: "Where you start",
		boardLabel: (columns, rows) => `${columns} × ${rows} board`,
		hints: {
			title: "Unlimited hints",
			body: "Ask for a hint whenever you want one, even for every move. A puzzle finished with hints still unlocks its artwork.",
			record:
				"Your best moves and time are only recorded for puzzles you finish without hints, so a game with hints leaves your records as they were.",
		},
	},
	art: {
		eyebrow: "Make the art yours",
		title: "Every finished puzzle becomes a picture worth keeping.",
		body: "When the last tile slides home, the clean illustration appears and stays unlocked in your gallery for good. You decide when to move on to the next one.",
		points: [
			{
				title: "A gallery of what you solved",
				body: "Swipe through your unlocked artwork in a circular carousel. The gallery opens after you solve your first puzzle.",
			},
			{
				title: "Save, or share",
				body: "Save adds the image straight to Photos. Share opens the iPhone share sheet, so you can send it wherever you like.",
			},
			{
				title: "Your wallpaper, your call",
				body: "Pick a saved image as wallpaper from Photos or iPhone Settings. The app never changes your wallpaper itself.",
			},
		],
	},
	scenes: {
		eyebrow: "60 illustrations included",
		title: "Reading corners, gardens and celebrations.",
		body: "All 60 illustrations come with the app, with nothing to download: cozy library and garden scenes, everyday moments and holidays, including ten Christmas scenes and ten for the New Year.",
		alt: {
			"greenhouse-garden":
				"Malfoid waters plants with a silver watering can in a sunlit greenhouse full of flowers.",
			"christmas-hot-cocoa":
				"Malfoid, in a red scarf, holds a mug of hot cocoa beside a fireplace decorated for Christmas.",
			"weather-seasons-frosty-window":
				"Malfoid kneels by a frosty window and draws a heart on the glass with her finger.",
			"matsuri-goldfish-scoop":
				"Malfoid, in a green yukata, scoops a goldfish from a tub at a lantern-lit summer festival.",
			"new-year-midnight-wish":
				"Malfoid closes her eyes and holds a glowing star on a balcony as fireworks light the night.",
			"christmas-gift":
				"Malfoid, in a Santa hat, happily holds out a gift with a red bow beside a Christmas tree.",
		},
	},
	screens: {
		"play-at-your-pace":
			"The game on iPhone: a library puzzle on an Easy two by three board, with moves, time and the Pause, Reference, Change, Gallery, Restart and Hint buttons.",
		"a-new-challenge":
			"The game on iPhone: a greenhouse puzzle on a Relaxed three by five board, with one black gap.",
		"unlock-the-art":
			"The game on iPhone: a finished puzzle showing the clean illustration and an Image unlocked message, with Next, Gallery and Share buttons.",
		"your-gallery":
			"The gallery on iPhone: an unlocked Christmas illustration above a strip of thumbnails, with Puzzle, Save and Share buttons.",
	},
	details: [
		{
			title: "Pause whenever you like",
			body: "Pause, peek at the complete image, or switch to the next puzzle. The timer only runs while you are playing.",
		},
		{
			title: "Set it up in Settings",
			body: "Difficulty, tile numbers and language live in Settings → Apps → Malfoid Puzzle. The app speaks English and Argentine Spanish.",
		},
		{
			title: "Everything stays on your iPhone",
			body: "Progress, unlocked artwork and your best moves and time for each image and difficulty are saved on your device.",
		},
	],
	privacy: {
		eyebrow: "Privacy",
		title: "A puzzle, and nothing watching you play.",
		facts: [
			"No account and no sign-in",
			"No ads, analytics, tracking or third-party SDKs",
			"No in-app purchases or subscriptions",
			"No network connection needed to play",
			"Photos access only to add an image when you tap Save",
		],
		link: "Read the privacy policy",
	},
	closing: {
		title: "Coming soon to the App Store.",
		description:
			"Malfoid Puzzle is getting ready for release. When it arrives, it is free, with nothing to buy.",
		liveTitle: "Take a quiet break with Malfoid.",
		liveDescription: "Malfoid Puzzle is free, with nothing to buy.",
		requirements: "For iPhone with iOS 17 or later.",
		support: "Get help",
		privacy: "Privacy policy",
	},
	support: {
		eyebrow: "Support",
		title: "How can I help?",
		lead: "Answers to the questions players ask most. If yours isn't here, write to me with the form below and I'll reply as soon as I can.",
		questionsTitle: "Common questions",
		questions: [
			{
				id: "how-to-play",
				question: "How do I play?",
				answer: [
					"Tap a tile next to the black gap to slide it into the gap. Keep moving tiles until the picture is complete.",
					"Tap Reference to see the complete image, or Hint for help with the next move. You don't need to solve a puzzle without help to unlock its artwork.",
				],
			},
			{
				id: "settings",
				question: "How do I change the difficulty, tile numbers or language?",
				answer: [
					"Open the iPhone Settings app, then go to Apps → Malfoid Puzzle. There you can choose Easy (2 × 3), Relaxed (3 × 5) or Challenging (4 × 6), turn the tile numbers on or off, and pick the app's language.",
					"Return to the game and the changes apply. The app uses English, or Argentine Spanish when that matches your iPhone's language preferences; any other language falls back to English. Each difficulty keeps its own progress, so switching back picks up where you left off.",
				],
			},
			{
				id: "gallery-locked",
				question: "Why can't I open the gallery?",
				answer: [
					"The gallery opens after you solve your first puzzle. Hints count, so you can finish one using only hints and the gallery is ready.",
				],
			},
			{
				id: "best-records",
				question: "Why didn't my best moves or time save?",
				answer: [
					"Records are only kept for puzzles you finish without hints. If you used a hint, that game doesn't set a record, but the artwork is still unlocked for good.",
					"An empty record just means you haven't finished that image on that difficulty without hints yet. Best moves and best time are tracked separately for each image and difficulty.",
				],
			},
			{
				id: "save-photos",
				question: "Save doesn't add the image to Photos.",
				answer: [
					"The first time you tap Save, iPhone asks whether Malfoid Puzzle may add photos. Allow it, and the image is added to your library.",
					"If you declined, open Settings → Apps → Malfoid Puzzle → Photos and choose Add Photos Only. The app only adds images; it never needs to see your photo library.",
				],
			},
			{
				id: "wallpaper",
				question: "How do I use an illustration as my wallpaper?",
				answer: [
					"First tap Save in the gallery to add the image to Photos. Then open it in Photos, tap Share and choose Use as Wallpaper, or go to Settings → Wallpaper and pick it from there.",
					"Setting the wallpaper is always your choice in iOS; the app doesn't change it for you.",
				],
			},
			{
				id: "progress",
				question: "Where is my progress saved?",
				answer: [
					"Your boards, unlocked artwork, records and preferences are saved on your iPhone. There is no account, so the app has no online copy to restore from.",
					"Deleting the app removes its games, preferences and unlocked artwork. Images you already saved to Photos stay there. If something isn't working, write to me before deleting the app.",
				],
			},
		],
		form: {
			formTitle: "Still need help? Write to me",
			sent: "Your support request has been sent. I'll reply to the email address you provided.",
			sendAnother: "Send another request",
			failed: "I couldn't send your request. Your message has been kept; please try again.",
			rateLimited:
				"You've sent several requests in a short time. Your message has been kept; please wait a minute and try again.",
			resubmit:
				"This form expired before it was sent. Your message has been kept; please send it again.",
			invalid: "Please correct the highlighted fields and send your request again.",
			name: "Name (optional)",
			email: "Email",
			topic: "Topic",
			chooseTopic: "Choose a topic",
			device: "Device",
			chooseDevice: "Choose a device",
			osVersion: "iOS version (optional)",
			osPlaceholder: "Settings → General → About",
			appVersion: "App version (optional)",
			appPlaceholder: "e.g. 1.0",
			message: "Message",
			messagePlaceholder: "What were you doing, and what did you expect to happen?",
			notice:
				"This form is part of the website, not the app; the app never sends anything on its own. I'll use what you submit to reply and to look into the problem you report. Please don't include passwords or other sensitive information. Read the",
			privacyLink: "Privacy Policy",
			submit: "Send support request",
			pending: "Sending…",
			topics: {
				"How to play": "How to play",
				"Saving or sharing": "Saving or sharing",
				"Gallery or records": "Gallery or records",
				"Bug report": "Bug report",
				Other: "Other",
			},
			platforms: { iPhone: "iPhone", Other: "Other" },
		},
	},
	privacyPage: { forLine: "For Malfoid Puzzle on iPhone.", viewMarkdown: "View as Markdown" },
};

/** The pages in Argentine Spanish, with voseo, the app's other language. */
const ES_AR: PuzzleCopy = {
	locale: "es-AR",
	meta: {
		title: "Malfoid Puzzle: rompecabezas deslizantes para iPhone",
		description:
			"Deslizá las piezas y descubrí 60 ilustraciones de Malfoid. Tres dificultades, pistas ilimitadas y una galería, sin publicidad, cuentas ni rastreo.",
		supportTitle: "Soporte de Malfoid Puzzle",
		supportDescription:
			"Cómo jugar a Malfoid Puzzle, cambiar la dificultad o el idioma, abrir la galería, guardar imágenes, poner un fondo de pantalla y cómo pedir ayuda.",
		socialCardAlt:
			"Malfoid Puzzle, rompecabezas deslizantes: Malfoid lee un libro esmeralda en una biblioteca soleada, cortada en piezas con una que falta.",
		supportCardAlt:
			"Soporte de Malfoid Puzzle, para cómo jugar, la galería y cómo guardar: Malfoid con una taza de chocolate caliente, cortada en piezas.",
		privacyCardAlt:
			"Política de privacidad de Malfoid Puzzle: el juego no recopila datos. Malfoid junto a una ventana escarchada, cortada en piezas.",
	},
	chrome: {
		navLabel: "Malfoid Puzzle",
		support: "Soporte",
		privacy: "Privacidad",
		home: "Malfoid Puzzle",
		download: "Descargar",
		moreFrom: "Más de Sergio",
		elsewhere: "En otros sitios",
		blog: "Blog",
		tagline:
			"Rompecabezas deslizantes ilustrados para iPhone. Gratis, sin conexión, sin publicidad ni rastreo.",
		madeBy: "Hecho por",
	},
	appStore: { available: "Consíguelo en el App Store", soon: "Próximamente en el" },
	promise: "Gratis · Sin publicidad ni compras · Sin cuenta · Sin conexión",
	hero: {
		eyebrow: "Un rompecabezas deslizante para iPhone",
		title: "Arte y puzzles a tu ritmo.",
		description:
			"Tomate un respiro con 60 puzzles ilustrados. Elegí la dificultad, usá pistas sin límite y desbloqueá imágenes para guardar o compartir.",
		howItPlays: "Mirá cómo se juega",
		heroAlt:
			"Malfoid, una chica chibi de pelo platinado largo con un broche plateado de serpiente, lee un libro esmeralda en un sillón capitoné en una biblioteca con estantes, lámparas de bronce y hiedra.",
		heroCaption: "Ilustración promocional basada en una de las escenas del juego.",
	},
	play: {
		eyebrow: "Cómo se juega",
		title: "Tocá una pieza al lado del hueco y se desliza.",
		body: "Cada puzzle es una ilustración dividida en piezas, con un hueco negro. Tocá cualquier pieza que esté al lado del hueco para moverla, y seguí hasta completar la imagen.",
		levelsTitle: "Tres dificultades",
		levels: [
			{ name: "Fácil", columns: 2, rows: 3, body: "Un tablero chico para empezar." },
			{ name: "Tranquilo", columns: 3, rows: 5, body: "Más piezas, sin apuro." },
			{ name: "Desafío", columns: 4, rows: 6, body: "Veinticuatro piezas para animarte." },
		],
		defaultLevel: "Con la que empezás",
		boardLabel: (columns, rows) => `Tablero de ${columns} × ${rows}`,
		hints: {
			title: "Pistas ilimitadas",
			body: "Pedí una pista cuando quieras, incluso en cada paso. Un puzzle terminado con pistas también desbloquea su ilustración.",
			record:
				"Tus mejores pasos y tiempo solo se registran cuando terminás sin pistas, así que una partida con pistas deja tus récords como estaban.",
		},
	},
	art: {
		eyebrow: "Armá tu galería",
		title: "Cada puzzle terminado se convierte en una imagen para conservar.",
		body: "Cuando la última pieza llega a su lugar, aparece la ilustración limpia y queda desbloqueada para siempre en tu galería. Vos decidís cuándo pasar a la siguiente.",
		points: [
			{
				title: "Una galería con lo que resolviste",
				body: "Recorré tus ilustraciones desbloqueadas en un carrusel circular. La galería se habilita cuando resolvés tu primer puzzle.",
			},
			{
				title: "Guardar o compartir",
				body: "Guardar añade la imagen directamente a Fotos. Compartir abre la hoja para compartir del iPhone, para mandarla adonde quieras.",
			},
			{
				title: "Tu fondo, cuando vos quieras",
				body: "Elegí una imagen guardada como fondo de pantalla desde Fotos o Ajustes del iPhone. La app nunca cambia tu fondo por su cuenta.",
			},
		],
	},
	scenes: {
		eyebrow: "60 ilustraciones incluidas",
		title: "Rincones de lectura, jardines y festejos.",
		body: "Las 60 ilustraciones vienen con la app, sin descargas: escenas de biblioteca y jardín, momentos cotidianos y fiestas, entre ellas diez de Navidad y diez de Año Nuevo.",
		alt: {
			"greenhouse-garden":
				"Malfoid riega plantas con una regadera plateada en un invernadero soleado lleno de flores.",
			"christmas-hot-cocoa":
				"Malfoid, con una bufanda roja, sostiene una taza de chocolate caliente junto a una chimenea decorada para Navidad.",
			"weather-seasons-frosty-window":
				"Malfoid, arrodillada junto a una ventana escarchada, dibuja un corazón en el vidrio con el dedo.",
			"matsuri-goldfish-scoop":
				"Malfoid, con un yukata verde, atrapa un pececito de una tina en un festival de verano con faroles.",
			"new-year-midnight-wish":
				"Malfoid cierra los ojos y sostiene una estrella brillante en un balcón mientras los fuegos artificiales iluminan la noche.",
			"christmas-gift":
				"Malfoid, con gorro de Papá Noel, ofrece contenta un regalo con moño rojo junto a un árbol de Navidad.",
		},
	},
	screens: {
		"play-at-your-pace":
			"El juego en iPhone: un puzzle de la biblioteca en un tablero Fácil de dos por tres, con pasos, tiempo y los botones Pausar, Referencia, Cambiar, Galería, Reiniciar y Pista.",
		"a-new-challenge":
			"El juego en iPhone: un puzzle del invernadero en un tablero Tranquilo de tres por cinco, con un hueco negro.",
		"unlock-the-art":
			"El juego en iPhone: un puzzle terminado que muestra la ilustración limpia y el aviso de imagen desbloqueada, con los botones Siguiente, Galería y Compartir.",
		"your-gallery":
			"La galería en iPhone: una ilustración navideña desbloqueada sobre una tira de miniaturas, con los botones Puzzle, Guardar y Compartir.",
	},
	details: [
		{
			title: "Pausá cuando quieras",
			body: "Pausá, mirá la imagen completa o pasá al siguiente puzzle. El tiempo solo corre mientras jugás.",
		},
		{
			title: "Se configura en Ajustes",
			body: "La dificultad, los números de las piezas y el idioma están en Ajustes → Apps → Malfoid Puzzle. La app habla inglés y español argentino.",
		},
		{
			title: "Todo queda en tu iPhone",
			body: "Tu progreso, las imágenes desbloqueadas y tus mejores pasos y tiempo por imagen y dificultad se guardan en tu dispositivo.",
		},
	],
	privacy: {
		eyebrow: "Privacidad",
		title: "Un puzzle, y nadie mirándote jugar.",
		facts: [
			"Sin cuenta ni inicio de sesión",
			"Sin publicidad, analíticas, rastreo ni SDK de terceros",
			"Sin compras dentro de la app ni suscripciones",
			"No necesita conexión para jugar",
			"Acceso a Fotos solo para añadir una imagen cuando tocás Guardar",
		],
		link: "Leé la política de privacidad",
	},
	closing: {
		title: "Próximamente en el App Store.",
		description:
			"Malfoid Puzzle se está preparando para su lanzamiento. Cuando llegue, va a ser gratis y sin nada para comprar.",
		liveTitle: "Tomate un respiro con Malfoid.",
		liveDescription: "Malfoid Puzzle es gratis y no tiene nada para comprar.",
		requirements: "Para iPhone con iOS 17 o posterior.",
		support: "Pedir ayuda",
		privacy: "Política de privacidad",
	},
	support: {
		eyebrow: "Soporte",
		title: "¿En qué te puedo ayudar?",
		lead: "Respuestas a las preguntas más comunes. Si la tuya no está, escribime con el formulario de abajo y te contesto en cuanto pueda.",
		questionsTitle: "Preguntas frecuentes",
		questions: [
			{
				id: "how-to-play",
				question: "¿Cómo se juega?",
				answer: [
					"Tocá una pieza que esté al lado del hueco negro para deslizarla hacia el hueco. Seguí moviendo piezas hasta completar la imagen.",
					"Tocá Referencia para ver la imagen completa, o Pista para que te ayude con el próximo movimiento. No hace falta resolver un puzzle sin ayuda para desbloquear su ilustración.",
				],
			},
			{
				id: "settings",
				question: "¿Cómo cambio la dificultad, los números o el idioma?",
				answer: [
					"Abrí la app Ajustes del iPhone y entrá en Apps → Malfoid Puzzle. Ahí podés elegir Fácil (2 × 3), Tranquilo (3 × 5) o Desafío (4 × 6), mostrar u ocultar los números de las piezas y elegir el idioma de la app.",
					"Volvé al juego y los cambios se aplican. La app usa inglés, o español argentino cuando coincide con las preferencias de idioma de tu iPhone; cualquier otro idioma usa inglés. Cada dificultad guarda su propio progreso, así que al volver seguís donde lo dejaste.",
				],
			},
			{
				id: "gallery-locked",
				question: "¿Por qué no puedo abrir la galería?",
				answer: [
					"La galería se habilita cuando resolvés tu primer puzzle. Las pistas cuentan: podés terminar uno usando solo pistas y la galería queda lista.",
				],
			},
			{
				id: "best-records",
				question: "¿Por qué no se guardaron mis mejores pasos o tiempo?",
				answer: [
					"Los récords solo se guardan cuando terminás un puzzle sin pistas. Si usaste una pista, esa partida no genera récord, pero la ilustración queda desbloqueada igual.",
					"Un récord vacío solo significa que todavía no terminaste esa imagen en esa dificultad sin pistas. Los mejores pasos y el mejor tiempo se registran por separado para cada imagen y dificultad.",
				],
			},
			{
				id: "save-photos",
				question: "Guardar no añade la imagen a Fotos.",
				answer: [
					"La primera vez que tocás Guardar, el iPhone te pregunta si Malfoid Puzzle puede añadir fotos. Permitilo y la imagen se suma a tu fototeca.",
					"Si lo rechazaste, abrí Ajustes → Apps → Malfoid Puzzle → Fotos y permití añadir fotos. La app solo añade imágenes; nunca necesita ver tu fototeca.",
				],
			},
			{
				id: "wallpaper",
				question: "¿Cómo pongo una ilustración de fondo de pantalla?",
				answer: [
					"Primero tocá Guardar en la galería para añadir la imagen a Fotos. Después abrila en Fotos, tocá Compartir y elegí Usar como fondo de pantalla, o andá a Ajustes → Fondo de pantalla y elegila desde ahí.",
					"Poner el fondo siempre lo decidís vos en iOS; la app no lo cambia por su cuenta.",
				],
			},
			{
				id: "progress",
				question: "¿Dónde se guarda mi progreso?",
				answer: [
					"Tus tableros, las imágenes desbloqueadas, los récords y las preferencias se guardan en tu iPhone. No hay cuenta, así que la app no tiene una copia en línea para recuperar.",
					"Si borrás la app, se eliminan sus partidas, preferencias e imágenes desbloqueadas. Las imágenes que ya guardaste en Fotos quedan ahí. Si algo no funciona, escribime antes de borrar la app.",
				],
			},
		],
		form: {
			formTitle: "¿Necesitás más ayuda? Escribime",
			sent: "Tu solicitud de soporte se envió. Te voy a responder al email que pusiste.",
			sendAnother: "Enviar otra solicitud",
			failed: "No pude enviar tu solicitud. Tu mensaje quedó guardado; probá de nuevo.",
			rateLimited:
				"Mandaste varias solicitudes en poco tiempo. Tu mensaje quedó guardado; esperá un minuto y probá de nuevo.",
			resubmit:
				"Este formulario venció antes de enviarse. Tu mensaje quedó guardado; mandalo de nuevo.",
			invalid: "Corregí los campos marcados y volvé a enviar tu solicitud.",
			name: "Nombre (opcional)",
			email: "Email",
			topic: "Tema",
			chooseTopic: "Elegí un tema",
			device: "Dispositivo",
			chooseDevice: "Elegí un dispositivo",
			osVersion: "Versión de iOS (opcional)",
			osPlaceholder: "Ajustes → General → Información",
			appVersion: "Versión de la app (opcional)",
			appPlaceholder: "p. ej. 1.0",
			message: "Mensaje",
			messagePlaceholder: "¿Qué estabas haciendo y qué esperabas que pasara?",
			notice:
				"Este formulario es parte del sitio, no de la app; la app nunca envía nada por su cuenta. Uso lo que mandes para responderte y revisar el problema que me contás. No incluyas contraseñas ni otros datos sensibles. Leé la",
			privacyLink: "Política de privacidad",
			submit: "Enviar solicitud de soporte",
			pending: "Enviando…",
			topics: {
				"How to play": "Cómo jugar",
				"Saving or sharing": "Guardar o compartir",
				"Gallery or records": "Galería o récords",
				"Bug report": "Reportar un error",
				Other: "Otro",
			},
			platforms: { iPhone: "iPhone", Other: "Otro" },
		},
	},
	privacyPage: { forLine: "Para Malfoid Puzzle en iPhone.", viewMarkdown: "Ver como Markdown" },
};

/** The pages' words in every language they are written in. */
export const PUZZLE_COPY: Record<PageLocale, PuzzleCopy> = { en: EN, "es-AR": ES_AR };
