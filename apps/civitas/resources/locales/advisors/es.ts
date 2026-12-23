/**
 * Las voces de los asesores en castellano rioplatense: quiénes son, lo que dice cada uno sobre un
 * asunto en cada nivel y el consejo que dan cuando se lo piden. Cada línea cita solo las cifras
 * que trae su asunto, así nunca afirma un lugar, una hora o un edificio que la ciudad no tiene.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LocaleMessages } from "@sdxc/i18n";

import type en from "./en";

export default {
	ui: {
		title: "Asesores",
		wantsToTalk: "Alguien quiere hablar con vos",
		nobody: "Todo tranquilo. Nadie te necesita ahora.",
		suggest: "¿Qué sugerís?",
		showLine: "Ver la línea",
		declineLine: "No, gracias",
		badge:
			".input {$count :number}\n.match $count\none {{{$count} quiere hablar}}\n* {{{$count} quieren hablar}}",
	},
	people: {
		treasury: {
			name: "Irene Valdés",
			area: "Tesorería",
			voice: "Cuidadosa, cuenta cada peso, humor seco.",
			quiet: {
				a: "No tengo nada en el escritorio que te necesite. Yo sigo contando.",
				b: "Los números vienen tranquilos. Que dure.",
				c: "Hoy no tengo nada para traerte desde la tesorería.",
			},
		},
		utilities: {
			name: "Tomás Olmedo",
			area: "Servicios públicos",
			voice: "Ingeniero que empezó en las cuadrillas; práctico.",
			quiet: {
				a: "Las cuadrillas no tienen quejas. Las líneas aguantan.",
				b: "Nada que reportar de luz ni de agua.",
				c: "La red está tranquila. Si cambia algo, te aviso.",
			},
		},
		streets: {
			name: "Nora Quiroga",
			area: "Transporte",
			voice: "Conoce cada esquina y cada pozo; habla como una vecina.",
			quiet: {
				a: "Por ahora no hay nada de las calles que te necesite.",
				b: "Hice la recorrida; no tengo nada para traerte.",
				c: "Todo tranquilo por mi lado. Sigo mirando las esquinas.",
			},
		},
		services: {
			name: "Julián Ibarra",
			area: "Escuelas, salud",
			voice: "Médico devenido funcionario; cálido e insistente.",
			quiet: {
				a: "Nada urgente de las escuelas ni de los centros de salud.",
				b: "Esta semana nadie me trajo un problema. Lo tomo.",
				c: "Todo tranquilo por mi lado. Andá a ver a los demás.",
			},
		},
		planning: {
			name: "Marta Lezcano",
			area: "Planeamiento urbano",
			voice: "Arquitecta; paciente, piensa en manzanas y en décadas.",
			quiet: {
				a: "No hay nada en el tablero que te necesite.",
				b: "Por ahora no tengo problemas de suelo ni de vivienda para traerte.",
				c: "Todo tranquilo. La ciudad puede crecer a su ritmo por un rato.",
			},
		},
		environment: {
			name: "Bruno Achával",
			area: "Ambiente",
			voice: "Naturalista que recorre la costa; tranquilo, ve lo que otros no ven.",
			quiet: {
				a: "Nada que contar de mis caminatas.",
				b: "Todo tranquilo por mi lado. Sigo atento.",
				c: "Hoy no hay nada que te necesite.",
			},
		},
		politics: {
			name: "Esteban Moralejo",
			area: "Política",
			voice: "Operador de muchos años; lee la legislatura y la calle.",
			quiet: {
				a: "En la legislatura no se mueve nada que te necesite.",
				b: "Los pasillos están tranquilos. No me fío, pero es así.",
				c: "Por ahora no tengo nada de política para traerte.",
			},
		},
	},
	rejoinders: {
		cost: {
			a: "Todo muy lindo, pero ¿con qué plata?",
			b: "Si lo hacemos, que sea sabiendo que la caja no da para mucho más.",
			c: "Lo apoyo si alguien me dice de dónde sale.",
		},
		law: {
			a: "Eso necesita una ley, y hoy no tenemos los votos.",
			b: "Lindo para un discurso. En la legislatura no pasa.",
			c: "Primero contá las manos. Hoy no están.",
		},
	},
	matters: {
		treasury: {
			"running-cost": {
				first: {
					a: "Abrió {$building}, y cuesta unos {$cost} por mes con su personal. El mes pasado nos sobraron {$surplus}.",
					b: "El mantenimiento que figura en la ficha es lo de menos. Con su personal, {$building} cuesta {$cost} por mes, más que los {$surplus} que nos sobran.",
					c: "Sumé {$building} a las cuentas del mes: {$cost}, sueldos incluidos. Es más de los {$surplus} que teníamos de margen.",
				},
				advice:
					"Lo que más cuesta de un edificio público es su personal. Los contribuyentes preguntan cómo se va a pagar el próximo si este ya se lleva más de lo que nos sobra por mes: más contribuyentes, un impuesto un poco más alto, o esperar a que el pueblo crezca.",
			},
			"oil-up": {
				first: {
					a: "El petróleo subió {$change} en el mercado mundial. El combustible y el gas nos van a costar más en los próximos meses.",
					b: "El barril saltó {$change}. Cada generador, camión y auto de la ciudad lo va a sentir pronto.",
					c: "Malas noticias de afuera: el petróleo subió {$change}. Las facturas de combustible lo siguen en un trimestre.",
				},
				advice:
					"Cada salto del petróleo cae en nuestras cuentas. Las empresas que venden energía con contrato a precio fijo, y los vecinos con paneles solares, ni se enteran.",
			},
			"oil-down": {
				first: {
					a: "El petróleo bajó {$change} en el mercado mundial. El combustible y el gas van a estar más baratos por un tiempo.",
					b: "El barril cayó {$change}. Un respiro para todas las facturas de combustible de la ciudad.",
					c: "Buenas noticias de afuera: el petróleo bajó {$change}. Lo que gastamos en combustible va a aflojar en los próximos meses.",
				},
				advice:
					"El petróleo barato va y viene. Los veteranos de la tesorería se acuerdan de la última ciudad que apostó su energía a eso.",
			},
			"families-fuel": {
				first: {
					a: "Las familias pagaron {$amount} de combustible el mes pasado, {$change} más que hace tres meses.",
					b: "Llenar el tanque les cuesta a las familias {$change} más que hace una temporada. Es plata que no llega a los comercios.",
					c: "Lo que pagan los hogares en combustible subió {$change}. La gente lo nota en el surtidor antes que en ningún lado.",
				},
				advice:
					"Las familias que viven cerca del trabajo casi no lo sienten. Las que cruzan la ciudad todos los días preguntan por qué no hay trabajo ni comercios más cerca de casa, y algunas ya miran autos eléctricos.",
			},
			"in-the-red": {
				first: {
					a: "Cerramos el mes en rojo. La cuenta que más pesó fue {$reason}.",
					b: "Revisé los números dos veces. Salió más plata de la que entró, y {$reason} se llevó la mayor parte.",
					c: "Los proveedores cobraron, los sueldos salieron y la caja bajó. Mirá {$reason}.",
					d: "El mes no cerró. Si buscás dónde se fue la plata, empezá por {$reason}.",
					e: "No me gustan los números de este mes. Solo {$reason} se comió casi todo.",
				},
				lasting: {
					a: "Otro mes en rojo. Uno se puede permitir; que se haga costumbre, no.",
					b: "Seguimos gastando más de lo que entra, y otra vez lo que más pesa es {$reason}.",
					c: "Sigo cerrando los libros en rojo. Tarde o temprano alguien me va a preguntar por qué.",
				},
				advice:
					"Se está acabando la plata: o entra más o sale menos. Un impuesto un poco más alto, o gastar menos en {$reason}, lo cierra. Un préstamo da aire, pero no nos saca del pozo.",
			},
			surplus: {
				first: {
					a: "Cerramos el mes con superávit. No lo festejemos mucho, pero es un alivio.",
					b: "Este mes entró más de lo que salió. Hoy duermo tranquila.",
					c: "Un mes con plata de sobra. Ojalá sigamos así.",
					d: "El mes cerró con plata de sobra. No la gastemos toda de golpe.",
					e: "Este mes nos quedó a favor. Un poco de margen es lo mejor que puede tener una tesorería.",
				},
			},
			"renovation-pays": {
				first: {
					a: "Hice las cuentas de renovar un {$building}: se paga solo. Vale la pena pensarlo.",
					b: "Los ingenieros dicen que un {$building} se podría renovar. La obra lleva su tiempo, pero el ahorro queda.",
					c: ".input {$days :number}\n.match $days\none {{Renovar un {$building} llevaría {$days} día y cuesta menos de lo que ahorra. No se dice seguido.}}\n* {{Renovar un {$building} llevaría {$days} días y cuesta menos de lo que ahorra. No se dice seguido.}}",
				},
				advice:
					"Los encargados de {$building} dicen que una renovación se paga sola, y hay plata en la caja. El inspector muestra cuánto cuesta y cuánto ahorra.",
			},
			emergency: {
				first: {
					a: "Estamos en emergencia fiscal: las reservas no sostienen el gasto corriente por mucho tiempo.",
					b: "Las reservas están flacas y el presupuesto sigue en déficit. Hay que llamarlo por su nombre: emergencia.",
					c: "En la legislatura ya saben cómo estamos. Hasta los de enfrente votan un impuesto con tal de no quebrar.",
					d: "Cada mes en déficit se come lo poco que nos queda.",
				},
				lasting: {
					a: "Seguimos en emergencia. Cada mes que pasa, el margen es más chico.",
					b: "Otro mes en emergencia. Las reservas no se recuperaron.",
				},
				severe: {
					a: "En la caja queda menos de un mes de gasto.",
					b: "Si el mes que viene sale como este, no llegamos a pagar.",
				},
				advice:
					"El concejo sabe que las cuentas están rotas, y por ahora aprueba impuestos aunque la gente esté enojada. Subir uno o recortar gastos ahora las arregla; un préstamo solo compra tiempo.",
			},
			"outside-tax": {
				first: {
					a: "{$government} cambió {$tax}. No es decisión nuestra, pero los vecinos lo pueden sentir.",
					b: "Novedad de afuera: {$government} movió la tasa de {$tax}.",
					c: "{$government} tocó {$tax}. Voy a mirar qué les hace al bolsillo de los hogares.",
				},
				advice:
					"Las familias hacen cuentas de lo que les saca la tasa nueva; en Leyes está, entre las decisiones de otros gobiernos. Algunos preguntan si la ciudad podría aflojar un impuesto propio para amortiguarla.",
			},
		},
		utilities: {
			"sewage-below-outfall": {
				first: {
					a: ".input {$homes :number}\n.input {$neighbourhood :string}\n.match $homes $neighbourhood\none || {{Una casa queda más baja que la descarga, y las cloacas le vuelven por la rejilla.}}\none * {{Una casa en {$neighbourhood} queda más baja que la descarga, y las cloacas le vuelven por la rejilla.}}\n* || {{{$homes} casas quedan más bajas que la descarga: la cloaca no sube cuesta arriba, y les vuelve.}}\n* * {{{$homes} casas en {$neighbourhood} quedan más bajas que la descarga: la cloaca no sube cuesta arriba, y les vuelve.}}",
					b: ".input {$people :number}\n.match $people\none {{El líquido cloacal no sube solo: una persona lo tiene saliendo a la calle.}}\n* {{El líquido cloacal no sube solo: {$people} personas lo tienen saliendo a la calle.}}",
					c: "La cuadrilla encontró llena la punta baja de la cloaca: queda debajo de la descarga y nada la empuja.",
				},
				lasting: {
					a: "En las calles bajas las cloacas siguen volviendo por las rejillas.",
					b: ".input {$homes :number}\n.match $homes\none {{Sigue habiendo una casa con las cloacas volviéndole.}}\n* {{Siguen {$homes} casas con las cloacas volviéndoles.}}",
				},
				severe: {
					a: ".input {$homes :number}\n.input {$neighbourhood :string}\n.match $homes $neighbourhood\none || {{En lo bajo hay líquido cloacal estancado en la calle.}}\none * {{En lo bajo de {$neighbourhood} hay líquido cloacal estancado en la calle.}}\n* || {{{$homes} casas tienen líquido cloacal estancado en la calle: toda la parte baja desagua para el lado equivocado.}}\n* * {{{$homes} casas en {$neighbourhood} tienen líquido cloacal estancado en la calle: toda la parte baja desagua para el lado equivocado.}}",
					b: ".input {$people :number}\n.match $people\none {{La cloaca baja está llena hasta la calle.}}\n* {{{$people} personas viven con la cloaca baja llena hasta la calle.}}",
				},
				advice:
					"Las familias de las calles bajas piden una estación de bombeo que suba su cloaca hasta la descarga; las ofertas de cloacas muestran dónde va y cuánto cuesta.",
			},
			"groundwater-falling": {
				first: {
					a: ".input {$fall :number}\n.input {$years :number}\n.match $fall $years\none 0 {{Los pozos bajaron el agua un metro por debajo de donde descansa.}}\none one {{Los pozos bajaron el agua un metro por debajo de donde descansa; a este ritmo empiezan a dar menos en un año.}}\none * {{Los pozos bajaron el agua un metro por debajo de donde descansa; a este ritmo empiezan a dar menos en {$years} años.}}\n* 0 {{Los pozos bajaron el agua {$fall} m por debajo de donde descansa.}}\n* one {{Los pozos bajaron el agua {$fall} m por debajo de donde descansa; a este ritmo empiezan a dar menos en un año.}}\n* * {{Los pozos bajaron el agua {$fall} m por debajo de donde descansa; a este ritmo empiezan a dar menos en {$years} años.}}",
					b: "Sacamos más agua de la que el suelo devuelve, y la napa bajo la ciudad sigue bajando.",
					c: ".input {$fall :number}\n.match $fall\none {{Los perforistas midieron el agua un metro más abajo de lo que estaba.}}\n* {{Los perforistas midieron el agua {$fall} m más abajo de lo que estaba.}}",
				},
				lasting: {
					a: ".input {$fall :number}\n.match $fall\none {{El agua bajo la ciudad sigue un metro abajo, y bajando.}}\n* {{El agua bajo la ciudad está {$fall} m abajo, y sigue bajando.}}",
					b: "Las bombas siguen sacando más de lo que el suelo devuelve.",
				},
				severe: {
					a: ".input {$fall :number}\n.input {$years :number}\n.match $fall $years\none 0 {{El agua está un metro abajo y los pozos ya dan menos.}}\none one {{El agua está un metro abajo; en un año a este ritmo los pozos empiezan a dar menos.}}\none * {{El agua está un metro abajo; en {$years} años a este ritmo los pozos empiezan a dar menos.}}\n* 0 {{El agua está {$fall} m abajo y los pozos ya dan menos.}}\n* one {{El agua está {$fall} m abajo; en un año a este ritmo los pozos empiezan a dar menos.}}\n* * {{El agua está {$fall} m abajo; en {$years} años a este ritmo los pozos empiezan a dar menos.}}",
					b: "Las bombas trabajan más cada mes por la misma agua, y pronto no van a llegar.",
				},
				advice:
					"Los ingenieros piden separar los pozos nuevos de los viejos y planear la próxima fuente antes de que falte agua: el acueducto de la provincia, o el estuario si la ciudad llega a la costa.",
			},
			"treatment-full": {
				first: {
					a: ".input {$volume :number}\n.match $volume\none {{La planta está llena: un metro cúbico por día sale crudo al agua.}}\n* {{La planta está llena: {$volume} m³ por día salen crudos al agua.}}",
					b: "La planta no da abasto con todo el líquido cloacal que le llega, y el resto sale sin tratar.",
					c: "Las cloacas le traen a la planta más de lo que puede tratar; lo que sobra va al agua tal como llegó.",
				},
				lasting: {
					a: "La planta sigue llena, y lo que sobra sigue saliendo crudo.",
					b: ".input {$volume :number}\n.match $volume\none {{Sigue saliendo un metro cúbico por día sin tratar.}}\n* {{Siguen saliendo {$volume} m³ por día sin tratar.}}",
				},
				severe: {
					a: "Más de la mitad del líquido cloacal sale crudo: la planta no alcanza para la ciudad.",
					b: ".input {$volume :number}\n.match $volume\none {{La planta trata menos de la mitad de lo que le llega.}}\n* {{Salen {$volume} m³ por día crudos, más de lo que la planta trata.}}",
				},
				advice:
					"Una planta más grande, o una segunda en la red, toma lo que hoy sale crudo; las lagunas son baratas donde hay terreno, una planta compacta donde no.",
			},
			"fuel-exposed": {
				first: {
					a: "El combustible y el gas se llevaron {$share} de lo que gastó la ciudad el mes pasado: {$amount}.",
					b: "Nuestras plantas funcionan con combustible con precio de afuera. El mes pasado fueron {$amount}, {$share} del gasto.",
					c: "Si mañana salta el petróleo, {$share} de nuestro gasto salta con él.",
				},
				lasting: {
					a: "Sigue yéndose {$share} del gasto en combustible y gas.",
					b: "La factura de combustible mantiene su parte grande del gasto: {$amount} el mes pasado.",
				},
				advice:
					"Las ciudades que compran la energía con un contrato de red a precio fijo, o al sol, pagan lo mismo haga lo que haga el petróleo. La nuestra sube y baja con cada barril.",
			},
			"power-shortage": {
				first: {
					a: "Me llegan quejas de vecinos que se quedan sin luz. Por ahora es de a ratos.",
					b: "En la oficina ya atendimos varios llamados por cortes de luz.",
					c: "Hay gente que pregunta si le conviene comprarse un generador. Nunca es buena señal.",
					d: "La luz parpadea y después se corta. La gente ya se dio cuenta.",
					e: "Me suena el teléfono y siempre es lo mismo: no hay luz.",
					f: "Hay casas cocinando a la luz de las velas. Y no es por romanticismo.",
				},
				lasting: {
					a: "Los cortes siguen. La gente ya no pregunta cuándo vuelve la luz: pregunta quién se hace cargo.",
					b: "Las cuadrillas ya saben de memoria qué calles se quedan a oscuras. Y te digo algo: no es culpa de los cables.",
					c: "Otro mes de cortes. La gente compra velas, y no habla bien de nosotros.",
				},
				severe: {
					a: "No llega ni la mitad de la luz que la ciudad necesita. Esto ya es una emergencia.",
					b: "Me paran en la calle para preguntarme por la luz, y no tengo nada bueno para decirles.",
				},
				advice:
					"Las cuadrillas dicen que las centrales andan a fondo y no alcanzan; piden otra central, o solar donde haya lugar. Si generación sobra, es una línea al tope, y la vista de la red muestra cuál.",
			},
			"water-shortage": {
				first: {
					a: "La gente dice que de la canilla sale un hilito. Hay días que ni eso.",
					b: "Me llamaron por falta de presión en el agua. Las duchas se acortan.",
					c: "Los vecinos llenan baldes mientras sale agua. Ya aprendieron.",
					d: "El agua va y viene. La gente empieza a guardar una botella al lado de la pileta.",
					e: "Uno me preguntó si le convenía poner un tanque en la terraza. No supe qué decirle.",
				},
				lasting: {
					a: "Sigue sin alcanzar el agua. La gente está cansada de organizar el día alrededor de la canilla.",
					b: "Otro mes con poca agua. Las quejas no paran; solo se hacen más cortas.",
					c: "Las cuadrillas dicen que los caños están bien. Lo que falta es agua.",
				},
				severe: {
					a: "No sale de las canillas ni la mitad del agua que la ciudad necesita. Esto es serio.",
					b: "Hay casas con la canilla seca. La gente acarrea agua. Así no se puede seguir.",
				},
				advice:
					"Las cuadrillas dicen que las fuentes no alcanzan: más bombas en el río solo se reparten el mismo río, y un pozo o una toma en el estuario traerían agua nueva. Si el suministro alcanza, es un caño al tope, y la vista de la red muestra cuál.",
			},
			"river-low": {
				first: {
					a: "El río viene bajo este mes. Las tomas no pueden sacar todo lo que dan.",
					b: "Baja menos agua que de costumbre; las tomas sacan lo que el río deja.",
					c: "Mes seco. El río bajó, y las canillas son las primeras en notarlo.",
				},
				lasting: {
					a: "El río sigue bajo. Mientras no llueva río arriba, las tomas no dan abasto.",
					b: "Otro mes esperando al río. No podemos colgar toda la ciudad de él.",
				},
				severe: {
					a: "El río no nos da ni la mitad de lo que toma la ciudad. Esto ya es una sequía.",
					b: "Poner más bombas en el río no sirve: todas se reparten el mismo hilo de agua.",
				},
				advice:
					"Los de las bombas se preocupan por el próximo mes seco. Los pueblos con pozos o una toma en el estuario además de las bombas del río tuvieron agua la última vez.",
			},
			"water-inland": {
				first: {
					a: "El río no da abasto y no tenemos costa propia. El estuario queda a {$distance} km al {$direction}.",
					b: "Somos una ciudad sin costa. El agua del estuario más cerca está a {$distance} km al {$direction}.",
					c: "Hay un estuario entero a {$distance} km al {$direction}, y no tenemos ni un metro de costa.",
				},
				lasting: {
					a: "Seguimos cortos de agua, y el estuario sigue a {$distance} km al {$direction}.",
					b: "El río sigue sin alcanzar, y la costa más cercana sigue a {$distance} km al {$direction}.",
				},
				advice:
					"Hay quien pregunta por qué no le compramos tierra de la costa a la provincia para una planta del estuario; su acueducto troncal podría cruzar tierra provincial pagando servidumbre de paso. Otros señalan el agua en bloque de la provincia, que llega por acueducto a una estación receptora en el borde del mapa.",
			},
			"water-apart": {
				first: {
					a: "La bomba nueva no está conectada a la ciudad. Saca agua que nadie puede usar.",
					b: "Construimos una toma donde no llega ningún caño. A la ciudad no le llega ni una gota.",
					c: "La cuadrilla dice que la bomba nueva anda bien. Pero nada lleva su agua al pueblo.",
				},
				lasting: {
					a: "Esa bomba sigue sin unirse a la red de la ciudad. Toda esa agua no va a ningún lado.",
					b: "Seguimos pagando una toma que no abastece a nadie.",
				},
				advice:
					"Las cuadrillas piden un caño desde la red de la ciudad hasta ahí, o que la próxima fuente esté junto a nuestras calles.",
			},
			"power-apart": {
				first: {
					a: "La planta nueva no está conectada a la ciudad. Su energía no tiene adónde ir.",
					b: "Construimos un generador al que no llega ninguna línea. La ciudad no ve ni un vatio.",
					c: "La planta nueva está lista para andar, pero ninguna línea lleva su energía a ningún lado.",
				},
				lasting: {
					a: "Esa planta sigue sin unirse a la red eléctrica de la ciudad.",
					b: "Seguimos haciendo andar una planta que no le da luz a nadie.",
				},
				advice:
					"Las cuadrillas piden una línea desde la red de la ciudad hasta ahí, o que la próxima central esté junto a nuestras calles.",
			},
			"river-tight": {
				first: {
					a: "Las bombas ya sacan casi todo lo que el río puede dar. En un mes seco no va a alcanzar.",
					b: "Por ahora el río aguanta. Pero cada mes dependemos más de él, y no llueve todos los meses.",
					c: "Te aviso: si viene una seca, el río no va a dar abasto para la ciudad.",
				},
				lasting: {
					a: "Seguimos sacando casi toda el agua del río. Un mes seco y lo vamos a sentir.",
					b: "La ciudad toma cada vez más del mismo río. El margen es muy justo.",
				},
				advice:
					"Los de las bombas dormirían mejor con agua que no dependa de la lluvia antes de la seca: un pozo donde el suelo lo permita, o una toma en el estuario.",
			},
			"power-line-full": {
				first: {
					a: "En una punta de la red la gente dice que la luz llega floja; más acá anda todo bien.",
					b: "Los vecinos del fondo dicen que les llega poca luz. Los de adelante ni se enteran.",
					c: "Uno de los muchachos me dijo que hay un tramo que zumba como si no diera más.",
				},
				lasting: {
					a: "Mismo lado de la red, mismas quejas por la luz, todas las semanas.",
					b: "Ese tramo sigue al límite. Lo que se construya más allá va a tener el mismo problema.",
				},
				severe: {
					a: "Más allá de ese tramo, casi nadie tiene luz.",
					b: "Pasando esa línea está oscuro. La luz no llega.",
				},
				advice:
					"Los linieros piden rehacer ese tramo en un diseño más grande; la vista de la red muestra cuál. Si ya es el más grande, quieren una segunda línea desde otro lado.",
			},
			"water-line-full": {
				first: {
					a: "En una punta de la red el agua sale floja; más acá la presión está bien.",
					b: "Los vecinos del fondo dicen que la canilla apenas corre. Los de adelante ni se enteran.",
					c: "Las cuadrillas dicen que hay un caño que ya lleva todo lo que puede.",
				},
				lasting: {
					a: "Mismo lado de la red, mismas canillas flojas, todas las semanas.",
					b: "Ese caño sigue al límite. Lo que se construya más allá va a tener el mismo problema.",
				},
				severe: {
					a: "Más allá de ese caño, casi nadie tiene agua.",
					b: "Pasando ese caño, las canillas están secas.",
				},
				advice:
					"Las cuadrillas piden rehacer ese caño en un diseño más grande; la vista de la red muestra cuál. Si ya es el más grande, quieren un segundo caño desde otro lado.",
			},
			"power-line-largest": {
				first: {
					a: "Esa línea es la más gruesa que hay, y sigue sin alcanzar para lo que está más allá.",
					b: "Ahí no podemos poner un cable más grueso: no existe. La otra punta sigue quedándose corta.",
					c: "La cuadrilla dice que esa línea lleva todo lo que una línea puede llevar. La otra punta sigue pidiendo más.",
				},
				lasting: {
					a: "Sigue habiendo una sola línea para demasiadas casas. Ningún cable puede solo.",
					b: "La otra punta sigue perdiendo luz, y esa línea ya no puede crecer.",
				},
				advice:
					"Los linieros dicen que no hay línea más grande. Piden una segunda hasta los edificios de más allá, desde otro lado de la red.",
			},
			"water-line-largest": {
				first: {
					a: "Ese caño es el más grande que ponemos, y sigue sin alcanzar para lo que está más allá.",
					b: "No hay caño más grande para ese tramo. La otra punta sigue con poca agua.",
					c: "La cuadrilla dice que ese caño lleva todo lo que un caño puede llevar. La otra punta sigue pidiendo más.",
				},
				lasting: {
					a: "Sigue habiendo un solo caño para demasiadas casas. Ningún caño puede solo.",
					b: "La otra punta sigue quedándose sin agua, y ese caño ya no puede crecer.",
				},
				advice:
					"Las cuadrillas dicen que no hay caño más grande. Piden un segundo hasta los edificios de más allá, desde otro lado de la red.",
			},
			"power-holding-growth": {
				first: {
					a: "Un desarrollador me pidió conexión de luz y le tuve que decir que no podemos sumar más carga.",
					b: "Los constructores quieren saber si hay luz para edificios nuevos. Ahora mismo no hay lugar.",
					c: "Cada edificio nuevo necesita luz, y a la red no le sobra. Me están esperando a mí.",
					d: "Los planos están listos y el terreno también. Lo que falta viene por el cable.",
					e: "Estoy despidiendo constructores en la puerta. No es mi trabajo, pero no tengo luz para ofrecer.",
				},
				lasting: {
					a: "Los desarrolladores siguen esperando luz para construir. Algunos ya ni preguntan.",
					b: "La ciudad quiere crecer y la red no la deja. Todavía.",
				},
				advice:
					"Los desarrolladores dicen que arrancan en cuanto la red tenga lugar para su carga: otra central, o solar, y están listos.",
			},
			"water-holding-growth": {
				first: {
					a: "Un desarrollador me preguntó por la conexión de agua y le tuve que decir que no sobra.",
					b: "Los constructores quieren saber si hay agua para edificios nuevos. Ahora mismo no hay.",
					c: "Hay obras frenadas por el agua. Cada casa nueva la necesita, y no la tenemos.",
					d: "El terreno está listo. Lo que falta viene por los caños.",
					e: "Les estoy diciendo a los constructores que esperen. No es la parte que más me gusta.",
				},
				lasting: {
					a: "Los desarrolladores siguen esperando agua para construir.",
					b: "La ciudad quiere crecer y el agua no alcanza. Todavía.",
				},
				advice:
					"Los desarrolladores cuentan con lo que da un mes seco, y dicen que el río solo no sostiene más que una ciudad chica. Un pozo o una toma en el estuario los pondría a construir.",
			},
			"plant-down": {
				first: {
					a: "Se rompió un {$building}. La cuadrilla ya está trabajando, pero nos va a costar.",
					b: "Hoy perdimos un {$building}. Lo están arreglando.",
					c: "Mala noticia: se paró un {$building}. Buena noticia: ya sabemos qué tiene.",
				},
				advice:
					"Las cuadrillas dicen que las reparaciones salen del presupuesto de mantenimiento, y que con él cubierto hay menos roturas. También querrían una central de reserva para la próxima.",
			},
			"cut-off": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Una avería dejó a un vecino sin servicio hasta que la reparen.}}\n* {{Una avería dejó a {$people} vecinos sin servicio hasta que la reparen.}}",
					b: "Se rompió una planta y las cuadrillas ya están trabajando. Mientras tanto, parte de la ciudad está sin servicio.",
					c: "Los teléfonos no paran desde la avería. La gente quiere saber cuándo vuelve el servicio.",
				},
				advice:
					"Las familias que se quedaron sin luz preguntan por qué una sola central sostiene toda la red. Las cuadrillas querrían una segunda, o una conexión con la región, y un mantenimiento que evite las roturas.",
			},
			"diesel-loss": {
				first: {
					a: "Los generadores a gasoil gastan en combustible más de lo que cobra la tarifa. Cada kWh que hacen nos hace perder plata.",
					b: "Llegó la factura del gasoil de los generadores. El gasoil no es barato.",
					c: "Los generadores mantienen la luz, pero queman plata con cada litro.",
				},
				lasting: {
					a: "Otro mes de gasoil para los generadores. Se va sumando.",
					b: "Seguimos vendiendo la luz del gasoil por menos de lo que nos cuesta.",
				},
				advice:
					"El diésel era para emergencias, y las facturas lo dicen. Un contrato de red chico trae hasta 10 MW a 0,14 el kWh y entra antes que los generadores; un parque solar cubre el día sin nada de combustible.",
			},
			"diesel-large": {
				first: {
					a: "Los generadores ya cargan con una ciudad entera. El mes pasado un contrato con la red nos habría ahorrado {$saving}.",
					b: "La factura de gasoil del mes pasado salió {$saving} más cara que comprarle la misma energía a la red.",
					c: "Estamos generando más de diez megavatios a gasoil. Son {$saving} por mes que no hace falta gastar.",
				},
				lasting: {
					a: "Otro mes a gasoil, otros {$saving} que podíamos guardar.",
					b: "Los generadores siguen cargando con la ciudad, y la red seguiría costando {$saving} menos.",
				},
				advice:
					"Los generadores cuestan mucho más que comprar la energía. Desde los 30.000 habitantes un contrato de red mediano trae 100 MW a 0,12 el kWh; antes, una turbina de gas cumple donde haya gas. Los dos entran antes que los generadores, y una línea de transmisión ayuda si se llenan las calles de su borde.",
			},
		},
		streets: {
			"bus-suggested": {
				first: {
					a: ".input {$from :string}\n.input {$to :string}\n.match $from $to\n|| || {{Algunos vecinos pierden {$minutes} minutos por viaje en el auto en hora pico. Piden un colectivo.}}\n|| * {{Algunos vecinos pierden {$minutes} minutos por viaje en el auto para llegar a {$to}. Piden un colectivo.}}\n* || {{Los de {$from} pierden {$minutes} minutos por viaje en el auto. Piden un colectivo.}}\n* * {{Los de {$from} pierden {$minutes} minutos por viaje en el auto para llegar a {$to}. Piden un colectivo.}}",
					b: ".input {$drivers :number}\n.match $drivers\none {{Un chofer me dice que una persona por día dejaría el auto por un colectivo ahí.}}\n* {{Un chofer me dice que {$drivers} personas por día dejarían el auto por un colectivo ahí.}}",
					c: "En hora pico los autos van a paso de hombre por un recorrido que ninguna línea cubre. Los vecinos piden un colectivo.",
				},
				lasting: {
					a: "Los vecinos siguen pidiendo ese colectivo.",
					b: "Sigue sin haber línea ahí; los que manejan siguen perdiendo {$minutes} minutos por viaje.",
				},
				advice:
					"Los vecinos ya tienen el recorrido en la cabeza; está listo para verlo en el mapa, o para descartarlo.",
			},
			"bus-none": {
				first: {
					a: ".input {$reason :string}\n.match $reason\nno-depot {{Sin una cochera no hay de dónde salir los colectivos.}}\nall-served {{Los barrios que lo pedían ya tienen su línea.}}\n* {{Hoy nadie viaja tanto como para llenar una línea.}}",
					b: ".input {$reason :string}\n.match $reason\nno-depot {{Los choferes preguntan dónde dormirían los colectivos: la ciudad todavía no tiene cochera.}}\nall-served {{Pregunté en las paradas: los viajes que hace la gente ya tienen línea.}}\n* {{Pregunté en las paradas: hoy ningún viaje tiene pasajeros para una línea.}}",
					c: ".input {$reason :string}\n.match $reason\nno-depot {{Una línea necesita antes una cochera de donde salir.}}\nall-served {{Cada recorrido con pasajeros ya tiene su colectivo.}}\n* {{Todavía ningún barrio pide colectivo.}}",
				},
				advice:
					".input {$reason :string}\n.match $reason\nno-depot {{Los choferes piden una cochera cerca de donde andarían las líneas.}}\n* {{Cuando la ciudad crezca y los viajes se alarguen, los vecinos lo van a empezar a pedir.}}",
			},
			"bus-crowded": {
				first: {
					a: ".input {$riders :number}\n.match $riders\none {{En las paradas de la {$line} pasan colectivos llenos y todos los días alguien se queda abajo.}}\n* {{En las paradas de la {$line} pasan colectivos llenos y {$riders} personas por día se quedan abajo.}}",
					b: "Los choferes de la {$line} ya no paran en algunas paradas: no entra nadie más.",
					c: "En la {$line} se viaja colgado del estribo.",
				},
				lasting: {
					a: "La {$line} sigue dejando gente en las paradas.",
					b: "Los que no entran en la {$line} vuelven al auto o se van caminando.",
				},
				advice:
					".input {$buses :number}\n.match $buses\none {{Los pasajeros de la {$line} piden un colectivo más.}}\n* {{Los pasajeros de la {$line} piden {$buses} colectivos más.}}",
			},
			"bus-empty": {
				first: {
					a: ".input {$riders :number}\n.match $riders\none {{La {$line} anda casi vacía; los choferes dicen que llevan a un pasajero por día.}}\n* {{La {$line} anda casi vacía; los choferes dicen que llevan {$riders} pasajeros por día.}}",
					b: "En la {$line} los choferes conocen a cada pasajero por el nombre.",
					c: "La {$line} pasa con los asientos vacíos.",
				},
				advice:
					".input {$buses :number}\n.match $buses\none {{En la cochera dicen que la {$line} andaría igual con un colectivo menos, o por donde vive más gente.}}\n* {{En la cochera dicen que la {$line} andaría igual con {$buses} colectivos menos, o por donde vive más gente.}}",
			},
			"bus-late": {
				first: {
					a: "En hora pico la {$line} tarda {$minutes} minutos más en dar la vuelta.",
					b: "Los pasajeros de la {$line} dicen que el colectivo queda atrapado entre los autos.",
					c: "La {$line} llega cuando quiere: en el pico se come el tránsito.",
				},
				lasting: {
					a: "La {$line} sigue llegando tarde en hora pico.",
					b: "Los de la {$line} ya no confían en el horario.",
				},
				advice:
					"Los choferes piden un recorrido que esquive las calles trabadas; la vista de la línea muestra dónde se frena.",
			},
			"no-road": {
				first: {
					a: "Hay terreno zonificado al que no llega ninguna calle. Nadie va a construir donde no se puede entrar.",
					b: "Los constructores me dicen que el lote les encanta, pero ¿cómo llegan?",
					c: "Hay lotes que quedaron aislados: no los alcanza ninguna calle.",
					d: "Recorrí las manzanas nuevas. Muy lindas, salvo que no hay por dónde entrar.",
					e: "Un constructor me pidió indicaciones para llegar a un lote. No supe qué decirle.",
				},
				lasting: {
					a: "Ese terreno sigue aislado. Sin calle, queda vacío.",
					b: "Todavía no hay cómo entrar a esos lotes. Van a esperar lo mismo que nosotros.",
				},
				advice:
					"Los desarrolladores preguntan cómo van a llegar a esos lotes: quieren una calle unida al resto, hasta la ruta.",
			},
			"road-closed": {
				first: {
					a: "Se rompió una calle y está cerrada por arreglos. El tránsito da la vuelta.",
					b: "Cerramos un tramo que se rompió. La gente rezonga por el desvío, pero es más seguro.",
					c: "Hoy falló una calle. La cuadrilla ya está.",
					d: "Hay una calle cerrada y mucha gente dando la vuelta larga.",
					e: "Una calle quedó cerrada porque se rompió. En un par de días vuelve.",
				},
				advice:
					"Los vecinos dicen que se veía venir: las calles gastadas se rompen. Las cuadrillas piden presupuesto de mantenimiento, y la vista de estado muestra cuáles están peor.",
			},
			potholes: {
				first: {
					a: "En los talleres de la zona dicen que no paran de cambiar amortiguadores.",
					b: "Me mandan fotos de pozos en el asfalto. Algunos ya tienen nombre.",
					c: "Hay calles que la gente ya esquiva: dicen que se les rompe el auto.",
					d: "Esta mañana crucé la ciudad en auto. Todavía me duele la espalda.",
					e: "En algunas calles los autos van en zigzag. No están borrachos: esquivan pozos.",
				},
				lasting: {
					a: "Los pozos siguen ahí. Este mes los arreglos de autos le costaron a la gente {$carDamage}.",
					b: "Ya no me mandan fotos de los pozos: me mandan los presupuestos del mecánico.",
					c: "Los pozos siguen creciendo. Y lo que la gente le paga al mecánico, también.",
				},
				severe: {
					a: "Hay tramos que ya no son calle, son ripio. Los autos pasan a paso de hombre.",
					b: "Hay calles que son más pozo que asfalto. La gente directamente no pasa.",
				},
				advice:
					"Las cuadrillas dicen que con el presupuesto completo dejan como nueva una calle con baches; con una parte solo emparchan, y una calle que se deja romper se rehace a costo completo. Con la mitad o menos, termina saliendo más caro.",
			},
			"truck-wear": {
				first: {
					a: "Por {$street} pasan {$passes} camiones de basura por día. Está hecha para {$built}: por eso se rompe.",
					b: "{$street} queda de paso al relleno. Los camiones la están destrozando.",
					c: "Los vecinos de {$street} oyen los camiones de basura antes del amanecer, y ahora ven los pozos que dejan.",
				},
				lasting: {
					a: "Los camiones siguen rompiendo {$street}: {$passes} por día en un asfalto hecho para {$built}.",
					b: "Bacheamos {$street} y en pocas semanas los camiones la vuelven a abrir.",
				},
				advice:
					"Ensanchar {$street} a avenida o arterial le da asfalto para camiones pesados. Otro depósito u otro sitio también mandaría menos camiones por ahí.",
			},
			jammed: {
				first: {
					a: "{$street} se tranca todas las mañanas: {$cars} autos por hora en una calle que aguanta {$capacity}.",
					b: "Los que manejan pierden {$minutes} min solo en {$street} en hora pico. Es el peor tramo de la ciudad.",
					c: "Parece que todos los que van a trabajar terminan en {$street}. No da abasto.",
				},
				lasting: {
					a: "{$street} sigue haciendo cola cada mañana: {$cars} autos por hora donde entran {$capacity}.",
					b: "Lo mismo en {$street}: {$minutes} min perdidos ahí en cada hora pico.",
				},
				advice:
					"Ensanchar {$street} le deja llevar más autos. Una calle paralela reparte la carga, una línea de colectivo saca autos de ahí, y zonificar trabajos más cerca de las casas acorta los viajes que la llenan.",
			},
			repaved: {
				first: {
					a: "Las cuadrillas terminaron este mes. Hoy nadie me llamó por las gomas.",
					b: ".input {$patched :number}\n.match $patched\none {{Bacheamos {$patched} tramo de calle. Se nota al manejar.}}\n* {{Bacheamos {$patched} tramos de calle. Se nota al manejar.}}",
					c: "Asfalto nuevo y baches tapados. Los talleres van a tener un mes tranquilo.",
				},
			},
			"roads-worn": {
				first: {
					a: "Las calles están cansadas. Rotas todavía no, pero se viene.",
					b: "Cada semana veo más grietas. Hoy son grietas; mañana son pozos.",
					c: "Las cuadrillas dicen que hay más desgaste del que llegan a cubrir.",
				},
				lasting: {
					a: "Las calles se siguen gastando. Cuanto más esperemos, más cuesta.",
					b: "Sigue habiendo más desgaste que arreglo. Se va sumando.",
				},
				advice:
					"Las cuadrillas piden el presupuesto completo: con él una calle gastada queda como nueva, y una rota hay que rehacerla a costo completo.",
			},
		},
		services: {
			"university-offered": {
				first: {
					a: "Una universidad quiere abrir acá: economía y derecho, computación y medicina, 2.000 lugares. Las familias que pueden pagarla venían pidiendo una.",
					b: "Vino a verme la empresa de una universidad privada. La construirían en un terreno que les demos, sin costo para la ciudad.",
					c: "Los padres de los egresados de este año preguntan por qué los chicos tienen que estudiar en la región. Una universidad privada se ofrece a venir.",
				},
				advice:
					"Las familias piden un terreno donde pueda estar; la oferta sigue abierta seis meses, y un no aleja a la empresa por tres años.",
			},
			"leaving-school": {
				first: {
					a: "Vino una familia a despedirse. Se van a donde los chicos tengan escuela.",
					b: ".input {$people :number}\n.match $people\none {{Esta semana se fue {$people} persona. Habló de la escuela de los chicos.}}\n* {{Esta semana se fueron {$people} personas. Más de una habló de la escuela de los chicos.}}",
					c: "Hay padres que me preguntan dónde anotar a sus hijos. No siempre tengo respuesta.",
					d: "Algunas familias se mudan pensando en el año escolar.",
					e: "Las familias me dicen que acá llevar a los chicos a la escuela es un problema. Algunas decidieron irse.",
				},
				lasting: {
					a: "Las familias se siguen yendo por la escuela. Las que llegan preguntan primero por eso.",
					b: "No es un caso aislado: cada semana alguien se va por lo mismo.",
				},
				advice:
					"Las familias que se fueron dicen que no había vacante cerca de casa, o no había maestro. La vista de servicios muestra dónde los chicos no tienen banco o escuela a su alcance.",
			},
			"leaving-care": {
				first: {
					a: "Vino una familia a despedirse. Quieren un médico cerca de casa.",
					b: ".input {$people :number}\n.match $people\none {{Esta semana se fue {$people} persona. Habló de su salud.}}\n* {{Esta semana se fueron {$people} personas. Más de una habló de su salud.}}",
					c: "La gente me pregunta adónde ir cuando se enferma. No siempre tengo respuesta.",
					d: "Se están yendo sobre todo los mayores. Quieren atención cerca.",
					e: "Algunas familias se mudan a donde sea más fácil que las atienda un médico.",
				},
				lasting: {
					a: "La gente se sigue yendo por la salud. Los que llegan preguntan primero por la salita.",
					b: "No es un caso aislado: cada semana alguien se va por lo mismo.",
				},
				advice:
					"Las familias que se fueron dicen que la salita quedaba lejos o no había quien las atendiera. La vista de servicios muestra adónde no llega la atención.",
			},
			"leaving-both": {
				first: {
					a: "Vino una familia a despedirse. Me dijeron que acá no pueden criar a sus hijos como quieren.",
					b: ".input {$people :number}\n.match $people\none {{Esta semana se fue {$people} persona, hablando de escuelas y médicos.}}\n* {{Esta semana se fueron {$people} personas. Más de una habló de los chicos y de la salud.}}",
					c: "Las familias me preguntan dónde está la escuela y dónde está el médico. Demasiadas veces tengo que decir que cerca no hay.",
					d: "La gente se va a pueblos con escuela y salita. Los entiendo.",
					e: "Todas las despedidas suenan igual: los chicos, el médico.",
				},
				lasting: {
					a: "Las familias se siguen yendo. Las que llegan preguntan primero por la escuela y la salita.",
					b: "No es un caso aislado: cada semana alguien se va por lo mismo.",
				},
				advice:
					"Las familias que se fueron hablan de la escuela y de la salita: lejos, o sin personal. La vista de servicios muestra adónde no llegan.",
			},
			"school-too-far": {
				first: {
					a: "Las familias me dicen que la escuela más cercana queda demasiado lejos para ir caminando.",
					b: ".input {$pupils :number}\n.match $pupils\none {{Hay un chico sin escuela al alcance de su casa.}}\n* {{Hay {$pupils} chicos sin escuela al alcance de su casa.}}",
					c: "Las familias se pasan la mañana en la calle solo para llevar a los chicos a clase.",
					d: "Los padres me preguntan cómo se supone que los chicos lleguen a la escuela. Es una pregunta justa.",
					e: "Hay chicos que se quedan en casa los días de clase. La escuela queda muy lejos.",
					f: "Las familias empezaron a compartir el viaje a la escuela. No todas tienen con quién.",
				},
				lasting: {
					a: "Sigue habiendo chicos lejos de cualquier escuela. El año escolar no espera.",
					b: "El viaje de las familias a la escuela no se acortó.",
					c: "Todas las semanas, las mismas familias me preguntan lo mismo: ¿cuándo llega una escuela?",
				},
				advice:
					"Los padres piden una escuela más cerca de casa, o el transporte escolar de Políticas para llevar a los chicos más lejos. La vista de servicios muestra a quiénes no se llega.",
			},
			"school-too-far-by-bus": {
				first: {
					a: "Ni con el transporte escolar algunos chicos llegan a una escuela.",
					b: ".input {$pupils :number}\n.match $pupils\none {{El micro no llega a llevar a un chico a tiempo a la escuela.}}\n* {{El micro no llega a llevar a {$pupils} chicos a tiempo a la escuela.}}",
					c: "Los choferes dicen que algunos recorridos son demasiado largos para llegar antes de clase.",
				},
				lasting: {
					a: "Sigue habiendo chicos que el micro no puede llevar a la escuela.",
					b: "Los micros siguen andando, y algunas familias siguen sin escuela.",
				},
				advice:
					"Los padres dicen que ni el micro llega: piden una escuela más cerca de casa, o que los micros viajen más en Políticas.",
			},
			"fewer-school": {
				first: {
					a: "Las familias que vienen a conocer preguntan por las escuelas, y algunas no vuelven.",
					b: "Los que piensan mudarse acá quieren saber dónde estudiarían sus hijos.",
					c: "A medida que la ciudad crece, las familias miran más las escuelas. Estamos perdiendo algunas.",
				},
				lasting: {
					a: "Se instalan menos familias de las que podrían. Las escuelas son parte del motivo.",
					b: "Los recién llegados siguen preguntando lo mismo: ¿dónde está la escuela?",
				},
				advice:
					"Las familias que miran la ciudad preguntan primero por vacantes cerca de casa, y eligen otro lado cuando no las hay.",
			},
			"fewer-care": {
				first: {
					a: "Los que vienen a conocer preguntan dónde se atenderían, y algunos no vuelven.",
					b: "Las familias que piensan mudarse acá quieren atención cerca.",
					c: "A medida que la ciudad crece, la gente mira más la salud. Estamos perdiendo algunos.",
				},
				lasting: {
					a: "Se instala menos gente de la que podría. La salud es parte del motivo.",
					b: "Los recién llegados siguen preguntando lo mismo: ¿dónde está la salita?",
				},
				advice:
					"La gente que mira la ciudad pregunta si hay una salita cerca de casa, y elige otro lado cuando no la hay.",
			},
			"fewer-both": {
				first: {
					a: "La gente viene a conocer, pregunta por escuelas y médicos, y algunos no vuelven.",
					b: "Las familias que piensan mudarse acá preguntan dos cosas: la escuela y la salita.",
					c: "A medida que la ciudad crece, los servicios pesan más. Estamos perdiendo familias por eso.",
				},
				lasting: {
					a: "Se instalan menos familias de las que podrían. Las escuelas y las salitas son el motivo.",
					b: "Los recién llegados siguen preguntando lo mismo: la escuela, la salita.",
				},
				advice:
					"Las familias que miran la ciudad preguntan por la escuela y la salita cerca de casa, y eligen otro lado cuando faltan.",
			},
			"word-spreading": {
				first: {
					a: "En la región empiezan a comentar que acá las familias no encuentran lo que necesitan.",
					b: "Se está corriendo la voz de que acá no hay banco en la escuela ni médico para todos.",
					c: "Las familias todavía vienen, pero lo que escuchan de nosotros está cambiando.",
				},
				lasting: {
					a: "La voz se sigue corriendo. Cada mes van a venir menos familias.",
					b: "Lo que se escucha de nosotros en la región empeora cada semana.",
				},
				advice:
					"En la región ya se comenta que falta la escuela o la salita. Las buenas noticias vuelven más rápido que las malas, si llegan antes que el rumor.",
			},
			"first-bed": {
				first: {
					a: "Por primera vez, hubo vecinos que tuvieron que viajar a otra ciudad para conseguir una cama de internación.",
					b: "Este mes mandamos pacientes a internarse en otra ciudad. Es la primera vez.",
					c: "Llegamos al punto en que la ciudad necesita camas de internación propias.",
				},
				advice:
					"Los médicos dicen que una sala de internación necesita una guardia al lado; con las dos en el mismo predio, los vecinos tendrían su cama acá.",
			},
			"care-unmet": {
				first: {
					a: "Atención que no pudimos dar este mes: {$kind}.",
					b: "Los centros de salud no dieron abasto con {$kind}.",
					c: "Me llegan quejas por las esperas. Donde no llegamos es en {$kind}.",
					d: "Las salas de espera están llenas, y hay quien se va sin que lo atiendan. Donde no llegamos es en {$kind}.",
					e: "Los vecinos necesitaron más {$kind} de lo que pudimos dar.",
				},
				lasting: {
					a: "Seguimos sin dar abasto con {$kind}.",
					b: "Otro mes en que no alcanzamos a cubrir {$kind}.",
				},
				advice:
					"Los pacientes siguen esperando {$kind}. Los médicos piden más del módulo que lo da, o personal para los que tenemos.",
			},
			"care-referred": {
				first: {
					a: "Los vecinos están yendo a otras ciudades de la provincia por {$kind}.",
					b: "La provincia nos cubre {$kind}. Es atención, pero lejos de casa.",
					c: "Las familias me cuentan que tienen que viajar por {$kind}.",
				},
				lasting: {
					a: "Seguimos mandando gente afuera por {$kind}.",
					b: "Otro mes de {$kind} resueltos en otras ciudades.",
				},
				advice:
					"Los pacientes derivados a otra ciudad para {$kind} preguntan por qué no se puede hacer acá.",
			},
			"care-blocked": {
				first: {
					a: "Hay capacidad para {$kind} parada: falta en el mismo predio el módulo del que depende.",
					b: "Tenemos lugar para {$kind}, pero solo no puede funcionar.",
					c: "Se armó un módulo de {$kind} sin lo que necesita al lado.",
				},
				lasting: {
					a: "La capacidad para {$kind} sigue parada.",
					b: "Otro mes con ese módulo parado.",
				},
				advice:
					"Los médicos dicen que un quirófano necesita internación y diagnóstico en el mismo predio, la internación necesita una guardia y la terapia intensiva necesita internación. Hasta que lo que falta esté al lado, espera.",
			},
			"river-drinkers": {
				first: {
					a: ".input {$people :number}\n.input {$neighbourhood :string}\n.match $people $neighbourhood\none || {{En la salita atienden a una familia que toma agua del río: a su casa no llega la red.}}\none * {{En {$neighbourhood} una familia toma agua del río: a su casa no llega la red.}}\n* || {{Unas {$people} personas toman agua del río: a sus casas no llega la red, y la salita las ve cada vez más seguido.}}\n* * {{Unas {$people} personas de {$neighbourhood} toman agua del río: a sus casas no llega la red, y la salita las ve cada vez más seguido.}}",
					b: "En las salitas cerca del río atienden más diarreas y problemas de piel. Las familias de ahí dicen que no tienen canilla.",
					c: ".input {$people :number}\n.match $people\none {{Una madre les contó a las enfermeras que hierve agua del río para los chicos; no hay otra para tomar.}}\n* {{{$people} personas al lado del río toman lo que trae. Las enfermeras dicen que se nota.}}",
				},
				lasting: {
					a: "Las familias del río siguen tomando de ahí, y siguen viniendo a la salita.",
					b: ".input {$people :number}\n.match $people\none {{Sigue habiendo una familia que toma agua del río.}}\n* {{Siguen {$people} personas tomando agua del río, y se nota en la fila de la salita.}}",
				},
				severe: {
					a: ".input {$people :number}\n.input {$neighbourhood :string}\n.match $people $neighbourhood\none || {{El río al lado de su casa está podrido, y una familia lo sigue tomando.}}\none * {{El río en {$neighbourhood} está podrido, y una familia lo sigue tomando.}}\n* || {{{$people} personas toman agua de un río que ya está podrido. Las salitas de ahí no dan abasto con las diarreas.}}\n* * {{{$people} personas de {$neighbourhood} toman agua de un río que ya está podrido. Las salitas de ahí no dan abasto con las diarreas.}}",
					b: "Hay cuadras enteras al lado del río que toman lo que trae, y los chicos se están enfermando.",
				},
				advice:
					"Las familias del río piden agua de red en sus casas; las salitas piden además un río más limpio.",
			},
			"schools-full": {
				first: {
					a: ".input {$pupils :number}\n.match $pupils\none {{Hay un alumno con escuela cerca, pero todas las que le quedan a mano están llenas.}}\n* {{Hay {$pupils} alumnos con escuela cerca, pero todas las que les quedan a mano están llenas.}}",
					b: "Las escuelas están llenas. Los directivos tienen que decirles que no a las familias.",
					c: "Hay más alumnos que bancos en las escuelas cercanas.",
				},
				lasting: {
					a: "Las escuelas siguen llenas.",
					b: ".input {$pupils :number}\n.match $pupils\none {{Sigue habiendo un alumno sin banco.}}\n* {{Siguen {$pupils} alumnos sin banco.}}",
				},
				advice:
					"Los padres donde las escuelas están llenas piden otra escuela, o una más grande. Lo que cuenta son bancos con maestro.",
			},
			"teachers-from-region": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Un docente viene de la región: no alcanzan los vecinos con título para enseñar.}}\n* {{{$people} docentes vienen de la región: no alcanzan los vecinos con título para enseñar.}}",
					b: "Las escuelas toman docentes de afuera.",
					c: "No tenemos suficientes vecinos con título para las escuelas, así que traemos docentes de la región.",
				},
				lasting: {
					a: "Seguimos trayendo docentes de la región.",
					b: "Las escuelas siguen dependiendo de docentes de afuera.",
				},
				advice:
					"Los directores preferirían contratar gente de acá. Un instituto superior forma maestros con nuestros egresados de secundaria, y desde los 5.000 habitantes lo sostiene la provincia.",
			},
			"clinicians-from-region": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Un trabajador de la salud viene de la región: no alcanzan los vecinos con título.}}\n* {{{$people} trabajadores de la salud vienen de la región: no alcanzan los vecinos con título.}}",
					b: "Los centros de salud toman personal de afuera.",
					c: "No tenemos suficientes vecinos con título para los puestos de salud, así que traemos personal de la región.",
				},
				lasting: {
					a: "Seguimos trayendo personal de salud de la región.",
					b: "Los centros de salud siguen dependiendo de personal de afuera.",
				},
				advice:
					"Las salitas preferirían contratar gente de acá. Un instituto superior forma enfermeros con la orientación en biología, y desde los 5.000 habitantes lo sostiene la provincia; con universidad y sala de internación, una facultad de medicina forma médicos.",
			},
			"exams-better": {
				first: {
					a: "Los exámenes de este año salieron mejor que los del año pasado: aprobó una parte mayor de los chicos.",
					b: "Buenas noticias de las escuelas: subió la proporción de aprobados.",
					c: "Este año pasó de grado una parte mayor de los chicos que el año pasado.",
				},
			},
			"graduates-idle": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Una persona egresada trabaja en un puesto que no pide lo que estudió. La escuela hizo su parte; el trabajo no la acompañó.}}\n* {{{$people} egresados trabajan en puestos que no piden lo que estudiaron. Las escuelas hicieron su parte; el trabajo no las acompañó.}}",
					b: "Formamos técnicos y programadores, y algunos terminan reponiendo góndolas.",
					c: ".input {$people :number}\n.match $people\none {{Una persona egresada cobra el sueldo básico porque acá ningún puesto usa lo que aprendió.}}\n* {{{$people} egresados cobran el sueldo básico porque acá ningún puesto usa lo que aprendieron.}}",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Sigue una persona egresada en un puesto por debajo de lo que estudió. Un título rinde solo donde hay trabajo que lo pida.}}\n* {{Siguen {$people} egresados en puestos por debajo de lo que estudiaron. Un título rinde solo donde hay trabajo que lo pida.}}",
					b: "Otro mes de egresados cobrando lo mismo que cualquiera. Es desaprovechar una buena escuela.",
				},
				advice:
					"Los egresados preguntan dónde están los trabajos que usan lo que aprendieron: oficinas, fábricas y trabajo técnico cerca de ellos harían que el sueldo acompañe.",
			},
			"university-struggling": {
				first: {
					a: ".input {$count :number}\n.match $count\none {{La universidad privada llenó menos del 40% de sus vacantes de primer año. Un año más así y anuncia que cierra.}}\n* {{{$count} universidades privadas llenaron menos del 40% de sus vacantes de primer año. Un año más así y anuncian que cierran.}}",
					b: "Este año se anotaron pocas familias en la universidad privada. Los dueños están haciendo cuentas.",
					c: "El primer año de la universidad privada tiene más bancos vacíos que alumnos.",
				},
				lasting: {
					a: "La universidad privada sigue esperando su próxima inscripción. Otra floja y cierra.",
					b: "En la universidad privada todos miran la inscripción del año que viene.",
				},
				advice:
					"Sus alumnos vienen de familias de clase media baja para arriba que pueden pagar la cuota. Los dueños dicen que una ciudad con más de esas familias, y con puestos que piden título, llenaría sus vacantes.",
			},
			"university-closing": {
				first: {
					a: ".input {$count :number}\n.match $count\none {{La universidad privada anunció que cierra en un año. Dos años seguidos se anotaron muy pocos.}}\n* {{{$count} universidades privadas anunciaron que cierran en un año. Dos años seguidos se anotaron muy pocos.}}",
					b: "La universidad privada ya no toma alumnos nuevos. En un año cierra sus puertas.",
					c: "Las familias con hijos en la universidad privada me preguntan dónde van a estudiar el año que viene.",
				},
				lasting: {
					a: "Se acerca el día en que cierra la universidad privada.",
					b: "Sigue sin haber marcha atrás para la universidad privada. Sus alumnos van a necesitar lugar en algún lado.",
				},
				advice:
					"Cuando cierre, sus alumnos pasan a vacantes públicas donde haya lugar y el resto se va a estudiar afuera. Las familias preguntan si la universidad nacional tiene lugar, o si podría abrir una segunda.",
			},
			"specialists-untrained": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Las cirugías y la terapia intensiva necesitan un especialista más, y ningún hospital de acá los forma.}}\n* {{Las cirugías y la terapia intensiva necesitan {$people} especialistas más, y ningún hospital de acá los forma.}}",
					b: "Nuestros médicos no se pueden especializar sin una sala de internación donde hacer la residencia.",
					c: ".input {$people :number}\n.match $people\none {{Nos falta un especialista en los quirófanos y la terapia intensiva.}}\n* {{Nos faltan {$people} especialistas en los quirófanos y la terapia intensiva.}}",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Sigue faltando un especialista, y sigue sin haber dónde formarlo.}}\n* {{Siguen faltando {$people} especialistas, y sigue sin haber dónde formarlos.}}",
					b: "Los quirófanos siguen esperando especialistas que no tenemos cómo formar.",
				},
				advice:
					"Los médicos jóvenes dicen que se formarían acá si hubiera una sala de internación: cuatro años de residencia, con los especialistas de la región supervisando a los primeros.",
			},
			"specialists-training": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Nos falta un especialista. Los residentes de las salas terminan en menos de cuatro años.}}\n* {{Nos faltan {$people} especialistas. Los residentes de las salas terminan en menos de cuatro años.}}",
					b: ".input {$residents :number}\n.match $residents\none {{Un médico hace la residencia en nuestras salas para cubrir el hueco en cirugía y terapia intensiva.}}\n* {{{$residents} médicos hacen la residencia en nuestras salas para cubrir el hueco en cirugía y terapia intensiva.}}",
					c: "A los quirófanos les faltan especialistas, pero los próximos ya se están formando acá.",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Sigue faltando un especialista mientras los residentes se forman.}}\n* {{Siguen faltando {$people} especialistas mientras los residentes se forman.}}",
					b: "Un especialista tarda cuatro años en formarse, y los nuestros ya están en camino.",
				},
				advice:
					"Los residentes dicen que más salas formarían a más. Cada especialista nuevo además deja que las salas tomen más, así que el faltante se cierra cada vez más rápido.",
			},
			"students-leave": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Uno de los egresados de la secundaria de este año se fue a estudiar: no hay lugar en una universidad a menos de una hora.}}\n* {{{$people} egresados de la secundaria de este año se fueron a estudiar: no hay lugar en una universidad a menos de una hora.}}",
					b: ".input {$people :number}\n.match $people\none {{Este año una familia despidió a un hijo que se fue a estudiar a otra ciudad.}}\n* {{Este año {$people} familias despidieron a un hijo que se fue a estudiar a otra ciudad.}}",
					c: "Cada marzo algunos de nuestros egresados arman la valija para una ciudad universitaria. Acá no hay ninguna a menos de una hora.",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Sigue habiendo un estudiante afuera por falta de universidad cerca.}}\n* {{Siguen {$people} estudiantes afuera por falta de universidad cerca.}}",
					b: "Nuestros mejores alumnos se siguen yendo a estudiar. Algunos vuelven; muchos no.",
				},
				advice:
					"Las familias preguntan por qué sus hijos tienen que irse a estudiar, si una universidad nacional los dejaría acá y atraería estudiantes de la región. Los que se van vuelven solo cuando hay puestos que piden su título.",
			},
			"graduates-drained": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Este año se fue un egresado de la universidad: acá no hay puesto que pida su título.}}\n* {{Este año se fueron {$people} egresados de la universidad: acá no hay puestos que pidan su título.}}",
					b: "Formamos ingenieros y abogados, y después los contrata otra ciudad.",
					c: "Nuestros egresados se van con el título bajo el brazo. Los puestos que los necesitan están en otra parte.",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Otro egresado que se va por falta de trabajo para su título.}}\n* {{Otros {$people} egresados que se van por falta de trabajo para su título.}}",
					b: "La universidad sigue recibiendo gente que no tenemos dónde emplear.",
				},
				advice:
					"Los egresados dicen que se fueron adonde estaban los puestos: las torres de oficinas piden título a casi un tercio de su personal, y las centrales, las plantas de agua y las fábricas contratan ingenieros. Cerca de la universidad, esos puestos los retendrían.",
			},
			"exams-worse": {
				first: {
					a: "Los exámenes de este año salieron peor que los del año pasado: aprobó una parte menor de los chicos.",
					b: "Este año bajó la proporción de aprobados.",
					c: "En proporción, pasaron de grado menos chicos que el año pasado.",
				},
				advice:
					"Los padres dicen que los cursos sin maestro son los que se atrasan; una escuela con todo su personal enseña mejor.",
			},
		},
		planning: {
			building: {
				first: {
					a: "Se están levantando edificios nuevos de {$zone}. Hay grúas en el horizonte.",
					b: "Los desarrolladores empezaron obra hoy. {$zone} crece.",
					c: "Esta semana arrancaron obras de {$zone}. La ciudad se mueve.",
					d: "Los lotes de {$zone} se están llenando. Hay movimiento en las obras.",
					e: "Esta semana aprobé planos nuevos de {$zone}. Da gusto verlos construirse.",
				},
			},
			"leaving-waste": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Una familia se mudó esta semana: dice que está cansada de la basura que se junta en la calle.}}\n* {{Se fueron {$people} personas esta semana, cansadas de la basura que se junta en la calle.}}",
					b: "Los vecinos dicen que se mudan adonde pase el camión: el {$dirty} vive entre basura que nadie recoge.",
					c: "Las inmobiliarias me cuentan que ahora lo primero que pregunta la gente es si pasa el camión por la cuadra.",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Otra familia se fue por la basura esta semana.}}\n* {{Otras {$people} personas se fueron por la basura esta semana.}}",
					b: "Siguen yéndose familias de los distritos más sucios; los que se quedan dicen que lo están pensando.",
				},
				advice:
					"Los que se quedan piden que vuelvan los camiones; las familias vuelven cuando las calles están limpias.",
			},
			litter: {
				first: {
					a: "Los vecinos de {$street} dicen que la basura en la calle empeora cada semana.",
					b: "{$street} es la calle más sucia de la ciudad: envoltorios, latas, de todo.",
					c: "En {$street} los envoltorios y las latas se juntan más rápido de lo que las cuadrillas los levantan.",
				},
				lasting: {
					a: "{$street} sigue siendo la calle más sucia de la ciudad.",
					b: "Los comerciantes de {$street} dicen que el barrido ahí se atrasa mes tras mes.",
				},
				severe: {
					a: "{$street} está tapada de basura, dicen los vecinos.",
					b: "Los comerciantes de {$street} ya barren su propia puerta; con el resto las cuadrillas no dan abasto.",
				},
				advice:
					".input {$cause :string}\n.match $cause\nunder-swept {{Las cuadrillas piden más barrido donde camina la gente; una campaña por calles limpias haría, en unos años, que hiciera falta menos.}}\nno-bins {{Las cuadrillas piden más cestos: la gente tira al piso lo que no tiene dónde tirar.}}\nhabit {{Las cuadrillas dicen que barrer más ayuda hoy, pero la costumbre solo la cambia una campaña en las escuelas, y lleva años.}}\n* {{Los vecinos piden más barrido en esa calle, o cestos a lo largo: la gente que pasa tira más de lo que las cuadrillas levantan.}}",
			},
			"waste-uncollected": {
				first: {
					a: ".input {$districts :number}\n.match $districts\none {{En un distrito las bolsas están en la esquina hace {$days} días. Los vecinos quieren saber cuándo pasa el camión.}}\n* {{En {$districts} distritos se juntan bolsas en las esquinas; en el peor hay {$days} días de basura esperando.}}",
					b: "Los vecinos me mandan fotos de las bolsas en su esquina. Nadie pasó a buscarlas.",
					c: "Anoche los perros rompieron las bolsas otra vez, dicen los vecinos. Hace días que no pasa el camión.",
				},
				lasting: {
					a: ".input {$districts :number}\n.match $districts\none {{En un distrito la basura se sigue juntando.}}\n* {{En {$districts} distritos la basura se sigue juntando.}}",
					b: "Siguen las bolsas en las esquinas. Las salitas de ahí atienden más chicos con diarrea.",
				},
				severe: {
					a: "Después de {$days} días sin camión, algunos vecinos queman la basura en la calle.",
					b: "El olor llega a la otra cuadra, dicen los vecinos. Algunos ya queman las bolsas.",
				},
				advice:
					"Los vecinos piden camiones que pasen, y un lugar adonde llevar lo que recogen. Antes la recogía la provincia; volvería con un convenio.",
			},
			"site-filling": {
				first: {
					a: "Los del {$building} dicen que a este ritmo se llena en {$years} años.",
					b: "El {$building} se está llenando. Los operarios preguntan adónde va la basura cuando no quede lugar.",
					c: "Los camiones del {$building} ya descargan en el último lugar que queda.",
				},
				lasting: {
					a: "El {$building} se sigue llenando: al ritmo de hoy le quedan {$years} años.",
					b: "Los operarios del {$building} siguen preguntando qué viene después.",
				},
				severe: {
					a: "El {$building} está lleno. Los camiones no tienen dónde descargar.",
					b: "No queda lugar en el {$building}, y los camiones vuelven cargados.",
				},
				advice:
					"Los operarios piden un lugar nuevo antes de que este cierre: lo bastante lejos de las casas para que los vecinos no lo sufran, y lo bastante cerca para que los camiones no pasen el día en la ruta.",
			},
			"waiting-for-sewer": {
				first: {
					a: ".input {$lots :number}\n.match $lots\none {{Un desarrollador tiene planos para algo más denso en un lote, y no arranca sin cloaca en la calle.}}\n* {{Hay desarrolladores con planos para edificios más densos en {$lots} lotes, y no arrancan sin cloaca en la calle.}}",
					b: "Los constructores me traen planos de edificios de departamentos y se los vuelven a llevar: la calle no tiene cloaca que se lleve los desechos.",
					c: "Los pozos ciegos no dan abasto para un edificio, dicen los constructores. Primero quieren la cloaca.",
				},
				lasting: {
					a: ".input {$lots :number}\n.match $lots\none {{Un lote sigue esperando la cloaca antes de que se levante algo más denso.}}\n* {{{$lots} lotes siguen esperando la cloaca antes de que se levante algo más denso.}}",
					b: "Otro mes de planos de departamentos en un cajón, esperando la cloaca. Mientras tanto, levantan casas.",
				},
				advice:
					"Los desarrolladores piden cloacas bajo las calles donde quieren construir más denso. Si la ciudad todavía no tiene descarga cloacal, piden eso primero.",
			},
			"water-near": {
				first: {
					a: "Los desarrolladores cuentan con lo que da un mes seco, y estamos cerca de ese límite. Pronto se van a frenar las obras nuevas.",
					b: "Casi toda el agua con la que cuentan los desarrolladores ya está comprometida. Unas manzanas más y dejan de presentar planos.",
					c: "Ahora miro más la cifra del agua que el mapa de zonas: estamos cerca de lo que da un mes seco.",
				},
				lasting: {
					a: "Seguimos cerca del agua con la que cuentan los desarrolladores. Cuando se acabe, se frena la construcción.",
					b: "Otro mes al límite con el agua. Los planos siguen llegando, pero no por mucho.",
				},
				advice:
					"Los desarrolladores dicen que van a parar cuando se acabe el agua, y más bombas en el río solo se reparten el mismo río. Un pozo o una toma en el estuario los mantendría construyendo.",
			},
			"no-land": {
				first: {
					a: "Los desarrolladores pasan por mi oficina y se van con los planos bajo el brazo.",
					b: "Hay inversores con ganas de construir. Me preguntan dónde, y no sé qué contestarles.",
					c: "Los constructores recorren la ciudad buscando un lote. Vuelven con las manos vacías.",
					d: "La demanda está; lo que no hay es lugar en el mapa.",
					e: "Tuve constructores todo el día preguntándome lo mismo: ¿dónde?",
					f: "Todos quieren construir acá. Lo que no puedo es mostrarles dónde.",
				},
				lasting: {
					a: "Siguen viniendo constructores, y se siguen yendo sin firmar nada.",
					b: "Otro mes de planos que no tienen adónde ir.",
					c: "La demanda no se fue. La falta de terreno, tampoco.",
				},
				advice:
					"Los desarrolladores tienen compradores y no tienen lotes. Piden un par de manzanas más zonificadas sobre las calles, o más densidad donde ya hay edificios.",
			},
			"no-room": {
				first: {
					a: "Nos estamos quedando sin lugar dentro de los límites. Solo nos queda libre {$share} de la tierra.",
					b: "Casi todas las manzanas dentro de los límites ya tienen destino. Queda {$share}, nada más.",
					c: "Casi no quedan lotes libres en la ciudad: {$share} de nuestra tierra.",
				},
				lasting: {
					a: "Seguimos con apenas {$share} de la tierra libre. El crecimiento va a tener que ir a algún lado.",
					b: "Los límites no se movieron, y la tierra libre sigue achicándose.",
				},
				severe: {
					a: "No queda tierra libre dentro de los límites. La ciudad no puede crecer sin más.",
					b: "No queda un lote libre en la ciudad. Cada casa nueva necesita tierra que no tenemos.",
				},
				advice:
					"Los desarrolladores dicen que no queda lugar dentro de los límites. Preguntan si la ciudad podría comprarle tierra a la provincia de al lado, o dejar crecer los edificios en altura en los lotes que tenemos.",
			},
			"shopping-away": {
				first: {
					a: "Las familias se van a hacer las compras a la región. El {$share} de lo que gastan, {$amount} este mes, sale de la ciudad.",
					b: "Los sábados muchas familias salen a comprar a otro lado. Acá faltan comercios.",
					c: "Este mes {$amount} de lo que gastan los vecinos fue a comercios de la región, y con eso los ingresos brutos.",
				},
				lasting: {
					a: "Sigue yéndose a los comercios de la región el {$share} del gasto de los hogares.",
					b: "Otro mes de compras fuera del pueblo. Es plata que nuestros comercios nunca ven.",
				},
				severe: {
					a: "La mayor parte de lo que gastan las familias ya va a la región: el {$share}. Nuestros comercios no dan abasto.",
					b: "Somos un pueblo donde se duerme y se compra afuera: este mes se fueron {$amount}.",
				},
				advice:
					"Los vecinos dicen que tienen que salir de la ciudad para comprar. Los comerciantes abrirían cerca de las casas si hubiera suelo comercial, y el gasto, los puestos y los ingresos brutos quedarían acá.",
			},
			"bad-sites": {
				first: {
					a: "Los constructores dicen que algunos lotes zonificados no sirven: mucha pendiente o mal ubicados.",
					b: "Hay terreno zonificado que nadie quiere. Lo recorren y niegan con la cabeza.",
					c: "Los desarrolladores me dicen que el suelo de algunos lotes no da para lo que quieren hacer.",
				},
				lasting: {
					a: "Esos lotes incómodos siguen vacíos.",
					b: "Sigue habiendo terreno zonificado donde nadie puede construir.",
				},
				advice:
					"Los constructores dicen que ahí el terreno es muy empinado; piden nivelarlo, o zonificar tierra más plana. La vista del terreno muestra la pendiente.",
			},
			"developers-short": {
				first: {
					a: "Los desarrolladores tienen los planos pero no la plata. Están esperando fondos.",
					b: "Los constructores me dicen que arrancarían mañana si les llegara la plata.",
					c: "Hay proyectos trabados por el financiamiento. Ganas no faltan.",
				},
				lasting: {
					a: "Los desarrolladores siguen esperando fondos.",
					b: "Los planos siguen esperando la plata.",
				},
				advice:
					"Los desarrolladores dicen que esperan su propia plata, que sale de lo que rinden los arriendos; tierra más barata y una ciudad que crece la reponen, con tiempo.",
			},
			newcomers: {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Esta semana llegó un vecino nuevo. Se ve el camión de mudanza.}}\n* {{Esta semana llegaron {$people} vecinos nuevos. Se ven los camiones de mudanza.}}",
					b: "Se nota gente nueva en el barrio: caras que no conocía.",
					c: ".input {$people :number}\n.match $people\none {{Alguien eligió esta ciudad esta semana. Algo estamos haciendo bien.}}\n* {{{$people} personas eligieron esta ciudad esta semana. Algo estamos haciendo bien.}}",
					d: ".input {$people :number}\n.match $people\none {{Esta semana se mudó un vecino nuevo. A la noche hay una luz más prendida en la cuadra.}}\n* {{Esta semana se mudaron {$people} vecinos nuevos. A la noche hay más luces prendidas en las cuadras.}}",
					e: "Las inmobiliarias me cuentan que esta semana entregaron llaves.",
				},
			},
			"no-homes": {
				first: {
					a: "La gente quiere venir, y no tiene dónde vivir.",
					b: "Me escriben familias preguntando por algo para alquilar. Está todo ocupado.",
					c: "Las inmobiliarias dicen que tienen todo alquilado. Hay lista de espera.",
					d: "Los recién llegados buscan, pero no hay una sola casa vacía.",
					e: "Me preguntan si queda algo libre. No queda nada.",
				},
				lasting: {
					a: "Sigue sin haber casas vacías. La gente que vendría se va a otro lado.",
					b: "Otro mes con todas las casas ocupadas.",
				},
				advice:
					"Las familias que buscan casa no encuentran. Los constructores dicen que construirían si hubiera más suelo residencial, o más densidad.",
			},
			"no-jobs": {
				first: {
					a: "La gente vendría, pero no hay trabajo para ellos.",
					b: "Me preguntan dónde está el trabajo. Señalo el mapa y no hay nada.",
					c: "Los recién llegados miran alrededor y no encuentran trabajo. No se quedan.",
					d: "La ciudad tiene casas esperando, pero no trabajo que las acompañe.",
					e: "La gente me pregunta por casas, y después por trabajo. Para lo segundo no tengo nada que ofrecer.",
				},
				lasting: {
					a: "Sigue sin haber trabajo para los que llegan. La ciudad no crece.",
					b: "Otro mes sin dónde trabajar.",
				},
				advice:
					"Los recién llegados miran alrededor y no encuentran trabajo. Comerciantes y empresas piden suelo para comercios, oficinas o industria.",
			},
			"region-better": {
				first: {
					a: "La gente dice que en otros lugares de la región se vive más barato, o se gana mejor.",
					b: "Las familias hacen las cuentas y la región sale ganando.",
					c: "Escuché decir que en el pueblo de al lado les iría mejor.",
				},
				lasting: {
					a: "La región les sigue pareciendo mejor que nosotros.",
					b: "La gente sigue comparando, y seguimos perdiendo.",
				},
				advice:
					"Las familias que piensan en mudarse dicen que en otro lado se vive más barato: impuestos, alquileres y cuentas. Lo que las hace quedarse es el trabajo cerca y los buenos servicios.",
			},
			"priced-out": {
				first: {
					a: "Los alquileres crecieron más rápido que lo que ganan algunos hogares, y se están yendo.",
					b: ".input {$people :number}\n.match $people\none {{Esta semana se fue un vecino: el alquiler le había quedado por encima de lo que gana.}}\n* {{Esta semana se fueron {$people} vecinos: el alquiler les había quedado por encima de lo que ganan.}}",
					c: "Vinieron a decirme que se van: el alquiler ya no les entra en el sueldo.",
					d: "Algunos hogares buscaron algo más barato cerca y no encontraron nada que pudieran pagar.",
					e: "Salen camiones de mudanza, y no por gusto: el alquiler les quedó grande.",
				},
				lasting: {
					a: "Los alquileres siguen corriendo más rápido que los sueldos, y los hogares se siguen yendo.",
					b: "Sigue habiendo hogares que se mudan porque el alquiler les quedó grande.",
				},
				advice:
					"Las familias que quedaron afuera dicen que no hay nada que puedan pagar. Los constructores dicen que con más suelo residencial, o más densidad, alguna casa quedaría vacía y los alquileres dejarían de subir.",
			},
			unemployment: {
				first: {
					a: "Hay gente sin trabajo que se está quedando sin ahorros. Algunos se van.",
					b: ".input {$people :number}\n.match $people\none {{Esta semana se fue alguien porque se le acabaron los ahorros.}}\n* {{Esta semana se fueron {$people} personas porque se les acabaron los ahorros.}}",
					c: "Me cuentan que hace rato que buscan trabajo y que no aguantan mucho más.",
					d: "Hay más gente buscando trabajo que puestos para cubrir.",
					e: "Sin trabajo y sin ahorros: algunos hogares están armando las valijas.",
				},
				lasting: {
					a: "Sigue habiendo gente sin trabajo y sin plata. Se van porque no les queda otra.",
					b: "Otro mes con gente que no consigue trabajo.",
				},
				advice:
					"Los desocupados piden trabajo cerca de casa: comercios, oficinas o industria zonificados cerca de donde viven.",
			},
			"buildings-worn": {
				first: {
					a: "Los edificios se ven cansados: pintura descascarada, filtraciones.",
					b: "Los dueños dicen que el mantenimiento se está atrasando.",
					c: "Caminando se ve que hay edificios que necesitan arreglos.",
				},
				lasting: {
					a: "Los edificios se siguen gastando.",
					b: "Sigue habiendo más desgaste que mantenimiento.",
				},
				advice:
					"Los dueños dicen que sus edificios cuestan más de arreglar cuanto más espera el presupuesto de mantenimiento.",
			},
			"block-green": {
				first: {
					a: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{Hay un pedazo de tierra zonificada en el medio de una manzana al que no llega ningún lote. Los vecinos lo cortan ellos mismos.}}\n* {{En {$neighbourhood} hay un pedazo de tierra zonificada en el medio de la manzana al que no llega ningún lote. Los vecinos lo cortan ellos mismos.}}",
					b: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{Los desarrolladores preguntan por la tierra del centro de una manzana: está zonificada, pero ninguna calle llega lo bastante cerca para construir.}}\n* {{Los desarrolladores preguntan por la tierra del centro de las manzanas de {$neighbourhood}: está zonificada, pero ninguna calle llega lo bastante cerca para construir.}}",
					c: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{Los vecinos hicieron del centro de una manzana una canchita para los chicos. Ahí no se puede construir: no llega ninguna calle.}}\n* {{Los vecinos de {$neighbourhood} hicieron del centro de una manzana una canchita para los chicos. Ahí no se puede construir: no llega ninguna calle.}}",
				},
				lasting: {
					a: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{El centro de esa manzana sigue siendo pasto donde nadie puede construir.}}\n* {{El centro de esa manzana de {$neighbourhood} sigue siendo pasto donde nadie puede construir.}}",
					b: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{Los vecinos siguen cortando el pasto de la tierra a la que no llega ningún lote.}}\n* {{Los vecinos de {$neighbourhood} siguen cortando el pasto de la tierra a la que no llega ningún lote.}}",
				},
				advice:
					"Los desarrolladores piden una calle corta por el medio de la manzana: abriría lotes de los dos lados.",
			},
			"rents-falling": {
				first: {
					a: "Hay demasiadas viviendas vacías, y los alquileres están bajando. Los constructores esperan a que se llenen.",
					b: "Los propietarios bajan los alquileres para llenar las viviendas vacías. Mientras tanto, nadie empieza obras nuevas.",
					c: "Ahora tenemos más viviendas que familias para ocuparlas, y los alquileres lo muestran.",
				},
				lasting: {
					a: "Siguen las viviendas vacías y los alquileres siguen bajando. Los constructores todavía esperan.",
					b: "Otro mes de viviendas vacías. El alquiler más barato todavía no trajo a las familias.",
				},
				advice:
					"Los propietarios preguntan por qué no vienen familias: puede que la región pague mejor, o que falte trabajo, escuela o salud. Si no es nada de eso, la ciudad tiene más casas de las que necesita por ahora; se van a llenar a medida que crezca.",
			},
			"no-affordable-home": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Un vecino no encontró este mes una vivienda que pueda pagar cerca de su trabajo.}}\n* {{{$people} vecinos no encontraron este mes una vivienda que puedan pagar cerca de su trabajo.}}",
					b: "Hay gente que trabaja y no encuentra un alquiler acorde a su sueldo cerca del trabajo.",
					c: "Las viviendas cerca de los trabajos están por encima de lo que ganan algunos hogares.",
					d: "La gente busca algo que pueda pagar cerca del trabajo, y no lo hay.",
					e: "Algunos hogares se quedan donde están por ahora, pagando más de lo que pueden, porque cerca del trabajo no hay nada acorde a su sueldo.",
				},
				lasting: {
					a: "Sigue habiendo hogares sin una vivienda que puedan pagar cerca del trabajo.",
					b: "Otro mes de gente buscando un alquiler que pueda pagar.",
				},
				advice:
					"Los trabajadores piden casas que puedan pagar cerca de su trabajo: más suelo residencial cerca de donde trabajan, y más denso.",
			},
		},
		environment: {
			"subsidy-drag": {
				first: {
					a: "El subsidio mantiene barata la nafta, y los autos eléctricos pierden {$drag} de las ventas de autos nuevos.",
					b: "Quien compra un auto mira el precio en el surtidor. Con el subsidio, menos eligen eléctrico: {$drag} de las ventas.",
					c: "Combustible barato hoy es más humo por años: el subsidio frena {$drag} de los autos eléctricos nuevos.",
				},
				lasting: {
					a: "El subsidio sigue frenando los autos eléctricos: {$drag} de las ventas de autos nuevos.",
					b: "Cada auto vendido con el subsidio quema combustible una década. Otra vez se fue {$drag} de las ventas para ese lado.",
				},
				advice:
					"Las familias agradecen el surtidor más barato, pero las concesionarias dicen que nadie se pasa al eléctrico mientras el combustible esté subsidiado. Algunos piden que el subsidio se vaya retirando, o que la ayuda llegue por otro lado.",
			},
			"flood-storm": {
				first: {
					a: ".input {$buildings :number}\n.match $buildings\none {{Después de la tormenta, el agua entró en un edificio.}}\n* {{Después de la tormenta, el agua entró en {$buildings} edificios.}}",
					b: "Bajó el agua de la tormenta y quedó el barro. Los vecinos sacan lo que pudieron salvar.",
					c: "La tormenta llenó lo bajo más rápido de lo que pudo desagotar.",
				},
				advice:
					"Las familias en tierras bajas preguntan por qué seguimos construyendo donde llega el agua; el mapa de riesgo de inundación muestra hasta dónde. Donde ya hay casas, piden rellenar el terreno.",
			},
			"flood-surge": {
				first: {
					a: ".input {$buildings :number}\n.match $buildings\none {{Entró el mar y llegó a un edificio.}}\n* {{Entró el mar y llegó a {$buildings} edificios.}}",
					b: "Pasó la sudestada. La costa baja está limpiando.",
					c: "El mar subió sobre la costa baja y se metió en las calles.",
				},
				advice:
					"Las familias de la costa baja preguntan por qué seguimos construyendo donde llega el estuario; el mapa de riesgo de inundación muestra hasta dónde. Donde ya hay casas, piden rellenar el terreno.",
			},
			"flood-displaced": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Un vecino está en lo de familiares o vecinos hasta que se seque su casa.}}\n* {{{$people} vecinos están en lo de familiares o vecinos hasta que se sequen sus casas.}}",
					b: "Hay familias que todavía no pueden volver a casa después del agua.",
					c: ".input {$people :number}\n.match $people\none {{Un vecino quedó fuera de su casa por la inundación.}}\n* {{{$people} vecinos quedaron fuera de sus casas por la inundación.}}",
				},
				advice:
					"Las familias que perdieron su casa piden que nadie vuelva a vivir donde llega el agua; el mapa de riesgo de inundación muestra hasta dónde. Donde ya hay casas, rellenar el terreno ayuda.",
			},
			"river-dirty": {
				first: {
					a: "El río huele mal aguas abajo de la descarga. En ese tramo ya no hay peces.",
					b: "Los vecinos de la costa dicen que el agua se puso gris y ya nadie pesca ahí.",
					c: "El río sale de la ciudad más sucio de lo que entra.",
				},
				lasting: {
					a: "El río sigue sucio aguas abajo de la descarga.",
					b: "Otro mes con el río gris y con olor.",
				},
				severe: {
					a: "El río está podrido aguas abajo de la descarga. Nadie se acerca a la orilla.",
					b: "Hay tramos del río muertos: agua negra, y el olor llega a las casas.",
				},
				advice:
					"El río se limpia solo, despacio, cuando deja de recibir líquido cloacal crudo: lo que lo da vuelta es tratar lo que sale por la descarga. Lo que se asentó en el fondo tarda años en irse.",
			},
			"river-dirty-upstream": {
				first: {
					a: "El río ya entra sucio: los pueblos de aguas arriba le tiran sus cloacas.",
					b: "Donde el río entra a la ciudad ya viene gris. No somos nosotros; son los pueblos de arriba.",
					c: "Caminé hasta donde entra el río. Llega con olor, antes de cualquier descarga nuestra.",
				},
				lasting: {
					a: "El río sigue entrando sucio desde aguas arriba.",
					b: "Otro mes con los pueblos de arriba ensuciando el río antes de que nos llegue.",
				},
				severe: {
					a: "El río entra podrido desde aguas arriba, antes de cualquier descarga nuestra.",
					b: "Los pueblos de arriba le tiran tantas cloacas que llega negro.",
				},
				advice:
					"Los vecinos piden que la ciudad ponga una parte de las obras de la provincia para tratar las cloacas de los pueblos de arriba: un acuerdo de cuenca. La provincia pide que primero tratemos las nuestras.",
			},
			"cleaning-fouled": {
				first: {
					a: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{Los vecinos preguntan para qué limpian si la descarga sigue tirando crudo.}}\n* {{Los vecinos preguntan para qué limpian si la descarga de {$neighbourhood} sigue tirando crudo.}}",
					b: "Estamos limpiando un tramo que la descarga va a volver a ensuciar: lo que sale se asienta otra vez en el fondo.",
					c: "Las cuadrillas limpian, y la descarga de más arriba lo ensucia detrás de ellas.",
				},
				lasting: {
					a: "La descarga sigue tirando al tramo que limpiamos.",
					b: "Otro mes limpiando el río debajo de una descarga que no paró.",
				},
				severe: {
					a: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{Debajo de la descarga el río sigue podrido por más que lo limpiemos.}}\n* {{Debajo de la descarga de {$neighbourhood} el río sigue podrido por más que lo limpiemos.}}",
					b: "Lo que sacamos vuelve en meses: la descarga tira más de lo que cualquier cuadrilla puede sacar.",
				},
				advice:
					"Los vecinos piden que primero se trate lo que sale por esa descarga y después se limpie el río, así el fondo queda limpio.",
			},
			"cesspits-overflow": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Un vecino dice que el pozo ciego al lado de su casa rebalsa.}}\n* {{Unas {$people} personas viven al lado de pozos ciegos que rebalsan, dicen las familias: ahí la tierra ya no absorbe más.}}",
					b: "Hay vecinos con líquido cloacal en el patio. Dicen que el pozo ya no da más.",
					c: "Las salitas cerca de las manzanas bajas atienden más diarreas: ahí los pozos rebalsan.",
				},
				lasting: {
					a: "Los pozos siguen rebalsando, y las familias de ahí se siguen enfermando.",
					b: "Otro mes con líquido cloacal en los patios, donde las manzanas son más densas o la tierra está húmeda.",
				},
				severe: {
					a: "Hay manzanas enteras con aguas servidas en la puerta. Las salitas de ahí están llenas de diarreas.",
					b: ".input {$people :number}\n.match $people\none {{Los pozos que rebalsan están enfermando a la gente.}}\n* {{{$people} personas viven al lado de pozos que rebalsan, y las salitas lo sienten.}}",
				},
				advice:
					"Las familias con pozos que rebalsan piden cloaca en su calle; donde no hay a qué conectarse, piden primero una descarga.",
			},
			air: {
				first: {
					a: "Hay hollín en los marcos de las ventanas. El aire cerca de las casas está pesado.",
					b: "La gente me habla del aire: hay días en que se siente en la boca.",
					c: "El aire donde vive la gente está más sucio que el de la región.",
				},
				lasting: {
					a: "El aire no se limpió.",
					b: "Sigue el mismo aire pesado sobre las casas.",
				},
				advice:
					"Los vecinos se quejan del polvo de la industria y de las avenidas cerca de sus casas, y piden árboles: sacan parte del aire.",
			},
			"exposure-industry": {
				first: {
					a: "Las salitas cerca de las fábricas ven más tos y dolor de pecho que el resto de la ciudad.",
					b: "Los vecinos que viven al lado de las fábricas y las usinas se enferman más seguido.",
					c: "El humo de las fábricas y los generadores se nota en las salitas.",
				},
				lasting: {
					a: "Siguen llegando más pacientes de las casas pegadas a las fábricas.",
					b: "El aire al lado de las plantas sigue mandando gente a la salita.",
				},
				severe: {
					a: "Vivir al lado de las fábricas está enfermando gravemente a la gente. Las guardias de esa zona están muy por encima del resto.",
					b: "Las casas pegadas a las plantas llenan las guardias.",
				},
				advice:
					"Las familias al lado de las fábricas y las centrales diésel piden distancia: comercios o plazas en el medio, o energía más limpia en lugar de los generadores. Los árboles atajan parte del polvo, no los gases ni el ruido.",
			},
			"exposure-traffic": {
				first: {
					a: "Los vecinos de las calles más transitadas vienen más seguido a la salita.",
					b: "El humo y el ruido de las avenidas se notan en las salitas.",
					c: "Las casas sobre el tránsito pesado se enferman más que el resto.",
				},
				lasting: {
					a: "Las avenidas siguen mandando gente a las salitas.",
					b: "Siguen los casos de pecho y corazón a lo largo de las avenidas.",
				},
				severe: {
					a: "El tránsito está enfermando gravemente a la gente. Las casas sobre las avenidas llenan las guardias.",
					b: "Vivir sobre las avenidas se volvió un problema de salud.",
				},
				advice:
					"Las familias sobre las avenidas piden que el tránsito pesado las rodee, por una circunvalación, o que den a esas avenidas comercios y oficinas en lugar de casas. Los árboles atajan parte del polvo, no los gases ni el ruido.",
			},
			"exposure-other": {
				first: {
					a: "Algo en el aire cerca de algunas casas está enfermando a la gente más seguido.",
					b: "Las salitas ven más casos de pecho de algunos barrios.",
					c: "El aire y el ruido cerca de algunas casas se notan en las salitas.",
				},
				lasting: {
					a: "Siguen llegando más pacientes de los mismos barrios.",
					b: "El aire de esas calles sigue mandando gente a la salita.",
				},
				severe: {
					a: "El aire cerca de algunas casas está enfermando gravemente a la gente.",
					b: "Esos barrios llenan las guardias.",
				},
				advice:
					"Las familias de ahí preguntan por lo que tienen al lado de sus casas, y quieren que se separe una cosa de la otra. Plazas y árboles atajan parte del polvo.",
			},
			noise: {
				first: {
					a: "Donde vive la gente hay mucho ruido.",
					b: "Los vecinos se quejan de que no pueden abrir las ventanas por el ruido.",
					c: "En mi caminata de la mañana casi no se escuchan los pájaros con tanto ruido.",
				},
				lasting: {
					a: "Sigue habiendo mucho ruido cerca de las casas.",
					b: "El ruido no afloja.",
				},
				advice:
					"Los vecinos piden distancia del ruido: plazas u oficinas entre las casas y las avenidas o la industria.",
			},
		},
		politics: {
			"opposition-raise": {
				first: {
					a: "La oposición dice que las cuentas no cierran y quiere subir {$tax}. Se vota el mes que viene.",
					b: "En los pasillos se habla de un proyecto para subir {$tax}. Se vota el mes que viene.",
					c: "Los de enfrente empujan una suba de {$tax}, con el déficit como bandera.",
				},
				advice:
					"Los bloques nos dan un mes. Si el déficit se cierra antes de la votación, el proyecto cae solo; si se aprueba, un veto lo frena, pero la calle nos lo cobra.",
			},
			"opposition-cut": {
				first: {
					a: "La oposición huele que la gente está enojada y propone bajar {$tax}. Se vota el mes que viene.",
					b: "Van a presentar una baja de {$tax}. Queda lindo en los diarios; después vemos quién paga.",
					c: "Con la aprobación así de baja, los de enfrente quieren bajar {$tax}.",
				},
				advice:
					"Los bloques cuentan con el enojo de la gente. Si se la recupera antes de la votación, el proyecto cae solo; si se aprueba y la ciudad no puede pagarlo, un veto lo frena, con costo en la calle.",
			},
			"opposition-passed": {
				first: {
					a: "La legislatura aprobó el proyecto de la oposición sobre {$tax}. Entra en vigencia pronto, salvo que lo vetes.",
					b: "Consiguieron los votos para {$tax}. Ahora te toca a vos.",
					c: "Salió el proyecto sobre {$tax}. El veto está en tus manos, y su costo también.",
				},
				advice:
					"Un veto cuesta aprobación, y dos tercios del concejo pueden insistir. Los veteranos dicen que hay que usarlo solo si la ciudad de verdad no puede vivir con esa ley.",
			},
			"veto-overridden": {
				first: {
					a: "La legislatura insistió y tu veto cayó. La ley queda.",
					b: "Dos tercios votaron contra el veto. Esa la perdimos.",
					c: "Tenían los números: el veto cayó.",
				},
				advice:
					"El concejo mostró que tiene los dos tercios. Los veteranos dicen que hay que contar los votos antes del próximo veto.",
			},
			"bill-passed": {
				first: {
					a: "La legislatura aprobó nuestro proyecto.",
					b: "Tuvimos los votos. Es ley.",
					c: "Salió. Ahora hay que hacerlo andar.",
				},
			},
			"bill-failed": {
				first: {
					a: "La legislatura rechazó nuestro proyecto.",
					b: "No tuvimos los votos.",
					c: "Nuestro proyecto no pasó. Los bloques no nos acompañaron.",
				},
				advice:
					"Los bloques votan con un gobierno popular; con más aprobación, el proyecto podría volver tal cual en la próxima sesión.",
			},
			"approval-low": {
				first: {
					a: "La gente está enojada. La aprobación está tan baja que la oposición huele sangre.",
					b: "La calle no está con nosotros ahora.",
					c: "En la legislatura cuentan cuán impopulares somos, y la cuenta les da a favor.",
				},
				lasting: {
					a: "La aprobación sigue baja.",
					b: "Otro mes con la calle en contra.",
				},
				advice:
					"La aprobación sigue a lo que vive la gente. Dicen sin vueltas qué es lo que más les pesa, y arreglar eso primero es lo que notarían.",
			},
			"agreement-offer": {
				first: {
					a: "Otro gobierno nos propuso un acuerdo y espera respuesta.",
					b: "Hay un acuerdo sobre la mesa. Quieren una respuesta.",
					c: "Nos ofrecieron un acuerdo. Leé los términos antes de firmar.",
				},
				advice:
					"El otro gobierno espera una respuesta. Quién paga y por cuánto tiempo está en la oferta.",
			},
			"demand-building": {
				first: {
					a: "La oposición exige un edificio para los vecinos que se quedan sin atender: {$building}. Se vota el mes que viene.",
					b: "El proyecto ya dice qué y dónde: {$building}, cerca de donde vive la gente.",
					c: "Tres meses con gente sin atender, y los de enfrente se dieron cuenta. Piden construir: {$building}.",
				},
				advice:
					"Si la ciudad construye uno antes de la votación, donde mejor sirva, el proyecto cae solo. Si se aprueba, la plata queda reservada y todavía tenemos tres meses para construirlo a nuestra manera.",
			},
			"demand-set-aside": {
				first: {
					a: "La legislatura aprobó la exigencia de la oposición: {$building}. Cuando se cierre el plazo de veto, su costo queda reservado.",
					b: "Se salieron con la suya: {$building}. O lo construimos nosotros en tres meses, o se hace donde ellos eligieron.",
					c: "La exigencia es ley: {$building}. La plata queda apartada hasta que se construya.",
				},
				advice:
					"Si construimos uno donde mejor sirva en tres meses, la plata vuelve; si no, se levanta en el lugar que ellos eligieron. Un veto antes de que se reserve la plata lo frena, con costo en la calle.",
			},
			"opposition-policy": {
				first: {
					a: "La oposición presentó un proyecto sobre {$policy}. Dicen que la gente está disconforme con cómo la afecta. Se vota el mes que viene.",
					b: "La oposición eligió {$policy} como bandera. Tienen un proyecto para el mes que viene.",
					c: "La gente se queja y la oposición lo escuchó: su proyecto cambia {$policy}.",
				},
				advice:
					"La gente pide que se arregle antes de la votación: si se siente mejor, o si {$policy} cambia antes, el proyecto se cae solo. Si pasa, un veto lo frena, con costo en la calle.",
			},
			"opposition-policy-passed": {
				first: {
					a: "La legislatura aprobó el proyecto de la oposición sobre {$policy}. Entra en vigor pronto, salvo que lo vetes.",
					b: "Salió lo de {$policy}. Ahora te toca a vos.",
					c: "Pasó el proyecto sobre {$policy}. El veto está en tus manos, y su costo también.",
				},
				advice: "Un veto antes de que entre en vigor lo frena, con costo en la calle.",
			},
			"demand-maintenance": {
				first: {
					a: "La oposición quiere una ley que financie el mantenimiento completo. Dicen que dejamos que la ciudad se gaste. Se vota el mes que viene.",
					b: "Medio año con el mantenimiento corto, y ahora hay un proyecto al respecto.",
					c: "Los de enfrente hacen campaña con el mantenimiento de la ciudad. Su proyecto lo financia completo.",
				},
				advice:
					"Si el presupuesto de mantenimiento sube antes de la votación, el proyecto cae solo. Si se aprueba, el mantenimiento queda cubierto por completo durante un año.",
			},
			"maintenance-fixed": {
				first: {
					a: "La legislatura aprobó el mantenimiento completo. Cuando entre en vigencia, queda fijo por un año.",
					b: "El mantenimiento no depende de nosotros por un año: cambiarlo ahora pide una votación.",
					c: "Sacaron la ley de mantenimiento. Las calles lo van a agradecer; la caja, no tanto.",
				},
				advice:
					"El presupuesto del año tiene que hacerle lugar. Si la ciudad de verdad no puede pagarlo, un veto antes de que entre en vigor lo frena, con costo en la calle.",
			},
		},
	},
} satisfies LocaleMessages<typeof en>;
