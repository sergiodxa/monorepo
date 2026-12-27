/**
 * What each adventurer says in the dungeon while they go with the character, in Rioplatense Spanish, by the
 * moment that brings it up. A line fits in a bubble over their head on an upright phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The lines of a moment, which are said in turn: two of them, or three for the ones that come up most. */
function lines(first: string, second: string): Record<"first" | "second", string>;
function lines(
	first: string,
	second: string,
	third: string,
): Record<"first" | "second" | "third", string>;
function lines(first: string, second: string, third?: string) {
	return third === undefined ? { first, second } : { first, second, third };
}

export default {
	"adventurer-1": {
		joined: lines("¡Tranquilidad! ¡Llegó Ragnar!", "Te dejo ir adelante. Por cortesía."),
		style: lines(
			"Conozco este lugar. De lejos.",
			"Acá gané mi mejor batalla. O muy cerca.",
			"Yo esto lo imaginaba más chico.",
		),
		boss: lines("Era más bajo en mi historia.", "¡Ja! ...Vos también ves eso, ¿no?"),
		"team-blow": lines(
			"¡Eso va a la historia!",
			"¡Yo lo empecé! ¡Que conste!",
			"¡Así, como en mis cuentos!",
		),
		"hero-hurt": lines("¡Atrás de mi escudo! ¡Ya!", "¡Eh! ¡No me dejes sin público!"),
		kneeling: lines("No me caí. Estoy... descansando.", "Esta parte no se la cuentes a nadie."),
		helped: lines("Iba a levantarme justo ahora.", "Gracias. En serio. No se lo digas a Ingrid."),
		leaving: lines("¡Que preparen la mesa grande!", "Cuento yo, ¿sí? Vos asentí."),
	},
	"adventurer-2": {
		joined: lines("Traje lápiz. Y flechas. En ese orden.", "Vos caminá. Yo cuento los pasos."),
		style: lines(
			"Esto no estaba en el mapa. Ahora sí.",
			"Lindo lugar para no perderse.",
			"Tres salidas. Una, buena.",
		),
		boss: lines("Lo voy a dibujar más chico.", "En el mapa puse una calavera. Por algo."),
		"team-blow": lines(
			"Preciso. Casi parece planeado.",
			"Anotado: eso funciona.",
			"Buen ángulo. El tuyo también.",
		),
		"hero-hurt": lines("Tu mapa termina ahí. Correte.", "Hay un rincón a salvo. Es ese. Andá."),
		kneeling: lines("Marcá este lugar. Con una equis.", "Error de cálculo. Mío, por una vez."),
		helped: lines("Borro la equis, entonces.", "Gracias. Retomo donde estaba."),
		leaving: lines("Para salir, por donde entramos.", "Cuatro hojas y ningún muerto. Buen día."),
	},
	"adventurer-3": {
		joined: lines("Voy a tu lado. Despacio, pero voy.", "Con un ojo alcanza, si mirás bien."),
		style: lines(
			"Pisá donde piso yo.",
			"Hace años era igual. Yo no.",
			"Primero escuchemos. Después entramos.",
		),
		boss: lines("No hace falta apuro. Hace falta cabeza.", "Este no perdona. No le des motivos."),
		"team-blow": lines(
			"Bien. Sin apurarse.",
			"Así se vuelve a casa.",
			"Buen golpe. Volvé a tu lugar.",
		),
		"hero-hurt": lines("Retrocedé. Yo aguanto la puerta.", "Ya perdí a alguien acá. A vos no."),
		kneeling: lines("Seguí. Yo te miro la espalda.", "La rodilla. Siempre la misma."),
		helped: lines("Tenés buena mano. Gracias.", "Hoy no era el día, entonces."),
		leaving: lines("Nadie quedó abajo. Con eso alcanza.", "Hoy hago sopa. Perdón de antemano."),
	},
	"adventurer-4": {
		joined: lines("Presente. ¿Vos? Muy bien. Vamos.", "Regla uno: volvemos. No hay regla dos."),
		style: lines(
			"¿Dónde está la salida? Exacto. Bien.",
			"Tema nuevo. Presten atención. Vos, digo.",
			"Miren todo. Toquen poco.",
		),
		boss: lines("Esto entra en el examen.", "Primero mirá cómo pega. Después, pegá."),
		"team-blow": lines(
			"¡Muy bien! ¡En equipo!",
			"Eso lo voy a dar en clase.",
			"Trabajo en grupo. Excelente.",
		),
		"hero-hurt": lines("¡Recreo! ¡Atrás mío!", "Retirarse también suma puntos."),
		kneeling: lines("Hoy... falta la maestra.", "Que esto les sirva de ejemplo."),
		helped: lines("Diez. Con felicitaciones.", "Aprendiste mejor que yo."),
		leaving: lines("Paso lista... No falta nadie.", "Tarea: dormir ocho horas."),
	},
	"adventurer-5": {
		joined: lines("Traje sopa. Y un martillo.", "¿Comiste? Bueno. ¡Vamos!"),
		style: lines(
			"Acá huele a que falta sal.",
			"Buen lugar para un fuego. Después.",
			"¿Qué se comerá por acá?",
		),
		boss: lines("Para eso no tengo olla.", "Uf. Eso no se ablanda ni en tres días."),
		"team-blow": lines("¡Marchando!", "¡En su punto!", "¡Uno revuelve y el otro sirve!"),
		"hero-hurt": lines("¡Comé algo! ¡Una poción, lo que sea!", "¡A mi mesa no me falta nadie!"),
		kneeling: lines("Bajame el fuego... un ratito.", "Que alguien mire la sopa."),
		helped: lines("¡Te ganaste doble porción!", "Ya está. Ya hierve otra vez."),
		leaving: lines("¡A poner la mesa!", "Cuatro bancos. Vos te sentás en uno."),
	},
	"adventurer-6": {
		joined: lines("Aposté por nosotros. No es presión.", "¿Corremos? Yo ya estoy corriendo."),
		style: lines(
			"¡Uy, esto hay que contarlo!",
			"Cinco monedas a que hay una trampa.",
			"Acá nunca entregué nada. Con razón.",
		),
		boss: lines("Pagan veinte a uno. ¡Vamos nosotros!", "Este no firma el recibo, seguro."),
		"team-blow": lines("¡Entregado!", "¡Eso pagaba doble!", "¡Ja! ¿Viste? ¡Contame que viste!"),
		"hero-hurt": lines("¡Corré! ¡Es mi mejor consejo!", "¡Ey! ¡Tengo plata puesta en vos!"),
		kneeling: lines("Entrega... demorada.", "A esto no le aposté nada."),
		helped: lines("¡Te debo una! Anotá: una.", "Pagan los que apostaron por vos."),
		leaving: lines(
			"¡Primera en llegar! Perdón. Costumbre.",
			"Esto lo saben todos antes de la cena.",
		),
	},
	"adventurer-7": {
		joined: lines("Uno agradece mucho la invitación.", "Permiso. Uno entra primero. Disculpá."),
		style: lines(
			"Con permiso, si hay alguien.",
			"Qué lugar. Uno se limpiaría los pies.",
			"Uno, dos. Así entra uno en calor.",
		),
		boss: lines("Uno va a tener que levantar la voz.", "Un placer. Uno le va a pegar, disculpe."),
		"team-blow": lines("¡Qué amable!", "Uno, dos... ¡y vos el tres!", "Después de vos. ¡Perfecto!"),
		"hero-hurt": lines(
			"¡Disculpá! ¡Uno se mete en el medio!",
			"Por favor, respirá. Uno se encarga.",
		),
		kneeling: lines("Uno pide... la cuenta hasta diez.", "Disculpá la molestia. Uno se cayó."),
		helped: lines("Nueve y medio. Uno te debe la pelea.", "Uno no sabe cómo agradecer. Gracias."),
		leaving: lines("Fue un honor. Uno insiste.", "Uno te abre la puerta. Pasá, pasá."),
	},
	"adventurer-8": {
		joined: lines("Vamos.", "Dos hachas. Alcanza."),
		style: lines("Hace calor acá.", "Vi peores.", "Silencio raro. Atención."),
		boss: lines("Grande. Bien.", "Ese es mío. Bueno. Nuestro."),
		"team-blow": lines("Bien.", "Eso.", "Otra vez."),
		"hero-hurt": lines("Atrás. Yo.", "No te caigas. Hace frío abajo."),
		kneeling: lines("Un momento.", "Molesto. Nada más."),
		helped: lines("Gracias. Me acuerdo de estas cosas.", "Bien. Seguimos."),
		leaving: lines("Buena caza.", "Volvería con vos. Ya está dicho."),
	},
	"adventurer-9": {
		joined: lines("¡Sí! ¡Sí! ¡Vamos! ¿Ya fuimos?", "¡Traje un plan! ¡Es secreto! ¡Es correr!"),
		style: lines(
			"¡Guau! ¡Hace eco! ¡Eco! ¡Eco!",
			"¡Fermín nunca me contó de esto!",
			"¡Quiero ver todo! ¡Primero eso!",
		),
		boss: lines("¡Es enorme! ¡Es buenísimo!", "¡Fermín dijo que no! ¡Pero no está!"),
		"team-blow": lines("¡Pum! ¿Viste? ¡Pum!", "¡Somos un trueno!", "¡Otra! ¡Otra! ¡Otra!"),
		"hero-hurt": lines("¡No, no, no! ¡Cuidado!", "¡Yo los distraigo! ¡Eh! ¡Acá!"),
		kneeling: lines("¡Estoy bien! ¡No estoy bien!", "No le digas a Fermín, ¿sí?"),
		helped: lines("¡Sabía que venías! ¡Sabía!", "¡Ya puedo! ¡Ya puedo! ¡Vamos!"),
		leaving: lines("¡Lámpara, volvimos! ¡Mirá!", "¿Mañana también? ¡Decime que sí!"),
	},
	"adventurer-10": {
		joined: lines("Tomo notas. Vos hacé como siempre.", "Capítulo nuevo. Espero que largo."),
		style: lines(
			"Esto es una nota al pie enorme.",
			"Fijate cómo late la piedra.",
			"Según mi libro, acá no hay nada. Ups.",
		),
		boss: lines("Fuente primaria. Con dientes.", "Decime que viste eso. Necesito un testigo."),
		"team-blow": lines("Véase figura uno.", "Comprobado.", "Eso merece una nota al pie."),
		"hero-hurt": lines("¡No! ¡Todavía no te cité!", "Dejá de sangrar, que no puedo escribir."),
		kneeling: lines("Errata... Me caí.", "Alguien siga el párrafo."),
		helped: lines("Fe de erratas: sigo acá.", "Te subo en los agradecimientos."),
		leaving: lines("Diez páginas. Ocho legibles.", "Fin del capítulo. Qué buen final."),
	},
	"adventurer-11": {
		joined: lines("¡Qué viento lindo para bajar!", "Te até una cinta. Para la suerte."),
		style: lines(
			"¿Sentís? Acá el aire es otro.",
			"Un barrilete acá se aburriría.",
			"De algún lado viene esa brisa.",
		),
		boss: lines("Cuánto aire desplaza eso.", "Los grandes caen con viento de costado."),
		"team-blow": lines("¡Voló!", "¡Viento a favor!", "¡Qué lindo cuando sopla parejo!"),
		"hero-hurt": lines("¡Soltá todo y retrocedé!", "Respirá. El aire todavía está de tu lado."),
		kneeling: lines("Se me cortó el hilo.", "Me quedé sin viento."),
		helped: lines("¡Arriba otra vez! Gracias.", "Me diste cuerda. Literalmente."),
		leaving: lines("¡Cielo! ¡Mirá! ¡Todo ese cielo!", "Mañana lo remontamos juntos."),
	},
	"adventurer-12": {
		joined: lines("Vamos, mi vida. Pasito a paso.", "Traje papas. Nunca se sabe, mi vida."),
		style: lines(
			"Permiso, tierra. Venimos de paso.",
			"Acá podría crecer algo. Con cariño.",
			"Qué tierra más triste, mi vida.",
		),
		boss: lines("Ay, qué grandote. Y qué mal criado.", "Ese pisa fuerte. Y no pide permiso."),
		"team-blow": lines("¡Cosechado, mi vida!", "¡Juntos rinde más!", "¡Así se arranca un yuyo!"),
		"hero-hurt": lines("¡Ponete atrás mío, mi vida!", "Eso no, mi vida. Tomá algo, dale."),
		kneeling: lines("La tierra me llama un ratito.", "Me planté, mi vida. Sin querer."),
		helped: lines("Gracias, mi vida. Broté de nuevo.", "Qué manos buenas tenés."),
		leaving: lines("Gracias, tierra, por devolvernos.", "Vení a casa, mi vida. Hay papas."),
	},
	"adventurer-13": {
		joined: lines("¡Buen día! Llevo la luz.", "¡Buen día! Abajo también se dice."),
		style: lines(
			"Le falta una lámpara. O nueve.",
			"¡Buen día! ...Me gusta saludar igual.",
			"Qué oscuro. Con razón están de mal humor.",
		),
		boss: lines("¡Buen día! ...No, no fue buen día.", "Me parece que se despertó mal."),
		"team-blow": lines("¡Brillante!", "¡Qué buen reflejo!", "¡Así da gusto!"),
		"hero-hurt": lines("¡Vení a la luz! ¡Acá, conmigo!", "Tranquilidad. Todavía estás brillando."),
		kneeling: lines("Se me está... apagando un poco.", "Cuidame la lámpara, ¿sí?"),
		helped: lines("¡Buen día otra vez!", "Prendió de nuevo. Gracias."),
		leaving: lines("Dejé una prendida. Para otro.", "¡Buen día, sol! Te extrañé."),
	},
	"adventurer-14": {
		joined: lines("El cuervo dice que sí. Vamos.", "No toques los frascos. Ninguno."),
		style: lines(
			"Acá crece algo útil. Y venenoso.",
			"Al cuervo no le gusta. A mí sí.",
			"Huele a mal final. Ajeno.",
		),
		boss: lines("El cuervo ya eligió qué ojo.", "Todo es veneno. Es cuestión de tamaño."),
		"team-blow": lines("Prolijo.", "El cuervo aprueba.", "Eso no lo cura nadie."),
		"hero-hurt": lines("Tomá algo. Lo verde no.", "No te mueras. Es mucho papeleo."),
		kneeling: lines("No me mires. El cuervo ya mira.", "Qué vergüenza. Delante del cuervo."),
		helped: lines("Te debo un remedio. Uno bueno.", "El cuervo te dejó un botón. Es mucho."),
		leaving: lines("No fue horrible. Es un elogio.", "El cuervo quiere volver con vos."),
	},
	"adventurer-15": {
		joined: lines("Pascual manda saludos. Vamos.", "Llevo la pala. Es para todo."),
		style: lines(
			"Qué tranquilidad. Muy buen barrio.",
			"Acá hay gente mía. Se nota.",
			"Permiso, vecinos. Seguimos de largo.",
		),
		boss: lines("Va a hacer falta un pozo grande.", "Ya le tomé las medidas. A ojo."),
		"team-blow": lines("Que descanse.", "Trabajo prolijo.", "Yo pongo el pozo."),
		"hero-hurt": lines("Para vos no tengo lugar. ¡Atrás!", "Todavía no. No tengo tu piedra lista."),
		kneeling: lines("Qué cómodo está el piso. Mala señal.", "Decile a Pascual que riegue."),
		helped: lines("Gracias. Tenía turno para más adelante.", "Volví. En mi rubro no se ve mucho."),
		leaving: lines("Salimos caminando. Siempre sorprende.", "Pascual va a querer saberlo todo."),
	},
	"adventurer-16": {
		joined: lines("Yo abro. Vos pasá.", "Mi abuela decía: el hierro primero."),
		style: lines(
			"Buenas bisagras. Se hacían bien.",
			"Este camino necesita una escoba.",
			"Escuchá la piedra. Está firme.",
		),
		boss: lines("Eso está en el medio del camino.", "Todo se abre. Eso también."),
		"team-blow": lines("¡Camino abierto!", "¡Buen fierro!", "¡Al mismo clavo!"),
		"hero-hurt": lines("¡Pasá atrás mío! ¡Está abierto!", "El hierro se dobla y vuelve. Volvé."),
		kneeling: lines("Se me trabó la bisagra.", "Un minuto. Un minuto de verdad."),
		helped: lines("Con un poco de aceite, como nuevo.", "Me abriste la puerta. Me acuerdo."),
		leaving: lines("Dejamos el camino limpio. Eso queda.", "Cerrá despacio, que está durmiendo."),
	},
	"adventurer-17": {
		joined: lines("Conté dos veces. Da bien. Vamos.", "Lunes se quedó. Me dio permiso."),
		style: lines(
			"Acá no hay pasto. Lunes se quejaría.",
			"Quedate cerca. Los rebaños se pierden.",
			"Vamos en fila. Vos sos Martes.",
		),
		boss: lines("Hay lobos que no se dejan contar.", "Ese se comió a otro rebaño. Al mío no."),
		"team-blow": lines("¡Al corral!", "¡Bien arreado!", "Uno, dos... y uno menos."),
		"hero-hurt": lines("¡Al medio del rebaño! ¡Ya!", "No me falles la cuenta, por favor."),
		kneeling: lines("Contame a mí también, ¿sí?", "Me quedé atrás del rebaño."),
		helped: lines("Ahora sí me da la cuenta.", "Gracias. Lunes te va a morder menos."),
		leaving: lines("La cuenta da igual que al bajar.", "Lunes nos va a retar. Vas a ver."),
	},
	"adventurer-18": {
		joined: lines("Traje el martillo. Hoy me acordé.", "Si caigo, revisame la ortografía."),
		style: lines(
			"Qué buena piedra. No dice nada, pobre.",
			"Acá pondría un mojón. Uno cortito.",
			"Ahí dice algo. Creo que «salida».",
		),
		boss: lines("No entra en una piedra. Ni en dos.", "¿«Monstruo» va con be larga?"),
		"team-blow": lines("¡Tallado!", "¡Punto y aparte!", "¡Esa quedó bien escrita!"),
		"hero-hurt": lines("¡No me hagas tallar tu nombre!", "¡Atrás! ¡Que no sé cómo se escribe!"),
		kneeling: lines("Acá... yace no. Todavía no.", "Poné un mojón, así me encuentran."),
		helped: lines("Tacho lo que iba escribiendo.", "Gracias. Va con ce, ¿no?"),
		leaving: lines("Lo voy a tallar: «bolbimos».", "Buen camino. Lo firmo."),
	},
	"adventurer-19": {
		joined: lines("¡Arriba el telón! Bajemos.", "Hoy hago de valiente. Es un estreno."),
		style: lines(
			"¡Qué escenografía! Un poco húmeda.",
			"Odio este lugar. No: lo adoro.",
			"Acá haría la escena del fantasma.",
		),
		boss: lines("Al fin, un villano con presencia.", "Robale la escena. Yo lo distraigo."),
		"team-blow": lines(
			"¡Bravo! ¡Bravo nosotros!",
			"¡Sin ensayar! Mentira: ensayé.",
			"¡Reverencia! ¡Rápido!",
		),
		"hero-hurt": lines("¡Todavía es el primer acto!", "¡A mí, bestia! Vos salí por izquierda."),
		kneeling: lines("Esto no es actuado. ...Esta vez no.", "Muero. No, no muero. Pero casi."),
		helped: lines("¡Bis! ¡Me pidieron un bis!", "Gracias. Sin máscara: gracias."),
		leaving: lines("Baja el telón. Subimos nosotros.", "El público lloró. Era yo."),
	},
	"adventurer-20": {
		joined: lines("Le di cuerda al pájaro. Y a mí.", "¿Eh? ¿Ya salimos? Vamos, vamos."),
		style: lines(
			"Alguien engrasó estas paredes. ¿Quién?",
			"Tic, tic. ¿Lo oís? Me encanta.",
			"Esperá. No. Nada. Después lo mido.",
		),
		boss: lines("¿Cuántas piezas tendrá? Ya veremos.", "Se mueve mal de la izquierda. Ahí."),
		"team-blow": lines("¡Engranó!", "¡Tic, tac, pum!", "¡Eso! ¡Las dos piezas juntas!"),
		"hero-hurt": lines("¡Estás perdiendo aceite! ¡Atrás!", "No tengo repuestos tuyos. ¡Cuidado!"),
		kneeling: lines("Me saltó... un resorte.", "¿Tenés una llave? De las chicas."),
		helped: lines("Tic. Tac. Ando. ¡Ando!", "Buen arreglo. Mejor que los míos."),
		leaving: lines("El pájaro ya canta. Es de día.", "Me sobró un tornillo. ¿Es tuyo?"),
	},
};
