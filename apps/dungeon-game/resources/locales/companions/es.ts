/**
 * What each adventurer says in the dungeon while they go with the character, in Rioplatense Spanish, by the
 * moment that brings it up. A line fits in a bubble over their head on an upright phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { lines } from "../lines";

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
		"worn-armor": lines(
			"Tu armadura está por romperse. ¡La mía no!",
			"Con una armadura así aguanté mil golpes.",
		),
		"worn-weapon": lines(
			"Esa arma tuya no aguanta otra batalla.",
			"Se te rompe el arma. A mí me pasó con diez.",
		),
		"last-potion": lines(
			"Queda una poción. Yo ni la necesito. Casi.",
			"¡Una sola poción! Como en mi mejor cuento.",
		),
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
		"worn-armor": lines(
			"Tu armadura tiene más grietas que mi mapa.",
			"Medí la grieta de tu armadura. Es larga.",
		),
		"worn-weapon": lines(
			"A tu arma le queda poco camino.",
			"Tu arma está por romperse. Lo anoté en rojo.",
		),
		"last-potion": lines("Pociones: una. Lo conté tres veces.", "Una poción. Marquemos la salida."),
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
		"worn-armor": lines(
			"Esa armadura no aguanta mucho más.",
			"Mirá tu armadura. Yo la veo con un ojo.",
		),
		"worn-weapon": lines(
			"Tu arma está cansada. Tratala con calma.",
			"Esa arma se rompe pronto. Tené otra a mano.",
		),
		"last-potion": lines(
			"Una poción. Guardala para volver.",
			"Queda una sola poción. No hay vergüenza en subir.",
		),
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
		"worn-armor": lines(
			"Tu armadura desaprueba. Hay que arreglarla.",
			"Atención: esa armadura se rompe. ¿Quién la cuida?",
		),
		"worn-weapon": lines(
			"Tu arma no llega a fin de curso.",
			"Pregunta: ¿qué hacés si se rompe esa arma?",
		),
		"last-potion": lines(
			"Queda una poción. Resta fácil. No me gusta.",
			"Una poción. Eso es un repaso, no un plan.",
		),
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
		"worn-armor": lines(
			"Tu armadura está más blanda que un guiso.",
			"A esa armadura se le va a caer el fondo.",
		),
		"worn-weapon": lines(
			"Tu arma ya no corta ni manteca. Se rompe.",
			"Esa arma está pasada. Un golpe más y chau.",
		),
		"last-potion": lines(
			"Queda una poción. ¡Y sopa! Pero no cura igual.",
			"Una sola poción. Servila cuando haga falta.",
		),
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
		"worn-armor": lines(
			"Diez a uno a que se te rompe la armadura.",
			"Tu armadura no llega a la próxima entrega.",
		),
		"worn-weapon": lines(
			"No apuesto por tu arma. Está por romperse.",
			"¡Ojo! Tu arma se rompe. Eso es dato seguro.",
		),
		"last-potion": lines(
			"¡Última poción! No la apuestes.",
			"Una poción. Las cuentas no me cierran.",
		),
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
		"worn-armor": lines(
			"Disculpá: tu armadura está por romperse.",
			"Uno no quiere molestar, pero esa armadura cruje.",
		),
		"worn-weapon": lines(
			"Con respeto: tu arma no da para otro asalto.",
			"Uno nota que tu arma se rompe. Perdón.",
		),
		"last-potion": lines(
			"Queda una poción. Uno insiste: es para vos.",
			"Uno contó las pociones. Hay una. Lo lamenta.",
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
		"worn-armor": lines("Tu armadura. Se rompe.", "Armadura rota, frío adentro. Cuidado."),
		"worn-weapon": lines("Tu arma. Se rompe.", "Esa arma dura poco. Yo tengo dos."),
		"last-potion": lines("Una poción. No más.", "Queda una poción. Alcanza si pegás primero."),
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
		"worn-armor": lines(
			"¡Tu armadura! ¡Se rompe! ¡La vi moverse!",
			"¡Se te ve la ropa por la armadura! ¡Mirá!",
		),
		"worn-weapon": lines(
			"¡Tu arma! ¡Hizo crac! ¡La oí!",
			"¡Se te rompe el arma! ¿La puedo tener después?",
		),
		"last-potion": lines(
			"¡Una poción! ¡Una! ¡Conté bien! ¡Una!",
			"¡Queda una poción! ¡Fermín diría que volvamos!",
		),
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
		"worn-armor": lines(
			"Tu armadura: ejemplar único, mal conservado.",
			"Nota al margen: tu armadura está por romperse.",
		),
		"worn-weapon": lines("Cito: «crac». Fuente: tu arma.", "Tu arma llega a sus últimas páginas."),
		"last-potion": lines(
			"Pociones: una. Véase también: peligro.",
			"Queda una poción. No conviene agotar la edición.",
		),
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
		"worn-armor": lines(
			"A tu armadura le entra el viento.",
			"Tu armadura cuelga de un hilo. Conozco hilos.",
		),
		"worn-weapon": lines(
			"Tu arma está por romperse. La oigo silbar.",
			"Esa arma se te va a volar en pedazos.",
		),
		"last-potion": lines(
			"Queda una poción. Que no se la lleve el viento.",
			"Una poción sola, como nube en día claro.",
		),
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
		"worn-armor": lines(
			"Se te rompe la armadura, mi vida.",
			"Esa armadura está más seca que enero, mi vida.",
		),
		"worn-weapon": lines(
			"Tu arma no llega a la cosecha, mi vida.",
			"Ay, mi vida, esa arma está por romperse.",
		),
		"last-potion": lines(
			"Te queda una poción, mi vida. Cuidala.",
			"Una sola poción. Con las papas no alcanza.",
		),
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
		"worn-armor": lines(
			"¡Buen día! Tu armadura se está rompiendo.",
			"Con esta luz se ven las grietas de tu armadura.",
		),
		"worn-weapon": lines(
			"Tu arma ya casi no brilla. Está por romperse.",
			"Le queda poca mecha a esa arma.",
		),
		"last-potion": lines(
			"Queda una poción. Una luz chiquita. Alcanza.",
			"¡Buen día! Hay una sola poción. Perdón.",
		),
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
		"worn-armor": lines(
			"El cuervo mira tu armadura. Le ve agujeros.",
			"Esa armadura no tiene cura. Tiene herrero.",
		),
		"worn-weapon": lines(
			"Tu arma se muere. Lo digo como especialista.",
			"El cuervo quiere los pedazos de tu arma.",
		),
		"last-potion": lines(
			"Queda una poción. Las mías no te las ofrezco.",
			"Una poción. El cuervo también sabe contar.",
		),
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
		"worn-armor": lines(
			"Tu armadura ya pide un lugarcito al lado mío.",
			"A esa armadura le queda poco. Sé de eso.",
		),
		"worn-weapon": lines(
			"Tu arma va a descansar pronto. En pedazos.",
			"¿Unas palabras para tu arma? Andá pensando.",
		),
		"last-potion": lines(
			"Una poción. Después de eso, vengo yo.",
			"Queda una poción. Pascual dice que subamos.",
		),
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
		"worn-armor": lines(
			"Tu armadura perdió los remaches.",
			"Oigo flojo ese hierro. El de tu armadura.",
		),
		"worn-weapon": lines(
			"Tu arma está por partirse. Lo dice el sonido.",
			"Mi abuela no le daría otro golpe a esa arma.",
		),
		"last-potion": lines(
			"Queda una poción. La puerta de salida existe.",
			"Una poción sola es un clavo solo.",
		),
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
		"worn-armor": lines(
			"Tu armadura tiene más huecos que mi cerco.",
			"Se te está por ir la armadura. Atala bien.",
		),
		"worn-weapon": lines(
			"Conté las grietas de tu arma. Son muchas.",
			"Esa arma no pasa de hoy. Lunes ya la mordería.",
		),
		"last-potion": lines(
			"Conté las pociones. Me dio una. Conté otra vez.",
			"Una poción. Un rebaño de una es muy poco.",
		),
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
		"worn-armor": lines(
			"A tu armadura le falta un pedazo. Y una hache.",
			"Esa armadura se rompe. ¿Va con be o con ve?",
		),
		"worn-weapon": lines(
			"Tu arma tiene una grieta. No la tallé yo.",
			"Le escribo la despedida a tu arma. Es corta.",
		),
		"last-potion": lines(
			"Queda una poción. Una, sin ese.",
			"«Poción»: queda una. Eso lo escribí bien.",
		),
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
		"worn-armor": lines(
			"¡Ese vestuario se cae! Hablo de tu armadura.",
			"Tu armadura se rompe. ¡Y sin suplente!",
		),
		"worn-weapon": lines(
			"¡Tu arma agoniza! Lo hace muy bien.",
			"Tu arma está por romperse. Es en serio, ¿eh?",
		),
		"last-potion": lines(
			"¡La última poción! Qué momento. Qué nervios.",
			"Queda una poción. Guardala para el final.",
		),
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
		"worn-armor": lines(
			"A tu armadura se le va una pieza. ¿La oís?",
			"Tu armadura vibra mal. Está por romperse.",
		),
		"worn-weapon": lines("Tic, tic, crac. Eso fue tu arma.", "Esa arma ya no engrana. Se parte."),
		"last-potion": lines(
			"Pociones: una. No hay repuesto. No hay.",
			"¿Eh? Sí. Queda una poción. Una.",
		),
		kneeling: lines("Me saltó... un resorte.", "¿Tenés una llave? De las chicas."),
		helped: lines("Tic. Tac. Ando. ¡Ando!", "Buen arreglo. Mejor que los míos."),
		leaving: lines("El pájaro ya canta. Es de día.", "Me sobró un tornillo. ¿Es tuyo?"),
	},
	"adventurer-21": {
		joined: lines("¡A bordo! Vos remás y yo canto.", "Tengo miedo. Vamos antes de que se note."),
		style: lines(
			"¿Oís eso? ¿Es agua?",
			"Huele a humedad. Me encanta.",
			"Acá no hay olas. ¿Cómo duermen?",
		),
		boss: lines("Vi peces más grandes. Uno.", "Con aletas me caería mejor."),
		"team-blow": lines("¡Ola grande!", "¡Picó! ¡Qué pesca!", "¡Vos por babor, yo por estribor!"),
		"hero-hurt": lines("¡Te está entrando agua! ¡Atrás!", "¡Aguantá, que voy con la soga!"),
		"worn-armor": lines("¡Tu armadura hace agua!", "Esa armadura se hunde antes que yo."),
		"worn-weapon": lines(
			"Tu arma está por romperse. Como mi primer remo.",
			"Ese filo no llega a puerto. Digo, tu arma.",
		),
		"last-potion": lines(
			"Queda una poción. ¡Y ni un salvavidas!",
			"Una sola poción. ¿Volvemos a la costa?",
		),
		kneeling: lines("Me hundo... un poquito.", "Gente al agua... Soy yo."),
		helped: lines("¡Floto otra vez! Gracias.", "Pescás gente mejor que yo."),
		leaving: lines("¡Tierra! Digo, ¡cielo!", "Un viaje tranquilo. Hasta me gustó."),
	},
	noa: {
		joined: lines("Vos y yo. Como quedamos.", "Once veces bajé a solas. Esta no."),
		style: lines(
			"Acá dejé una nota. Decía que corras.",
			"Este lugar me lo sé. Cambió igual.",
			"Mirá las vetas. Laten despacio. Bien.",
		),
		boss: lines("Si embiste, correte. Ya te lo escribí.", "En mi mapa era un círculo grande."),
		"team-blow": lines(
			"Así me pegaste a mí. Me acuerdo.",
			"Es más lindo de este lado de tu arma.",
			"En la puerta no estábamos tan de acuerdo.",
		),
		"hero-hurt": lines("¡Atrás! Mis notas iban en serio.", "Vos me sacaste de acá. Ahora me toca."),
		"worn-armor": lines(
			"Tu armadura está por romperse. Así perdí la mía.",
			"Escribí «revisá la armadura». Fue por algo.",
		),
		"worn-weapon": lines(
			"Esa arma se te rompe. Ya bajé así. No funcionó.",
			"Tu arma no dura. Tachalo de la lista.",
		),
		"last-potion": lines(
			"Una poción. Yo seguí con una. No lo hagas.",
			"Te queda una poción. Esa nota la escribí tarde.",
		),
		kneeling: lines(
			"Basta. Basta. ...No, a vos no te digo.",
			"De rodillas otra vez. Qué costumbre.",
		),
		helped: lines("Pedir ayuda era esto. Tomo nota.", "La otra vez también me diste la mano."),
		leaving: lines("Subir también se aprende.", "Arriba hay sopa. Fue idea mía."),
		camp: lines(
			"En un fuego así tallé mi nombre. Mal.",
			"Descansá. Acá abajo duerme muy hondo.",
			"Fuego, sopa, gente. Extrañaba esto.",
		),
		door: lines("Acá te dije que no ibas a pasar.", "Tantos años cerrándola. Pasá, pasá."),
	},
};
