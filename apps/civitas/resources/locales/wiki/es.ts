/**
 * The words around the numbers of the wiki's generated pages, in Rioplatense Spanish, with the same keys as
 * the English ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type en from "./en";

export default {
	categories: {
		guides: { title: "Guías", about: "Cómo empezar una ciudad y sostenerla." },
		buildings: {
			title: "Edificios",
			about:
				"Todo lo que puede levantarse en una ciudad, con lo que cuesta, da y necesita. [[Todos los edificios]] los compara.",
		},
		city: { title: "Ciudad", about: "El suelo, sus zonas y cómo se llena de edificios." },
		services: {
			title: "Servicios",
			about:
				"Lo que una ciudad le da a su gente: agua, cloacas, luz, escuelas, salud y recolección.",
		},
		transport: { title: "Transporte", about: "Cómo se mueven la gente y las cosas." },
		environment: { title: "Ambiente", about: "El clima, el río, el aire y el suelo." },
		people: {
			title: "Población",
			about: "Quiénes viven en la ciudad, por qué vienen y por qué se van.",
		},
		economy: {
			title: "Economía",
			about: "Sueldos, alquileres, empresas y lo que la ciudad compra y vende.",
		},
		government: {
			title: "Gobierno",
			about: "Quién decide cada cosa, con qué plata y con qué votos.",
		},
		policies: {
			title: "Políticas",
			about: "Los temas sobre los que decide un gobierno, con todas sus opciones.",
		},
		technology: {
			title: "Tecnología",
			about: "Lo que pueden usar los edificios nuevos, y desde qué año.",
		},
		settings: {
			title: "Reglas de la partida",
			about: "Las reglas que podés cambiar antes de fundar una ciudad.",
		},
		"building-residential": { title: "Viviendas", about: "Donde vive la gente." },
		"building-commercial": {
			title: "Comercios y oficinas",
			about: "Donde la gente compra, y donde trabaja buena parte de ella.",
		},
		"building-mixed": { title: "Edificios de uso mixto", about: "Viviendas arriba de comercios." },
		"building-industrial": {
			title: "Industria",
			about: "Lo que la ciudad fabrica y saca del suelo.",
		},
		"building-education": { title: "Escuelas y universidades", about: "Donde se estudia." },
		"building-health": { title: "Edificios de salud", about: "Donde se atiende la salud." },
		"building-power": { title: "Centrales eléctricas", about: "De donde sale la electricidad." },
		"building-water": {
			title: "Obras de agua y cloacas",
			about: "Lo que trae el agua y la devuelve limpia.",
		},
		"building-waste": {
			title: "Edificios de residuos",
			about: "Donde se junta, separa, quema y entierra la basura.",
		},
		"building-park": {
			title: "Espacios verdes",
			about: "Espacio abierto para la gente y para el río.",
		},
		"building-port": { title: "Puertos", about: "Donde amarran los barcos." },
		"building-transport": {
			title: "Depósitos",
			about: "Donde se guardan los vehículos de la ciudad.",
		},
	},
	/** The rows of a building's box; the unit of a number is in its label, so lists can order by it. */
	rows: {
		cost: "Costo ($)",
		upkeep: "Mantenimiento ($ por mes)",
		days: "Días de obra",
		size: "Tamaño (m)",
		floors: "Pisos",
		builder: "Quién lo construye",
		zones: "Zona",
		density: "Densidad mínima",
		population: "Habitantes que necesita la ciudad",
		technology: "Tecnología",
		growsInto: "Se amplía a",
		growsFrom: "Es la ampliación de",
		slope: "Desnivel máximo del terreno (m)",
		beside: "Tiene que estar junto a",
		extracts: "{$resource} que extrae (por día)",
		organic: "Materia orgánica que quita",
		nitrogen: "Nitrógeno que quita",
		trunk: "Acueducto desde el borde del mapa ($/m)",
		anyPost: "Sin título",
	},
	/** The same, for what a building gives, needs and leaves, by the engine's names. */
	capabilities: {
		housing: "Habitantes",
		dwellings: "Familias",
		dwellingArea: "Superficie de cada vivienda (m²)",
		jobs: "Puestos de trabajo",
		exportsPerWorker: "Exportaciones de cada trabajador ($ por mes)",
		recreation: "Habitantes con espacio verde",
		education: "Bancos de escuela",
		higherEducation: "Lugares para estudiantes",
		laboratories: "Laboratorios",
		computerLabs: "Salas de computación",
		workshops: "Talleres",
		primaryCare: "Consultas por mes",
		emergencyCare: "Emergencias por mes",
		diagnostics: "Estudios por mes",
		beds: "Días de internación por mes",
		operations: "Operaciones por mes",
		intensiveCare: "Días de terapia intensiva por mes",
		electricityProduction: "Electricidad (kW)",
		electricityPrice: "Precio de su electricidad ($/kWh)",
		waterProduction: "Agua (m³ por día)",
		waterStorage: "Agua que guarda (m³)",
		wastewaterLift: "Líquidos cloacales que eleva (m³ por día)",
		wastewaterTreatment: "Líquidos cloacales que trata (m³ por día)",
		wasteTrucks: "Camiones",
		wasteFill: "Residuos que guarda (t)",
		wasteSorting: "Residuos que separa (t por día)",
		wasteDiverted: "Residuos que se venden como materiales",
		wasteBurning: "Residuos que quema (t por día)",
		busBerths: "Colectivos que guarda",
		internetProduction: "Internet (Mbps)",
		gasProduction: "Gas (m³ por día)",
		electricityDemand: "Electricidad que usa (kW)",
		cooling: "Electricidad por cada °C de calor (kW)",
		waterDemand: "Agua que usa (m³ por día)",
		internetDemand: "Internet que usa (Mbps)",
		gasDemand: "Gas que usa (m³ por día)",
		heating: "Gas por cada °C de frío (m³ por día)",
		gasPerKWh: "Gas por cada kWh (m³)",
		careSupplies: "Medicamentos e insumos ($ por mes)",
		wastePerTonne: "Costo de cada tonelada ($)",
		pm25: "Partículas finas (kg por día)",
		nox: "Óxidos de nitrógeno (kg por día)",
		soundPower: "Ruido en el origen (dB)",
	},
	groups: {
		gives: "Da",
		needs: "Necesita",
		leaves: "Deja alrededor",
		posts: "Qué estudiaron sus trabajadores",
	},
	builders: {
		zone: "Desarrolladores privados",
		government: "Un gobierno",
		firm: "Una empresa",
	},
	beside: {
		coast: "El mar",
		water: "Cualquier agua",
	},
	resources: {
		sand: "Arena (m³)",
		gravel: "Grava (m³)",
		clay: "Arcilla (t)",
		tosca: "Tosca (t)",
		limestone: "Piedra caliza (t)",
		oil: "Petróleo (m³)",
		gas: "Gas natural (m³)",
		coal: "Carbón (t)",
	},
	technologies: {
		"diesel-generation": "Generación diésel",
		"crystalline-pv": "Paneles solares cristalinos",
		"fixed-speed-pumping": "Bombeo a velocidad fija",
		"variable-speed-drives": "Variadores de velocidad",
		"tracking-bifacial-pv": "Paneles solares bifaciales con seguimiento",
		"efficient-appliances": "Electrodomésticos eficientes",
		"lithium-ion-storage": "Baterías de litio",
		"regional-interconnection": "Interconexión regional",
		"long-duration-storage": "Almacenamiento de larga duración",
	},
	technology: {
		groups: {
			effects: "Qué cambia",
		},
		rows: {
			from: "Edificios nuevos desde",
			until: "Deja de construirse en",
			renovation: "Renovar con ella (parte de uno nuevo)",
			needed: "Hace falta para",
		},
	},
	policies: {
		columns: {
			option: "Opción",
			does: "Qué hace",
			numbers: "Números que elegís",
		},
		rows: {
			power: "Quien tiene el poder de",
			enactment: "Se aprueba por",
			options: "Opciones",
		},
		enactments: {
			decree: "Decreto",
			law: "Ley",
			constitutional: "Reforma constitucional",
		},
		range: "de {$min} a {$max}",
	},
	places: {
		columns: {
			track: "Orientación",
			chosenBy: "Alumnos que la quieren",
			room: "Aula especial que necesita",
			diploma: "Título",
			degree: "Título",
			taughtAt: "Dónde se estudia",
			years: "Años",
			admits: "Orientaciones que acepta",
			building: "Edificio",
			enoughFor: "Habitantes para los que alcanza uno",
			sameHospital: "Qué necesita en el mismo hospital",
		},
		tracks: {
			general: "General",
			humanities: "Humanidades",
			computing: "Computación",
			electrical: "Electricidad",
			mechanical: "Mecánica",
			construction: "Construcción",
			sciences: "Matemática y ciencias exactas",
			biology: "Biología",
		},
		rooms: { laboratory: "Laboratorio", computerLab: "Sala de computación", workshop: "Taller" },
		anySpecialty: "Cualquier orientación",
		allBut: "Todas menos {$tracks}",
	},
	settings: { rule: "Regla", title: "Reglas: {$group}", years: "{$years} años" },
} satisfies typeof en;
