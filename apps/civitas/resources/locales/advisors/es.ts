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
		badge:
			".input {$count :number}\n.match $count\none {{{$count} quiere hablar}}\n* {{{$count} quieren hablar}}",
	},
	people: {
		treasury: {
			name: "Irene Valdés",
			area: "Tesorería",
			voice: "Cuidadosa, cuenta cada peso, humor seco.",
		},
		utilities: {
			name: "Tomás Olmedo",
			area: "Servicios públicos",
			voice: "Ingeniero que empezó en las cuadrillas; práctico.",
		},
		streets: {
			name: "Nora Quiroga",
			area: "Transporte",
			voice: "Conoce cada esquina y cada pozo; habla como una vecina.",
		},
		services: {
			name: "Julián Ibarra",
			area: "Escuelas, salud",
			voice: "Médico devenido funcionario; cálido e insistente.",
		},
		planning: {
			name: "Marta Lezcano",
			area: "Planeamiento urbano",
			voice: "Arquitecta; paciente, piensa en manzanas y en décadas.",
		},
		environment: {
			name: "Bruno Achával",
			area: "Ambiente",
			voice: "Naturalista que recorre la costa; tranquilo, ve lo que otros no ven.",
		},
		politics: {
			name: "Esteban Moralejo",
			area: "Política",
			voice: "Operador de muchos años; lee la legislatura y la calle.",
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
					"Hay dos caminos: que entre más o que salga menos. Subí un impuesto de a poco, o recortá {$reason} si se puede. Un préstamo te da aire, no te saca del pozo.",
			},
			surplus: {
				first: {
					a: "Cerramos el mes con superávit. No lo festejemos mucho, pero es un alivio.",
					b: "Este mes entró más de lo que salió. Hoy duermo tranquila.",
					c: "Un mes con plata de sobra. Ojalá sigamos así.",
				},
			},
			"renovation-pays": {
				first: {
					a: "Hice las cuentas de renovar un {$building}: se paga solo. Vale la pena pensarlo.",
					b: "Los ingenieros dicen que un {$building} se podría renovar. La obra lleva su tiempo, pero el ahorro queda.",
					c: ".input {$days :number}\n.match $days\none {{Renovar un {$building} llevaría {$days} día y cuesta menos de lo que ahorra. No se dice seguido.}}\n* {{Renovar un {$building} llevaría {$days} días y cuesta menos de lo que ahorra. No se dice seguido.}}",
				},
				advice:
					"Renová el {$building} cuando haya plata en la caja; el inspector muestra cuánto cuesta y cuánto ahorra.",
			},
		},
		utilities: {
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
					"Hace falta más generación: otra planta, o paneles solares si hay lugar. Si ya sobra, fijate en la vista de la red si hay una línea al tope.",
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
					"Hace falta más agua: otra bomba sobre el río o un pozo donde el suelo lo permita. Si alcanza, fijate en la vista de la red si hay un caño al tope.",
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
					"No dependamos solo del río: unos pozos o una toma en el estuario sostienen el agua en un mes seco.",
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
					"Antes de la seca, sumá agua que no dependa de la lluvia: un pozo donde el suelo lo permita, o una toma sobre el estuario.",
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
					"Cambiá ese tramo por un diseño más grande; la vista de la red te muestra cuál es. Si ya es el más grande, tendé una segunda línea desde otro lado.",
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
					"Cambiá ese caño por un diseño más grande; la vista de la red te muestra cuál es. Si ya es el más grande, tendé un segundo caño desde otro lado.",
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
					"Tendé una segunda línea hasta los edificios de más allá, desde otro lado de la red, así no carga uno solo con todos.",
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
					"Tendé un segundo caño hasta los edificios de más allá, desde otro lado de la red, así no carga uno solo con todos.",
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
					"Sumá generación antes de que se construya más: otra planta o paneles solares. Los desarrolladores arrancan apenas la red tiene lugar para su carga.",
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
					"Sumá agua antes de que se construya más: otra bomba o un pozo. Los desarrolladores arrancan apenas la red tiene agua para ellos.",
			},
			"plant-down": {
				first: {
					a: "Se rompió un {$building}. La cuadrilla ya está trabajando, pero nos va a costar.",
					b: "Hoy perdimos un {$building}. Lo están arreglando.",
					c: "Mala noticia: se paró un {$building}. Buena noticia: ya sabemos qué tiene.",
				},
				advice:
					"Las reparaciones salen del presupuesto de mantenimiento; con fondos, las roturas son más raras. Una planta más de las que necesitás cubre la próxima.",
			},
		},
		streets: {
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
					"Abrí una calle hasta el terreno zonificado, unida al resto para que llegue a la ruta; los lotes se llenan cuando tienen salida.",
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
					"Las calles gastadas se rompen. Con mantenimiento se sostienen; la vista de estado muestra cuáles están peor.",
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
					"Subí el presupuesto de mantenimiento: con plata, las cuadrillas bachean lo gastado y repavimentan lo roto. Sale más barato que esperar a que se rompa del todo.",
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
					"Financiá el mantenimiento completo: una calle gastada se bachea barato; una rota se repavimenta entera.",
			},
		},
		services: {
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
					"Hacen falta vacantes en escuelas cerca de donde vive la gente, y con personal. La vista de servicios muestra dónde los chicos no tienen banco o no tienen escuela a mano.",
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
					"Hacen falta salitas cerca de donde vive la gente, y con personal. La vista de servicios muestra adónde no llega la atención.",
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
					"Hacen falta escuelas y salitas cerca de donde vive la gente, y con personal. La vista de servicios muestra adónde no llegan.",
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
					"Construí una escuela más cerca de las casas, o activá el transporte escolar en Políticas para llevar a los chicos más lejos; la vista de servicios muestra a quiénes no se llega.",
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
					"Construí una escuela más cerca de esas casas, o dejá que los micros viajen más tiempo en Políticas.",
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
					"Más vacantes en escuelas cerca de las casas traerían familias que hoy eligen otro lugar.",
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
				advice: "Más lugar en salitas cerca de las casas traería gente que hoy elige otro lugar.",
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
					"Escuelas y salitas cerca de las casas traerían familias que hoy eligen otro lugar.",
			},
		},
		planning: {
			building: {
				first: {
					a: "Se están levantando edificios nuevos de {$zone}. Hay grúas en el horizonte.",
					b: "Los desarrolladores empezaron obra hoy. {$zone} crece.",
					c: "Esta semana arrancaron obras de {$zone}. La ciudad se mueve.",
				},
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
					"Hay demanda y no hay lotes. Zonificá un par de manzanas más junto a las calles, o subí la densidad donde ya hay edificios para que crezcan para arriba.",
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
					"Nivelá el terreno, o zonificá suelo más plano; la vista del terreno muestra la pendiente.",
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
					"Los desarrolladores pagan con lo que ganan en los arriendos; un terreno más barato y una ciudad que crece los vuelven a llenar. También ayuda la paciencia.",
			},
			newcomers: {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Esta semana llegó un vecino nuevo. Se ve el camión de mudanza.}}\n* {{Esta semana llegaron {$people} vecinos nuevos. Se ven los camiones de mudanza.}}",
					b: "Se nota gente nueva en el barrio: caras que no conocía.",
					c: ".input {$people :number}\n.match $people\none {{Alguien eligió esta ciudad esta semana. Algo estamos haciendo bien.}}\n* {{{$people} personas eligieron esta ciudad esta semana. Algo estamos haciendo bien.}}",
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
					"Zonificá más viviendas, o subí la densidad en el suelo residencial; los desarrolladores las construyen cuando hay demanda.",
			},
			"no-jobs": {
				first: {
					a: "La gente vendría, pero no hay trabajo para ellos.",
					b: "Me preguntan dónde está el trabajo. Señalo el mapa y no hay nada.",
					c: "Los recién llegados miran alrededor y no encuentran trabajo. No se quedan.",
				},
				lasting: {
					a: "Sigue sin haber trabajo para los que llegan. La ciudad no crece.",
					b: "Otro mes sin dónde trabajar.",
				},
				advice:
					"Zonificá comercios, oficinas o industria; el trabajo trae gente, y la gente necesita casas.",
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
					"Bajá lo que cuesta vivir acá: impuestos, alquileres y cuentas. Trabajo cerca y buenos servicios hacen que la ciudad valga más que la mudanza.",
			},
			"priced-out": {
				first: {
					a: "Familias que viven acá hace años me dicen que ya no llegan con el alquiler.",
					b: ".input {$people :number}\n.match $people\none {{Esta semana se mudó alguien: el alquiler creció más de lo que gana.}}\n* {{Esta semana se mudaron {$people} personas: el alquiler creció más de lo que ganan.}}",
					c: "La gente busca algo más barato cerca y no hay nada.",
				},
				lasting: {
					a: "Los alquileres siguen subiendo más que los ingresos, y los vecinos se siguen yendo.",
					b: "Otro mes de familias que se mudan porque el alquiler cuesta demasiado.",
				},
				advice:
					"Zonificá más viviendas, o subí la densidad en el suelo residencial: las viviendas libres bajan los alquileres.",
			},
			unemployment: {
				first: {
					a: "Hay gente sin trabajo que se está quedando sin ahorros. Algunos se van.",
					b: ".input {$people :number}\n.match $people\none {{Esta semana se fue alguien porque se le acabaron los ahorros.}}\n* {{Esta semana se fueron {$people} personas porque se les acabaron los ahorros.}}",
					c: "Me cuentan que hace rato que buscan trabajo y que no aguantan mucho más.",
				},
				lasting: {
					a: "Sigue habiendo gente sin trabajo y sin plata. Se van porque no les queda otra.",
					b: "Otro mes con gente que no consigue trabajo.",
				},
				advice:
					"Zonificá donde llega el trabajo: comercios, oficinas o industria, cerca de las casas.",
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
					"Financiá el mantenimiento completo; un edificio gastado cuesta más cuanto más espera.",
			},
		},
	},
} satisfies LocaleMessages<typeof en>;
