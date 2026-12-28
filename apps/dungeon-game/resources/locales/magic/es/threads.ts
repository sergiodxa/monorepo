/**
 * The texts of threads in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Hilos",
	spells: {
		needle: {
			name: "Aguja",
			about: "Tira una aguja con su hilo, que lastima a un enemigo y lo hace más lento.",
			effects: {
				bounce: "Sigue hacia otro enemigo cercano.",
				multiply: "Tira tres agujas a la vez.",
			},
		},
		web: {
			name: "Telaraña",
			about: "Tiende una red en el piso que sujeta a quien la pisa.",
			effects: {
				reach: "La red es más grande.",
				endure: "Se queda más tiempo.",
				multiply: "Tiende tres redes.",
			},
		},
		"tied-fates": {
			name: "Destinos atados",
			about:
				"Ata a tres enemigos con un mismo hilo. Parte de lo que lastima a uno lastima al resto.",
			effects: {
				slow: "Hace más lento a quien está atado.",
				endure: "El hilo dura más.",
				multiply: "Ata a cinco enemigos.",
				explode: "Cuando uno cae, el hilo tira del resto y los lastima.",
			},
		},
		"giant-spider": {
			name: "Araña gigante",
			about: "Llama a una araña blanca y dorada que envuelve a un enemigo y salta al siguiente.",
			effects: {
				slow: "Quien sale de su seda queda más lento.",
				endure: "Aguanta más golpes.",
				bounce: "Salta a más enemigos.",
				area: "Deja seda en el piso que hace más lentos a los enemigos.",
			},
		},
	},
	send: {
		"giant-spider": "Mandá a tu araña contra un enemigo",
	},
};
