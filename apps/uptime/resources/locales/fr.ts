/**
 * French (fr) translation dictionary for the Uptime app. It maps every UI copy key
 * to its French string across the landing page, dashboard, monitors, alerts, teams,
 * domains, status pages, and toast/error messages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LocaleMessages } from "@sdxc/i18n";

import type { ApiKeyScope } from "~/database/schema";
import type en from "~/resources/locales/en";

export default {
	mcp: {
		meta: {
			title: "MCP for agents | Uptime",
			description:
				"Point an agent at Uptime over Streamable HTTP MCP. One API key with the mcp scope plus the resource scopes your tools need.",
		},
		hero: {
			title: "Une surveillance que les agents peuvent",
			highlight: "piloter",
			description:
				"Streamable HTTP MCP transforme toute l'API de surveillance en outils — créer des moniteurs, lire les statuts, gérer les alertes — depuis n'importe quel client capable de joindre un serveur distant.",
			ctaOut: "Connectez-vous pour configurer MCP",
		},
		protocol: {
			badge: "Streamable HTTP",
		},
		tools: {
			badge: "Une surveillance pensée pour les agents",
			title: "L'API REST, sous forme d'outils",
			description:
				"Fini les scripts jetables. Donnez à un agent une clé d'API aux permissions limitées et laissez-le piloter Uptime comme le fait l'API REST.",
			api: "Chaque capacité de l'API publique est un outil — moniteurs, DNS, TCP, flux, tâches cron, alertes, maintenance, pages de statut, rapports et administration de l'équipe.",
			scopes:
				"Les clés ont besoin de la permission mcp pour se connecter, puis des mêmes permissions de ressources que l'API REST utilise déjà.",
			remote:
				"Connectez-vous en Streamable HTTP avec le protocole 2026-07-28 via mcp-bridge sur @sdxc/mcp.",
		},
		setup: {
			badge: "Votre configuration",
			heading: "Connect your client",
			lead: "Create an API key with the mcp scope, add the resource scopes for the tools you want, then paste this mcp-bridge config into Cursor, Claude, or any stdio MCP client.",
			stepTitles: {
				token: "Create a key",
				scopes: "Grant the scopes",
				configure: "Add the config",
				ask: "Ask your agent",
			},
			steps: {
				token: "Open your team’s API keys and create a key.",
				scopes:
					"Grant mcp, plus every other scope the tools you want already require (for example monitors:read).",
				configure: "Paste the mcp-bridge config into your client’s mcp.json.",
				ask: "Ask the agent to list monitors or create one — it will call the matching tool.",
			},
			scopesNote:
				"Définissez UPTIME_MCP_TOKEN avec votre clé d'API. Les clés ont besoin de la permission mcp pour se connecter, ainsi que de chaque permission déjà requise par les outils voulus (par exemple monitors:read).",
			copy: "Copy config",
			openKeys: "Open the dashboard",
		},
		finalCta: {
			title: "Mettez un agent de garde",
			body: "Connectez-vous, créez une clé avec mcp et les permissions de ressources nécessaires, puis collez la configuration dans votre client.",
			cta: "Connectez-vous pour configurer MCP",
		},
	},

	landing: {
		meta: {
			title: "Uptime par Sergio Xalambrí",
			description: "Surveillance de disponibilité simple et fiable pour les développeurs",
		},

		header: {
			title: "Uptime",

			menu: {
				label: "Principale",
				open: "Ouvrir le menu",
				close: "Fermer le menu",
			},

			groups: {
				features: {
					checks: "Vérifications",
					respond: "Réagir",
					platform: "Plateforme",
				},
				solutions: {
					label: "Solutions",
					useCases: "Par cas d’usage",
					audiences: "Par équipe",
				},
			},

			descriptions: {
				features: {
					monitors: "Vérifs HTTP depuis 9 régions, toutes les 1–60 min",
					dns: "A, MX, TXT et plus, surveillés en continu",
					ssl: "Une alerte avant l’expiration d’un certificat",
					cronJobs: "Un ping par exécution, une alerte en cas de retard",
					contentMonitoring: "Des mots qui doivent, ou non, apparaître",
					flowMonitors: "Se connecter, lire le jeton, appeler l’API",
					browserFlows: "Un vrai navigateur parcourt la page",
					alerts: "Alertes de panne et de retour, avec délai",
					integrations: "Slack, Discord, e-mail et webhooks signés",
					statusPages: "Une page publique à votre image, avec historique",
					maintenance: "Des fenêtres planifiées qui coupent les alertes",
					teams: "Membres illimités, rôles, adhésion par domaine",
					analytics: "Disponibilité et latence P99, gardées 365 jours",
					api: "Gérez vos moniteurs par script via REST",
				},
				docs: {
					mcp: "Votre agent gère les moniteurs via MCP",
				},
				useCases: {
					websiteMonitoring: "Temps de réponse et SSL depuis 9 régions",
					apiMonitoring: "Codes de statut et latence par endpoint",
					saas: "API, tableaux de bord et jobs au même endroit",
					ecommerce: "Repérez un paiement cassé avant de perdre des ventes",
					cronJobs: "Une alerte quand un job est en retard ou absent",
					microservices: "Repérez une panne avant qu’elle ne se propage",
					healthChecks: "Endpoints de santé à votre propre intervalle",
					loginFlows: "La preuve qu’on peut encore se connecter",
				},
				solutions: {
					indieHackers: "Démarrez gratuitement, payez à l’usage",
					soloDevs: "Projets perso surveillés à petit budget",
					startups: "Un prix à l’usage qui suit l’équipe",
					agencies: "Chaque site client dans un seul tableau de bord",
					enterprises: "Domaines vérifiés et accès par rôles",
					devops: "API, MCP et webhooks pour votre pipeline",
				},
			},

			nav: {
				pricing: "Tarifs",
				features: "Fonctionnalités",
				compare: "Comparer",
				docs: "Docs",

				cta: {
					in: "Ouvrir le tableau de bord",
					out: "Commencer la surveillance",
				},
			},
		},

		try: {
			title: "Vérifiez n'importe quelle URL, gratuitement",
			description:
				"Aucun compte requis. Nous effectuons une vérification et vous montrons exactement ce qu'un moniteur signalerait.",
			label: "Vérifier une URL",
			placeholder: "https://exemple.com",
			submit: "Lancer un test",
		},

		hero: {
			pill: "Surveillance Uptime",
			title: "Un 200 sur la page d'accueil {#strong}peut cacher une connexion cassée{/strong}",
			description:
				"Uptime vérifie vos URL depuis toutes les régions, exécute la connexion qui se trouve derrière selon un planning et alerte votre équipe dès qu'une étape échoue, avec chaque commande ouverte aux agents via MCP.",

			cta: {
				in: "Ouvrir le tableau de bord",
				out: "Commencer la surveillance",
				pricing: "Voir les tarifs",
				try: "Surveiller un site {$days} jours, gratuit",
			},

			try: {
				label: "Vérifier une URL",
				placeholder: "https://exemple.com",
				submit: "Lancer un test",
			},

			trustIndicators: {
				freeToStart: "Gratuit pour commencer",
				payForAutomation: "Payez pour l'automatisation",
				cancelAnytime: "Annulez à tout moment",
			},
		},

		trustIndicators: {
			monitorTypes: "Types de moniteur",
			globalRegions: "Régions mondiales",
			daysDataRetention: "Jours d'historique",
			minCheckInterval: "Intervalle minimum",
		},

		/**
		 * Les trois choses qui restent vraies quelle que soit l'ampleur de ce que vous
		 * surveillez. Le prix et le quota sont interpolés depuis `~/config/pricing.ts`,
		 * si bien qu'une valeur littérale obsolète ferait échouer le build de `app/services/public-claims.ts`.
		 */
		benefits: {
			badge: "Pourquoi Uptime",
			title: "Un seul forfait, toutes les vérifications, sans compter",
			description:
				"Trois choses qui restent vraies quelle que soit l'ampleur de ce que vous surveillez.",

			list: {
				everythingIncluded: {
					title: "Tout est inclus",
					description:
						"Vérifications HTTP, DNS, TCP et SSL, signaux de tâches cron, flux en plusieurs étapes — y compris des parcours dans un vrai navigateur — alertes et pages de statut. Un seul forfait, rien vendu en supplément.",
				},
				noMonitorMath: {
					title: "Pas de calcul de moniteurs",
					description:
						"Moniteurs illimités et membres d'équipe illimités. Ajoutez tout ce que vous voulez surveiller, et toutes les personnes qui doivent le voir.",
				},
				payForUsage: {
					title: "Payez votre usage réel",
					description:
						"{$price} par mois comprend {$included} vérifications. Au-delà, vous payez les vérifications que vous effectuez réellement. Les flux navigateur sont mesurés séparément à {$flowRunPrice} pour 1 000 exécutions.",
				},
			},
		},

		features: {
			title: "Chaque façon dont un site tombe, vérifiée",
			description:
				"Disponibilité, latence, certificats, DNS, tâches cron et flux en plusieurs étapes, avec l'alerte dans le canal que votre équipe lit déjà.",
			badge: "Fonctionnalités",
			learnMore: "En savoir plus",

			list: {
				first: {
					title: "Surveillez votre disponibilité",
					description:
						"Suivez vos services 24h/24 et 7j/7, depuis neuf régions et à des intervalles dès une minute. Obtenez des métriques détaillées et des aperçus de performance en un coup d'œil.",
				},
				second: {
					title: "Recevez des alertes partout",
					description:
						"Recevez des notifications instantanées par e-mail, Slack, Discord ou webhooks lorsque vos services subissent des pannes ou des problèmes de performance.",
				},
				third: {
					title: "Payez ce que vous utilisez",
					description:
						"Tarification transparente sans frais cachés. Augmentez ou diminuez selon vos besoins, avec des forfaits qui évoluent avec vos besoins de surveillance.",
				},
				fourth: {
					title: "Pages de statut",
					description:
						"Des pages de statut publiques à l'image de votre marque : ajoutez votre logo, ou refaites toute la page en Liquid avec votre propre balisage, vos polices et vos couleurs.",
				},
				fifth: {
					title: "Surveillance SSL",
					description:
						"Suivez les dates d'expiration des certificats et recevez des alertes avant que vos certificats SSL n'expirent pour éviter les avertissements de sécurité.",
				},
				sixth: {
					title: "Surveillance DNS",
					description:
						"Détectez les modifications d'enregistrements DNS et les problèmes de propagation avant qu'ils n'impactent vos utilisateurs ou ne soient détournés.",
				},
				seventh: {
					title: "Intégrations natives",
					description:
						"Intégrations directes Slack et Discord avec des notifications enrichies, pas seulement des webhooks basiques.",
				},
				eighth: {
					title: "Surveillez des flux entiers",
					description:
						"Exécutez plusieurs requêtes dans l'ordre et vérifiez ce qui revient : connectez-vous, lisez le jeton, appelez le point de terminaison qu'il autorise. La question qu'une vérification isolée ne peut pas poser.",
				},
				ninth: {
					title: "Testez dans un vrai navigateur",
					description:
						"Ouvrez une page en direct, remplissez des champs, cliquez sur des boutons et vérifiez ce que voient les visiteurs après l'exécution de JavaScript. Détectez les pannes de connexion et de paiement qu'une vérification HTTP manquerait.",
				},
			},
		},

		flows: {
			badge: "Moniteurs de parcours",
			title: "Vérifiez tout le parcours, pas une seule URL",
			description:
				"Un moniteur de parcours exécute une courte spécification selon un calendrier : se connecter, lire le jeton, appeler l’endpoint qu’il autorise et vérifier chaque réponse. Par HTTP ou dans un vrai navigateur.",
			link: "Comment fonctionnent les moniteurs de parcours",

			diagram: {
				name: "Une exécution de moniteur de parcours, étape par étape",
				pause: "Mettre l’animation en pause",
				schedule: "Le calendrier lance une exécution",
				scheduleDetail: "Jusqu’à toutes les {$minutes} minutes",
				signIn: "Se connecter",
				token: "Lire le jeton",
				call: "Appeler l’endpoint autorisé",
				check: "Vérifier la réponse",
				passed: "Exécution réussie",
				alert: "Une étape en échec alerte votre équipe",
			},

			runs: {
				name: "Exécutions récentes du flux de connexion, la plus récente en premier",
				title: "Flux de connexion, toutes les {$minutes} minutes",
				label: "Flux de connexion",
				passed: "{$steps} étapes en {$seconds} s",
				failed: "Échec à l’étape {$step} sur {$steps}",
				running: "Étape {$step} sur {$steps}",
				recovered: "Rétabli · {$steps} étapes en {$seconds} s",
				footnote: "L’alerte envoyée à votre équipe nomme la ligne en échec",
				statuses: {
					ok: "Réussi",
					warn: "Lent",
					fail: "Échec",
					pending: "En cours",
				},
			},
		},

		browserExamples: {
			badge: "Flux navigateur",
			title: "À quoi ressemble une vérification dans un vrai navigateur",
			description:
				"Une courte spécification exécutable pilote une session Browser Run en direct — le même parcours qu'un visiteur. Trois exemples que les équipes exécutent selon un calendrier.",
			learnMore: "Découvrir les flux navigateur",

			list: {
				signIn: {
					title: "La connexion arrive sur le tableau de bord",
					description:
						"Remplissez E-mail et Mot de passe, cliquez sur Se connecter, et attendez le titre du tableau de bord une fois le client routé.",
				},
				checkout: {
					title: "Le paiement atteint la confirmation",
					description:
						"Parcourez le panier jusqu'au paiement, puis vérifiez le titre de confirmation qui n'apparaît qu'après un paiement réussi.",
				},
				spa: {
					title: "Une page rendue côté client s'affiche",
					description:
						"Ouvrez une route SPA et attendez le titre que l'hydratation est censée montrer — un 200 sur le shell ne suffit pas.",
				},
			},
		},

		completeFeatureSet: {
			badge: "Également inclus",
			title: "Des alertes qui veulent dire quelque chose",
			description:
				"Fenêtres de maintenance, délais de récupération et vérifications de contenu réservent l'alerte aux vraies pannes.",

			list: {
				maintenanceWindows: {
					title: "Fenêtres de maintenance",
					description:
						"Planifiez des temps d'arrêt et supprimez les alertes pendant les maintenances planifiées",
				},
				contentMonitoring: {
					title: "Surveillance du contenu",
					description:
						"Vérifiez que des mots-clés ou du contenu spécifique apparaissent sur vos pages",
				},
				recoveryAlerts: {
					title: "Alertes de récupération",
					description: "Soyez notifié lorsque les services reviennent en ligne après un incident",
				},
				apiAccess: {
					title: "Accès API",
					description: "API REST complète avec gestion des clés pour l'automatisation",
				},
				alertCooldowns: {
					title: "Délais entre alertes",
					description: "Évitez la fatigue des alertes avec des périodes de délai configurables",
				},
				customHeaders: {
					title: "En-têtes personnalisés",
					description:
						"Ajoutez des en-têtes d'authentification et des paramètres de requête personnalisés",
				},
				cronMonitoring: {
					title: "Surveillance des tâches Cron",
					description:
						"Surveillez les tâches planifiées et les tâches en arrière-plan avec des vérifications de heartbeat",
				},
			},
		},

		useCases: {
			badge: "Cas d'utilisation",
			title: "D'un blog à une flotte de services",
			description:
				"Les mêmes vérifications couvrent une page d'accueil, une API de paiement et les tâches qui tournent derrière.",
			learnMore: "En savoir plus",
			tailoredFor: "Solutions adaptées pour :",

			websiteMonitoring: {
				meta: {
					title: "Surveillance de sites web | Uptime",
					description:
						"Surveillez la disponibilité et les performances de votre site depuis 9 régions du monde. Suivez les temps de réponse et les certificats SSL, et recevez des alertes immédiates en cas de panne.",
				},
			},

			apiMonitoring: {
				meta: {
					title: "Surveillance d'API | Uptime",
					description:
						"Surveillez vos API REST et endpoints avec des vérifications de statut détaillées. Suivez les codes de réponse, mesurez la latence et vérifiez la santé de votre API.",
				},
			},

			cronJobs: {
				meta: {
					title: "Surveillance des tâches cron | Uptime",
					description:
						"Surveillez vos tâches planifiées et vos tâches cron. Recevez une alerte quand une tâche est en retard, manque sa fenêtre ou ne se termine pas.",
				},
			},

			healthcheck: {
				meta: {
					title: "Surveillance des health checks | Uptime",
					description:
						"Des health checks automatiques pour vos services. Surveillez endpoints, bases de données et services internes à l'intervalle de votre choix.",
				},
			},

			ecommerce: {
				meta: {
					title: "Surveillance e-commerce | Uptime",
					description:
						"Protégez votre boutique en ligne avec la surveillance de disponibilité. Suivez le paiement, les transactions et les pages produit pour ne pas perdre de ventes.",
				},
			},

			saas: {
				meta: {
					title: "Surveillance d'applications SaaS | Uptime",
					description:
						"Gardez votre produit SaaS fiable grâce à une surveillance complète. Suivez API, tableaux de bord et tâches de fond sur une seule plateforme.",
				},
			},

			microservices: {
				meta: {
					title: "Surveillance de microservices | Uptime",
					description:
						"Surveillez vos systèmes distribués et architectures de microservices. Repérez les pannes avant qu'elles ne se propagent dans votre infrastructure.",
				},
			},

			list: {
				websiteMonitoring: {
					title: "Surveillance de sites web",
					description:
						"Suivez la disponibilité et les performances des pages d'accueil, blogs et applications web.",
				},
				apiMonitoring: {
					title: "Surveillance d'API",
					description:
						"Surveillez les API REST, les points de terminaison GraphQL et les webhooks pour leur disponibilité.",
				},
				saas: {
					title: "Applications SaaS",
					description:
						"Gardez votre produit SaaS fiable avec une surveillance proactive et des alertes instantanées.",
				},
				microservices: {
					title: "Microservices",
					description:
						"Surveillez les systèmes distribués et détectez les pannes avant qu'elles ne se propagent.",
				},
				healthChecks: {
					title: "Vérifications de santé",
					description:
						"Vérifiez la santé des services et les connexions aux bases de données avec des pings planifiés.",
				},
				ecommerce: {
					title: "E-commerce",
					description:
						"Surveillez les flux de paiement, les API de paiement et les pages produits pour protéger vos revenus.",
				},
			},

			audiences: {
				indieHackers: "Indie Hackers",
				soloDevelopers: "Développeurs solo",
				startups: "Startups",
				agencies: "Agences",
				enterprises: "Entreprises",
				devops: "DevOps",
			},
		},

		pricing: {
			estimate: {
				title: "Estimez votre facture mensuelle",
				description:
					"Estimez le coût mensuel des pings selon la fréquence. Les exécutions de flux navigateur sont facturées séparément à {$flowRunPrice} pour 1 000.",
				monitor: "Le moniteur {$index} vérifie toutes les",
				minutes: "min",
				remove: "Retirer le moniteur {$index}",
				add: "Ajouter un moniteur",
				submit: "Mettre à jour l’estimation",
				bill: "Facture mensuelle estimée",
				subscription: "Abonnement",
				subscriptionDetail: "{$included} pings inclus",
				extra: "Pings supplémentaires",
				extraNone: "{$pings} pings par mois, tous inclus",
				extraDetail:
					".input {$blocks :number}\n.match $blocks\none {{{$over} en plus → 1 bloc × {$blockPrice}}}\n* {{{$over} en plus → {$blocks} blocs × {$blockPrice}}}",
				total: "Par mois",
				totalDetail: "{$pings} pings par mois",
				footnote: "Un mois compte 28 jours, c’est donc le minimum que vous paierez.",
			},
			badge: "Tarifs",
			title: "Facturé au ping, pas au moniteur",
			description:
				"Un seul abonnement, pas de niveaux. Payez uniquement ce que vous utilisez avec notre modèle de tarification simple",

			howItWorks: {
				title: "Comment fonctionne la tarification",

				list: {
					first: {
						title: "Abonnement de base",
						description: "{$price}/mois inclut vos {$included} premiers pings",
					},

					second: {
						title: "Pings supplémentaires",
						description: "{$blockPrice} par tranche entamée de {$blockSize} pings supplémentaires",
					},

					third: {
						title: "Flux navigateur",
						description:
							"{$flowRunPrice} pour 1 000 exécutions navigateur sur un compteur séparé — aucune incluse dans l'abonnement",
					},

					fourth: {
						title: "Pas de frais cachés",
						description:
							"Pas de frais de siège ni de fonctionnalités. Payez pour les pings et les exécutions navigateur que vous utilisez.",
					},
				},
			},
		},

		faq: {
			badge: "FAQ",
			title: "Questions fréquemment posées",
			description: "Trouvez des réponses aux questions courantes sur Uptime",

			list: {
				first: {
					q: "Comment Uptime surveille-t-il mes services ?",
					a: "Uptime envoie des requêtes HTTP ou HTTPS régulières à vos points de terminaison. Nous vérifions les codes de réponse et les temps de réponse pour déterminer si votre service est disponible et réactif.",
				},

				second: {
					q: "Que se passe-t-il lorsqu'une panne est détectée ?",
					a: "Lorsqu'Uptime détecte une panne, il envoie immédiatement une alerte via vos canaux configurés.",
				},

				third: {
					q: "Puis-je surveiller des services internes ?",
					a: "Oui, tant que vos services internes sont accessibles depuis Internet. Vous pouvez également configurer des en-têtes personnalisés pour authentifier les requêtes.",
				},

				fourth: {
					q: "Comment puis-je commencer ?",
					a: "Inscrivez-vous simplement, créez votre premier moniteur et configurez vos préférences d'alerte. Vous serez opérationnel en moins d'une minute.",
				},

				fifth: {
					q: "Y a-t-il un niveau gratuit ?",
					a: "Oui ! Vous pouvez créer un nombre illimité de moniteurs et déclencher des pings manuellement gratuitement, pour toujours. La surveillance automatique programmée nécessite un abonnement.",
				},

				sixth: {
					q: "Combien de temps les données de ping sont-elles conservées ?",
					a: "Nous conservons vos résultats de ping pendant 365 jours. Après cela, ils sont automatiquement supprimés.",
				},

				seventh: {
					q: "Puis-je surveiller des services qui nécessitent une authentification ?",
					a: "Oui. Vous pouvez définir des en-têtes personnalisés avec des jetons ou des identifiants pour authentifier vos requêtes.",
				},

				eighth: {
					q: "Puis-je surveiller plusieurs URL ?",
					a: "Oui. Créez simplement un moniteur séparé pour chaque URL. Chaque moniteur peut avoir sa propre fréquence de vérification, méthode HTTP, code de statut attendu, et plus encore.",
				},

				ninth: {
					q: "Puis-je surveiller des API ?",
					a: "Absolument. Uptime est conçu pour surveiller à la fois les sites web et les API. Vous pouvez définir le point de terminaison, la méthode, les en-têtes et les réponses attendues pour surveiller votre API efficacement.",
				},

				tenth: {
					q: "Puis-je définir un délai d'expiration pour chaque ping ?",
					a: "Oui. Vous pouvez configurer un délai d'expiration pour chaque moniteur. Si la réponse prend plus de temps que prévu, elle est considérée comme un échec. Cela aide à détecter les services lents.",
				},

				eleventh: {
					q: "Puis-je mettre en pause ou désactiver un moniteur temporairement ?",
					a: "Oui. Vous pouvez mettre en pause n'importe quel moniteur à tout moment, individuellement.",
				},

				twelfth: {
					q: "Puis-je tester un moniteur immédiatement après l'avoir créé ?",
					a: "Oui. Un ping est automatiquement déclenché juste après la création d'un moniteur.",
				},

				thirteenth: {
					q: "Prenez-vous en charge les pages de statut ?",
					a: "Oui ! Créez des pages de statut publiques personnalisables pour partager l'état de vos services avec les utilisateurs. Incluez les moniteurs que vous souhaitez et ajoutez votre image de marque.",
				},

				fourteenth: {
					q: "Puis-je voir les tendances de performance historiques ?",
					a: "Nous stockons tous les résultats passés pour que vous ayez un historique complet. Les graphiques de tendances de performance sont prévus pour une future version.",
				},

				fifteenth: {
					q: "Quels canaux d'alerte sont pris en charge ?",
					a: "E-mail, Slack, Discord et webhooks. Les intégrations natives facilitent la réception des alertes là où votre équipe travaille déjà. Les webhooks vous permettent de vous connecter à tout autre service.",
				},

				sixteenth: {
					q: "Prenez-vous en charge les équipes ou les moniteurs partagés ?",
					a: "Oui ! Chaque utilisateur commence avec une équipe. Invitez des membres d'équipe avec différents rôles (Propriétaire, Administrateur, Membre). L'approvisionnement automatique par domaine ajoute automatiquement les utilisateurs avec des domaines d'e-mail d'entreprise vérifiés.",
				},

				seventeenth: {
					q: "Que se passe-t-il si je dépasse les limites de mon forfait ?",
					a: "L'utilisation au-delà des {$included} pings inclus dans votre abonnement est facturée par tranches entières de {$blockSize} à {$blockPrice} chacune : un seul ping supplémentaire entame une nouvelle tranche. Les exécutions de flux navigateur sont mesurées séparément dès la première à {$flowRunPrice} pour 1 000 — aucune n'est incluse dans l'abonnement.",
				},

				eighteenth: {
					q: "Stockez-vous les corps de requête ou de réponse ?",
					a: "Non. Nous ne stockons jamais les données de corps. Pour plus de confidentialité et d'efficacité, nous recommandons d'utiliser la méthode `HEAD`.",
				},

				nineteenth: {
					q: "Depuis quelles régions puis-je surveiller mes services ?",
					a: "Uptime prend en charge la surveillance depuis plusieurs régions : Afrique, Asie-Pacifique, Europe de l'Est et de l'Ouest, Amérique du Nord de l'Est et de l'Ouest, Moyen-Orient, Océanie et Amérique du Sud.\n\nVous pouvez choisir une région par moniteur. La région est traitée comme une indication, le ping réel proviendra d'un serveur dans ou près de cette région.",
				},

				twentieth: {
					q: "Puis-je surveiller un flux de connexion ou de paiement ?",
					a: "Oui. Un moniteur de flux exécute plusieurs étapes dans l'ordre, avec des assertions entre elles. Un flux HTTP peut se connecter, relire le jeton et appeler le point de terminaison que ce jeton autorise. Un flux navigateur ouvre une vraie session Browser Run, remplit et clique comme un visiteur, et vérifie ce que la page en direct expose après l'exécution de JavaScript. Les deux ne s'exécutent que vers des domaines que votre équipe a vérifiés.",
				},

				twentyFirst: {
					q: "Comment les flux navigateur sont-ils facturés ?",
					a: "Chaque exécution navigateur facture un événement sur un compteur d'exécutions séparé à {$flowRunPrice} pour 1 000 — rien n'est déduit du quota de pings. Les flux HTTP uniquement facturent encore un ping par requête parmi les {$included} inclus dans votre abonnement.",
				},
			},
		},

		footer: {
			name: "Uptime",
			description: "Surveillance simple et fiable pour vos sites web et API.",
			copyright: "© {$year :string} Uptime par Sergio Xalambrí. Tous droits réservés.",
			sections: {
				product: {
					title: "Produit",
					features: "Fonctionnalités",
					pricing: "Tarifs",
					faq: "FAQ",
				},
				features: {
					title: "Fonctionnalités",
					monitors: "Moniteurs",
					alerts: "Alertes",
					statusPages: "Pages de statut",
					ssl: "Surveillance SSL",
					dns: "Surveillance DNS",
					cronJobs: "Surveillance Cron Jobs",
					contentMonitoring: "Surveillance de contenu",
					maintenance: "Fenêtres de maintenance",
					integrations: "Intégrations",
					teams: "Équipes",
					analytics: "Analytique",
					api: "Accès API",
					flowMonitors: "Moniteurs de flux",
					browserFlows: "Flux navigateur",
				},
				useCases: {
					title: "Cas d'utilisation",
					websiteMonitoring: "Surveillance de sites web",
					apiMonitoring: "Surveillance d'API",
					saas: "Applications SaaS",
					ecommerce: "E-commerce",
					cronJobs: "Surveillance Cron Jobs",
					microservices: "Microservices",
					healthChecks: "Health checks",
					loginFlows: "Surveillance des flux de connexion",
				},
				solutions: {
					title: "Solutions",
					indieHackers: "Pour les Indie Hackers",
					soloDevs: "Pour les développeurs solo",
					startups: "Pour les startups",
					agencies: "Pour les agences",
					enterprises: "Pour les entreprises",
					devops: "Pour DevOps",
				},
				compare: {
					title: "Comparer",
					uptimerobot: "vs UptimeRobot",
					pingdom: "vs Pingdom",
					betterUptime: "vs Better Uptime",
					healthchecks: "vs Healthchecks.io",
					cronitor: "vs Cronitor",
					checkly: "vs Checkly",
					statuscake: "vs StatusCake",
					datadog: "vs Datadog",
					site24x7: "vs Site24x7",
					ohdear: "vs Oh Dear",
				},
				docs: {
					title: "Documentation",
					overview: "Vue d'ensemble",
					quickstart: "Démarrage rapide",
					apiReference: "Référence de l'API",
					mcp: "MCP pour les agents",
				},
				legal: {
					title: "Juridique",
					terms: "Conditions d'utilisation",
					privacy: "Politique de confidentialité",
				},
			},
		},

		/** Text alternatives for the product mockups, one per product area. */
		mockups: {
			dashboard:
				"Le tableau de bord d'Uptime : la disponibilité de l'équipe et le nombre de moniteurs HTTP au-dessus d'un tableau de moniteurs, chacun avec sa tendance de latence et son état.",
			monitor:
				"Un moniteur HTTP dans Uptime : sa disponibilité et son temps de réponse p99, une barre de disponibilité sur 90 jours et une journée de temps de réponse depuis deux régions.",
			alerts:
				"Les alertes dans Uptime : des canaux PagerDuty, Slack et e-mail avec leur portée, au-dessus de l'historique d'une panne et de son rétablissement.",
			statusPage:
				"Une page de statut publique : tous les systèmes opérationnels, avec trois services et leurs barres de disponibilité sur 90 jours.",
			dns: "Un moniteur DNS dans Uptime : les enregistrements suivis d'un domaine, dont un enregistrement TXT signalé comme modifié, au-dessus de l'expiration de son certificat.",
			tcp: "Des moniteurs TCP dans Uptime : ports de base de données, de cache et de messagerie avec leurs temps de connexion, au-dessus des enregistrements DNS suivis d'un domaine.",
			ssl: "La surveillance SSL dans Uptime : un certificat valide qui expire dans 64 jours avec son émetteur, au-dessus des enregistrements DNS suivis du domaine.",
			cron: "La surveillance des tâches cron dans Uptime : quatre tâches avec leur planification et leur dernier ping, dont une en retard, au-dessus d'un mois de pings d'une sauvegarde.",
			flow: "Un moniteur de parcours navigateur dans Uptime : 99,6 % d'exécutions réussies, les quatre étapes de la dernière exécution sur une frise et des exécutions toutes les 15 minutes.",
			maintenance:
				"Les fenêtres de maintenance dans Uptime : trois fenêtres à venir, dont une récurrente, et la prochaine telle que la page de statut l'annonce.",
			reports:
				"Les rapports dans Uptime : un mois de temps de réponse quotidiens et un résumé par moniteur de la disponibilité, de la latence et des jours d'indisponibilité.",
			team: "L'accès de l'équipe dans Uptime : des membres aux rôles propriétaire, administrateur et membre, et des clés d'API avec leurs autorisations.",
			apiKeys:
				"Les clés d'API dans Uptime : des clés pour la CI, un agent MCP et un tableau de bord avec leurs autorisations et leur dernière utilisation, à côté des membres de l'équipe.",
		},
		comparison: {
			tableLabel: "Uptime vs {$competitor}",
			tableCategoryHeader: "Catégorie",
			tableProductHeader: "Uptime",
			whyTeamsSwitchTitle: "Pourquoi les équipes passent à Uptime",
			gettingStartedTitle: "Premiers pas",
			finalCtaTitle: "Passez à Uptime",
			tableTitle: "Comment {$competitor} se compare",
			costLink: "Comparer les coûts",
			othersTitle: "Comparez Uptime avec d'autres outils",
			tableBadge: "Côte à côte",
			switchBadge: "Pourquoi changer",
			stepsBadge: "Premiers pas",

			honestTake: {
				badge: "Avis honnête",
				title: "Quand {$competitor} peut être préférable",
				description:
					"Nous croyons à la transparence. Voici les cas où {$competitor} pourrait être le bon choix.",
			},

			pricing: {
				badge: "Tarifs",
				title: "Comparaison réelle des coûts",
				description:
					"Découvrez combien vous pourriez économiser sur une configuration de surveillance typique.",
				tableLabel: "Comparaison des coûts : Uptime vs {$competitor}",
				scenarioHeader: "Cas d'usage",
				savingsHeader: "Économies",
				savingsPerYear: "~{$amount}/an",
				footnote:
					"Estimations basées sur des usages typiques. Les tarifs de {$competitor} peuvent évoluer et votre coût réel dépend de votre configuration.",
			},
		},

		finalCta: {
			body: "Créez votre premier moniteur en moins de 2 minutes. Aucune carte bancaire requise pour commencer.",
		},

		marketingPage: {
			everythingBadge: "En détail",
			everythingTitle: "Tout ce dont vous avez besoin",
			everythingDescription:
				"Un regard détaillé sur ce que vous obtenez, de la première vérification à l'alerte qui vous parvient.",
			howItWorksBadge: "Pour commencer",
			howItWorksTitle: "Comment ça marche",
			howItWorksDescription:
				"Trois étapes pour passer d'un tableau de bord vide à des vérifications qui s'exécutent seules.",
			faqBadge: "FAQ",
			faqTitle: "Questions fréquemment posées",
			faqDescription: "Les questions les plus courantes avant de commencer la surveillance.",
			finalCtaTitle: "Commencez à surveiller vos services",
			/** Text alternatives for the scenes a feature page's steps sit beside. */
			companions: {
				alerts: "Les deux alertes d'une panne : api.example.com en panne, puis rétabli.",
				integrations: "Une alerte envoyée à Slack, PagerDuty, Discord, par e-mail et à un webhook.",
				ssl: "Trois certificats en compte à rebours : deux valides, et status.example.com expire dans 9 jours.",
			},
			/** Each `/features/:slug` page's own band titles, keyed by slug. */
			featureBands: {
				monitors: {
					features: "Chaque région, chaque minute",
					steps: "D'une URL à un an d'historique",
				},
				alerts: {
					features: "La panne, puis le retour à la normale",
					steps: "Configurez une fois, soyez prévenu de chaque panne",
				},
				"status-pages": {
					features: "Répondez avant qu'on vous le demande",
					steps: "De vos moniteurs à une page à votre image",
				},
				analytics: {
					features: "90 jours de disponibilité d'un coup d'œil",
					steps: "Les vérifications remplissent l'historique",
				},
				teams: {
					features: "Tout le monde voit la même panne",
					steps: "D'une invitation à des alertes partagées",
				},
				api: {
					features: "Chaque action du tableau de bord, scriptée",
					steps: "D'une clé limitée à l'automatisation",
				},
				integrations: {
					features: "Les alertes arrivent dans le chat de l'équipe",
					steps: "Collez un webhook, recevez l'alerte",
				},
				maintenance: {
					features: "Déploiements silencieux, pannes signalées",
					steps: "Les alertes attendent la fin de la fenêtre",
				},
				flows: {
					features: "Chaque étape d'une connexion, vérifiée",
					steps: "D'une spec à la ligne en échec",
				},
				dns: {
					features: "Chaque changement d'enregistrement, signalé",
					steps: "D'un domaine à un diff d'enregistrements",
				},
				ssl: {
					features: "Des rappels jusqu'au renouvellement",
					steps: "D'une date d'expiration au renouvellement",
				},
				"cron-jobs": {
					features: "Une tâche silencieuse déclenche une alerte",
					steps: "D'une URL de ping à l'exécution manquée",
				},
				"content-monitoring": {
					features: "Un 200 avec la mauvaise page échoue",
					steps: "D'une phrase à l'alerte d'écart",
				},
			},
		},
	},

	/**
	 * `/trust` — comment fonctionne la surveillance et qui l'opère.
	 */
	browserFlows: {
		terminal: {
			passed: "✓ {$steps} étapes · {$seconds} s",
			nextRun: "Prochaine exécution dans {$minutes} min",
		},
		eyebrow: "Flux navigateur",
		figures: {
			fastest: { label: "Intervalle le plus court", value: "{$minutes} min" },
			default: { label: "Intervalle par défaut", value: "{$hours} h" },
		},
		faq: {
			title: "Questions sur les flux navigateur",
			description:
				"Quand utiliser une session de navigateur, comment une exécution est facturée et ce qu’une courte spécification peut exprimer.",
		},
	},

	trust: {
		meta: {
			title: "Confiance | Uptime",
			description:
				"Comment Uptime fonctionne : qui l'opère, depuis où les vérifications partent, comment un incident est confirmé, et exactement ce qui est conservé ou non.",
		},
		footerLink: "Confiance",
		heading: "Confiance",
		intro:
			"Un moniteur ne vaut que la confiance que vous lui accordez. Cette page décrit le fonctionnement réel du service — qui l'opère, d'où partent vos vérifications, comment une panne devient une notification, et ce que nous conservons — avec assez de détails pour que vous décidiez si vous voulez vous y fier. Tout ce qui suit décrit le système tel qu'il est construit aujourd'hui, pas tel qu'il est prévu.",
		regions: {
			afr: "Afrique",
			apac: "Asie-Pacifique",
			eeur: "Europe de l'Est",
			enam: "Est de l'Amérique du Nord",
			me: "Moyen-Orient",
			oc: "Océanie",
			sam: "Amérique du Sud",
			weur: "Europe de l'Ouest",
			wnam: "Ouest de l'Amérique du Nord",
		},
		sections: {
			accountability: {
				badge: "Responsabilité",
				title: "Qui se tient derrière vos alertes",
			},
			whoRuns: {
				title: "Qui l'opère",
				bodyPrefix: "Uptime est développé et opéré par ",
				founderName: "Sergio Xalambrí",
				bodySuffix:
					", en solo. Il n'y a ni rotation de support ni équipe d'astreinte derrière ce nom : une seule personne écrit le code, le déploie et répond aux e-mails.",
				second:
					"C'est bon à savoir dans les deux sens. Une question sur le comportement d'une vérification arrive directement à la personne qui l'a écrite. Un problème qui survient pendant que cette personne dort attend son réveil.",
			},

			/**
			 * Code-available, not open source: the repository carries its own license with
			 * conditions, so the claim is only that a reader can check the code.
			 */
			source: {
				title: "Vous pouvez lire le code",
				bodyPrefix:
					"Le code qui fait tourner ce service est public : les affirmations de cette page peuvent donc être vérifiées plutôt que crues sur parole — comment une vérification est classée, ce que contient un résultat stocké, quand une notification part : ",
				linkText: "apps/uptime sur GitHub",
				bodySuffix: "{|.|}",
				caveat:
					"Cela vous montre le code, pas le déploiement en cours d'exécution. C'est une chose de plus que vous pouvez vérifier vous-même, pas une garantie à elle seule.",
			},
			ownStatus: {
				title: "Notre propre page de statut",
				bodyPrefix:
					"Le service publie une page de statut à son propre sujet, construite avec la même surveillance de tâches cron que le produit propose : ",
				linkText: "uptime.sergiodxa.com/status/uptime",
				bodySuffix: "{|.|}",
				scope:
					"Ce que cette page couvre est plus restreint que son nom ne le laisse penser, voici donc l'affirmation exacte. Chacune des tâches internes planifiées du service — les passages de vérification des moniteurs, l'agrégation nocturne des statistiques quotidiennes, les nettoyages de rétention — signale sa fin d'exécution, la page montre donc si ce travail planifié tourne à l'heure. Ce n'est pas une sonde indépendante de l'ensemble du service, et elle tourne sur la même plateforme que l'application elle-même : un incident assez large pour arrêter l'application peut aussi arrêter les rapports de la page.",
			},
			whereChecksRun: {
				title: "D'où partent les vérifications",
				intro:
					"Chaque moniteur est vérifié depuis une région que vous choisissez. Neuf sont disponibles :",
				hint: "Une région est une indication, pas une promesse. La vérification s'exécute sur une infrastructure placée près de la région que vous avez choisie, et la plateforme peut la placer ailleurs quand elle y est contrainte. Les deux régions européennes font exception : elles sont ancrées dans l'UE, ce qui est une contrainte stricte et non une préférence.",
				timing:
					"Le temps de réponse enregistré pour une vérification ne mesure que la requête vers votre point de terminaison, pas notre propre travail autour, afin que le chiffre reste comparable à ce que quelqu'un dans cette région vivrait.",
			},
			incidents: {
				title: "Comment un incident est confirmé",
				classification:
					"Chaque vérification se termine par l'un de trois résultats. Hors ligne signifie que le point de terminaison n'a pas pu être joint du tout, a répondu avec un statut différent de celui que vous attendez, ou a échoué à une vérification de contenu que vous avez configurée. Dégradé signifie qu'il a répondu correctement mais plus lentement que le seuil que vous avez défini. En ligne signifie que tout correspondait.",
				noConfirmation:
					"Il n'y a pas de seconde vérification de confirmation avant la première notification : une seule vérification en échec suffit à marquer un moniteur hors ligne et à envoyer l'alerte. C'est un compromis assumé — un passage de confirmation retarderait chaque vraie alerte d'un intervalle complet — mais cela signifie aussi qu'un unique incident réseau malchanceux peut atteindre votre boîte de réception.",
				falsePositivesIntro: "Ce qui limite le bruit à la place :",
				infraFault: {
					label: "Nos pannes ne sont pas les vôtres.",
					body: "Quand notre propre infrastructure de sonde échoue, la vérification est réessayée plutôt qu'enregistrée. Une panne de notre côté ne devient jamais un résultat hors ligne dans votre historique ni une alerte dans votre boîte de réception.",
				},
				yourThresholds: {
					label: "Votre délai d'attente, vos seuils.",
					body: "Le délai d'attente, le statut attendu et le seuil de dégradation sont tous à vous de définir : une vérification n'est lente ou en échec que selon la définition que vous avez donnée.",
				},
				cooldown: {
					label: "Les répétitions sont espacées, et un rétablissement arrive toujours.",
					body: "La première alerte d'un incident part immédiatement. Tant qu'un moniteur reste en panne, les répétitions sont espacées par le délai d'attente de cette alerte — une heure par défaut — de sorte qu'une panne durable continue de vous relancer au lieu de se taire. Au rétablissement, vous recevez un message de plus.",
				},
				recovery: {
					label: "Des avis de rétablissement seulement après une vraie panne.",
					body: "Un message de rétablissement n'est envoyé que si le moniteur était auparavant en échec. La toute première vérification d'un moniteur ne s'annonce jamais comme un rétablissement.",
				},
				maintenance: {
					label: "Les fenêtres de maintenance suppriment les alertes.",
					body: "Tant qu'une fenêtre de maintenance couvre un moniteur, ses notifications sont entièrement ignorées, pour qu'un travail planifié ne réveille personne.",
				},
				accounting: {
					label: "Les notifications retenues sont comptabilisées.",
					body: "Quand un incident se termine, le message de rétablissement indique combien de notifications sont parties et combien ont été retenues, pour qu'un incident silencieux se distingue d'alertes perdues.",
				},
			},
			storage: {
				title: "Ce qui est conservé, et ce qui ne l'est pas",
				noBodies:
					"Les corps de réponse ne sont jamais conservés. Ni tronqués, ni hachés, ni échantillonnés — il n'existe aucune colonne pour cela nulle part dans la base de données.",
				contentChecks:
					"Un corps de réponse n'est téléchargé que si vous configurez une vérification de contenu pour ce moniteur. Le cas échéant, il est comparé à vos règles en mémoire pendant la vérification, puis jeté avec le reste de la requête. Un moniteur sans vérification de contenu ne lit jamais de corps de réponse.",
				storedIntro: "Ce qui est conservé, et pour combien de temps :",
				httpResults: {
					label: "Enregistrements des vérifications HTTP individuelles :",
					body: "le code de statut renvoyé, la durée de la requête et l'heure de fin. Conservés une semaine, ce qui couvre tout ce que lisent les vues récentes et le décompte de consommation.",
				},
				dailyStats: {
					label: "Statistiques quotidiennes :",
					body: "chaque nuit, les vérifications de la veille sont agrégées en une ligne par moniteur. Cette agrégation est l'historique de long terme derrière chaque graphique de disponibilité de l'application, et elle est conservée 365 jours.",
				},
				otherResults: {
					label: "Enregistrements des vérifications DNS et TCP :",
					body: "conservés 90 jours, parce que c'est l'historique que la page de détail d'un moniteur et un post-mortem lisent directement.",
				},
				alertHistory: {
					label: "Historique des alertes :",
					body: "chaque notification que nous avons envoyée, échoué à envoyer ou délibérément retenue, conservée 90 jours, pour que vous puissiez vérifier ce qui vous a été dit ou non.",
				},
				cronPings: {
					label: "Signalements des tâches cron :",
					body: "conservés 365 jours. L'adresse et l'agent utilisateur de la requête enregistrés à côté sont effacés après 30 jours ; le signalement lui-même reste.",
				},
			},
			customerData: {
				title: "Les données de votre compte",
				bodyPrefix:
					"Les informations de compte, la gestion des paiements, les cookies et vos droits sur l'ensemble sont couverts par la ",
				privacyLinkText: "politique de confidentialité",
				bodySuffix:
					", qui est le document de référence plutôt qu'un résumé écrit deux fois. La version courte : vos données ne sont pas vendues, et vos données de surveillance appartiennent à votre équipe.",
			},
			ourIncidents: {
				title: "Quand Uptime lui-même a un incident",
				retries:
					"Les vérifications sont mises en file plutôt qu'exécutées à la volée, et une vérification qui n'a pas pu aboutir à cause d'une panne de notre côté est réessayée au lieu d'être enregistrée. Aucun de nos propres incidents n'est inscrit dans l'historique de votre moniteur comme une panne de votre service.",
				gaps: "Si l'incident dure, les vérifications sont retardées ou ignorées. Une vérification ignorée n'écrit rien : la période apparaît dans votre historique comme un trou sans données plutôt que comme une indisponibilité que vous n'avez jamais eue, et vos chiffres sont calculés à partir des vérifications réellement effectuées.",
				missedAlerts:
					"Le mode de défaillance à bien comprendre est celui qui suit : si votre point de terminaison tombe pendant notre panne, votre alerte peut arriver en retard, ou pas du tout. Un service de surveillance ne peut pas vous alerter pendant qu'il est en panne, et celui-ci ne fait pas exception.",
				noSlaPrefix:
					"Nous ne proposons aucun accord de niveau de service, et nous ne publions aucun chiffre de disponibilité auquel nous engager. Les ",
				termsLinkText: "conditions d'utilisation",
				noSlaSuffix:
					"{| |}le disent, et cette page ne prétendra pas discrètement le contraire. Ce qu'il y a à la place : la page de statut ci-dessus, et une personne qui répond aux e-mails.",
			},
		},
	},

	legal: {
		terms: {
			meta: {
				title: "Conditions d'utilisation | Uptime",
				description:
					"Conditions d'utilisation d'Uptime, le service de surveillance de disponibilité de Sergio Xalambrí.",
			},

			lastUpdated: "Dernière mise à jour : 11 février 2026",
			title: "Conditions d'utilisation",

			sections: {
				introduction: {
					title: "1. Introduction",
					body: "Bienvenue sur Uptime. Ces conditions d'utilisation régissent votre utilisation de notre service de surveillance de disponibilité exploité par Sergio Xalambrí. En accédant à Uptime ou en l'utilisant, vous acceptez d'être lié par ces conditions.",
				},
				serviceDescription: {
					title: "2. Description du service",
					body: "Uptime fournit des services de surveillance de disponibilité et de tâches planifiées, notamment la surveillance de points de terminaison HTTP, la surveillance DNS, la surveillance de ports TCP, la surveillance de certificats SSL et la surveillance de tâches cron. Ces services vous aident à suivre l'état de vos services et de vos tâches planifiées. Nous surveillons vos points de terminaison depuis plusieurs régions du monde et vous prévenons dès qu'un problème est détecté.",
				},
				accountTerms: {
					title: "3. Conditions relatives au compte",
					first:
						"Vous devez fournir des informations exactes et complètes lors de la création d'un compte.",
					second:
						"Vous êtes responsable de la sécurité de vos identifiants et de toutes les activités effectuées depuis votre compte.",
					third:
						"Vous devez avoir au moins 18 ans ou disposer de l'autorité juridique nécessaire pour conclure cet accord au nom d'une organisation.",
					fourth:
						"Vous devez nous prévenir immédiatement de toute utilisation non autorisée de votre compte.",
				},
				acceptableUse: {
					title: "4. Utilisation acceptable",
					intro: "En utilisant Uptime, vous vous engagez à ne pas :",
					first:
						"Abuser de notre service, le surcharger, le perturber ou tenter de contourner les limites d'utilisation.",
					second:
						"Surveiller des URL ou des points de terminaison qui ne vous appartiennent pas ou que vous n'êtes pas autorisé à surveiller.",
					third:
						"Surveiller des tâches cron ou des tâches planifiées qui ne vous appartiennent pas ou que vous n'êtes pas autorisé à surveiller.",
					fourth:
						"Utiliser les points de terminaison de ping des tâches cron à d'autres fins que la surveillance légitime de tâches planifiées.",
					fifth: "Utiliser le service à des fins illégales ou non autorisées.",
					sixth:
						"Tenter d'accéder sans autorisation à nos systèmes ou aux comptes d'autres utilisateurs.",
					seventh: "Revendre ou redistribuer le service sans notre consentement écrit.",
				},
				paymentTerms: {
					title: "5. Conditions de paiement",
					first:
						"Uptime fonctionne selon un modèle de facturation à l'usage. Vous payez en fonction du nombre de moniteurs et de la fréquence de vérification que vous configurez.",
					second: "Les abonnements sont gérés et traités par Polar.",
					third:
						"Les remboursements sont effectués au prorata de la partie non utilisée de votre abonnement si vous résiliez.",
					fourth:
						"Nous nous réservons le droit de modifier les tarifs moyennant un préavis de 30 jours. Continuer à utiliser le service après un changement de tarif vaut acceptation.",
				},
				dataAndPrivacy: {
					title: "6. Données et confidentialité",
					firstPrefix: "Votre utilisation d'Uptime est également régie par notre ",
					firstLinkText: "politique de confidentialité",
					firstSuffix: ", qui décrit comment nous collectons, utilisons et protégeons vos données.",
					second:
						"Les données de surveillance sont conservées pendant 365 jours. Passé ce délai, les données historiques sont automatiquement supprimées.",
					third:
						"Vous pouvez demander la suppression de vos données à tout moment en nous contactant. À la fermeture de votre compte, vos données seront supprimées sous 30 jours.",
				},
				serviceAvailability: {
					title: "7. Disponibilité du service",
					first:
						"Nous visons une disponibilité de service de 99,9%, mais il s'agit d'un objectif, pas d'une garantie. Nous ne proposons pas d'accords de niveau de service (SLA) assortis de compensations financières.",
					second:
						"Nous pouvons effectuer des maintenances planifiées avec un préavis raisonnable lorsque cela est possible. Une maintenance d'urgence peut avoir lieu sans préavis.",
					third:
						"Nous ne sommes pas responsables des interruptions, des pertes de données ou des dommages résultant d'une interruption du service, qu'elle soit planifiée ou non.",
				},
				limitationOfLiability: {
					title: "8. Limitation de responsabilité",
					first:
						"Uptime est fourni « tel quel » et « selon disponibilité », sans garantie d'aucune sorte, expresse ou implicite.",
					second:
						"Nous ne garantissons pas que notre service détectera toutes les pannes affectant les points de terminaison que vous surveillez. La surveillance dépend des conditions du réseau et d'autres facteurs indépendants de notre volonté.",
					third:
						"Notre responsabilité totale envers vous pour toute réclamation liée à votre utilisation du service est limitée au montant que vous nous avez versé au cours des 12 mois précédant la réclamation.",
					fourth:
						"Nous ne sommes pas responsables des dommages indirects, accessoires, spéciaux, consécutifs ou punitifs.",
				},
				termination: {
					title: "9. Résiliation",
					first:
						"Vous pouvez fermer votre compte à tout moment depuis les paramètres de votre compte ou en nous contactant.",
					second:
						"Nous pouvons suspendre ou fermer votre compte si vous enfreignez ces conditions, ou pour toute autre raison, moyennant un préavis raisonnable.",
					third:
						"À la résiliation, votre accès au service prend fin et vos données sont supprimées sous 30 jours.",
				},
				changesToTerms: {
					title: "10. Modifications des conditions",
					body: "Nous pouvons mettre à jour ces conditions d'utilisation de temps à autre. Nous vous informerons des changements importants par e-mail ou via le service. Continuer à utiliser Uptime après l'entrée en vigueur des changements vaut acceptation des conditions révisées.",
				},
				contact: {
					title: "11. Contact",
					prefix:
						"Si vous avez des questions à propos de ces conditions d'utilisation, contactez-nous à l'adresse ",
					email: "hello@sergiodxa.com",
				},
			},
		},
		privacy: {
			meta: {
				title: "Politique de confidentialité | Uptime",
				description:
					"Politique de confidentialité d'Uptime. Découvrez comment nous collectons, utilisons et protégeons vos données lorsque vous utilisez notre service de surveillance de disponibilité.",
			},

			lastUpdated: "Dernière mise à jour : 2 août 2026",
			title: "Politique de confidentialité",

			sections: {
				introduction: {
					title: "1. Introduction",
					first:
						"Cette politique de confidentialité décrit comment Uptime, exploité par Sergio Xalambrí (« nous », « notre »), collecte, utilise et protège vos informations personnelles lorsque vous utilisez notre service de surveillance de disponibilité.",
					second:
						"Cette politique s'applique à tous les utilisateurs de notre service et couvre les données collectées via notre site web et notre plateforme de surveillance.",
				},
				dataCollected: {
					title: "2. Données que nous collectons",
					accountData: {
						title: "Données de compte",
						body: "Lorsque vous vous inscrivez avec l'authentification GitHub, nous collectons votre adresse e-mail et votre nom d'affichage depuis votre profil GitHub.",
					},
					monitoringData: {
						title: "Données de surveillance",
						body: "Nous collectons les données liées aux moniteurs que vous créez, notamment les URL que vous choisissez de surveiller, les temps de réponse, les codes de statut HTTP et les événements de disponibilité et de panne.",
					},
					cronJobData: {
						title: "Données de surveillance des tâches cron",
						intro: "Pour la surveillance des tâches cron (tâches planifiées), nous collectons :",
						first:
							"Les horodatages des pings (le moment où vos tâches planifiées signalent leur exécution)",
						second: "Les adresses IP source des requêtes de ping",
						third: "Les chaînes user agent des requêtes de ping",
						fourth:
							"La configuration de la planification (expressions cron, fuseaux horaires, délais de grâce)",
						outro:
							"Ces données vous aident à savoir si vos tâches planifiées s'exécutent à l'heure et nous permettent de vous alerter lorsqu'un ping attendu n'arrive pas.",
					},
					usageData: {
						title: "Données d'utilisation",
						body: "Nous collectons des données analytiques et des journaux sur la façon dont vous interagissez avec notre service, notamment les pages vues, l'utilisation des fonctionnalités et les journaux d'erreurs.",
					},
					paymentData: {
						title: "Données de paiement",
						body: "Le traitement des paiements est assuré par Polar. Nous ne stockons pas les informations de votre carte bancaire. Nous recevons uniquement de Polar la confirmation du statut de votre abonnement et votre historique de facturation.",
					},
				},
				dataUsage: {
					title: "3. Comment nous utilisons vos données",
					first: {
						label: "Pour fournir le service de surveillance :",
						body: "Nous utilisons vos données pour surveiller les URL que vous indiquez et suivre leur disponibilité.",
					},
					second: {
						label: "Pour envoyer des alertes et des notifications :",
						body: "Nous utilisons votre adresse e-mail pour vous envoyer des alertes de panne et des notifications de statut.",
					},
					third: {
						label: "Pour améliorer le service :",
						body: "Nous analysons les habitudes d'utilisation pour enrichir les fonctionnalités et corriger les problèmes.",
					},
					fourth: {
						label: "Pour communiquer avec vous :",
						body: "Nous pouvons vous envoyer des mises à jour du service, des avis de sécurité et des messages d'assistance.",
					},
				},
				dataSharing: {
					title: "4. Partage des données",
					noSell: "Nous ne vendons pas vos données personnelles.",
					intro:
						"Nous partageons des données avec les services tiers suivants, qui nous aident à faire fonctionner Uptime :",
					first: {
						label: "Cloudflare :",
						body: "Infrastructure, hébergement et diffusion de contenu",
					},
					second: { label: "Polar :", body: "Traitement des paiements et gestion des abonnements" },
					third: { label: "GitHub :", body: "Services d'authentification" },
					outro:
						"Nous pouvons également divulguer vos données si la loi l'exige ou pour protéger nos droits et la sécurité de nos utilisateurs.",
				},
				dataRetention: {
					title: "5. Conservation des données",
					first: {
						label: "Données de surveillance :",
						body: "Conservées 365 jours à compter de leur collecte",
					},
					second: {
						label: "Données de compte :",
						body: "Conservées jusqu'à ce que vous supprimiez votre compte",
					},
					third: { label: "Journaux :", body: "Conservés 30 jours" },
				},
				rights: {
					title: "6. Vos droits (RGPD)",
					intro:
						"En vertu du Règlement général sur la protection des données (RGPD), vous avez le droit de :",
					first: {
						label: "Accéder à vos données :",
						body: "Demander une copie des données personnelles que nous détenons à votre sujet",
					},
					second: {
						label: "Corriger vos données :",
						body: "Demander la correction de données personnelles inexactes",
					},
					third: {
						label: "Supprimer vos données :",
						body: "Demander la suppression de vos données personnelles",
					},
					fourth: {
						label: "Exporter vos données :",
						body: "Recevoir vos données dans un format portable",
					},
					fifth: {
						label: "Vous opposer au traitement :",
						body: "Vous opposer à certains types de traitement de données",
					},
					outro:
						"Pour exercer l'un de ces droits, contactez-nous à l'adresse e-mail indiquée ci-dessous.",
				},
				security: {
					title: "7. Sécurité",
					intro:
						"Nous mettons en place des mesures de sécurité appropriées pour protéger vos données :",
					first: {
						label: "Chiffrement en transit :",
						body: "Toutes les données sont transmises via HTTPS/TLS",
					},
					second: { label: "Chiffrement au repos :", body: "Les données stockées sont chiffrées" },
					third: {
						label: "Contrôles d'accès :",
						body: "Des contrôles d'accès stricts limitent qui peut accéder à vos données",
					},
					fourth: {
						label: "Revues de sécurité régulières :",
						body: "Nous revoyons régulièrement nos pratiques de sécurité",
					},
				},
				cookies: {
					title: "8. Cookies",
					intro: "Nous utilisons le minimum de cookies nécessaires au fonctionnement du service :",
					first: {
						label: "Cookies de session :",
						body: "Utilisés pour l'authentification et le maintien de votre session",
					},
					outro:
						"Nous n'utilisons pas de cookies de suivi, de cookies publicitaires tiers, ni de cookies à des fins marketing.",
				},
				turnstile: {
					title: "9. Protection contre les robots",
					first:
						"La page publique où n'importe qui peut vérifier une URL sans compte est protégée par Cloudflare Turnstile. Elle sert à distinguer une personne d'un robot, afin que le vérificateur gratuit ne soit pas épuisé par du trafic automatisé.",
					second:
						"Pour cela, Cloudflare reçoit votre adresse IP et des informations sur votre navigateur, et peut déposer un jeton dans votre navigateur pour mémoriser que la vérification a réussi.",
					third:
						"Turnstile ne s'exécute que sur cette page publique. Il n'est utilisé nulle part dans l'application une fois connecté.",
					referencePrefix: "Pour savoir ce que Cloudflare fait de ces données, consultez son ",
					referenceLinkText: "Avenant de confidentialité Turnstile",
					referenceSuffix: "{|.|}",
				},
				childrensPrivacy: {
					title: "10. Protection des mineurs",
					body: "Uptime n'est pas destiné aux personnes de moins de 18 ans. Nous ne collectons pas sciemment d'informations personnelles auprès d'enfants de moins de 18 ans.",
				},
				internationalTransfers: {
					title: "11. Transferts internationaux de données",
					first:
						"Vos données peuvent être traitées via le réseau mondial de Cloudflare. Si vous vous trouvez dans l'Union européenne, vos données peuvent être transférées et traitées aux États-Unis.",
					second:
						"Nous nous appuyons sur les clauses contractuelles types de Cloudflare et sur d'autres garanties appropriées pour que vos données soient protégées conformément aux exigences du RGPD.",
				},
				changesToPolicy: {
					title: "12. Modifications de cette politique",
					first:
						"Nous pouvons mettre à jour cette politique de confidentialité de temps à autre. Nous vous informerons de tout changement substantiel en publiant la nouvelle politique sur cette page et en mettant à jour la date de « dernière mise à jour ».",
					second:
						"Pour les changements importants, nous vous enverrons également une notification par e-mail si vous avez un compte chez nous.",
				},
				contact: {
					title: "13. Nous contacter",
					body: "Si vous avez des questions à propos de cette politique de confidentialité ou si vous souhaitez exercer vos droits sur vos données, contactez-nous à :",
					email: "hello+privacy@sergiodxa.com",
				},
			},
		},
	},

	notFound: {
		title: "Page introuvable",
		description: "La page que vous recherchez n'existe pas ou a peut-être été déplacée.",
		goBackHome: "Revenir à l'accueil",
	},

	errors: {
		backHome: "Retour à l'accueil",
	},

	app: {
		/** A signed-in page's document title reads "Team · Page", so a tab names its team first. */
		titles: {
			dashboard: "{$team} · Tableau de bord",
			httpMonitors: "{$team} · Moniteurs HTTP",
			dnsMonitors: "{$team} · Moniteurs DNS",
			tcpMonitors: "{$team} · Moniteurs TCP",
			apiKeys: "{$team} · Clés API",
			billing: "{$team} · Facturation",
			record: "{$team} · {$name}",
		},

		/**
		 * A destructive confirmation names the record it removes, and its button repeats the
		 * verb of the control that opened it.
		 */
		confirm: {
			deleteMonitor: {
				title: "Supprimer le moniteur « {$name} » ?",
				action: "Supprimer le moniteur",
			},
			deleteDnsMonitor: { title: "Supprimer le moniteur DNS « {$name} » ?" },
			deleteTcpMonitor: { title: "Supprimer le moniteur TCP « {$name} » ?" },
			deleteCronJob: { title: "Supprimer le cron job « {$name} » ?" },
			deleteFlowMonitor: {
				title: "Supprimer le moniteur de flux « {$name} » ?",
				action: "Supprimer le moniteur de flux",
			},
			deleteAlert: { title: "Supprimer l'alerte « {$name} » ?" },
			deleteMaintenance: { title: "Supprimer la fenêtre de maintenance « {$name} » ?" },
			deleteStatusPage: {
				title: "Supprimer la page de statut « {$name} » ?",
				action: "Supprimer la page de statut",
			},
			deleteApiKey: {
				title: "Supprimer la clé API « {$name} » ?",
				description:
					"Tout ce qui utilise encore cette clé perd l'accès immédiatement. Cette action est irréversible.",
			},
			deleteContentCheck: {
				title: "Supprimer la vérification de contenu « {$value} » ?",
				description:
					"Le moniteur cesse de rechercher ceci dans ses réponses. Cette action est irréversible.",
				action: "Supprimer la vérification",
			},
		},

		meta: {
			title: "Uptime par Sergio Xalambrí",
			description: "Surveillance de disponibilité simple et fiable pour les développeurs",
		},

		layout: {
			filters: {
				options: "Affichage",
				filters: "Filtres",
				apply: "Appliquer",
				is: "est",
				isAnyOf: "est l'un de",
				clear: "Effacer les filtres",
				remove: "Retirer",
			},
			palette: {
				title: "Menu des commandes",
				open: "Ouvrir le menu des commandes",
				placeholder: "Rechercher une page ou lancer une commande…",
				recent: "Récents",
				noResults: "Aucun résultat pour",
				noResultsHint:
					"Essayez un nom de page, comme « alertes », ou une commande, comme « créer un moniteur ».",
				results: "\\{count\\} résultats",
				back: "Retour",
				close: "Fermer",
				trigger: "Rechercher ou aller à…",
				groups: { navigate: "Aller à", create: "Créer", team: "Équipe" },
				switchTeam: "Changer d’équipe…",
				switchTeamPlaceholder: "Rechercher vos équipes…",
				alertHistory: "Historique des alertes",
				create: {
					http: "Créer un moniteur HTTP",
					dns: "Créer un moniteur DNS",
					tcp: "Créer un moniteur TCP",
					flow: "Créer un moniteur de flux",
					cron: "Créer une tâche cron",
					alert: "Créer une alerte",
					statusPage: "Créer une page de statut",
					maintenance: "Planifier une maintenance",
				},
			},
			help: {
				title: "Raccourcis clavier",
				description: "Toutes les touches de cette page.",
				close: "Fermer",
				or: "ou",
				open: "Afficher les raccourcis clavier",
				general: "Général",
				other: "Autres",
				trigger: "Raccourcis clavier",
			},
			attention: "{$count} à surveiller",
			keys: {
				group: "Liste",
				next: "Ligne suivante",
				previous: "Ligne précédente",
				open: "Ouvrir la ligne",
				toggle: "Sélectionner la ligne",
				search: "Rechercher dans la liste",
				selected: "Ligne sélectionnée",
				deselected: "Ligne désélectionnée",
			},
			shell: {
				nav: "Principal",
				skip: "Aller au contenu",
				menu: "Ouvrir la navigation",
				close: "Fermer la navigation",
				collapse: "Réduire la barre latérale",
				groups: { monitors: "Moniteurs", respond: "Réagir", team: "Équipe" },
			},
			sidebar: {
				teamPicker: { label: "Sélectionner une équipe" },
				userMenu: { label: "Menu utilisateur" },

				navigation: {
					items: {
						reports: "Rapports",
						dashboard: "Tableau de bord",
						alerts: "Alertes",
						maintenance: "Maintenance",
						monitors: "Moniteurs",
						httpMonitors: "Moniteurs HTTP",
						statusPages: "Pages de statut",
						tcpMonitors: "Moniteurs TCP",
						dnsMonitors: "Moniteurs DNS",
						flowMonitors: "Moniteurs de flux",
						cronJobs: "Cron Jobs",
						settings: "Paramètres",
						billing: "Facturation",
						domains: "Domaines",
						members: "Membres",
						team: "Équipe",
						docs: "Documentation",
						apiKeys: "Clés API",
					},
				},

				account: {
					title: "Compte",
					overview: "Aperçu",
					teams: "Vos équipes",
					manage: "Gérer le compte",
					signOut: "Se déconnecter",
				},
			},
			breadcrumbs: { label: "Fil d'Ariane" },
			toasts: {
				region: "Notifications",
				dismiss: "Fermer",
			},
		},

		errors: {
			notFound: {
				title: "404 Non trouvé",
				description: "L'équipe que vous recherchez n'existe pas.",
			},
		},
	},

	monitorDetail: {
		header: {
			region: "{$emoji} {$code}",
		},
		stats: {
			title: "Statistiques",
			uptime: "Uptime",
			totalChecks: "Total des vérifications",
			lastCheck: "Dernière vérification",
			neverRan: "N/A",
		},

		actions: {
			refresh: "Actualiser",
			delete: {
				confirm: "Êtes-vous sûr de vouloir supprimer ce moniteur ?",
				cta: "Supprimer le moniteur",
			},
		},
	},

	monitorList: {
		header: {
			title: "Moniteurs Uptime",
			cta: "Créer un moniteur",
			subscribe: "Vos moniteurs sont en pause. Abonnez-vous pour continuer la surveillance",
		},
	},

	statusPage: {
		banner: {
			operational: "Tous les systèmes sont opérationnels",
			degraded: "Panne partielle du système",
			down: "Panne majeure du système",
		},
		status: {
			operational: "Opérationnel",
			degraded: "Dégradé",
			down: "Hors ligne",
			unknown: "Inconnu",
		},
		uptimeBar: {
			daysAgo: "Il y a 90 jours",
			today: "Aujourd'hui",
			legend: {
				full: "100%",
				partial: "Partiel",
				down: "Hors ligne",
				noData: "Pas de données",
			},
			tooltip: {
				uptime: "{$percentage}% de disponibilité",
				noData: "Pas de données",
			},
		},
		cronJobs: {
			title: "Tâches planifiées",
			lastPing: "Dernier ping",
			never: "Jamais",
			schedule: "Planification",
		},
		empty: {
			description: "Aucun service n'est configuré pour cette page de statut.",
		},
		footer: {
			lastUpdated: "Dernière mise à jour {$date}",
			poweredBy: "Propulsé par Uptime",
		},
		error: {
			title: "Page de statut introuvable",
			description: "La page de statut que vous recherchez n'existe pas ou n'est pas publique.",
			goHome: "Retourner à l'accueil",
		},
		dns: {
			coverage: "Tous les enregistrements DNS suivis pour ce domaine",
		},
		maintenance: {
			title: "Maintenance planifiée",
			none: "Aucune maintenance n'est planifiée.",
			inProgress: "En cours",
			when: "{$range} UTC",
			affects: "Concerne : {$services}",
			addToCalendar: "Ajouter au calendrier",
			subscribe: "Recevez les maintenances dans votre calendrier :",
			subscribeCalendar: "S'abonner",
			subscribeGoogle: "Ajouter à Google Agenda",
			feedUrl: "URL du flux de calendrier",
			calendarName: "Maintenance de {$title}",
		},
	},

	contentMonitoring: {
		title: "Surveillance du contenu",
		description:
			"Vérifiez le contenu des réponses pour des mots-clés ou des modèles spécifiques. Le moniteur échouera si une vérification ne passe pas.",
		empty:
			"Aucune vérification de contenu configurée. Ajoutez une vérification pour surveiller des mots-clés ou des modèles spécifiques dans la réponse.",
		addButton: "Ajouter une vérification de contenu",

		form: {
			title: "Ajouter une vérification",
			description: "Chaque vérification s'applique au corps de la réponse à chaque ping.",
			checkType: {
				label: "Type de vérification",
				description: "Choisissez comment faire correspondre le contenu de la réponse",
				options: {
					contains: "Contient",
					notContains: "Ne contient pas",
					regex: "Modèle Regex",
				},
			},
			value: {
				label: "Valeur",
				placeholder: "Entrez un mot-clé ou un modèle",
				description: "Le texte ou le modèle regex à vérifier",
			},
			caseSensitive: "Correspondance sensible à la casse",
			cancel: "Annuler",
			add: "Ajouter la vérification",
		},

		item: {
			type: "Type",
			status: "Statut",
			caseSensitive: "Sensible à la casse",
			enabled: "Activé",
			disabled: "Désactivé",
			yes: "Oui",
			no: "Non",
			delete: "Supprimer",
		},

		types: {
			contains: "Contient",
			notContains: "Ne contient pas",
			regex: "Regex",
		},
	},

	auth: {
		error: {
			title: "Erreur d'authentification",
			errorCode: "Code d'erreur : {$code}",
			description: "Description : {$description}",
			uri: "URI :",
			tryAgain: "Veuillez réessayer ou contacter le support si le problème persiste.",

			signInFailedTitle: "Échec de la connexion",
			signInFailedGeneric: "La tentative de connexion n'a pas pu aboutir. Veuillez réessayer.",
			missingIdToken: "Le fournisseur d'identité n'a pas renvoyé de jeton d'identification.",
		},
	},

	dashboard: {
		header: {
			title: "Moniteurs Uptime",
			cta: "Créer un moniteur",
			subscribe: "Vos moniteurs sont en pause. Abonnez-vous pour continuer la surveillance",
		},

		monitor: {
			stats: {
				title: "Statistiques",
				uptime: "Uptime",
				totalChecks: "Total des vérifications",
				lastCheck: "Dernière vérification",
				neverRan: "N/A",
			},

			actions: {
				refresh: "Actualiser",
				delete: {
					confirm: "Êtes-vous sûr de vouloir supprimer ce moniteur ?",
					cta: "Supprimer le moniteur",
				},
			},
		},
	},

	createMonitor: {
		title: "Créer un nouveau moniteur",
		fields: {
			name: {
				label: "Nom du moniteur",
				placeholder: "Page d'accueil",
				description: "Un nom descriptif pour votre moniteur.",
			},
			url: {
				label: "URL à surveiller",
				placeholder: "https://example.com/healthcheck",
				description: "L'URL du service que vous souhaitez surveiller.",
			},
			method: {
				label: "Méthode de requête",
				placeholder: "HEAD",
				description: "La méthode HTTP à utiliser pour la requête.",
			},
			status: {
				label: "Code de statut attendu",
				placeholder: "200",
				description: "Le code de statut HTTP que vous attendez de recevoir.",
			},
			interval: {
				label: "Intervalle de vérification",
				placeholder: "60",
				description: "Intervalle en secondes. Le minimum est de 60 secondes.",
			},
			visibility: {
				label: "Visibilité",
				description: "Les moniteurs publics peuvent être partagés avec n'importe qui.",
				options: { public: "Public", private: "Privé" },
			},
			region: {
				label: "Région",
				description: "La région depuis laquelle le ping sera exécuté.",
				placeholder: "wnam",
				options: {
					afr: "{$emoji} Afrique",
					apac: "{$emoji} Asie-Pacifique",
					eeur: "{$emoji} Europe de l'Est",
					enam: "{$emoji} Amérique du Nord de l'Est",
					me: "{$emoji} Moyen-Orient",
					oc: "{$emoji} Océanie",
					sam: "{$emoji} Amérique du Sud",
					weur: "{$emoji} Europe de l'Ouest",
					wnam: "{$emoji} Amérique du Nord de l'Ouest",
				},
			},
		},
		cta: "Créer le moniteur",
	},

	emails: {
		accountDeleted: {
			subject: "Votre compte Uptime a été supprimé",
			preview: "Votre compte et ses données ont été supprimés.",
			heading: "Votre compte a été supprimé",
			body: "Vous nous avez demandé de supprimer votre compte Uptime, et c'est fait. Vos préférences et les équipes où vous étiez seul ont disparu, avec leurs moniteurs, alertes et pages de statut. Les équipes dont vous étiez propriétaire et que vous partagiez appartiennent désormais à l'un de leurs membres. Votre abonnement a été annulé.",
			retained: {
				intro:
					"Quelques éléments que nous n'avons pas pu supprimer, pour que vous sachiez exactement où vous en êtes :",
				billing:
					"Les factures et les registres de paiement détenus par notre prestataire de facturation. La loi fiscale nous oblige à les conserver, et le droit de la protection des données l'autorise pour cette raison.",
				analytics:
					"Les résultats des vérifications de surveillance dans notre entrepôt analytique. Il fonctionne en ajout seul — il n'existe aucun moyen d'y supprimer un enregistrement, seulement de le laisser expirer selon son calendrier de rétention.",
				logs: "Les journaux de requêtes du serveur, pour la même raison : ils expirent selon un calendrier de rétention et ne peuvent pas être supprimés plus tôt.",
				identity:
					"Votre identité de connexion elle-même, qui est détenue par le fournisseur d'identité avec lequel vous vous connectiez, et non par nous.",
			},
			address:
				"Cette adresse e-mail n'était conservée que pour pouvoir vous envoyer ce message. Elle vient d'être supprimée à son tour.",
			footer:
				"Vous avez reçu cet e-mail parce que vous nous avez demandé de supprimer votre compte Uptime. Aucun autre e-mail ne sera envoyé à cette adresse.",
		},

		teamHandedOver: {
			subject: "{$team} est désormais à vous sur Uptime",
			preview: "Son propriétaire a supprimé son compte, et vous le remplacez.",
			heading: "Vous êtes maintenant propriétaire de {$team}",
			body: "Le propriétaire de {$team} a supprimé son compte Uptime : l'équipe est donc à vous. Ses moniteurs, son historique, ses alertes, ses pages de statut et ses membres sont toujours là.",
			paused:
				"Les vérifications planifiées sont en pause, car l'abonnement de l'ancien propriétaire les payait. Elles reprennent dès que vous vous abonnez.",
			running:
				"Ses vérifications continuent avec votre abonnement et font donc désormais partie de ce que vous payez.",
			subscribe: "S'abonner",
			open: "Ouvrir l'équipe",
			footer: "Vous avez reçu cet e-mail parce que vous êtes membre de {$team} sur Uptime.",
		},

		teamInvite: {
			subject: "Vous avez été invité à rejoindre {$team} sur Uptime",
			preview: "Rejoignez {$team} sur Uptime",
			heading: "Vous avez été invité à rejoindre {$team}",
			body: "{$team} utilise Uptime pour garder un œil sur ses services. Acceptez l'invitation pour rejoindre l'équipe.",
			action: "Accepter l'invitation",
			footer:
				"Vous avez reçu cet e-mail parce que quelqu'un vous a invité dans son équipe sur Uptime. Si vous ne vous y attendiez pas, vous pouvez ignorer ce message.",
		},

		alert: {
			subject: "[Alerte Uptime] {$monitor} est {$status}",
			preview: "{$monitor} est {$status}",
			heading: "{$monitor} est {$status}",
			action: "Ouvrir le tableau de bord",
			incidentCooldown:
				"Notifications pour cet incident : {$sent} envoyées, {$suppressed} retenues par le délai d'attente de l'alerte.",
			footer:
				"Vous avez reçu cet e-mail parce qu'une des alertes de votre équipe correspond à cet événement.",

			status: {
				up: "RÉTABLI",
				down: "HORS LIGNE",
				degraded: "DÉGRADÉ",
			},

			fields: {
				monitor: "Moniteur",
				status: "Statut",
				time: "Heure",
				url: "URL",
				responseStatus: "Statut de la réponse",
				responseTime: "Temps de réponse",
				domain: "Domaine",
				endpoint: "Point de terminaison",
				schedule: "Planification",
				lastPing: "Dernier ping",
				nextExpected: "Prochain attendu",
				hostname: "Nom d'hôte",
				expiresAt: "Expire le",
				records: "Enregistrements",
				findings: "Ce qui a changé",
				tests: "Tests",
				failedTest: "Test en échec",
				failureDetail: "Ce qui a échoué",
				duration: "Durée",
				registrar: "Bureau d'enregistrement",
				eppStatuses: "Statuts du registre",
			},

			values: {
				none: "—",
				never: "jamais",
				monitor: "{$name} ({$type})",
				responseStatus: "{$actual} (attendu {$expected})",
				milliseconds: "{$value}ms",
				endpoint: "{$host}:{$port :string}",
				schedule: "{$expression} ({$timezone})",
				dnsRecordCounts: "{$missing} manquants, {$changed} modifiés, {$new} nouveaux",

				/** One finding, written out per outcome so each reads as its own sentence. */
				dnsFinding: {
					missing: "Ne résout plus : {$name} {$type} {$value}",
					changed: "Résout désormais vers : {$name} {$type} {$value}",
					new: "Vu pour la première fois : {$name} {$type} {$value}",
				},

				dnsMoreFindings: "… et {$count} de plus",
				flowTests: "{$passed} sur {$total} réussis",
				flowFailedTest: "{$title} (ligne {$line :string})",
			},

			/** Explains what a DNS diff means, shown only where that meaning is needed. */
			dns: {
				recordSetEditNote:
					"Un ensemble d'enregistrements contenant plusieurs valeurs n'a pas d'identité par enregistrement dans le DNS : une valeur modifiée à l'intérieur est donc signalée comme un enregistrement qui ne résout plus, plus un nouvel enregistrement.",
				newRecordsNote:
					"Les enregistrements vus pour la première fois ne sont pas encore surveillés. Ouvrez le moniteur pour accepter ceux que vous attendiez, ou corrigez votre DNS.",
			},
		},

		teamDigest: {
			action: "Ouvrir le tableau de bord",
			footer: "Vous avez reçu cet e-mail parce que vous êtes membre de {$team} sur Uptime.",
			manageAction: "Choisir les e-mails que vous recevez",

			status: {
				up: "En ligne",
				degraded: "Dégradé",
				down: "Hors ligne",
				noData: "Non vérifié",
			},

			types: {
				http: "HTTP",
				dns: "DNS",
				tcp: "TCP",
				cron: "Cron job",
				flow: "Flux",
			},

			columns: {
				monitor: "Moniteur",
				status: "Statut",
				uptime: "Disponibilité",
			},

			values: {
				none: "—",
				percentage: "{$value} %",
			},

			bar: {
				uptime: "{$value} % de disponibilité",
				legend: {
					up: "En ligne",
					degraded: "Dégradé",
					down: "Hors ligne",
					noData: "Aucune donnée",
				},
			},

			daily: {
				subject:
					".input {$count :number}\n.match $count\none {{{$team} : le moniteur mérite un coup d'œil}}\n* {{{$team} : {$up} moniteurs sur {$count} en ligne hier}}",
				subjectAll:
					".input {$count :number}\n.match $count\none {{{$team} : le moniteur était en ligne hier}}\n* {{{$team} : les {$count} moniteurs en ligne hier}}",
				preview: "La dernière journée complète de vérifications sur {$team}",
				heading: "Hier sur {$team}",
				summaryAll:
					".input {$count :number}\n.match $count\none {{Le moniteur de l'équipe était en ligne le {$date}.}}\n* {{Les {$count} moniteurs étaient en ligne le {$date}.}}",
				summary:
					".input {$count :number}\n.match $count\none {{Le moniteur de l'équipe n'était pas en ligne le {$date}.}}\n* {{{$up} moniteurs sur {$count} étaient en ligne le {$date}.}}",
			},

			traces: {
				heading: "Traces Performance disponibles",
				summary:
					".input {$count :number}\n.match $count\none {{Un flux a enregistré une trace Performance hier. Téléchargez-la sous 7 jours.}}\n* {{{$count} flux ont enregistré une trace Performance hier. Téléchargez-les sous 7 jours.}}",
				download: "Télécharger la trace de {$monitor}",
			},

			weekly: {
				subject:
					".input {$count :number}\n.match $count\none {{{$team} : le moniteur a eu une mauvaise journée cette semaine}}\n* {{{$team} : {$up} moniteurs sur {$count} en ligne toute la semaine}}",
				subjectAll:
					".input {$count :number}\n.match $count\none {{{$team} : le moniteur est resté en ligne toute la semaine}}\n* {{{$team} : les {$count} moniteurs en ligne toute la semaine}}",
				preview: "Les sept derniers jours de vérifications sur {$team}",
				heading: "Les sept derniers jours sur {$team}",
				summaryAll:
					".input {$count :number}\n.match $count\none {{Le moniteur de l'équipe était en ligne chaque jour.}}\n* {{Les {$count} moniteurs étaient en ligne chaque jour.}}",
				summary:
					".input {$count :number}\n.match $count\none {{Le moniteur de l'équipe n'a pas été en ligne tous les jours.}}\n* {{{$up} moniteurs sur {$count} étaient en ligne chaque jour.}}",
			},
		},

		trial: {
			stopAction: "Arrêter ces e-mails",

			/**
			 * The report page every per-target trial report links, shared because the wrap-up and the
			 * repeat-submission answer point at the same page with the same sentence.
			 */
			reportLink: {
				body: "Ce rapport existe aussi à un lien que vous pouvez réouvrir ou partager :",
				action: "Le consulter en ligne",
			},
			stop: "Un clic met fin à toutes les URL que vous nous avez demandé de surveiller et supprime votre adresse et ses données. Vous pouvez recommencer à tout moment depuis notre site.",

			status: {
				up: "EN LIGNE",
				degraded: "DÉGRADÉ",
				down: "HORS LIGNE",
			},

			fields: {
				url: "URL",
				status: "Statut",
				previousStatus: "Statut précédent",
				responseStatus: "Statut de la réponse",
				responseTime: "Temps de réponse",
				checkedAt: "Vérifié le",
				changedAt: "Modifié le",
				checks: "Vérifications effectuées",
				uptime: "Disponibilité",
				slowest: "Réponse la plus lente",
			},

			values: {
				none: "—",
				milliseconds: "{$value}ms",
				percentage: "{$value} %",
			},

			bar: {
				uptime: "{$value} % de disponibilité",
				legend: {
					up: "En ligne",
					degraded: "Dégradé",
					down: "Hors ligne",
					noData: "Aucune donnée",
				},
			},

			confirmation: {
				subject: "Nous vérifions désormais {$url} toutes les heures",
				preview: "Les vérifications horaires de {$url} ont commencé",
				heading: "Nous vérifions désormais {$url} toutes les heures",
				body: "Voici la vérification que vous venez de lancer. Nous la répéterons toutes les heures jusqu'au {$until} et vous écrirons dès que le résultat change. Vous recevrez également un récapitulatif une fois par jour.",
				footer:
					"Vous avez reçu cet e-mail parce que vous nous avez demandé de vérifier cette URL depuis notre site.",
			},

			change: {
				subject: "{$url} est {$status}",
				preview: "{$url} est {$status}",
				heading: "{$url} est {$status}",
				body: "La vérification horaire de {$time} a renvoyé un résultat différent de la précédente.",
				footer:
					"Vous avez reçu cet e-mail parce que vous nous avez demandé de surveiller cette URL pendant une semaine.",
			},

			daily: {
				subject: "Rapport quotidien : {$url}",
				subjectMany: "Rapport quotidien : {$total} URL",
				preview: "Les 24 dernières heures de vérifications de {$url}",
				previewMany: "Les 24 dernières heures de vérifications de {$total} URL",
				heading: "{$url} sur les 24 dernières heures",
				headingMany: "Vos {$total} URL sur les 24 dernières heures",
				summaryAll: "Toutes les {$total} étaient en ligne à la dernière vérification.",
				summary: "{$up} sur {$total} étaient en ligne à la dernière vérification.",
				target: "{$url} — {$status}",
				rangeStart: "Il y a 24 heures",
				rangeEnd: "Maintenant",
				footer:
					"Vous avez reçu cet e-mail parce que vous nous avez demandé d'effectuer ces vérifications depuis notre site.",
			},

			weekly: {
				subject: "Rapport sur sept jours : {$url}",
				preview: "La semaine complète de vérifications de {$url}",
				heading: "{$url} sur les sept derniers jours",
				rangeStart: "Il y a 7 jours",
				rangeEnd: "Aujourd'hui",
				closing:
					"C'était le septième jour, les vérifications gratuites de {$url} s'arrêtent donc ici.",
				action: "Continuer à vérifier cette URL",
				footer:
					"Vous avez reçu cet e-mail parce que vous nous avez demandé de surveiller cette URL pendant une semaine. C'est le dernier.",
			},

			repeat: {
				subject: "Ce que nous avons trouvé sur {$url} jusqu'ici",
				preview: "Les vérifications déjà effectuées sur {$url}",
				heading: "{$url} est déjà vérifiée",
				intro:
					"Vous nous avez demandé de surveiller {$url} le {$since}. Voici tout ce que ces vérifications ont trouvé.",
				rangeStart: "Jour 1",
				rangeEnd: "Jour 7",
				closing:
					"Chaque URL bénéficie d'une semaine gratuite tous les 30 jours ; cette demande n'en a donc pas lancé une seconde. Pour continuer à vérifier {$url} — aussi souvent que vous le souhaitez, avec une alerte dès que cela change — utilisez Uptime.",
				action: "Continuer à vérifier cette URL",
				footer:
					"Vous avez reçu cet e-mail parce que vous avez soumis cette URL sur notre site et que nous avions déjà un rapport la concernant.",
			},
		},
	},

	components: {
		copyButton: {
			label: "Copier",
			copied: "Copié !",
		},

		selectAll: {
			select: "Tout sélectionner",
			clear: "Tout désélectionner",
		},

		/**
		 * The scope picker, shared by the alert and maintenance-window forms. A monitor type
		 * is named the same wherever it is offered, so the option copy lives here once; the
		 * sentence describing what narrowing does to a given form stays on that form's page.
		 */
		monitorScope: {
			label: "Portée",
			teamWide: "Toute l'équipe (tous les moniteurs)",
			unknownMonitor: "Un moniteur qui n'existe plus",
			types: {
				http: "Moniteurs HTTP",
				dns: "Moniteurs DNS",
				tcp: "Moniteurs TCP",
				cron: "Tâches planifiées",
				flow: "Moniteurs de flux",
			},
			allOfType: {
				http: "Tous les moniteurs HTTP",
				dns: "Tous les moniteurs DNS",
				tcp: "Tous les moniteurs TCP",
				cron: "Toutes les tâches planifiées",
				flow: "Tous les moniteurs de flux",
			},
		},
	},

	cron: {
		error: {
			empty: "Saisissez une expression cron.",
			"field-count":
				"Une expression cron doit comporter exactement cinq champs : minute, heure, jour du mois, mois et jour de la semaine.",
			"seconds-not-supported":
				"Les secondes ne sont pas prises en charge. Utilisez le format à cinq champs, en commençant par la minute.",
			"unknown-macro":
				"Ce raccourci n'est pas pris en charge. Utilisez @hourly, @daily, @weekly, @monthly ou @yearly.",
			syntax: "L'un des champs n'est ni une valeur, ni une plage, ni une liste, ni un pas.",
			"unknown-name":
				"L'un des noms de mois ou de jour n'est pas reconnu. Utilisez des abréviations de trois lettres comme JAN ou MON.",
			"out-of-range": "L'une des valeurs est en dehors de la plage autorisée pour son champ.",
			"reversed-range": "L'une des plages commence après sa fin.",
			"invalid-step": "Un pas doit être un nombre entier supérieur à zéro.",
			"impossible-date": "Ce jour du mois n'existe jamais dans le mois auquel il est associé.",
		},
	},

	schedule: {
		interval: {
			minute:
				".input {$count :number}\n.match $count\none {{Chaque minute}}\n* {{Toutes les {$count} minutes}}",
			hour: ".input {$count :number}\n.match $count\none {{Chaque heure}}\n* {{Toutes les {$count} heures}}",
		},
		hourly: {
			onTheHour: "Chaque heure",
			atMinutes: "Chaque heure à la minute {$minutes}",
		},
		daily: "Chaque jour à {$times}",
		weekly: "Chaque {$days} à {$times}",
		monthly: "Chaque mois le {$days} à {$times}",
		yearly: "Chaque année le {$days} {$months} à {$times}",
		expression: "Planification personnalisée ({$expression})",
	},

	actions: {
		checks: {
			queued: "Vérification mise en file d'attente pour « {$name} ».",
			subscriptionRequired: "Un abonnement actif est nécessaire pour lancer une vérification.",
		},

		/** Shared by every action that sends to an address its form accepted. */
		emailAddress: {
			noMailServer: "{$domain} ne reçoit pas d'e-mails. Vérifiez l'adresse et réessayez.",
		},

		addDomain: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notAllowed: "Vous n'êtes pas autorisé à ajouter des domaines à cette équipe.",
				alreadyExists: "{$hostname} a été ajouté le {$verifiedAt}.",
				invalidHostname: "Saisissez un domaine valide.",
				alreadyVerified: "{$hostname} est déjà vérifié pour cette équipe.",
			},

			success: {
				accepted: "{$hostname} est toujours en attente de vérification.",
				created: "{$hostname} a été ajouté à {$team}. La vérification est en attente.",
			},
		},

		changeRole: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notAllowed: "Vous n'êtes pas autorisé à modifier les rôles dans cette équipe.",
				cannotChangeOwner: "Vous ne pouvez pas modifier le rôle du propriétaire de l'équipe.",
			},

			success: "Le rôle de {$name} a été changé en {$role} dans {$team}.",
			updated: "Rôle mis à jour.",
		},

		createAlert: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notAllowed: "Vous n'êtes pas autorisé à créer des alertes dans cette équipe.",
				limitExceeded: "Vous avez atteint la limite de {$limit} alertes dans cette équipe.",
			},
			success: { created: "L'alerte {$name} a été créée." },
		},

		createInvite: {
			email: {
				subject: "Vous avez été invité à rejoindre {$team} sur Uptime",
			},

			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notAllowed: "Vous n'êtes pas autorisé à inviter des membres dans cette équipe.",
				alreadyAccepted: "Il y a déjà un membre de {$team} avec cet e-mail.",
				invalidEmail: "Saisissez une adresse e-mail valide.",
			},

			success: "{$email} a été invité à rejoindre {$team}.",
		},

		createMonitor: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
			},

			success: "Le moniteur {$name} a été créé.",
		},

		/**
		 * Un import en masse rapporte deux nombres, et `partial` est celui qui compte : un
		 * envoi dont une partie des lignes est passée compte comme un succès avec une liste
		 * de choses à corriger, nommant les moniteurs créés avant les lignes à reprendre.
		 */
		importMonitors: {
			errors: {
				none: "Rien dans cette liste n'a pu être importé. Consultez les raisons ci-dessous et réessayez.",
			},

			success:
				".input {$count :number}\n.match $count\none {{1 moniteur a été créé.}}\n* {{{$count} moniteurs ont été créés.}}",
			partial:
				".input {$count :number}\n.match $count\none {{1 moniteur a été créé. {$rejected} de plus n'ont pas pu l'être — voir ci-dessous.}}\n* {{{$count} moniteurs ont été créés. {$rejected} de plus n'ont pas pu l'être — voir ci-dessous.}}",
		},

		updateMonitor: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notFound: "Ce moniteur n'existe pas.",
			},

			success: "Le moniteur {$name} a été mis à jour.",
		},

		updateSsl: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notFound: "Ce moniteur n'existe pas.",
			},

			success: "Les paramètres SSL de {$name} ont été mis à jour.",
		},

		deleteMonitor: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notAllowed: "Vous n'êtes pas autorisé à supprimer des moniteurs dans cette équipe.",
				notFound: "Ce moniteur n'existe pas.",
			},
			success: "Le moniteur {$name} a été supprimé.",
		},

		removeAlert: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				forbidden: "Vous n'êtes pas autorisé à supprimer des alertes dans cette équipe.",
				notFound: "{$name} n'existe pas.",
			},
			success: "L'alerte {$name} a été supprimée.",
		},

		removeDomain: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notAllowed: "Vous n'êtes pas autorisé à supprimer des domaines de cette équipe.",
				notFound: "{$hostname} n'existe pas.",
			},

			success: "{$hostname} a été supprimé de {$team}.",
		},

		removeMember: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notAllowed: "Vous n'êtes pas autorisé à supprimer des membres de cette équipe.",
				cannotRemoveOwner: "Vous ne pouvez pas supprimer le propriétaire de l'équipe.",
			},

			success: "{$name} a été supprimé de {$team}.",
		},

		retryDomainVerification: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notAllowed:
					"Vous n'êtes pas autorisé à réessayer la vérification de domaine dans cette équipe.",
				notFound: "{$hostname} n'existe pas.",
				workflowFailed:
					"Le processus de vérification n'a pas pu démarrer pour {$hostname}. Réessayez plus tard.",
			},

			success: {
				alreadyVerified: "{$hostname} est déjà vérifié.",
				requested: "Une nouvelle tentative de vérification de {$hostname} a été demandée.",
			},
		},

		revokeInvite: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notAllowed: "Vous n'êtes pas autorisé à révoquer des invitations dans cette équipe.",
				notFound: "Cette invitation n'existe pas.",
				alreadyAccepted: "Cette invitation a déjà été acceptée par l'invité.",
			},

			success: "L'invitation de {$email} a été révoquée de {$team}.",
		},

		updateTeam: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				forbidden: "Vous n'êtes pas autorisé à mettre à jour les paramètres de l'équipe.",
			},

			success: {
				updated: "Les paramètres de l'équipe ont été mis à jour avec succès.",
			},
		},

		deleteTeam: {
			errors: {
				generic: "Oups ! Une erreur s'est produite lors de la suppression de l'équipe.",
				forbidden: "Seul le propriétaire de l'équipe peut supprimer l'équipe.",
				confirmationRequired: "Veuillez taper DELETE pour confirmer.",
				nameMismatch: "Saisissez le nom de l'équipe pour confirmer.",
			},

			success: "{$team} a été supprimée.",
		},

		leaveTeam: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notMember: "Vous n'êtes pas membre de cette équipe.",
				ownerCannotLeave:
					"Les propriétaires d'équipe ne peuvent pas quitter leur équipe. Transférez d'abord la propriété.",
				adminCannotLeave:
					"Les administrateurs ne peuvent pas quitter l'équipe. Demandez au propriétaire de vous rétrograder d'abord.",
			},

			success: "Vous avez quitté {$team}.",
		},

		createStatusPage: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				slugTaken: "Ce slug est déjà utilisé.",
			},
		},

		updateStatusPage: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notFound: "Cette page de statut n'existe pas.",
				slugTaken: "Ce slug est déjà utilisé.",
			},
		},

		deleteStatusPage: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notFound: "Cette page de statut n'existe pas.",
			},

			success: "La page de statut a été supprimée.",
		},

		createMaintenance: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				invalidDates: "L'heure de fin doit être après l'heure de début.",
			},

			success: {
				created: "La fenêtre de maintenance '{$name}' a été créée.",
			},
		},

		deleteMaintenance: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notFound: "Cette fenêtre de maintenance n'existe pas.",
				forbidden: "Vous n'êtes pas autorisé à supprimer cette fenêtre de maintenance.",
			},

			success: "La fenêtre de maintenance '{$name}' a été supprimée.",
		},

		endMaintenance: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notFound: "Cette fenêtre de maintenance n'existe pas.",
				forbidden: "Vous n'êtes pas autorisé à terminer cette fenêtre de maintenance.",
			},

			success: "La fenêtre de maintenance '{$name}' a été terminée plus tôt.",
		},

		createTeam: {
			errors: {
				generic: "Oups ! Une erreur s'est produite lors de la création de l'équipe.",
				name: "Saisissez un nom d'équipe de 255 caractères maximum.",
			},

			success: {
				created: "L'équipe {$name} a été créée avec succès.",
			},
		},

		createDnsMonitor: {
			errors: {
				limitExceeded: "Vous avez atteint la limite de {$limit} moniteurs DNS dans cette équipe.",
			},

			success: {
				created: "Le moniteur DNS {$name} a été créé.",
			},
		},

		updateDnsMonitor: {
			errors: {
				notFound: "Ce moniteur DNS n'existe pas.",
				forbidden: "Vous n'êtes pas autorisé à mettre à jour ce moniteur DNS.",
			},

			success: "Le moniteur DNS {$name} a été mis à jour.",
		},

		deleteDnsMonitor: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notFound: "Ce moniteur DNS n'existe pas.",
				forbidden: "Vous n'êtes pas autorisé à supprimer ce moniteur DNS.",
			},

			success: "Le moniteur DNS {$name} a été supprimé.",
		},

		checkDnsMonitor: {
			success: { checked: "Vérification de « {$name} » effectuée." },
		},

		reviewDnsMonitor: {
			errors: {
				generic:
					"Nous n'avons pas pu enregistrer les enregistrements à surveiller. Veuillez réessayer.",
			},
			success: {
				saved:
					".input {$count :number}\n.match $count\none {{{$count} enregistrement surveillé.}}\n* {{{$count} enregistrements surveillés.}}",
			},
		},

		toggleDnsMonitorRecord: {
			errors: { generic: "Nous n'avons pas pu modifier cet enregistrement. Veuillez réessayer." },
			success: {
				enabled: "{$name} est désormais surveillé.",
				disabled: "{$name} n'est plus surveillé.",
			},
		},

		importDnsMonitorZoneFile: {
			errors: {
				generic: "Nous n'avons pas pu lire ce fichier de zone. Veuillez réessayer.",
				tooLarge: "Un fichier de zone doit faire {$limit} ou moins.",
				tooManyNames:
					"Cette zone contient plus de {$limit} noms, c'est plus qu'un seul moniteur ne peut parcourir.",
			},
			success: {
				imported:
					".input {$count :number}\n.match $count\none {{{$count} nom importé depuis votre fichier de zone.}}\n* {{{$count} noms importés depuis votre fichier de zone.}}",
			},
		},

		createTcpMonitor: {
			errors: {
				generic: "Oups ! Une erreur s'est produite lors de la création du moniteur TCP.",
			},
			success: "Le moniteur TCP {$name} a été créé.",
		},

		updateTcpMonitor: {
			errors: {
				generic: "Oups ! Une erreur s'est produite lors de la mise à jour du moniteur TCP.",
				notFound: "Ce moniteur TCP n'existe pas.",
			},
			success: "Le moniteur TCP {$name} a été mis à jour.",
		},

		deleteTcpMonitor: {
			errors: {
				generic: "Oups ! Une erreur s'est produite lors de la suppression du moniteur TCP.",
				notAllowed: "Vous n'êtes pas autorisé à supprimer des moniteurs TCP dans cette équipe.",
				notFound: "Ce moniteur TCP n'existe pas.",
			},
			success: "Le moniteur TCP {$name} a été supprimé.",
		},

		createApiKey: {
			errors: {
				generic: "Oups ! Une erreur s'est produite lors de la création de la clé API.",
				limitExceeded: "Vous avez atteint la limite de {$limit} clés API dans cette équipe.",
			},
			success: {
				created: "La clé API '{$name}' a été créée.",
			},
		},

		deleteApiKey: {
			errors: {
				generic: "Oups ! Une erreur s'est produite lors de la suppression de la clé API.",
				notFound: "Cette clé API n'existe pas.",
			},
			success: "La clé API '{$name}' a été supprimée.",
		},

		updateLanguage: {
			errors: {
				generic:
					"Oups ! Une erreur s'est produite lors de la mise à jour de votre préférence de langue.",
			},
			success: "La préférence de langue a été mise à jour avec succès.",
		},

		createCronJob: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				limitExceeded: "Vous avez atteint la limite de {$limit} cron jobs dans cette équipe.",
			},
			success: "Le cron job '{$name}' a été créé.",
		},

		updateCronJob: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notFound: "Ce cron job n'existe pas.",
			},
			success: "Le cron job '{$name}' a été mis à jour.",
		},

		deleteCronJob: {
			errors: {
				generic: "Oups ! Une erreur s'est produite.",
				notFound: "Ce cron job n'existe pas.",
				forbidden: "Vous n'êtes pas autorisé à supprimer ce cron job.",
			},
			success: "Le cron job '{$name}' a été supprimé.",
		},

		updateEmails: {
			errors: { invalid: "Choisissez les e-mails que vous souhaitez recevoir et réessayez." },
			success: "Préférences d'e-mail enregistrées",
		},

		cancelAccountDeletion: { success: "Suppression du compte annulée" },

		createContentCheck: {
			errors: {
				invalid: "Vérifiez le type et la valeur de la vérification de contenu, puis réessayez.",
				limitExceeded:
					"Un moniteur peut avoir jusqu'à {$limit} vérifications de contenu. Supprimez-en une pour en ajouter une autre.",
			},
			success: "Vérification de contenu « {$value} » ajoutée",
		},

		deleteContentCheck: { success: "Vérification de contenu « {$value} » supprimée" },

		saveSsl: {
			errors: { invalid: "Vérifiez les paramètres SSL et réessayez." },
			success: "Paramètres SSL de « {$name} » enregistrés",
		},

		checkTcpMonitor: { success: "« {$name} » vérifié" },

		runFlowMonitor: { success: "« {$name} » exécuté : {$passed} tests réussis sur {$total}" },

		/** Why a flow's source was refused, shown under the source field it came from. */
		flowSource: {
			unverifiedHosts:
				"Ce flux atteint {$hosts}, qu'aucun domaine vérifié de cette équipe ne couvre. Vérifiez ce domaine dans les paramètres de l'équipe, ou dirigez le flux vers un domaine vérifié.",
			noHosts:
				"Ce flux ne nomme aucun hôte. Écrivez dans la spécification chaque URL qu'il demande, afin qu'elle puisse être comparée aux domaines vérifiés de l'équipe.",
		},

		downloadReports: {
			errors: {
				archive: "L'archive des rapports n'a pas pu être créée. Réessayez dans un instant.",
			},
		},
	},

	page: {
		dashboard: {
			header: {
				title: "Tableau de bord",
			},

			/** The toast an owner reads when their first subscription starts, monitors or none. */
			monitoringOn: "La surveillance est active pour {$team}.",

			quickPing: {
				title: "Vérification rapide",
				description:
					"Vérifiez une URL une fois. Rien n'est enregistré, aucune alerte — coûte un ping.",
				field: {
					label: "URL à vérifier",
					placeholder: "https://example.com/healthcheck",
				},
				action: {
					submit: "Vérifier une fois",
					/** Names the icon button that opens the bar as a sheet, below the width it is a row at. */
					open: "Ouvrir la vérification rapide",
				},
				result: {
					/** Names the toast region a finished check is reported in. */
					label: "Résultat de la vérification",
					noResponse: "Aucune réponse",
					status: {
						up: "Actif",
						degraded: "Dégradé",
						down: "Hors Service",
					},
				},
				error: {
					invalidUrl: "Saisissez une URL complète commençant par http:// ou https://.",
					subscriptionRequired: "Un abonnement actif est nécessaire pour lancer une vérification.",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			empty: {
				title: "Pas encore de moniteurs",
				description: "Créez votre premier moniteur pour commencer à suivre vos services.",
				cta: "Créer un moniteur",
			},

			stats: {
				monitors: {
					label: "Utilisation mensuelle des pings",
					value: "{$consumed}{#small} utilisés{/small}",
					description: "Sur {$estimated} estimés",
					unavailable: "Estimation non disponible",
				},

				uptime: {
					label: "Pourcentage de disponibilité",
					description: "Disponibilité globale du système",
				},

				httpMonitors: {
					label: "Moniteurs HTTP",
					create: "Nouveau moniteur HTTP",
					breakdown: {
						up: "{$up} actifs",
						down: "{$down} inactifs",
					},
				},
				dnsMonitors: {
					label: "Moniteurs DNS",
					create: "Nouveau moniteur DNS",
					/** One monitor is one domain, so this count is smaller than the work behind it. */
					hint: "Un moniteur couvre tout un domaine et chaque enregistrement qui y est suivi.",
					breakdown: {
						ok: "{$ok} ok",
						changed: "{$changed} modifiés",
						error: "{$error} erreur",
					},
				},
				flowMonitors: {
					label: "Moniteurs de flux",
					create: "Nouveau moniteur de flux",
					breakdown: {
						up: "{$up} réussis",
						down: "{$down} en échec",
						error: "{$error} non exécutables",
					},
				},
				tcpMonitors: {
					label: "Moniteurs TCP",
					create: "Nouveau moniteur TCP",
					breakdown: {
						up: "{$up} actifs",
						down: "{$down} inactifs",
					},
				},
				cronJobs: {
					label: "Tâches Cron",
					create: "Nouvelle tâche cron",
					breakdown: {
						healthy: "{$healthy} saines",
						late: "{$late} tardives",
						missed: "{$missed} manquées",
					},
				},

				slowestEndpoint: {
					label: {
						default: 'Point de terminaison le plus lent "{#em}{$name}{/em}"',
						noData: "Point de terminaison le plus lent",
					},
					value: { noData: "N/A" },
					description: "Au cours des dernières 24 heures",
				},
			},

			tabs: {
				http: "HTTP",
				dns: "DNS",
				tcp: "TCP",
				cronJobs: "Tâches Cron",
			},

			loading: "Chargement…",

			panel: {
				tabsLabel: "Type de moniteur",
				tabPanelLabel: "Moniteurs {$tab}",
				autoRefresh: {
					trigger: "Actualisation auto",
					updated: "Mis à jour",
					off: "Désactivée",
				},
				columns: {
					responseTime: "Temps de réponse",
					lastChecked: "Dernière vérification",
					lastPing: "Dernier ping",
				},
				dnsStatus: {
					ok: "OK",
					changed: "Modifié",
					error: "Erreur",
				},
				latencyTrend: "Évolution du temps de réponse de {$name}",

				sparkline: {
					empty: "Pas encore de données récentes.",
					label:
						".input {$count :number}\n.match $count\none {{Temps de réponse de la dernière vérification}}\n* {{Temps de réponse des {$count} dernières vérifications}}",
				},
			},

			groups: {
				summary: "Utilisation et disponibilité",
				counts: "Moniteurs par type",
			},

			error: {
				card: {
					description: "Échec du chargement des données",
				},
				table: {
					message: "Échec du chargement des moniteurs. Veuillez réessayer.",
				},
				analytics: {
					message:
						"Les données d'analyse sont temporairement indisponibles. Veuillez réessayer plus tard.",
				},
			},

			table: {
				label: "Moniteurs",

				columns: {
					name: "Nom",
					latencyChart: "Tendance de latence",
					status: "Statut",
				},

				status: {
					up: "En ligne",
					down: "Hors ligne",
					degraded: "Dégradé",
					unknown: "Pas de données",
				},

				lastIncident: { never: "-" },
				responseTime: "~{$value}",

				actions: {
					menu: "Menu d'actions",
					edit: "Modifier le moniteur",
					delete: "Supprimer le moniteur",
					play: "Exécuter le moniteur",
				},

				confirmation: {
					deleteMonitor:
						"Êtes-vous sûr de vouloir supprimer le moniteur {$name} ? Cette action est irréversible.",
				},
			},
		},

		monitors: {
			header: {
				title: "Moniteurs Uptime",
				cta: "Créer un moniteur",
				subscribe: "Vos moniteurs sont en pause. Abonnez-vous pour continuer la surveillance",
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},
		},

		createMonitor: {
			header: {
				title: "Créer un moniteur",
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			form: {
				fields: {
					name: {
						label: "Nom du moniteur",
						placeholder: "Page d'accueil",
						description: "Un nom descriptif pour votre moniteur.",
					},
					url: {
						label: "URL à surveiller",
						placeholder: "https://example.com/healthcheck",
						description: "L'URL du service que vous souhaitez surveiller.",
					},
					method: {
						label: "Méthode de requête",
						placeholder: "HEAD",
						description: "La méthode HTTP à utiliser pour la requête.",
					},
					status: {
						label: "Code de statut attendu",
						placeholder: "200",
						description: "Le code de statut HTTP que vous attendez de recevoir.",
					},
					interval: {
						label: "Intervalle de vérification",
						placeholder: "60",
						description: "Intervalle en secondes. Le minimum est de 60 secondes.",
					},
					visibility: {
						label: "Visibilité",
						description: "Les moniteurs publics peuvent être partagés avec n'importe qui.",
						options: { public: "Public", private: "Privé" },
					},
					region: {
						label: "Région",
						description: "La région depuis laquelle le ping sera exécuté.",
						placeholder: "Sélectionner une région",
						options: {
							afr: "{$emoji} Afrique",
							apac: "{$emoji} Asie-Pacifique",
							eeur: "{$emoji} Europe de l'Est",
							enam: "{$emoji} Amérique du Nord de l'Est",
							me: "{$emoji} Moyen-Orient",
							oc: "{$emoji} Océanie",
							sam: "{$emoji} Amérique du Sud",
							weur: "{$emoji} Europe de l'Ouest",
							wnam: "{$emoji} Amérique du Nord de l'Ouest",
						},
					},
				},

				sections: {
					basics: {
						title: "Informations de base",
						description: "Ce que ce moniteur surveille.",
					},
					checks: {
						title: "Paramètres de vérification",
						description:
							"À quelle fréquence le moniteur s'exécute, ce qu'il attend en retour et d'où il s'exécute.",
					},
				},

				cta: "Créer le moniteur",
			},
		},

		editMonitor: {
			header: {
				title: "Modifier le moniteur",
				named: "Modifier {$name}",
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			form: {
				fields: {
					name: {
						label: "Nom du moniteur",
						placeholder: "Page d'accueil",
						description: "Un nom descriptif pour votre moniteur.",
					},
					url: {
						label: "URL à surveiller",
						placeholder: "https://example.com/healthcheck",
						description: "L'URL du service que vous souhaitez surveiller.",
					},
					method: {
						label: "Méthode de requête",
						placeholder: "HEAD",
						description: "La méthode HTTP à utiliser pour la requête.",
					},
					status: {
						label: "Code de statut attendu",
						placeholder: "200",
						description: "Le code de statut HTTP que vous attendez de recevoir.",
					},
					interval: {
						label: "Intervalle de vérification",
						placeholder: "60",
						description: "Intervalle en secondes. Le minimum est de 60 secondes.",
					},
					visibility: {
						label: "Visibilité",
						description: "Les moniteurs publics peuvent être partagés avec n'importe qui.",
						options: { public: "Public", private: "Privé" },
					},
					region: {
						label: "Région",
						description: "La région depuis laquelle le ping sera exécuté.",
						placeholder: "wnam",
						options: {
							afr: "{$emoji} Afrique",
							apac: "{$emoji} Asie-Pacifique",
							eeur: "{$emoji} Europe de l'Est",
							enam: "{$emoji} Amérique du Nord de l'Est",
							me: "{$emoji} Moyen-Orient",
							oc: "{$emoji} Océanie",
							sam: "{$emoji} Amérique du Sud",
							weur: "{$emoji} Europe de l'Ouest",
							wnam: "{$emoji} Amérique du Nord de l'Ouest",
						},
					},
					ssl: {
						enabled: {
							label: "Activer la surveillance SSL",
							description:
								"Surveillez l'expiration du certificat SSL et recevez des alertes avant son expiration.",
						},
						expiresAt: {
							label: "Date d'expiration du certificat",
							placeholder: "Sélectionner la date d'expiration",
							description:
								"Laissez vide pour la lire dans les journaux Certificate Transparency : chaque jour, Uptime trouve le certificat valide le plus récent émis pour l'hôte de ce moniteur. Saisissez une date pour remplacer les journaux, par exemple pour un certificat d'une AC privée.",
						},
						issuer: {
							label: "Émetteur du certificat",
							placeholder: "Let's Encrypt, DigiCert, etc.",
							description:
								"Utilisé avec une date d'expiration saisie ; sinon les journaux fournissent l'émetteur (optionnel).",
						},
						warningDays: {
							label: "Alerte avant expiration",
							description:
								"Recevez des alertes ce nombre de jours avant l'expiration du certificat.",
						},
					},
				},

				sections: {
					basics: {
						title: "Informations de base",
						description: "Ce que ce moniteur surveille.",
					},
					checks: {
						title: "Paramètres de vérification",
						description:
							"À quelle fréquence le moniteur s'exécute, ce qu'il attend en retour et d'où il s'exécute.",
					},
				},

				cancel: "Annuler",
				cta: "Enregistrer les modifications",
			},

			ssl: {
				title: "Surveillance du certificat SSL",
				description:
					"Suivez l'expiration de votre certificat pour en être informé avant vos visiteurs.",
				cta: "Enregistrer les paramètres SSL",
			},

			dangerZone: {
				title: "Zone de danger",
				description: "Les actions de cette section sont irréversibles.",
				warning:
					"Supprimer ce moniteur efface définitivement ses vérifications, son historique et ses alertes.",
				delete: "Supprimer le moniteur",
			},
		},

		monitor: {
			header: {
				title: 'Moniteur "{$name}"',

				action: {
					play: "Exécuter le moniteur",
					running: "Exécution…",
					edit: "Modifier le moniteur",
					refresh: "Actualiser",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			stats: {
				monitors: {
					label: "Utilisation mensuelle des pings",
					value: "{$consumed}{#small} utilisés{/small}",
					description: "Sur {$estimated} estimés",
					estimateUnavailable: "Estimation indisponible",
				},

				uptime: {
					label: "Pourcentage de disponibilité",
					description: "90 derniers jours",
				},

				slowestResult: {
					label: "Résultat le plus lent",
					description: "Au cours des dernières 24 heures",
				},

				p99ResponseTime: {
					label: "Temps de réponse P99",
					value: "{$value} ms",
					description: "p99, dernières 24 h",
				},
			},

			ssl: {
				title: "Certificat SSL",
				status: {
					valid: "Valide",
					expiring: "Expire bientôt",
					expired: "Expiré",
					error: "Erreur",
					unknown: "Non configuré",
				},
				expiresAt: "Expire",
				expiresIn: "{$days} jours",
				issuer: "Émetteur",
				lastChecked: "Dernière vérification",
				notConfigured: "La surveillance SSL n'est pas activée pour ce moniteur.",
				certificate: {
					manual: "Date d'expiration saisie à la main.",
					found: "Lue dans les journaux Certificate Transparency.",
					pending: "Recherche de cet hôte dans les journaux Certificate Transparency.",
					"not-found":
						"Les journaux Certificate Transparency ne contiennent aucun certificat valide pour cet hôte. Saisissez la date d'expiration à la main s'il provient d'une AC privée.",
					unavailable:
						"Les journaux Certificate Transparency étaient injoignables lors de la dernière vérification ; le statut utilise le dernier certificat trouvé.",
				},
				configure: "Configurer la surveillance SSL",
			},
			run: {
				toast: {
					up: "{$name} est en ligne",
					down: "{$name} est hors ligne",
					degraded: "{$name} est dégradé",
					changed: "La vérification que vous venez de lancer a changé le statut de ce moniteur.",
					notQueued: {
						title: "Vérification non lancée",
						description: "Un abonnement actif est nécessaire pour lancer une vérification.",
					},
				},
			},
		},

		billing: {
			header: {
				title: "Facturation",
			},
			ownerOnly:
				"Seul le propriétaire de l'équipe peut consulter et gérer la facturation de cette équipe.",
			unavailable:
				"La facturation est temporairement indisponible. Réessayez dans quelques minutes.",
			retry: "Réessayer",

			banner: {
				region: "Facturation",
				owner:
					"Votre dernier paiement n'a pas abouti, la surveillance est donc en pause. Mettez à jour votre moyen de paiement pour reprendre les vérifications.",
				member:
					"Le dernier paiement du propriétaire de l'équipe n'a pas abouti, la surveillance est donc en pause. Demandez-lui de mettre à jour le moyen de paiement.",
				cta: "Mettre à jour le moyen de paiement",
				unsubscribed: {
					owner:
						"Vos vérifications planifiées sont en pause car vous n'avez pas d'abonnement. Abonnez-vous pour les démarrer.",
					member:
						"Les vérifications planifiées sont en pause car le propriétaire de l'équipe n'a pas d'abonnement. Demandez-lui de s'abonner.",
					cta: "S'abonner",
				},
			},
		},

		members: {
			header: {
				title: "Membres de l'équipe",

				action: {
					invite: "Inviter un membre",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			sections: {
				members: {
					title: "Membres",
					description: "Gérez les membres de votre équipe et leurs rôles.",
				},
			},

			membersTable: {
				label: "Membres actuels",
				description: "Personnes ayant accès à cette équipe.",

				columns: {
					name: "Nom",
					role: "Rôle dans l'équipe",
					actions: "Actions",
				},

				role: {
					member: "Membre",
					admin: "Administrateur",
					owner: "Propriétaire",
				},

				actions: {
					menu: "Menu d'actions",
					remove: "Retirer de l'équipe",
					transfer: "Transférer la propriété",
					changeRole: {
						member: "Convertir en administrateur",
						admin: "Convertir en membre",
						owner: "Impossible de modifier le propriétaire",
					},
				},

				confirmation: {
					removeMember: "Êtes-vous sûr de vouloir retirer {$name} de l'équipe ?",
				},
			},

			invitedMembersTable: {
				label: "Invitations en attente",
				description: "Personnes invitées qui n'ont pas encore rejoint.",

				columns: {
					email: "E-mail",
					actions: "Actions",
				},

				actions: {
					menu: "Menu d'actions",
					copy: "Copier le lien d'invitation",
					revoke: "Révoquer l'invitation",
				},

				confirmation: {
					revokeInvite: "Êtes-vous sûr de vouloir révoquer l'invitation de {$email} ?",
				},
			},

			error: {
				forbidden: {
					title: "Vous n'avez pas la permission d'accéder à cette page.",
					description:
						"Veuillez contacter l'administrateur de votre équipe pour obtenir de l'aide.",
				},

				unknown: {
					title: "Une erreur inattendue s'est produite.",
					description: "Veuillez réessayer plus tard ou contacter le support.",
				},
			},
		},

		invite: {
			header: {
				title: "Inviter un membre de l'équipe",
				description: "Envoyez une invitation pour rejoindre votre équipe.",
			},

			dialog: {
				close: "Fermer la boîte de dialogue",
			},

			form: {
				fields: {
					email: {
						label: "Adresse e-mail",
						placeholder: "jean.dupont@example.com",
						description: "L'adresse e-mail de la personne que vous souhaitez inviter dans {$team}.",
					},
				},

				cancel: "Annuler",
				cta: "Inviter un membre",
			},
		},

		acceptInvite: {
			errors: {
				pageTitle: "Invitation indisponible",
				notFound: "Cette invitation n'existe pas.",
				gone: "Cette invitation a déjà été acceptée.",
				forbidden: "Cette invitation ne vous était pas destinée.",
				badRequest: "Il semble que vous n'ayez pas d'adresse e-mail. Essayez de vous reconnecter.",
				wrongEmail:
					"Cette invitation a été envoyée à {$email}. Connectez-vous avec cette adresse e-mail pour l'accepter.",
			},
		},

		domains: {
			header: {
				title: "Domaines de l'équipe",
				action: { addDomain: "Ajouter un domaine" },
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			sections: {
				domains: {
					title: "Domaines",
					description: "Gérez les domaines vérifiés pour votre équipe.",
				},
			},

			form: {
				fields: {
					hostname: {
						label: "Domaine",
						placeholder: "example.com",
						description: "Le domaine que vous souhaitez ajouter à {$team}.",
					},
				},

				cta: "Ajouter un domaine",
			},

			table: {
				label: "Domaines vérifiés",
				description:
					"Domaines pouvant être utilisés pour l'approvisionnement automatique des membres de l'équipe.",

				columns: {
					hostname: "Nom d'hôte",
					id: "ID de vérification",
					verifiedAt: "Vérifié le",
					actions: "Actions",
				},

				verifiedAt: {
					pending: "En attente de vérification",
				},

				actions: {
					menu: "Menu d'actions",
					copy: "Copier l'ID de vérification",
					remove: "Supprimer le domaine",
					retryVerification: "Réessayer la vérification",
				},

				confirmation: {
					removeDomain: "Êtes-vous sûr de vouloir supprimer {$hostname} de l'équipe ?",
				},
			},

			instructions: {
				title: "Comment vérifier votre domaine",

				description:
					"Pour vérifier votre domaine, ajoutez l'enregistrement {#code}TXT{/code} suivant à vos paramètres DNS :",

				record: {
					name: {
						label: "Nom",
						value: "_ping-verification",
					},
					content: {
						label: "Contenu",
						value: "VERIFICATION_ID",
					},
				},

				note: "Assurez-vous de remplacer {#code}VERIFICATION_ID{/code} par l'ID de vérification réel affiché ci-dessus.",

				disclaimer:
					"Les modifications DNS peuvent prendre un certain temps à se propager, la vérification pourrait donc être retardée.",
			},

			error: {
				forbidden: {
					title: "Vous n'avez pas la permission d'accéder à cette page.",
					description:
						"Veuillez contacter l'administrateur de votre équipe pour obtenir de l'aide.",
				},

				unknown: {
					title: "Une erreur inattendue s'est produite.",
					description: "Veuillez réessayer plus tard ou contacter le support.",
				},
			},
		},

		alerts: {
			header: {
				title: "Alertes",

				action: {
					create: "Créer une alerte",
					history: "Voir l'historique",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			empty: {
				title: "Aucune alerte configurée",
				description: "Créez une alerte pour être notifié lorsque vos moniteurs tombent en panne.",
				cta: "Créer une alerte",
			},

			limitReached: "Cette équipe a atteint la limite de {$limit} alertes.",

			form: {
				fields: {
					name: {
						label: "Nom",
						placeholder: "Alerte CTO",
						description: "Un nom pour identifier l'alerte.",
					},

					/**
					 * Shared with the maintenance-window scope picker; this description covers
					 * just the alerts-specific sentence. See `components.monitorScope` for the
					 * rest of the picker's copy.
					 */
					scope: {
						description:
							"Ce que surveille cette alerte. Laissez-la sur toute l'équipe, limitez-la à un type de moniteur ou visez-en un seul.",
					},

					channel: {
						label: "Canal",
						description: "Le canal à utiliser pour l'alerte.",
						options: {
							webhook: "Webhook",
							email: "E-mail",
							slack: "Slack",
							discord: "Discord",
							pagerduty: "PagerDuty",
						},
					},

					config: {
						webhook: {
							url: {
								label: "URL",
								placeholder: "https://example.com/webhook",
								description: "L'URL vers laquelle envoyer la charge utile de l'alerte.",
							},
							secret: {
								label: "Secret de signature (optionnel)",
								placeholder: "secret-optionnel",
								description:
									"Un secret optionnel qui signe chaque requête, pour que votre endpoint puisse vérifier qu'elle provient d'Uptime.",
							},
							signature: {
								label: "Schéma de signature",
								options: {
									"standard-webhooks": "Standard Webhooks",
									legacy: "Ancien (Webhook-Signature: sha256)",
								},
							},
							signatureNote:
								"Standard Webhooks envoie {#code}webhook-id{/code}, {#code}webhook-timestamp{/code} et {#code}webhook-signature: v1,<base64>{/code}, vérifiables avec n'importe quelle bibliothèque Standard Webhooks. L'ancien schéma envoie {#code}Webhook-Signature: sha256=<hex>{/code}, un HMAC-SHA256 du corps JSON brut. Les deux utilisent le même nom d'en-tête, donc chaque requête en porte un seul.",
							standardSecret:
								"Secret Standard Webhooks pour votre récepteur : {#code}{$secret}{/code}",
						},
						email: {
							to: {
								label: "Destinataire",
								placeholder: "cto@example.com",
								description: "L'adresse e-mail à laquelle envoyer l'alerte.",
							},

							subjectPrefix: {
								label: "Préfixe du sujet (optionnel)",
								placeholder: "[Alerte Uptime]",
								description:
									"Un préfixe optionnel à ajouter au sujet de l'e-mail. Utile pour filtrer les alertes dans votre boîte de réception.",
							},
						},
						slack: {
							webhookUrl: {
								label: "URL du webhook",
								placeholder: "https://hooks.slack.com/services/...",
								description:
									"L'URL du webhook entrant Slack. Créez-en un sur api.slack.com/apps > Incoming Webhooks.",
							},
						},
						discord: {
							webhookUrl: {
								label: "URL du webhook",
								placeholder: "https://discord.com/api/webhooks/...",
								description:
									"L'URL du webhook Discord. Créez-en un dans Paramètres du serveur > Intégrations > Webhooks.",
							},
						},
						pagerduty: {
							routingKey: {
								label: "Clé d'intégration",
								placeholder: "0123456789abcdef0123456789abcdef",
								description:
									"La clé d'intégration Events API v2 d'un service PagerDuty. Vous la trouverez sous Service > Integrations > Events API V2.",
							},
						},
					},

					notifyOnRecovery: {
						label: "Notifier lors de la récupération",
						description:
							"Envoyer une alerte lorsque le moniteur se rétablit d'un état hors ligne. Inclut le temps de récupération et la durée de l'indisponibilité.",
					},

					cooldown: {
						label: "Délai de récupération des alertes",
						description:
							"Temps minimum entre les alertes du même type. Évite la fatigue des alertes lors de pannes prolongées.",
						options: {
							none: "Pas de délai",
							"5min": "5 minutes",
							"15min": "15 minutes",
							"30min": "30 minutes",
							"1hour": "1 heure",
							"2hours": "2 heures",
							custom: "Personnalisé",
						},
						custom: {
							label: "Délai personnalisé (minutes)",
							placeholder: "Entrez les minutes",
							description: "Entrez le nombre de minutes entre les alertes.",
						},
					},

					cooldownMinutes: {
						label: "Délai d'attente (minutes)",
						description:
							"Combien de temps attendre avant de répéter une alerte pendant qu'un moniteur est toujours en panne. La première alerte d'un incident part toujours immédiatement, et un rétablissement est toujours envoyé. Les répétitions ne sont jamais espacées de moins de {$floor} minutes, quelle que soit la valeur saisie ici.",
					},

					legends: {
						email: "Paramètres e-mail",
						webhook: "Paramètres du webhook",
						slack: "Paramètres Slack",
						discord: "Paramètres Discord",
						pagerduty: "Paramètres PagerDuty",
					},
				},

				/** Shown beside the field a refused save needs fixed, saying what to enter instead. */
				issues: {
					generic: "Vérifiez les champs signalés et réessayez.",
					name: "Donnez à l’alerte un nom de 255 caractères au plus.",
					scope: "Choisissez une portée dans la liste. Le moniteur indiqué n’existe plus.",
					strategy: "Choisissez un canal dans la liste.",
					cooldownMinutes: "Saisissez un nombre entier de minutes entre 0 et 1440.",
					emailTo: "Saisissez l’adresse e-mail à laquelle envoyer les alertes.",
					webhookUrl: "Saisissez l’URL complète de votre endpoint, commençant par https://.",
					slackWebhookUrl: "Saisissez une URL de webhook entrant Slack, sur hooks.slack.com.",
					discordWebhookUrl: "Saisissez une URL de webhook Discord, sur discord.com/api/webhooks.",
					pagerdutyRoutingKey: "Saisissez la clé d’intégration de votre service PagerDuty.",
				},

				cta: "Créer une alerte",
			},

			toasts: {
				created: "Alerte « {$name} » créée",
				updated: "Alerte « {$name} » enregistrée",
				deleted: "Alerte « {$name} » supprimée",
			},

			table: {
				label: "Alertes",

				columns: {
					name: "Nom",
					scope: "Portée",
					strategy: "Type",
					notifyOnRecovery: "Récupération",
					cooldown: "Délai",
					actions: "Actions",
				},

				scope: {
					unknownMonitor: "Moniteur inconnu",
					teamWide: "Toute l'équipe",
					allOfType: {
						http: "Tous les moniteurs HTTP",
						dns: "Tous les moniteurs DNS",
						tcp: "Tous les moniteurs TCP",
						cron: "Toutes les tâches planifiées",
						flow: "Tous les moniteurs de flux",
					},
				},

				cooldown: {
					none: "Au plus vite",
					minutes: "{$count} min",
					hours: "{$count} h",
				},

				actions: {
					menu: "Menu d'actions",
					edit: "Modifier l'alerte",
					remove: "Supprimer l'alerte",
				},

				types: {
					webhook: "Webhook",
					email: "E-mail",
					slack: "Slack",
					discord: "Discord",
					pagerduty: "PagerDuty",
				},

				broken: {
					label: "Cassée",
					description:
						"La destination a répondu qu'elle n'existe plus : {$reason}. Enregistrez à nouveau le canal pour effacer ce message.",
				},

				notifyOnRecovery: {
					enabled: "Oui",
					disabled: "Non",
				},

				confirmation: {
					deleteAlert: "Êtes-vous sûr de vouloir supprimer l'alerte {$name} ?",
				},
			},
		},

		statusPages: {
			header: {
				title: "Pages de statut",

				action: {
					create: "Créer une page de statut",
				},
			},

			empty: {
				title: "Pas encore de pages de statut",
				description:
					"Créez une page de statut pour partager l'état de votre système avec vos utilisateurs.",
				cta: "Créer une page de statut",
			},

			table: {
				label: "Pages de statut",

				columns: {
					name: "Nom",
					slug: "URL",
					services: "Services",
					monitors: "Moniteurs",
					visibility: "Visibilité",
					actions: "Actions",
				},

				visibility: {
					public: "Publique",
					private: "Privée",
				},

				actions: {
					menu: "Menu d'actions",
					view: "Voir la page",
					edit: "Modifier la page",
				},
			},

			form: {
				fields: {
					name: {
						label: "Nom interne",
						placeholder: "Statut de production",
						description: "Un nom pour identifier la page de statut en interne.",
					},
					slug: {
						label: "Slug de l'URL",
						placeholder: "production",
						description:
							"Le chemin de l'URL pour la page de statut publique (ex. : /status/production).",
					},
					title: {
						label: "Titre public",
						placeholder: "Statut Acme Inc.",
						description: "Le titre affiché sur la page de statut publique.",
					},
					description: {
						label: "Description",
						placeholder: "Statut actuel des services Acme Inc.",
						description: "Une description optionnelle pour la page de statut.",
					},
					logoUrl: {
						label: "URL du logo",
						placeholder: "https://example.com/logo.png",
						description: "Un logo optionnel à afficher sur la page de statut.",
					},
					isPublic: {
						label: "Publique",
						description:
							"Rendre cette page de statut accessible à toute personne disposant du lien.",
					},
					showOverallStatus: {
						label: "Afficher le statut global",
						description: "Afficher une bannière de statut global du système en haut de la page.",
					},
					monitors: {
						label: "Moniteurs à inclure",
						description: "Sélectionnez les moniteurs à afficher sur cette page de statut.",
					},
					cronJobs: {
						label: "Cron jobs à inclure",
						description: "Sélectionnez les cron jobs à afficher sur cette page de statut.",
					},
				},

				/** Shown beside the field a refused save needs fixed, saying what to enter instead. */
				issues: {
					generic: "Vérifiez les champs signalés et réessayez.",
					name: "Donnez à la page un nom interne de 255 caractères au plus.",
					slug: "Utilisez jusqu’à 63 lettres minuscules, chiffres et tirets, comme « acme-status ».",
					slugTaken: "Une autre page de statut utilise déjà ce slug. Choisissez-en un autre.",
					title: "Donnez à la page un titre public de 255 caractères au plus.",
				},

				cta: "Créer une page de statut",
				ctaUpdate: "Enregistrer les modifications",
			},

			toasts: {
				themeSaved: "Thème de « {$name} » enregistré",
				created: "Page de statut « {$name} » créée",
				updated: "Page de statut « {$name} » enregistrée",
				deleted: "Page de statut « {$name} » supprimée",
			},
		},

		createStatusPage: {
			header: {
				title: "Créer une page de statut",
			},
			form: {
				sections: {
					branding: {
						title: "Identité",
						description:
							"Comment la page se présente, en interne et auprès de ceux qui la consultent.",
					},
					visibility: {
						title: "Visibilité",
						description: "Qui peut accéder à cette page et ce qu'elle révèle en un coup d'œil.",
					},
					services: {
						title: "Services",
						description: "Choisissez les moniteurs et cron jobs dont cette page rend compte.",
						empty:
							"Vous n'avez encore aucun moniteur ni cron job. Créez-en un et vous pourrez l'ajouter à cette page plus tard.",
					},
				},
			},
		},

		themeEditor: {
			heading: "Thème",
			enabled: "Utiliser sur la page publique",
			narrow: {
				title: "Modifiez le thème sur un écran plus large",
				description:
					"L’éditeur de thème affiche votre code à côté de ses fichiers et de la référence, ce qui demande une fenêtre d’au moins 900 pixels de large.",
				back: "Retour à la page de statut",
			},
			files: {
				title: "Fichiers",
				close: "Fermer les fichiers",
				layout: "Layout",
				partials: "Partiels",
				add: "Nouveau partiel",
				newEntry: "Nouveau partiel",
				problems: "Problèmes : {$count}",
			},
			layout: {
				description:
					"Le modèle que rend la page publique ; il place les partiels avec la balise render.",
			},
			partial: {
				name: "Nom",
				placeholder: "incident-row",
				delete: "Supprimer le partiel",
			},
			problems: {
				at: "Ligne {$line}, colonne {$column} : {$message}",
			},
			view: {
				label: "Vue",
				editor: "Éditeur",
				preview: "Aperçu",
				split: "Partagée",
			},
			font: {
				label: "Taille du texte",
				hint: "Pixels, de {$min} à {$max}.",
			},
			discard: {
				open: "Abandonner",
				title: "Abandonner les modifications non enregistrées ?",
				description:
					"Toutes les modifications depuis le dernier enregistrement sont perdues, et l’éditeur rouvre le thème enregistré.",
				cancel: "Continuer l’édition",
				confirm: "Abandonner les modifications",
			},
			settings: {
				open: "Réglages",
				title: "Réglages de l’éditeur",
				done: "Terminé",
				close: "Fermer",
				code: "Code",
				checking: "Vérification et aperçu",
				indent: "Indentation",
				indentTabs: "Tabulations",
				indentOption: "{$count} espaces",
				wrap: "Renvoyer les longues lignes à la ligne",
				lineNumbers: "Afficher les numéros de ligne",
				liveCheck: "Vérifier les problèmes pendant la saisie",
				autoRefresh: "Actualiser l’aperçu pendant la saisie",
				delay: "Pause avant la vérification",
				delayHint: "Millisecondes, de {$min} à {$max}.",
				saveData:
					"L’économiseur de données est activé : les problèmes et l’aperçu ne se mettent à jour qu’à l’enregistrement ou à l’actualisation.",
			},
			preview: {
				title: "Aperçu",
				refresh: "Actualiser l’aperçu",
				frame: "Aperçu du thème non enregistré",
				failed:
					"L’aperçu ne peut pas encore rendre ce thème. Corrigez ces problèmes dans l’éditeur :",
				width: "Largeur de l’aperçu",
				fit: "Ajuster",
				scheme: "Jeu de couleurs",
				schemes: {
					system: "Système",
					light: "Clair",
					dark: "Sombre",
				},
			},
			reference: {
				title: "Référence",
				close: "Fermer la référence",
				variables: "Variables",
				elements: "Éléments",
			},
		},
		editStatusPage: {
			theme: {
				title: "Thème",
				description:
					"Écrivez le balisage de la page publique en Liquid. Il part du design intégré, vous ne changez que ce dont vous avez besoin.",
				enabled: {
					label: "Afficher la page publique avec ce thème",
					description:
						"Tant que ceci est désactivé, les visiteurs voient le design intégré et le thème reste enregistré ici.",
				},
				layout: {
					label: "Mise en page",
					description:
						"Le modèle qu'affiche la page publique. Il insère les partiels avec la balise render et les éléments de statut listés ci-dessous.",
				},
				partials: {
					title: "Partiels",
					description:
						"Des modèles que la mise en page affiche par leur nom. Videz le nom et le code d'un partiel pour le retirer ; remplissez la dernière paire pour en ajouter un.",
				},
				partial: {
					name: "Nom du partiel",
					source: "Code du partiel",
					newName: "Nom du nouveau partiel",
					newSource: "Code du nouveau partiel",
				},
				reference: {
					title: "Variables et éléments",
					variables: "Chaque modèle peut lire ces variables :",
					elements: "Ces éléments affichent les composants de statut intégrés :",
					variable: {
						page: "la page de statut elle-même",
						overall_status: "le statut global de la page : operational, degraded ou down",
						overall_status_label:
							"le statut global tel que la bannière le formule, dans la langue du visiteur",
						show_overall_status: "si les réglages de la page affichent la bannière globale",
						monitors: "chaque service de la page, avec son statut et son historique",
						cron_jobs: "chaque tâche cron de la page, avec sa planification et son dernier ping",
						incidents: "chaque service en panne ou dégradé en ce moment, et depuis quand",
						maintenance: "chaque maintenance publiée en cours ou à venir",
						calendar: "les adresses du calendrier de maintenance de la page",
						updated_at: "le moment où la page a été générée, en date ISO 8601",
						home_url: "l'adresse de la page d'accueil d'Uptime",
						labels: "les textes de la page intégrée dans la langue du visiteur",
					},
					element: {
						"uptime-bar": "la barre de 90 jours pour l'historique d'un service",
						"status-badge": "une pastille de statut ; le texte à l'intérieur remplace le libellé",
						"status-icon": "l'icône colorée d'un statut",
						"status-banner": "la bannière globale ; le texte à l'intérieur remplace le titre",
					},
					attribute: {
						history: "l'historique d'un service, tel que monitor.history le contient",
						status: "un statut, écrit tel quel ou tiré d'un service",
					},
					fields: "Champs : {$fields}",
					attributes: "Attributs : {$attributes}",
				},
				state: {
					on: "Activé",
					off: "Désactivé",
					onDescription: "Les visiteurs voient la page avec son thème.",
					offDescription: "Les visiteurs voient le design intégré.",
				},
				edit: "Modifier le thème",
				save: "Enregistrer le thème",
				issues: {
					summary:
						"Le thème n'a pas été enregistré. Corrigez ces problèmes et enregistrez-le à nouveau.",
					at: "{$template}, ligne {$line}, colonne {$column} : {$message}",
					inTemplate: "{$template} : {$message}",
				},
				problems: {
					tooManyPartials: "Un thème contient au plus {$limit} partiels.",
					partialName:
						"Nommez un partiel avec jusqu'à 40 lettres minuscules, chiffres, tirets et tirets bas, autre que « layout ».",
					tooLong: "Un modèle contient au plus {$limit} caractères.",
					unnamedPartial:
						"Un partiel a du code mais pas de nom. Donnez-lui un nom ou videz son code.",
					duplicatePartial:
						"Deux partiels s'appellent « {$name} ». Donnez à chacun son propre nom.",
					trialRender: "L'affichage des données d'exemple a échoué : {$message}",
					parse: {
						"unterminated-output": "Il manque le \\}\\} de fermeture d'une sortie.",
						"unterminated-tag": "Il manque le %\\} de fermeture d'une balise.",
						"missing-tag-name": "Une balise n'a pas de nom.",
						"unclosed-tag": "La balise {$tag} n'est jamais fermée par {$end}.",
						"unexpected-tag": "{$tag} apparaît là où il n'a pas sa place.",
						"invalid-loop": "{$tag} attend la forme : élément in collection.",
						"invalid-loop-attribute": "Écrivez deux-points après {$name}.",
						"invalid-assign": "assign attend la forme : nom = valeur.",
						"invalid-capture": "capture attend un nom.",
						"invalid-counter": "{$tag} attend un nom de variable.",
						"unquoted-partial-name":
							"Mettez le nom du partial entre guillemets dans render, comme render 'card'.",
						"unterminated-string": "Une chaîne n'est jamais fermée dans « {$markup} ».",
						"unexpected-character": "Caractère inattendu {$character} dans « {$markup} ».",
						"unexpected-token": "{$token} inattendu dans « {$markup} ».",
						"expected-value": "Il manque une valeur dans « {$markup} ».",
						"expected-name": "Il manque un nom dans « {$markup} ».",
						"expected-property": "Il manque un nom de propriété après le point dans « {$markup} ».",
						"expected-range-dots": "Une plage attend .. entre ses bornes dans « {$markup} ».",
						"unclosed-range": "Il manque la parenthèse fermante d'une plage dans « {$markup} ».",
						"unclosed-bracket": "Il manque un ] dans « {$markup} ».",
						"bare-bracket":
							"L'accès par crochets attend une variable avant lui dans « {$markup} ».",
						"expected-argument":
							"Écrivez les arguments sous la forme nom: valeur dans « {$markup} ».",
					},
					render: {
						"undefined-variable": "La variable {$name} n'existe pas.",
						"undefined-filter": "Le filtre {$name} n'existe pas.",
						"filter-failed": "Le filtre {$name} a échoué : {$reason}",
						"tag-failed": "La balise {$name} a échoué : {$reason}",
						"unknown-tag": "La balise {$name} n'existe pas.",
						"invalid-tag-markup": "La balise {$tag} ne peut pas lire « {$markup} » : {$reason}",
						incomparable: "Impossible de comparer un {$left} avec un {$right}.",
						"invalid-integer": "Un nombre était attendu.",
						"missing-partial": "Le partial {$name} n'existe pas.",
						"include-in-render":
							"include n'est pas permis dans un partial affiché par render ; utilisez render.",
						"limit-exceeded": "Le thème a dépassé sa limite {$limit}.",
						"value-in-tag":
							"Une valeur a été affichée dans une balise où seule une valeur d'attribut peut aller : « {$text} ».",
						"invalid-attributes": "Les attributs de <{$element}> ne sont pas valides.",
						"async-attribute-schema": "Les attributs de <{$element}> ne peuvent pas être vérifiés.",
					},
					check: {
						"unknown-filter": "Le filtre {$name} n'existe pas.",
						"unknown-partial":
							"Le partial {$name} n'existe pas. Ajoutez-le dans Partials ou corrigez son nom.",
						"unknown-tag": "La balise {$name} n'existe pas.",
						"invalid-attributes": "Les attributs de <{$element}> ne sont pas valides : {$issue}",
						"async-attribute-schema": "Les attributs de <{$element}> ne peuvent pas être vérifiés.",
					},
				},
			},
			header: {
				title: "Modifier la page de statut",
				named: "Modifier {$name}",
			},
			form: {
				sections: {
					branding: {
						title: "Identité",
						description: "Comment la page se présente, à vous et à vos visiteurs.",
					},
					visibility: {
						title: "Visibilité",
						description: "Qui peut accéder à cette page et ce qu'elle affiche en haut.",
					},
					services: {
						title: "Services",
						description: "Choisissez les moniteurs et cron jobs dont cette page rend compte.",
						empty: "Vous n'avez encore aucun moniteur ni cron job à ajouter.",
					},
				},
			},
			dangerZone: {
				title: "Zone de danger",
				description: "Les actions de cette section sont irréversibles.",
				warning: "Supprimer cette page de statut met définitivement son URL publique hors ligne.",
			},
		},

		monitorsImport: {
			meta: { title: "Importer des moniteurs" },
			header: { title: "Importer des moniteurs" },

			form: {
				sections: {
					urls: {
						title: "Ce qu'il faut importer",
						description: "Collez les adresses à surveiller, une par ligne.",
					},
					schedule: {
						title: "Fréquence des vérifications",
						description:
							"Appliqué à chaque moniteur créé par cet import. Vous pourrez modifier n'importe lequel ensuite.",
					},
				},

				fields: {
					urls: {
						label: "URL à surveiller",
						description:
							"Une URL par ligne, jusqu'à {$limit}. Un simple hôte comme exemple.com devient https://exemple.com. Les lignes vides et les répétitions de la même adresse sont ignorées.",
						placeholder: "exemple.com\nhttps://www.exemple.org/health\nstatus.exemple.net",
					},
					interval: {
						label: "Intervalle de vérification",
						description:
							"Appliqué à chaque moniteur de cette liste. Vous pourrez modifier n'importe lequel ensuite.",
					},
				},
				cta: "Importer les moniteurs",
			},

			/**
			 * Les lignes rejetées, affichées au-dessus du champ où on les recolle.
			 * Commencer par ce qui a été créé fait lire un import partiel comme un succès.
			 */
			report: {
				section: { title: "Dernier import" },
				title:
					".input {$count :number}\n.match $count\none {{1 moniteur a été créé. Ces lignes non :}}\n* {{{$count} moniteurs ont été créés. Ces lignes non :}}",
				overflow:
					".input {$count :number}\n.match $count\none {{1 ligne de plus a été laissée de côté : un import prend {$limit} lignes à la fois. Collez le reste pour les importer.}}\n* {{{$count} lignes de plus ont été laissées de côté : un import prend {$limit} lignes à la fois. Collez le reste pour les importer.}}",
				table: {
					label: "Lignes qui n'ont pas été importées",
					columns: { line: "Ligne", input: "Ce que vous avez collé", reason: "Pourquoi" },
				},
				reasons: {
					invalidUrl: "Pas une URL que nous pouvons vérifier.",
					duplicate: "Même adresse qu'une ligne précédente.",
					tooLong: "Trop longue pour être une URL.",
				},
			},
		},

		httpMonitorsList: {
			filters: {
				toolbar: "Filtrer les moniteurs",
				tabs: "Vues des moniteurs",
				status: "Statut",
				search: {
					label: "Rechercher des moniteurs",
					placeholder: "Rechercher par nom ou URL…",
				},
			},
			noResults: {
				title: "Aucun moniteur ne correspond",
				description:
					"Essayez une autre recherche ou effacez les filtres pour voir tous les moniteurs.",
			},
		},

		monitorDetail: {
			more: "Plus d'actions",
			statsLabel: "Statistiques du moniteur",
			history: {
				title: "90 derniers jours",
				label: "Disponibilité, 90 derniers jours",
				period: "{$percentage} % · {$successful} vérifications sur {$total}",
				noData: "Aucune vérification",
			},
			properties: {
				title: "Configuration",
				url: "URL",
				interval: "Vérifications",
				intervalValue: "Toutes les {$minutes} min",
				expectedStatus: "Statut attendu",
				region: "Région",
				noRegion: "Région par défaut",
				lastResponse: "Dernière réponse",
				lastChecked: "Dernière vérification",
			},
		},

		monitorForm: {
			errors: {
				name: "Saisissez un nom de 255 caractères maximum.",
				url: "Saisissez une URL complète, commençant par http:// ou https://.",
				expectedStatus: "Choisissez un code de statut HTTP entre 100 et 599.",
				interval: "Choisissez un intervalle entre 1 et 60 minutes.",
				region: "Choisissez une région dans la liste.",
				importUrls: "Collez au moins une URL, une par ligne, jusqu'à {$limit}.",
			},
		},

		httpMonitors: {
			header: {
				title: "Moniteurs HTTP",
				action: {
					create: "Créer un Moniteur",
					import: "Importer",
				},
			},
			empty: {
				title: "Pas encore de moniteurs HTTP",
				description: "Créez un moniteur HTTP pour commencer à suivre vos endpoints.",
				cta: "Créer un Moniteur",
			},
			table: {
				label: "Moniteurs HTTP",
				columns: {
					name: "Nom",
					url: "URL",
					status: "Statut",
					responseTime: "Temps de Réponse",
					lastChecked: "Dernière Vérification",
					actions: "Actions",
				},
				neverChecked: "Jamais",
				disabled: "Désactivé",
				actions: {
					menu: "Menu Actions",
					view: "Voir",
					edit: "Modifier",
					delete: "Supprimer",
				},
				status: {
					up: "Actif",
					down: "Hors Service",
					degraded: "Dégradé",
					unknown: "Inconnu",
				},
				confirmation: {
					deleteDescription:
						"Cela supprime également ses vérifications de contenu et son historique de résultats. Cette action est irréversible.",
				},
			},
		},

		dnsMonitors: {
			filters: {
				toolbar: "Filtrer les moniteurs DNS",
				search: "Rechercher des moniteurs DNS",
				searchPlaceholder: "Rechercher par nom ou domaine",
				status: "Statut",
			},

			noResults: {
				title: "Aucun moniteur DNS ne correspond",
				description:
					"Essayez une autre recherche, ou effacez les filtres pour voir tous les moniteurs.",
			},

			form: {
				issues: {
					summary: "Certains champs sont à corriger. Tout ce que vous avez saisi est conservé.",
					name: "Saisissez un nom de 255 caractères maximum.",
					domain: "Saisissez un nom de domaine de 255 caractères maximum, par exemple example.com.",
					interval: "Choisissez l'un des intervalles proposés.",
					registrationWarningDays: "Saisissez un nombre de jours entre 1 et 365.",
				},
			},

			header: {
				title: "Moniteurs DNS",

				action: {
					create: "Créer un moniteur DNS",
				},
			},

			empty: {
				title: "Pas encore de moniteurs DNS",
				description: "Créez un moniteur DNS pour suivre les changements d'enregistrements DNS.",
				cta: "Créer un moniteur DNS",
			},

			table: {
				label: "Moniteurs DNS",

				columns: {
					name: "Nom",
					domain: "Domaine",
					records: "Enregistrements",
					status: "Statut",
					registration: "Enregistrement du domaine",
					lastChecked: "Dernière vérification",
					actions: "Actions",
				},

				records: "{$enabled} sur {$total} surveillés",
				noRecords: "Aucun pour l'instant",
				disabled: "Désactivé",
				neverChecked: "Jamais",
				notChecked: "Non vérifié",

				actions: {
					menu: "Menu d'actions",
					check: "Vérifier maintenant",
					edit: "Modifier",
					delete: "Supprimer",
				},
			},
		},

		createDnsMonitor: {
			header: {
				title: "Créer un moniteur DNS",
			},

			form: {
				sections: {
					basics: {
						title: "Informations de base",
						description: "Ce que ce moniteur surveille.",
					},
					checks: {
						title: "Paramètres de vérification",
						description: "À quelle fréquence chaque nom suivi est résolu.",
					},
					zoneFile: {
						title: "Fichier de zone",
						description:
							"Collez votre zone pour surveiller les sous-domaines. Sans cela, nous ne voyons que l'apex de votre domaine.",
					},
				},

				fields: {
					name: {
						label: "Nom du moniteur",
						placeholder: "DNS de production",
						description: "Un nom descriptif pour ce moniteur DNS.",
					},

					domain: {
						label: "Domaine",
						placeholder: "example.com",
						description: "Le domaine pour lequel surveiller les enregistrements DNS.",
					},

					zoneFile: {
						label: "Fichier de zone",
						placeholder: "example.com.\t1\tIN\tA\t192.0.2.1",
						description:
							"Facultatif. Collez un fichier de zone BIND exporté depuis votre fournisseur DNS. Il est lu une seule fois et jamais conservé, et c'est le seul moyen pour nous de connaître les noms de votre zone.",
						limits: "Jusqu'à {$size} de texte, et {$limit} noms par moniteur.",
					},

					interval: {
						label: "Intervalle de vérification",
						description: "À quelle fréquence chaque nom suivi est résolu.",
						options: {
							"5m": "5 minutes",
							"15m": "15 minutes",
							"30m": "30 minutes",
							"1h": "1 heure",
							"6h": "6 heures",
							"12h": "12 heures",
							"24h": "24 heures",
						},
					},

					isEnabled: {
						label: "Activer la surveillance",
						description: "Commencer à surveiller ce domaine immédiatement.",
					},
				},

				/** Shown on the setup screen as well as in the docs, since it bounds what the monitor can watch. */
				apexOnlyNotice:
					"Le DNS ne permet à personne de lister les enregistrements d'une zone. Sans fichier de zone, nous ne pouvons surveiller que l'apex de votre domaine — jamais un sous-domaine.",

				cta: "Créer un moniteur DNS",
			},
		},

		editDnsMonitor: {
			header: {
				title: "Modifier le moniteur DNS",
			},

			form: {
				sections: {
					basics: {
						title: "Informations de base",
						description: "Ce que ce moniteur surveille et à quelle fréquence il vérifie.",
					},
				},

				fields: {
					registrationWarningDays: {
						label: "Avertissement d'enregistrement (jours)",
						description:
							"Combien de jours avant l'expiration de l'enregistrement les alertes commencent. Les rappels se répètent à 30, 14, 7 et 1 jours.",
						decrement: "Moins de jours",
						increment: "Plus de jours",
					},

					name: {
						label: "Nom du moniteur",
						placeholder: "DNS de production",
						description: "Un nom descriptif pour ce moniteur DNS.",
					},

					domain: {
						label: "Domaine",
						placeholder: "example.com",
						description: "Le domaine pour lequel surveiller les enregistrements DNS.",
					},

					zoneFile: {
						label: "Fichier de zone",
						placeholder: "example.com.\t1\tIN\tA\t192.0.2.1",
						description:
							"Facultatif. Collez un fichier de zone BIND exporté depuis votre fournisseur DNS. Il est lu une seule fois et jamais conservé, et c'est le seul moyen pour nous de connaître les noms de votre zone.",
					},

					interval: {
						label: "Intervalle de vérification",
						description: "À quelle fréquence chaque nom suivi est résolu.",
						options: {
							"5m": "5 minutes",
							"15m": "15 minutes",
							"30m": "30 minutes",
							"1h": "1 heure",
							"6h": "6 heures",
							"12h": "12 heures",
							"24h": "24 heures",
						},
					},

					isEnabled: {
						label: "Activer la surveillance",
						description: "Surveiller activement ce domaine ou non.",
					},
				},

				cancel: "Annuler",
				cta: "Enregistrer les modifications",
			},

			zoneFileImport: {
				title: "Fichier de zone",
				description:
					"Recollez votre zone pour récupérer les noms ajoutés depuis le dernier import. Le texte est lu une seule fois et jamais conservé, c'est pourquoi l'actualiser suppose de redemander le fichier.",
				lastImported: "Dernier import le {$date}.",
				neverImported: "Aucun fichier de zone n'a été importé. Ce moniteur ne couvre que l'apex.",
				cta: "Importer un fichier de zone",
			},

			dangerZone: {
				title: "Zone de danger",
				deleteMonitor: "Supprimer le moniteur",
				deleteDescription:
					"Cela supprime également ses enregistrements et son historique de vérifications. Cette action est irréversible.",
				description: "Les actions de cette section sont irréversibles.",
				warning:
					"Supprimer ce moniteur efface définitivement ses vérifications DNS, son historique et ses alertes.",
			},
		},

		dnsMonitorDetail: {
			overflow: {
				label: "Plus d'actions",
				review: "Examiner les enregistrements",
			},

			configuration: "Configuration",

			header: {
				title: 'Moniteur DNS "{$name}"',

				action: {
					check: "Vérifier maintenant",
					refresh: "Actualiser",
					edit: "Modifier",
				},
			},

			uptimeHistory: "Historique de disponibilité",
			notChecked: "Non vérifié",

			info: {
				domain: "Domaine",
				status: "Statut",
				recordsWatched: "Enregistrements surveillés",
				recordsWatchedValue: "{$enabled} sur {$total}",
				zoneFileImported: "Fichier de zone importé",
				zoneFileNeverImported: "Jamais — apex uniquement",
			},

			/** The domain's registration as its registry publishes it. */
			registration: {
				title: "Enregistrement du domaine",
				description:
					"Lu auprès du registre du domaine une fois par jour. Vous êtes alerté dès {$days} jours avant l'expiration de l'enregistrement.",
				status: "Enregistrement du domaine",
				expiresAt: "Expire le",
				registrar: "Bureau d'enregistrement",
				checkedAt: "Dernière consultation",
				eppStatuses: "Statuts du registre",
				never: "Jamais",
				notPublished: "Non publié",
				hiddenByRegistry: "Masqué par le registre",
				registrant: "Titulaire",

				statuses: {
					unknown: "Pas encore consulté",
					valid: "Valide",
					expiring: "Expire bientôt",
					expired: "Expiré",
					unavailable: "Indisponible",
					error: "Consultation en échec",
				},

				/** Why there is no current registration data, one sentence per fix. */
				reasons: {
					notFound:
						"Le registre n'a aucune trace de ce domaine. Vérifiez qu'il s'agit du nom enregistré et non d'un sous-domaine.",
					unsupportedTld:
						"Le registre de ce domaine ne publie pas de données d'enregistrement via RDAP, sa date d'expiration ne peut donc pas être lue.",
					failing:
						"La dernière consultation a échoué ({$code}). Elle est relancée automatiquement, et la dernière date d'expiration connue continue de déclencher des alertes en attendant.",
				},
			},

			/** Email-authentication findings for the monitored domain, one sentence per finding. */
			emailAuth: {
				title: "Authentification des e-mails",
				description:
					"Comment les destinataires distinguent les e-mails authentiques de ce domaine des contrefaçons, d'après ses enregistrements DMARC, SPF, MTA-STS et TLS-RPT.",
				empty: "Aucun problème trouvé.",

				severity: {
					critical: "Critique",
					warning: "Avertissement",
					notice: "Remarque",
				},

				findings: {
					dmarcMissing:
						"{$domain} ne publie aucune politique DMARC : les destinataires n'ont aucune consigne pour les e-mails qui échouent à l'authentification, et n'importe qui peut envoyer au nom de ce domaine.",
					dmarcMultiple:
						"{$domain} publie plusieurs enregistrements DMARC, que les destinataires ignorent tous. N'en gardez qu'un.",
					dmarcPolicyNone:
						"La politique DMARC de {$domain} est p=none, qui ne fait que surveiller. Passez à p=quarantine ou p=reject quand vos rapports montrent que les e-mails légitimes passent.",
					dmarcTesting:
						"La politique DMARC de {$domain} définit t=y : les destinataires appliquent un niveau de moins que la politique publiée. Retirez t=y une fois les tests terminés.",
					dmarcNoReports:
						"La politique DMARC de {$domain} n'a pas d'adresse rua : aucun destinataire n'envoie de rapports agrégés sur les e-mails utilisant ce domaine.",
					dmarcInvalidTags:
						"La politique DMARC de {$domain} contient des valeurs que les destinataires ignorent : {$tags}.",
					spfMissing:
						"{$domain} ne publie aucun enregistrement SPF : les destinataires ne peuvent pas vérifier quels serveurs peuvent envoyer ses e-mails.",
					spfMultiple:
						"{$domain} publie plusieurs enregistrements SPF, ce qui fait échouer chaque vérification SPF avec une erreur permanente. Fusionnez-les en un seul.",
					spfInvalid:
						"L'enregistrement SPF de {$domain} contient une erreur de syntaxe, ce qui fait échouer chaque vérification SPF avec une erreur permanente.",
					spfTooManyLookups:
						"L'enregistrement SPF de {$domain} nécessite {$count} requêtes DNS. Les destinataires s'arrêtent à 10 et font échouer la vérification : supprimez ou aplatissez des include.",
					spfBrokenInclude:
						"L'enregistrement SPF de {$domain} inclut {$target}, qui n'a pas d'enregistrement SPF utilisable : les vérifications qui l'atteignent échouent avec une erreur permanente.",
					spfPermissiveAll:
						"L'enregistrement SPF de {$domain} se termine par +all, ce qui autorise n'importe quel serveur d'internet à envoyer au nom de ce domaine.",
					spfPtr:
						"L'enregistrement SPF de {$domain} utilise le mécanisme ptr, lent et ignoré par de nombreux destinataires.",
					mtaStsMissing:
						"{$domain} ne publie aucune politique MTA-STS : les expéditeurs n'utilisent TLS que s'il est proposé et ne vérifient jamais le certificat de votre serveur de messagerie.",
					mtaStsInvalid:
						"L'enregistrement MTA-STS de {$domain} est invalide ou en double : les expéditeurs ignorent la politique.",
					mtaStsTesting:
						"La politique MTA-STS de {$domain} est en mode test : les expéditeurs signalent les échecs TLS mais livrent quand même sur une connexion non vérifiée.",
					mtaStsPolicyUnreachable:
						"Le fichier de politique MTA-STS à {$url} n'a pas pu être récupéré : les expéditeurs considèrent que le domaine n'a pas de politique.",
					mtaStsMxMismatch:
						"Le serveur de messagerie {$host} ne figure pas dans la politique MTA-STS de {$domain} : les expéditeurs qui appliquent la politique ne lui livreront pas de courrier.",
					tlsRptMissing:
						"{$domain} ne publie aucun enregistrement TLS-RPT : les expéditeurs ne vous signalent pas les échecs de livraison TLS.",
					tlsRptInvalid:
						"L'enregistrement TLS-RPT de {$domain} est invalide ou en double : les expéditeurs n'envoient aucun rapport.",
					bimiMissing:
						"{$domain} ne publie aucun enregistrement BIMI. Sa politique DMARC remplit déjà les conditions : en publier un permet aux messageries compatibles d'afficher votre logo à côté de vos e-mails.",
					bimiInvalid:
						"L'enregistrement BIMI à {$domain} est invalide ou en double : les messageries n'affichent aucun logo.",
					bimiDmarcTooWeak:
						"{$domain} publie un logo BIMI, mais les messageries ne l'afficheront pas : la politique DMARC doit être p=quarantine ou p=reject, sans t=y, sp=none ni pct inférieur à 100.",
					lookupFailed:
						"Les enregistrements {$record} n'ont pas pu être consultés. Ils seront vérifiés à nouveau lors de la prochaine exécution.",
				},
			},

			stats: {
				totalChecks: {
					label: "Total des vérifications",
					description: "Nombre de vérifications DNS effectuées",
				},

				successRate: {
					label: "Taux de réussite",
					description: "Pourcentage de vérifications réussies",
				},
			},

			results: {
				title: "Historique des vérifications",
				empty: "Aucune vérification n'a encore été effectuée.",

				table: {
					columns: {
						checkedAt: "Vérifié le",
						status: "Statut",
						findings: "Constats",
						responseTime: "Requête la plus lente",
					},
				},

				findings: "{$changed} modifiés · {$missing} manquants · {$new} nouveaux",
				noFindings: "Aucun changement",
				/** Only successfully answered queries enter the diff, so a partial sweep reads as partial. */
				queriesFailed:
					".input {$count :number}\n.match $count\none {{{$count} requête n'a pas répondu}}\n* {{{$count} requêtes n'ont pas répondu}}",
			},

			records: {
				title: "Enregistrements suivis",
				description:
					"Tous les enregistrements que nous avons déjà vus pour ce domaine. Les enregistrements non surveillés sont conservés afin de ne jamais être redécouverts comme nouveaux.",
				empty: "Aucun enregistrement n'est encore suivi.",

				table: {
					columns: {
						name: "Nom",
						type: "Type",
						value: "Valeur",
						source: "Source",
						state: "État",
						watched: "Surveillé",
					},
				},

				source: {
					resolver: "Résolu",
					zone_file: "Fichier de zone",
				},

				state: {
					ok: "OK",
					changed: "Modifié",
					missing: "Manquant",
					new: "Nouveau",
					error: "Erreur",
				},

				actions: {
					enable: "Surveiller",
					disable: "Ne plus surveiller",
				},
			},
		},

		/**
		 * The review step between creating a domain monitor and monitoring anything
		 * with it. Its own page keeps a reload landing back on this decision point.
		 */
		dnsMonitorReview: {
			header: {
				title: "Vérifier les enregistrements de « {$name} »",
				description:
					"Chaque enregistrement trouvé est surveillé par défaut. Décochez ce pour quoi vous ne voulez pas être alerté — il est conservé dans tous les cas, donc rien de ce que vous refusez ne reviendra plus tard comme nouvel enregistrement.",
			},

			/** Every line the parser could not use is still surfaced to the user. */
			unparsed: {
				title:
					".input {$count :number}\n.match $count\none {{{$count} ligne n'a pas été importée}}\n* {{{$count} lignes n'ont pas été importées}}",
				description:
					"Ces lignes ne font pas partie du sous-ensemble que nous lisons. Ce qu'elles déclarent n'est pas surveillé.",
				line: "Ligne {$line :string} : {$reason}",

				/** One sentence per parser outcome, so each names the fix it points at. */
				reasons: {
					includeDirective:
						"Désigne un fichier que nous n'avons pas et que nous n'irons pas chercher",
					generateDirective: "Se développe en de nombreux noms d'un coup",
					unsupportedDirective: "Ce n'est pas une directive que nous lisons",
					nonInternetClass: "Ce n'est pas un enregistrement de classe internet",
					unsupportedType: "Ce n'est pas l'un des dix types d'enregistrement que nous surveillons",
					outOfZone: "Appartient à un autre domaine",
					malformed: "Nous n'avons pas pu lire ceci comme un enregistrement",
				},
			},

			groups: {
				resolving: {
					title: "Résolus actuellement",
					description:
						"Trouvés en résolvant chaque type d'enregistrement pris en charge sur chaque nom connu.",
				},
				discovered: {
					title: "Nouvellement découverts",
					description:
						"Résolus actuellement, mais absents de la dernière vérification. Laissés non surveillés jusqu'à ce que vous les acceptiez, afin qu'un enregistrement apparu sans vous ne devienne jamais une attente en votre nom.",
				},
				declared: {
					title: "Déclarés mais non résolus",
					description:
						"Présents dans votre fichier de zone, mais rien ne répond pour eux aujourd'hui. Laissés non surveillés sauf indication contraire — une zone collée est un instantané, et il ne fait que vieillir.",
					proxiedNote:
						"Un enregistrement derrière un proxy n'apparaît pas dans l'export de sa propre zone et répond à la place avec l'adresse du proxy. Sur une zone proxifiée, c'est normal et attendu — ce n'est pas le signe que quelque chose est cassé.",
				},
			},

			/**
			 * A line repeating a record an earlier line already declared. Kept apart
			 * from the rejections, since nothing was lost — the record was imported
			 * from whichever line named it first.
			 */
			duplicates: {
				title:
					".input {$count :number}\n.match $count\none {{{$count} ligne déclarait un enregistrement déjà déclaré par une autre ligne}}\n* {{{$count} lignes déclaraient des enregistrements déjà déclarés par d'autres lignes}}",
				description:
					"Rien n'a été perdu. Le DNS ne répond qu'une fois pour un enregistrement répété, il a donc été importé depuis la première ligne qui le déclarait.",
				line: "Ligne {$line :string} : {$name} {$type} était déjà déclaré à la ligne {$firstLine :string}.",
			},

			/** The cap is enforced at review time, so this notice appears there too. */
			namesCap: {
				title: "Plus de noms qu'un moniteur ne peut en surveiller",
				description:
					"Ce moniteur couvre désormais {$count} noms, et une vérification peut en parcourir {$limit}. Répartissez la zone sur plusieurs moniteurs pour que chaque nom continue d'être vérifié.",
			},

			/** Column headings match the monitor's own record list, so both screens read alike. */
			table: {
				columns: {
					watched: "Surveillé",
					name: "Nom",
					type: "Type",
					value: "Valeur",
				},

				/** Each box names the record it decides, so a row makes sense read on its own. */
				watchRecord: "Surveiller {$name} {$type}",
			},

			empty: "Rien n'a été trouvé pour ce domaine.",
			cancel: "Annuler",
			cta: "Enregistrer les enregistrements",
		},

		maintenance: {
			header: {
				title: "Fenêtres de maintenance",

				action: {
					create: "Planifier une maintenance",
				},
			},

			empty: {
				title: "Pas de fenêtres de maintenance",
				description:
					"Planifiez des fenêtres de maintenance pour supprimer les alertes pendant les temps d'arrêt planifiés.",
				cta: "Planifier une maintenance",
			},

			tabs: {
				label: "Statut de maintenance",
				active: "Active",
				upcoming: "À venir",
				past: "Passée",
			},

			noActive: "Pas de fenêtres de maintenance actives",
			noUpcoming: "Pas de fenêtres de maintenance à venir",
			noPast: "Pas de fenêtres de maintenance passées",

			table: {
				columns: {
					name: "Nom",
					schedule: "Planification",
					monitor: "Moniteur",
					status: "Statut",
					actions: "Actions",
					scope: "Portée",
					starts: "Début",
					ends: "Fin",
				},

				allMonitors: "Tous les moniteurs",
				recurring: "Récurrente",
				unknownMonitor: "Moniteur inconnu",
				endedEarly: "Terminée plus tôt",
				edit: "Modifier",

				status: {
					active: "Active",
					upcoming: "Planifiée",
					past: "Terminée",
				},

				actions: {
					menu: "Menu d'actions",
					end: "Terminer maintenant",
					delete: "Supprimer",
				},

				confirmation: {
					endMaintenance: "Êtes-vous sûr de vouloir terminer la maintenance '{$name}' plus tôt ?",
					deleteMaintenance: "Êtes-vous sûr de vouloir supprimer '{$name}' ?",
				},
			},

			toasts: {
				created: "Maintenance « {$name} » planifiée",
				updated: "Maintenance « {$name} » enregistrée",
				deleted: "Maintenance « {$name} » supprimée",
				ended: "Maintenance « {$name} » terminée",
			},
		},

		createMaintenance: {
			header: {
				title: "Planifier une maintenance",
			},

			form: {
				sections: {
					coverage: {
						title: "Couverture",
						description:
							"Nommez cette fenêtre et choisissez les moniteurs auxquels elle s'applique.",
					},
					schedule: {
						title: "Planification",
						description: "Quand la fenêtre de maintenance commence et se termine.",
					},
					behavior: {
						title: "Comportement",
						description: "Ce qui se passe pendant que la fenêtre est active, et si elle se répète.",
					},
				},

				fields: {
					name: {
						label: "Nom",
						placeholder: "Mise à niveau de la base de données",
						description: "Une description du travail de maintenance.",
					},

					monitor: {
						label: "Moniteur",
						description:
							"Sélectionnez un moniteur spécifique ou laissez vide pour tous les moniteurs.",
						all: "Tous les moniteurs",
					},

					startsAt: {
						label: "Heure de début",
						description: "Quand la fenêtre de maintenance commence.",
					},

					duration: {
						label: "Durée",
						description: "Combien de temps dure la fenêtre de maintenance.",
						options: {
							"15m": "15 minutes",
							"30m": "30 minutes",
							"1h": "1 heure",
							"2h": "2 heures",
							"4h": "4 heures",
							"8h": "8 heures",
						},
					},

					suppressAlerts: {
						label: "Supprimer les alertes",
						description: "Ne pas envoyer d'alertes pendant cette fenêtre de maintenance.",
					},

					showOnStatusPage: {
						label: "Afficher sur la page de statut",
						description: "Afficher un avis de maintenance sur les pages de statut publiques.",
					},

					isRecurring: {
						label: "Récurrente",
						description: "Répéter cette fenêtre de maintenance selon un calendrier.",
					},

					recurringPattern: {
						label: "Modèle de récurrence",
						placeholder: "weekly:monday:02:00-04:00",
						description:
							"Format du modèle : 'daily:HH:MM-HH:MM', 'weekly:jourDeLaSemaine:HH:MM-HH:MM', ou 'monthly:jourDuMois:HH:MM-HH:MM'",
					},
				},

				preview: {
					label: "Fenêtre de maintenance",
				},

				cta: "Planifier la maintenance",
			},
		},

		editMaintenance: {
			header: {
				title: "Modifier {$name}",
			},

			form: {
				cta: "Enregistrer les modifications",
				cancel: "Annuler",
				sections: {
					coverage: {
						title: "Ce qu'elle couvre",
						description:
							"Nommez cette fenêtre et choisissez les moniteurs auxquels elle s'applique.",
					},
					schedule: {
						title: "Planification",
						description: "Quand la fenêtre de maintenance commence et se termine.",
					},
					behavior: {
						title: "Pendant la maintenance",
						description:
							"Le comportement des alertes et de votre page de statut pendant la fenêtre.",
					},
					recurrence: {
						title: "Récurrence",
						description:
							"Répétez cette fenêtre selon une planification au lieu de l'exécuter une seule fois.",
					},
				},
			},

			endNow: {
				cta: "Terminer la maintenance maintenant",
				title: "Terminer cette fenêtre",
				description: "Cette fenêtre est active en ce moment.",
				warning:
					"La terminer maintenant rétablit les alertes et retire l'avis de maintenance de votre page de statut. La fenêtre elle-même est conservée.",
			},

			danger: {
				title: "Zone de danger",

				description: "Actions irréversibles pour cette fenêtre de maintenance.",
				warning: "La suppression de cette fenêtre de maintenance est irréversible.",
				delete: {
					trigger: "Supprimer la fenêtre de maintenance",
				},
			},
		},

		maintenanceWindows: {
			form: {
				fields: {
					name: {
						label: "Nom",
					},

					scope: {
						description:
							"Ce que couvre cette fenêtre. Laissez-la sur toute l'équipe, limitez-la à un type de moniteur ou visez-en un seul.",
					},

					startsAt: {
						label: "Début",
					},

					endsAt: {
						label: "Fin",
					},

					suppressAlerts: {
						label: "Suspendre les alertes pendant cette fenêtre",
					},

					showOnStatusPage: {
						label: "Afficher sur la page de statut",
					},

					recurring: {
						label: "Récurrente",
					},

					recurringPattern: {
						label: "Modèle de récurrence (si récurrente)",
						placeholder: "weekly:monday:02:00-04:00",
						description:
							"daily:HH:MM-HH:MM, weekly:<jour>:HH:MM-HH:MM, ou monthly:<jour-du-mois>:HH:MM-HH:MM, en UTC.",
					},
				},

				/** Shown beside the field a refused save needs fixed, saying what to enter instead. */
				issues: {
					generic: "Vérifiez les champs signalés et réessayez.",
					name: "Donnez à la fenêtre un nom de 255 caractères au plus.",
					scope: "Choisissez une portée dans la liste. Le moniteur indiqué n’existe plus.",
					startsAt: "Saisissez la date et l’heure de début de la fenêtre, en UTC.",
					endsAt: "Saisissez la date et l’heure de fin de la fenêtre, en UTC.",
					endsBeforeStart: "Faites finir la fenêtre après son début.",
				},
			},
		},

		reports: {
			header: {
				title: "Rapports",
				description:
					"Téléchargez des rapports de disponibilité au format CSV pour un mois, un trimestre ou n'importe quelle période, à conserver ou à envoyer à un client.",
			},
			form: {
				range: {
					legend: "Période (jours UTC)",
					from: "Du",
					to: "Au",
					presets: "Périodes rapides",
				},
				presets: {
					lastMonth: "Mois dernier",
					last30Days: "30 derniers jours",
					lastQuarter: "Trimestre dernier",
					yearToDate: "Depuis le début de l'année",
				},
				monitors: {
					label: "Moniteurs",
					all: "Tous les moniteurs",
					statusPages: "Moniteurs d'une page de statut",
					types: "Moniteurs d'un type",
				},
				dialect: {
					legend: "Format",
					spreadsheet: {
						label: "Tableur",
						description:
							"S'ouvre dans Excel, Numbers ou Google Sheets avec les noms de colonnes et le format des nombres de votre langue.",
					},
					standard: {
						label: "CSV standard",
						description:
							"Séparé par des virgules, avec des noms de colonnes fixes et un point décimal, pour les scripts et les imports.",
					},
				},
				submit: {
					summary: "Télécharger le résumé de disponibilité",
					summaryDescription: "Une ligne par moniteur pour toute la période.",
					daily: "Télécharger la disponibilité quotidienne",
					dailyDescription: "Une ligne par moniteur et par jour.",
					archive: "Télécharger les deux en ZIP",
					archiveDescription: "Le résumé et le rapport quotidien en deux fichiers CSV dans un ZIP.",
				},
			},
			errors: {
				invalid: "Saisissez deux dates qui existent dans le calendrier.",
				reversed: "La date de début doit précéder la date de fin ou lui être égale.",
				future:
					"Les rapports s'arrêtent au plus tard hier, car les vérifications d'aujourd'hui arrivent encore.",
				tooLong: "Un rapport couvre au maximum 366 jours.",
				scope: "Choisissez une page de statut de cette équipe ou un type de moniteur.",
			},
			about: {
				title: "Comment les chiffres sont calculés",
				uptime:
					"La disponibilité correspond aux vérifications réussies divisées par toutes les vérifications de la période, le même chiffre que celui du tableau de bord et des récapitulatifs. Pour les moniteurs HTTP, une vérification dégradée compte comme un échec.",
				days: "Les jours sont en UTC. Un jour sans vérification enregistrée est omis au lieu d'être compté comme disponible.",
				maintenance:
					"Les minutes de maintenance sont indiquées pour chaque moniteur. Les vérifications pendant une maintenance comptent toujours dans la disponibilité.",
			},
			columns: {
				monitor: "Moniteur",
				type: "Type",
				target: "Cible",
				days_with_data: "Jours avec données",
				total_checks: "Vérifications totales",
				successful_checks: "Vérifications réussies",
				failed_checks: "Vérifications échouées",
				uptime_percent: "Disponibilité %",
				avg_response_time_ms: "Temps de réponse moyen (ms)",
				max_response_time_ms: "Temps de réponse max (ms)",
				days_down: "Jours en panne",
				days_degraded: "Jours dégradés",
				maintenance_minutes: "Maintenance (minutes)",
				date: "Date (UTC)",
				status: "Statut",
			},
			types: {
				http: "HTTP",
				dns: "DNS",
				tcp: "TCP",
				cron: "Tâche cron",
				flow: "Flux",
			},
			statuses: {
				up: "Disponible",
				degraded: "Dégradé",
				down: "En panne",
			},
		},
		alertHistory: {
			header: {
				title: "Historique des alertes",
				description: "Les {$limit} derniers envois, du plus récent au plus ancien.",
			},

			filters: {
				toolbar: "Filtrer l’historique des alertes",
				event: "Événement",
				status: "Envoi",
			},

			noResults: {
				title: "Aucun envoi ne correspond à ces filtres",
				description: "Retirez un filtre pour voir davantage de l’historique.",
			},

			breadcrumbs: {
				alerts: "Alertes",
			},

			empty: {
				title: "Pas encore d'événements d'alerte",
				description:
					"Les événements d'alerte apparaîtront ici lorsque les moniteurs déclencheront des alertes. Configurez des alertes pour commencer.",
				cta: "Voir les alertes",
			},

			table: {
				label: "Événements d'alerte",

				columns: {
					alert: "Alerte",
					monitor: "Moniteur",
					eventType: "Événement",
					status: "Statut",
					sentAt: "Heure",
				},

				unknownAlert: "Alerte inconnue",
				unknownMonitor: "Moniteur inconnu",

				eventType: {
					down: "Hors ligne",
					up: "Rétabli",
					degraded: "Dégradé",
				},

				status: {
					pending: "En attente",
					sent: "Envoyé",
					skipped_cooldown: "Ignoré (Délai)",
					skipped_cap: "Ignoré (Limite de répétitions)",
					skipped: "Ignoré",
					failed: "Échoué",
				},
			},
		},

		createAlert: {
			header: {
				title: "Créer une alerte",
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			form: {
				sections: {
					basics: {
						title: "Informations de base",
						description: "Le nom de cette alerte et les moniteurs qu'elle surveille.",
					},
					channel: {
						title: "Canal de notification",
						description:
							"Où la notification est envoyée. Seuls les champs du canal choisi sont obligatoires.",
					},
					delivery: {
						title: "Règles d'envoi",
						description:
							"Si les rétablissements sont annoncés, et à quelle fréquence un rappel est envoyé tant qu'un moniteur reste hors ligne.",
					},
				},

				fields: {
					name: {
						label: "Nom",
						placeholder: "Alerte CTO",
						description: "Un nom pour identifier l'alerte.",
					},

					strategy: {
						label: "Stratégie",
						description: "La stratégie à utiliser pour l'alerte.",
						options: {
							webhook: "Webhook",
							email: "E-mail",
							slack: "Slack",
							discord: "Discord",
							pagerduty: "PagerDuty",
						},
					},

					config: {
						webhook: {
							url: {
								label: "URL du webhook",
								placeholder: "https://example.com/webhook",
								description: "L'URL vers laquelle envoyer la charge utile de l'alerte.",
							},
							secret: {
								label: "Secret",
								placeholder: "secret-optionnel",
								description:
									"Un secret optionnel à inclure dans les en-têtes de la requête. Un en-tête `Webhook-Signature` sera ajouté avec une signature HMAC SHA256 de la charge utile utilisant ce secret.",
							},
						},
						email: {
							to: {
								label: "Adresse e-mail",
								placeholder: "cto@example.com",
								description: "L'adresse e-mail à laquelle envoyer l'alerte.",
							},

							subjectPrefix: {
								label: "Préfixe du sujet",
								placeholder: "[Alerte Uptime]",
								description:
									"Un préfixe optionnel à ajouter au sujet de l'e-mail. Utile pour filtrer les alertes dans votre boîte de réception.",
							},
						},
						slack: {
							webhookUrl: {
								label: "URL du webhook Slack",
								placeholder: "https://hooks.slack.com/services/...",
								description:
									"L'URL du webhook entrant Slack. Créez-en un sur api.slack.com/apps > Incoming Webhooks.",
							},
						},
						discord: {
							webhookUrl: {
								label: "URL du webhook Discord",
								placeholder: "https://discord.com/api/webhooks/...",
								description:
									"L'URL du webhook Discord. Créez-en un dans Paramètres du serveur > Intégrations > Webhooks.",
							},
						},
					},

					notifyOnRecovery: {
						label: "Notifier lors de la récupération",
						description:
							"Envoyer une alerte lorsque le moniteur se rétablit d'un état hors ligne. Inclut le temps de récupération et la durée de l'indisponibilité.",
					},

					cooldown: {
						label: "Délai de récupération des alertes",
						description:
							"Temps minimum entre les alertes du même type. Évite la fatigue des alertes lors de pannes prolongées.",
						options: {
							none: "Pas de délai",
							"5min": "5 minutes",
							"15min": "15 minutes",
							"30min": "30 minutes",
							"1hour": "1 heure",
							"2hours": "2 heures",
							custom: "Personnalisé",
						},
						custom: {
							label: "Délai personnalisé (minutes)",
							placeholder: "Entrez les minutes",
							description: "Entrez le nombre de minutes entre les alertes.",
						},
					},
				},

				cta: "Créer une alerte",
			},
		},

		editAlert: {
			header: {
				title: "Modifier l'alerte",
				named: "Modifier {$name}",
			},

			form: {
				cta: "Enregistrer les modifications",
				cancel: "Annuler",
				sections: {
					basics: {
						title: "Ce qu'elle surveille",
						description:
							"Nommez cette alerte et choisissez si elle couvre tous les moniteurs ou un seul.",
					},
					channel: {
						title: "Comment elle notifie",
						description: "Choisissez un canal et renseignez la destination vers laquelle envoyer.",
					},
					delivery: {
						title: "Règles d'envoi",
						description:
							"Contrôlez les avis de rétablissement et la fréquence à laquelle une alerte peut se répéter pendant une panne.",
					},
				},
			},

			danger: {
				title: "Zone de danger",

				description: "Actions irréversibles pour cette alerte.",
				warning:
					"Supprimer cette alerte arrête toutes les notifications qu'elle envoie. Cette action est irréversible.",
				delete: {
					trigger: "Supprimer l'alerte",
				},
			},
		},

		logout: {
			title: "Êtes-vous sûr de vouloir vous déconnecter ?",
			cta: "Déconnexion",
		},
		devLogin: {
			title: "Connexion de développement",
			description:
				"Vous connecte en tant qu’utilisateur de test {$email} sans le fournisseur d’identité. Elle ne répond qu’en exécution locale.",
			cta: "Se connecter en tant que {$name}",
			link: "Connexion dev",
		},

		trial: {
			/**
			 * Le rapport comme page à part entière, accessible par le jeton de la
			 * surveillance. Chaque chiffre vient des vérifications enregistrées, donc une
			 * surveillance sans vérification affiche un tiret et une explication, faute de données.
			 */
			report: {
				meta: {
					title: "Votre rapport de santé sur {$days} jours — Uptime",
					description:
						"La disponibilité, les vérifications et les incidents que nous avons enregistrés pour votre site pendant sa semaine de surveillance gratuite.",
				},
				eyebrow: "Rapport de santé sur {$days} jours",
				period: "Surveillé du {$start} au {$end} ({$zone})",
				bar: {
					caption: "Un bloc par jour sur {$days} jours, du plus ancien au plus récent.",
					status: {
						up: "En ligne toute la journée",
						degraded: "Lent au moins une fois",
						down: "Hors ligne au moins une fois",
						noData: "Aucune vérification ce jour-là",
					},
				},
				summary: {
					title: "Ce que nous avons enregistré",
					uptime: "Disponibilité",
					checks: "Vérifications effectuées",
					healthy: "Vérifications entièrement saines",
					noChecks:
						"Aucune vérification n'est encore terminée, il n'y a donc rien à signaler sur cette URL. La première vérification horaire s'exécute une heure après le début de la surveillance.",
				},
				incidents: {
					title: "Incidents",
					unknown:
						"Aucune vérification n'est encore terminée, nous ne pouvons donc pas dire si cette URL a connu un incident.",
					none: ".input {$count :number}\n.match $count\none {{Aucun incident : la seule vérification terminée a répondu comme prévu.}}\n* {{Aucun incident : les {$count} vérifications terminées ont toutes répondu comme prévu.}}",
					summary:
						".input {$count :number}\n.match $count\none {{Un incident.}}\n* {{{$count} incidents.}}",
					entry:
						".input {$count :number}\n.match $count\none {{Première panne vue le {$started} — une vérification a échoué.}}\n* {{Première panne vue le {$started} — {$count} vérifications d'affilée ont échoué.}}",
				},
				timing: {
					title: "Temps de réponse",
					fastest: "Le plus rapide",
					average: "Moyenne",
					slowest: "Le plus lent",
					basis:
						".input {$count :number}\n.match $count\none {{Mesuré sur la seule vérification qui a répondu.}}\n* {{Mesuré sur les {$count} vérifications qui ont répondu.}}",
				},
				cta: {
					title: "Continuez à surveiller ce site pour {$price}/mois",
					action: "Lancer la surveillance",
					convertible: {
						body: "Connectez-vous et nous transformerons cette URL en véritable moniteur, en reprenant l'historique ci-dessus.",
					},
					expired: {
						body: "Cette semaine gratuite a dépassé son délai de récupération : l'historique ci-dessus reste ici — mais vous pouvez surveiller cette URL pour de bon quand vous voulez.",
					},
					converted: {
						title: "Cette URL est déjà surveillée",
						body: "Vous avez transformé cette cible en moniteur : elle est maintenant vérifiée à la fréquence que vous avez choisie.",
						action: "Ouvrir votre tableau de bord",
					},
				},
			},

			meta: {
				title: "Rapport de santé gratuit sur {$days} jours pour votre site — Uptime",
				description:
					"Nous vérifions votre site tout de suite, puis chaque heure pendant {$days} jours, et nous vous envoyons par email ce que nous avons trouvé. Sans compte, sans carte.",
			},

			heading: "Un rapport de santé gratuit sur {$days} jours pour votre site",
			intro:
				"Donnez-nous une URL et nous la vérifions tout de suite depuis notre réseau — le même test qu'un moniteur payant. Laissez ensuite un email et nous continuons à la vérifier chaque heure pendant {$days} jours, puis nous vous envoyons le rapport.",

			form: {
				url: {
					label: "URL à vérifier",
					description: "Une adresse http:// ou https:// sur l'internet public.",
					placeholder: "https://exemple.com",
				},
				submit: "Lancer le premier test",
			},

			expired: {
				title: "Ce formulaire a expiré avant d'être envoyé",
				description:
					"Il a été ouvert avant notre dernière mise à jour, nous n'avons donc pas pu l'accepter. Ce que vous avez saisi est toujours là : envoyez-le à nouveau.",
			},

			refusal: {
				title: "Le test n'a pas été lancé",
				blockedTarget:
					"Ce n'est pas une adresse que nous testerons pour vous. Il faut une URL http:// ou https:// publique, sur le port 80 ou 443, sans identifiant ni mot de passe, et qui résout vers l'internet ouvert.",
				challengeIncomplete: "Complétez la vérification et nous pourrons lancer le test.",
				failedChallenge:
					"Nous n'avons pas pu confirmer que la requête venait d'un navigateur. Rechargez la page et réessayez.",
				rateLimited: "Vous pouvez lancer une autre vérification dans une minute.",
				rateLimitedFor: "Vous pouvez lancer une autre vérification dans {$seconds} secondes.",
				budgetExhausted:
					"Nous avons déjà effectué tous les tests gratuits que nous faisons en une journée. Cela vient de nous, pas de votre URL — revenez demain, ou lancez la surveillance et nous la testerons chaque minute.",
				unavailable:
					"Quelque chose de notre côté a empêché le test de se lancer, nous n'avons donc rien appris sur votre URL. Cela vient de chez nous, pas de chez vous. Réessayez dans un instant.",
			},

			result: {
				checkAnother: "Vérifier une autre URL",
				noResponse: "Aucune réponse",
				httpStatus: "HTTP {$status}",
				milliseconds: "{$value} ms",
				checkedAt: "Testé le {$time}",

				redirect: {
					badge: "Redirige",
					title: "Cette URL redirige ailleurs",
					description:
						"Elle a répondu, et sa réponse nous renvoyait vers une autre adresse. Nous n'y sommes pas allés : nous ne testons que l'URL que vous nous avez donnée, et c'est ce qui empêche ce champ de servir à atteindre des endroits qu'il ne devrait pas. Testez plutôt la destination et vous en aurez un vrai résultat.",
					destination: "Elle pointe vers {$url}",
					action: "Tester celle-là",
					unknownDestination:
						"Nous n'avons pas lu où elle pointe. Ouvrez l'URL dans un navigateur, regardez où vous arrivez, et testez cette adresse ici.",
				},

				status: {
					up: "En ligne",
					degraded: "Lent",
					down: "Hors ligne",
				},
			},

			lead: {
				title: "Recevez le rapport gratuit sur {$days} jours",
				description:
					"Le test que vous venez de voir était le premier. Laissez un email et nous continuons, puis nous vous dirons ce que {$days} jours de vérifications ont trouvé.",
				consent: "Écrivez-moi aussi de temps en temps à propos d'Uptime.",
				consentNote: "Dans tous les cas vous recevez les tests.",
				promise:
					"Chaque email contient un lien qui les arrête en un clic et supprime votre adresse.",
				submit: "Lancer le rapport gratuit sur {$days} jours",

				/**
				 * Ce à quoi un visiteur consent, indiqué à côté du champ. Chaque ligne nomme
				 * une garantie déjà tenue par le système : l'adresse sondée, la fréquence et
				 * la durée propres à la surveillance, et les trois emails qui existent.
				 */
				expectations: {
					target:
						"Nous continuons à vérifier {$url} — l'adresse exacte que nous venons de tester, et rien d'autre.",
					cadence: "Une fois par heure, chaque heure, pendant {$days} jours.",
					emails:
						"Un récapitulatif par jour, un message quand le statut change, et le rapport complet à la fin.",
					noAccount: "Ni carte, ni mot de passe, ni compte à créer.",
				},

				email: {
					label: "Email",
					placeholder: "vous@exemple.com",
					error: "Cela ne ressemble pas à une adresse email.",
					disposable:
						"Utilisez une adresse que vous conservez : celle-ci provient d'un service d'e-mail jetable.",
					noMailServer: "{$domain} ne reçoit pas d'e-mails. Vérifiez l'adresse.",
					typo: "Vouliez-vous dire {$suggestion} ? Renvoyez {$email} pour la conserver.",
				},
			},

			monitor: {
				title: "Continuer à surveiller cette URL",
				description:
					"Transformez ce test unique en moniteur : le même test à la fréquence de votre choix, avec une alerte dès que quelque chose change.",
				subscribeDescription:
					"Transformez ce test unique en moniteur : le même test à la fréquence de votre choix, avec une alerte dès que quelque chose change. Il démarrera dès que votre abonnement sera actif.",
				create: "Créer un moniteur pour cette URL",
				subscribe: "Démarrer votre abonnement",
			},

			watching: {
				title: "C'est parti",
				description:
					"Le premier test horaire de {$url} sera lancé dans une heure, et nous continuons à vérifier pendant {$days} jours. Une copie du test que vous venez de faire est déjà dans votre boîte.",
			},

			repeated: {
				title: "Nous avons déjà vérifié celle-ci",
				description:
					"{$url} a déjà eu sa semaine gratuite lors d'une demande précédente : chaque URL en a une tous les 30 jours. Nous vous avons envoyé par e-mail tout ce que ces vérifications ont trouvé, donc rien de nouveau n'a été lancé.",
			},

			benefits: {
				title: "Ce que couvre le rapport",
				description:
					"Tout ce qu'un moniteur payant vous dirait de cette URL, gratuitement, pendant {$days} jours.",

				list: {
					hourly: {
						title: "Un test toutes les heures",
						description:
							"Pendant {$days} jours, depuis le réseau qui fait tourner les moniteurs payants.",
					},
					changes: {
						title: "Un email quand ça change",
						description:
							"En ligne ou hors ligne, vous êtes prévenu. Un par jour au maximum, pour qu'un site instable ne vous submerge pas.",
					},
					digest: {
						title: "Un récapitulatif par jour",
						description:
							"Comment votre URL a tenu, en un coup d'œil — et les {$days} jours entiers dans un seul rapport à la fin.",
					},
					noAccount: {
						title: "Ni compte ni carte",
						description: "Rien à créer, et un clic arrête tout définitivement.",
					},
				},
			},

			more: {
				title: "Pas seulement des sites web",
				description:
					"Le rapport gratuit couvre le HTTP. Un compte payant garde un œil sur trois choses de plus.",

				list: {
					tcp: {
						title: "TCP",
						description:
							"Savoir qu'un port répond toujours, pour tout ce qui n'est pas un site : bases de données, serveurs mail, serveurs de jeu.",
					},
					dns: {
						title: "DNS",
						description:
							"Savoir qu'un enregistrement pointe toujours au bon endroit, pour qu'un détournement ou une modification ratée ne passe pas inaperçu.",
					},
					cron: {
						title: "Tâches planifiées",
						description:
							"Savoir que votre sauvegarde de nuit s'est terminée, et l'apprendre la nuit où ce n'est pas le cas.",
					},
				},
			},

			cta: {
				badge: "Quand le rapport se termine",
				title: "Continuez à surveiller ce site pour {$price} par mois",
				description:
					"Vous inscrire transforme cette URL en véritable moniteur et reprend son historique de vérifications, donc rien ne repart de zéro. Un test chaque minute au lieu de chaque heure, autant d'URL que vous voulez, des alertes là où vous travaillez déjà, des pages de statut et un an d'historique.",
				action: "Continuer à surveiller ce site",
				pricing: "Voir les tarifs",
			},
		},

		unsubscribe: {
			confirm: {
				title: "Arrêter ces emails ?",
				body: "Cela met fin à tous les tests demandés par cette adresse et supprime l'adresse ainsi que tout ce qui y est rattaché. Rien n'est conservé, il n'y a donc rien à annuler — mais vous pouvez recommencer depuis notre site quand vous voulez.",
				cta: "Oui, arrêter et supprimer",
			},

			done: {
				title: "Vous êtes désabonné",
				body: "Cette adresse ne figure plus sur notre liste et les tests qu'elle avait demandés sont arrêtés. Plus rien ne lui sera envoyé. Vous pouvez recommencer depuis notre site quand vous voulez.",
				cta: "Retour au site",
			},
		},
		digestUnsubscribe: {
			confirm: {
				title: "Arrêter ce rapport ?",
				body: "Vous ne recevrez plus ce rapport pour aucune de vos équipes. Les alertes et les invitations continuent d'arriver, et vous pouvez le réactiver depuis les paramètres de votre compte.",
				cta: "Oui, arrêter ce rapport",
			},

			done: {
				title: "Rapport désactivé",
				body: "Vous ne recevrez plus ce rapport. Les alertes et les invitations continuent d'arriver, et vous pouvez le réactiver depuis les paramètres de votre compte.",
				cta: "Retour au site",
			},

			invalid: {
				title: "Ce lien n'est pas valide",
				body: "Ce lien de désabonnement est incomplet ou a été modifié. Utilisez le lien du dernier rapport, ou connectez-vous et choisissez les rapports que vous recevez dans les paramètres de votre compte.",
				cta: "Retour au site",
			},
		},
		splat: {
			notFound: {
				title: "Non trouvé",
				description: "La page que vous recherchez n'existe pas.",
			},
		},

		account: {
			meta: {
				title: "Compte - Uptime",
				description: "Gérez les paramètres de votre compte et vos équipes.",
			},

			header: {
				title: "Compte",
			},

			nav: "Sections du compte",

			deleteConfirm: {
				title: "Supprimer votre compte ?",
			},

			form: {
				actions: {
					cancel: "Annuler",
				},
			},

			profile: {
				title: "Profil",
				description: "Vos informations personnelles.",

				card: {
					title: "Détails du profil",
					description: "Votre nom, votre adresse e-mail et votre avatar.",
				},

				manage: {
					title: "Modifier vos informations",
					description:
						"Votre nom, votre photo, votre adresse e-mail et votre mot de passe appartiennent au compte avec lequel vous vous connectez. Modifiez-les là-bas.",
					cta: "Gérer le compte",
				},
			},

			language: {
				title: "Préférence de langue",
				description: "Choisissez votre langue préférée pour l'interface.",

				card: {
					title: "Langue",
					description: "S'applique au tableau de bord et aux notifications par e-mail.",
				},

				form: {
					fields: {
						language: {
							label: "Langue préférée",
							description:
								"Sélectionnez votre langue préférée. La détection automatique utilise les paramètres de votre navigateur.",
							options: {
								auto: "Détection automatique",
								en: "English",
								es: "Español",
								de: "Deutsch",
								ja: "日本語",
								fr: "Français",
								it: "Italiano",
							},
						},
					},

					cta: "Enregistrer la langue",
				},
			},

			emails: {
				title: "E-mails",
				description: "Choisissez les e-mails que nous vous envoyons.",

				card: {
					title: "Notifications par e-mail",
					description:
						"S'appliquent à toutes les équipes dont vous êtes membre. Les alertes et les invitations ne sont pas concernées.",
				},

				list: {
					teamDailyDigest: {
						name: "Rapport quotidien des moniteurs",
						description:
							"Chaque matin, un e-mail par équipe avec l'état de chacun de ses moniteurs sur la journée précédente.",
					},
					teamWeeklyDigest: {
						name: "Rapport hebdomadaire des moniteurs",
						description:
							"Le lundi, le même rapport sur les sept derniers jours, avec la disponibilité de la semaine jour par jour.",
					},
				},

				form: {
					cta: "Enregistrer les e-mails",
				},
			},

			teams: {
				title: "Vos équipes",
				description: "Les équipes dont vous êtes membre.",

				actions: {
					createTeam: "Créer une équipe",
				},

				empty: {
					title: "Aucune équipe pour l'instant",
					description: "Créez une équipe pour commencer à surveiller vos services.",
					cta: "Créer une équipe",
				},

				table: {
					label: "Équipes",
					description: "Toutes les équipes auxquelles vous appartenez.",

					columns: {
						team: "Équipe",
						role: "Rôle",
						actions: "Actions",
					},

					role: {
						member: "Membre",
						admin: "Administrateur",
						owner: "Propriétaire",
					},

					actions: {
						menu: "Menu d'actions",
						leave: "Quitter l'équipe",
					},

					confirmation: {
						leaveTeam: "Voulez-vous vraiment quitter {$name} ?",
					},
				},
			},

			dataExport: {
				title: "Vos données",
				description: "Téléchargez tout ce que cette application détient à votre sujet.",

				card: {
					title: "Exporter vos données",
					description:
						"Un seul fichier JSON, généré au moment où vous le demandez. Rien n'est stocké.",
					includes:
						"Comprend votre profil et vos préférences, chaque équipe dont vous êtes membre et le rôle que vous y avez, et — pour les équipes dont vous êtes propriétaire — leurs moniteurs, alertes, fenêtres de maintenance, pages de statut et domaines vérifiés.",
					excludes:
						"Exclut tout ce qui ne vous appartient pas : les informations des autres membres, les adresses des personnes invitées, les empreintes des clés d'API, les secrets de webhook et les URL de webhook Slack ou Discord. L'historique des vérifications est également laissé de côté — il est produit par la configuration ci-dessus, et le fichier le précise.",
				},

				form: {
					cta: "Télécharger le JSON",
				},
			},

			deleteAccount: {
				title: "Supprimer le compte",
				description: "Fermez votre compte et supprimez les données qui s'y rattachent.",

				queued: {
					title: "Suppression demandée",
					description:
						"Votre compte est en file d'attente pour suppression et rien n'a encore été supprimé. L'opération s'exécute dans la journée, et nous vous enverrons un e-mail dès que ce sera fait. Vous pouvez encore l'arrêter : annulez ci-dessous à tout moment avant son exécution.",
					requestedAt: "Demandé le {$date}.",
					cta: "Annuler la suppression",
				},

				card: {
					title: "Supprimer votre compte",
					description:
						"Met votre compte en file d'attente pour suppression. Rien n'est supprimé lorsque vous envoyez ce formulaire.",

					whatHappens:
						"Votre demande est mise en file d'attente et vous êtes déconnecté. Dans la journée, nous annulons votre abonnement, supprimons vos données et vous envoyons un e-mail pour confirmer que c'est fait. Jusque-là, rien n'a disparu, et il vous suffit de vous reconnecter pour annuler.",

					noOwnedTeams:
						"Vous n'êtes propriétaire d'aucune équipe : seules vos propres adhésions et préférences seront supprimées. Les équipes dont vous êtes membre continuent sans vous.",

					ownedTeamsIntro:
						"Une équipe que vous partagez revient à son administrateur le plus ancien, ou à son membre le plus ancien si elle n'a pas d'autre administrateur. Nous l'en informons par e-mail. Une équipe où vous êtes seul est supprimée avec votre compte, ainsi que ses moniteurs, alertes, pages de statut et clés d'API :",
					ownedTeam:
						".input {$count :number}\n.match $count\none {{{$name} — revient à l'autre membre.}}\n* {{{$name} — revient à l'un de ses {$count} autres membres.}}",
					ownedTeamAlone: "{$name} — supprimée, personne d'autre n'en fait partie.",

					checksStop:
						"Votre abonnement paie les vérifications des équipes dont vous êtes propriétaire. Dans une équipe que vous partagez, les vérifications planifiées s'arrêtent jusqu'à ce que son nouveau propriétaire s'abonne.",

					retained: {
						intro: "Certains éléments ne peuvent pas être supprimés, et nous préférons le dire :",
						billing:
							"Les factures et les registres de paiement détenus par notre prestataire de facturation — la loi fiscale nous oblige à les conserver.",
						analytics:
							"Les résultats des vérifications de surveillance dans notre entrepôt analytique, qui fonctionne en ajout seul : les enregistrements expirent selon un calendrier de rétention et ne peuvent pas être supprimés plus tôt.",
						logs: "Les journaux de requêtes du serveur, qui expirent selon le même type de calendrier.",
						identity:
							"Votre identité de connexion, qui appartient au fournisseur d'identité avec lequel vous vous connectez, et non à nous.",
					},

					confirmation: {
						label: 'Tapez "DELETE" pour confirmer',
						placeholder: "DELETE",
					},

					cta: "Demander la suppression du compte",
				},
			},
		},

		createTeam: {
			header: {
				title: "Créer une équipe",
				description: "Créez une nouvelle équipe pour surveiller vos services.",
			},

			dialog: {
				close: "Fermer la boîte de dialogue",
			},

			form: {
				fields: {
					name: {
						label: "Nom de l'équipe",
						placeholder: "Mon équipe géniale",
						description: "Choisissez un nom pour votre nouvelle équipe.",
					},
				},

				cancel: "Annuler",
				cta: "Créer une équipe",
			},
		},

		settings: {
			header: {
				title: "Paramètres de l'équipe",
			},

			nav: "Paramètres de l'équipe",

			fieldErrors: {
				name: "Saisissez un nom d'équipe.",
			},

			deleteConfirm: {
				title: "Supprimer {$name} ?",
				label: "Saisissez « {$name} » pour confirmer",
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			sections: {
				general: {
					title: "Général",
					description: "Gérez les informations de base de votre équipe.",
				},
			},

			form: {
				card: {
					title: "Profil de l'équipe",
					description: "Mettez à jour le nom et le logo de votre équipe.",
				},

				fields: {
					logo: {
						label: "URL du logo",
						placeholder: "https://example.com/logo.png",
						description: "Une URL vers l'image du logo de votre équipe.",
						error:
							"Saisissez une URL complète en https://, ou laissez le champ vide pour retirer le logo.",
					},
					name: {
						label: "Nom de l'équipe",
						placeholder: "Mon équipe",
						description: "Le nom de votre équipe.",
					},
				},

				actions: {
					cancel: "Annuler",
					save: "Enregistrer les modifications",
				},
			},

			members: {
				title: "Membres",
				description: "Gérez les membres de votre équipe et leurs rôles.",

				actions: {
					invite: "Inviter un membre",
				},

				table: {
					label: "Membres actuels",
					description: "Personnes ayant accès à cette équipe.",

					columns: {
						name: "Nom",
						role: "Rôle",
						actions: "Actions",
					},

					role: {
						member: "Membre",
						admin: "Administrateur",
						owner: "Propriétaire",
					},

					actions: {
						menu: "Menu d'actions",
						remove: "Retirer de l'équipe",
						transfer: "Transférer la propriété",
						changeRole: {
							member: "Convertir en administrateur",
							admin: "Convertir en membre",
							owner: "Impossible de modifier le propriétaire",
						},
					},

					confirmation: {
						removeMember: "Êtes-vous sûr de vouloir retirer {$name} de l'équipe ?",
					},
				},

				invitedTable: {
					label: "Invitations en attente",
					description: "Personnes invitées qui n'ont pas encore rejoint.",

					columns: {
						email: "E-mail",
						expires: "Expire",
						actions: "Actions",
					},

					expires: {
						expired: "Expirée",
					},

					actions: {
						menu: "Menu d'actions",
						copy: "Copier le lien d'invitation",
						revoke: "Révoquer l'invitation",
					},

					confirmation: {
						revokeInvite: "Êtes-vous sûr de vouloir révoquer l'invitation de {$email} ?",
					},

					empty: {
						description: "Aucune invitation en attente.",
					},
				},
			},

			domains: {
				title: "Domaines",
				description: "Gérez les domaines vérifiés pour votre équipe.",

				actions: {
					addDomain: "Ajouter un domaine",
				},

				table: {
					label: "Domaines vérifiés",

					columns: {
						hostname: "Nom d'hôte",
						id: "ID de vérification",
						verifiedAt: "Vérifié le",
						actions: "Actions",
					},

					verifiedAt: {
						pending: "En attente de vérification",
					},

					actions: {
						menu: "Menu d'actions",
						copy: "Copier l'ID de vérification",
						remove: "Supprimer le domaine",
						retryVerification: "Réessayer la vérification",
					},

					confirmation: {
						removeDomain: "Êtes-vous sûr de vouloir supprimer {$hostname} de l'équipe ?",
					},

					empty: {
						description: "Aucun domaine vérifié pour le moment.",
					},
				},

				form: {
					title: "Ajouter un domaine",

					fields: {
						hostname: {
							label: "Domaine",
							placeholder: "example.com",
							description: "Le domaine que vous souhaitez ajouter à {$team}.",
						},
					},

					cta: "Ajouter un domaine",
				},

				instructions: {
					title: "Comment vérifier votre domaine",
					description:
						"Pour vérifier votre domaine, ajoutez l'enregistrement {#code}TXT{/code} suivant à vos paramètres DNS :",

					record: {
						name: {
							label: "Nom",
							value: "_ping-verification",
						},
						content: {
							label: "Contenu",
							value: "VERIFICATION_ID",
						},
					},

					note: "Assurez-vous de remplacer {#code}VERIFICATION_ID{/code} par l'ID de vérification réel affiché ci-dessus.",
					disclaimer:
						"Les modifications DNS peuvent prendre un certain temps à se propager, la vérification pourrait donc être retardée.",
				},
			},

			billing: {
				title: "Facturation",
				description: "Gérez votre abonnement et vos informations de paiement.",

				card: {
					title: "Abonnement et paiements",
					description:
						"Consultez les factures, mettez à jour les méthodes de paiement et gérez votre abonnement.",
					notice:
						"Vous serez redirigé vers le portail client de Polar pour gérer vos paramètres de facturation.",
					cta: "Ouvrir le portail de facturation",
				},
			},

			danger: {
				title: "Zone de danger",
				description: "Actions irréversibles qui affectent votre équipe.",

				card: {
					title: "Supprimer l'équipe",
					description:
						"Supprimer définitivement cette équipe et toutes ses données. Cette action est irréversible.",
					warning:
						"Cela annulera votre abonnement et supprimera tous les moniteurs, alertes, domaines, membres et invitations.",
					confirmation: {
						label: "Tapez DELETE pour confirmer",
						placeholder: "DELETE",
					},
					cta: "Supprimer l'équipe",
				},
			},

			error: {
				forbidden: {
					title: "Vous n'avez pas la permission d'accéder à cette page.",
					description:
						"Veuillez contacter l'administrateur de votre équipe pour obtenir de l'aide.",
				},

				unknown: {
					title: "Une erreur inattendue s'est produite.",
					description: "Veuillez réessayer plus tard ou contacter le support.",
				},
			},
		},

		flowMonitorDetail: {
			header: {
				breadcrumb: { flowMonitors: "Moniteurs de flux" },
				action: { edit: "Modifier", more: "Plus d'actions" },
			},

			info: {
				status: "Statut",
				interval: "S'exécute toutes les",
				lastChecked: "Dernière vérification",
				enabled: "Activé",
				monitoring: "Surveillance",
				active: "Active",
			},

			stats: {
				passRate: { label: "Taux de réussite" },
				avgDuration: { label: "Durée moy." },
				totalRuns: { label: "Total des exécutions" },
			},

			failure: {
				title: "Dernier échec",
				failedTest: "{$test} a échoué à la ligne {$line :string}.",
			},

			source: { title: "Flux" },

			results: {
				title: "Exécutions",
				empty: "Aucune exécution pour l'instant.",
				label: "Exécutions du flux",
				columns: {
					time: "Heure",
					status: "Statut",
					tests: "Tests",
					requests: "Requêtes",
					duration: "Durée",
					trace: "Trace",
				},
			},

			trace: {
				download: "Télécharger la trace Performance",
				missing: "Cette exécution n'a pas de trace Performance.",
				expired: "Cette trace Performance a expiré. Les traces sont conservées 7 jours.",
			},
		},

		flowMonitors: {
			header: {
				title: "Moniteurs de flux",
				action: { create: "Créer" },
			},

			empty: {
				title: "Pas encore de moniteurs de flux",
				description:
					"Un moniteur de flux exécute plusieurs requêtes dans l'ordre et vérifie ce qui revient : il se connecte, lit le jeton, puis appelle le point de terminaison que ce jeton autorise. Il répond à la question qu'une requête isolée ne peut pas poser.",
				cta: "Créez votre premier moniteur de flux",
			},

			filters: {
				toolbar: "Filtrer les moniteurs de flux",
				tabs: "Vues des moniteurs de flux",
				status: "Statut",
				search: {
					label: "Rechercher des moniteurs de flux",
					placeholder: "Rechercher par nom…",
				},
			},

			noResults: {
				title: "Aucun moniteur de flux ne correspond",
				description:
					"Essayez un autre nom, ou effacez les filtres pour voir tous les moniteurs de flux.",
			},

			form: {
				errors: {
					name: "Saisissez un nom de 255 caractères au plus.",
					source: "Écrivez le flux, en 20 000 caractères au plus.",
					interval: "Choisissez la fréquence d'exécution du flux.",
					generic: "Vérifiez les informations du moniteur de flux et réessayez.",
				},
			},

			toast: {
				created: "Moniteur de flux {$name} créé",
				updated: "{$name} mis à jour",
				deleted: "{$name} supprimé",
			},

			table: {
				label: "Moniteurs de flux",
				columns: {
					name: "Nom",
					interval: "Toutes les",
					status: "Statut",
					lastChecked: "Dernière vérification",
					actions: "Actions",
				},
				status: {
					pending: "Pas encore vérifié",
					up: "Réussi",
					down: "En échec",
					error: "Non exécutable",
					disabled: "Désactivé",
				},
				actions: {
					menu: "Menu d'actions",
					view: "Voir",
					edit: "Modifier",
					delete: "Supprimer",
				},
			},

			run: {
				cta: "Exécuter maintenant",
				toast: {
					up: "{$name} réussi",
					down: "{$name} en échec",
					error: "{$name} n'a pas pu être exécuté",
					refused: "{$name} n'a pas été exécuté",
					summary: "{$passed} tests sur {$total} réussis, {$requests} requêtes, {$duration}ms.",
					failedTest: "Échec : {$test} (ligne {$line :string}).",
				},
			},
		},

		createFlowMonitor: {
			header: {
				title: "Créer un moniteur de flux",
				breadcrumb: { flowMonitors: "Moniteurs de flux" },
			},

			form: {
				cta: "Créer le moniteur de flux",
				sections: {
					basics: {
						title: "Flux",
						description: "Ce que fait ce flux, et à quelle fréquence il s'exécute.",
					},
				},
				fields: {
					name: {
						label: "Nom du moniteur",
						placeholder: "Se connecter et charger le tableau de bord",
						description: "Un nom descriptif pour ce flux.",
					},
					source: {
						label: "Flux",
						placeholder: 'test "un membre peut se connecter" \\{ when \\{ … \\} then \\{ … \\} \\}',
						description:
							"Les requêtes et les assertions entre elles. Chaque URL doit être écrite ici afin de pouvoir être confrontée à vos domaines vérifiés.",
						verifiedDomains: "Ce flux peut atteindre : {$domains} — et leurs sous-domaines.",
						noVerifiedDomains:
							"Cette équipe n'a aucun domaine vérifié, aucun flux ne peut donc encore s'exécuter. Vérifiez d'abord un domaine dans les paramètres de l'équipe.",
					},
					interval: {
						label: "Exécuter toutes les",
						description:
							"À quelle fréquence ce flux s'exécute. Un flux HTTP facture une vérification par requête ; un flux navigateur facture une exécution sur le compteur d'exécutions. Un intervalle plus court coûte plus cher dans les deux cas.",
						options: {
							"900": "15 minutes",
							"1800": "30 minutes",
							"3600": "1 heure",
							"10800": "3 heures",
							"21600": "6 heures",
							"43200": "12 heures",
							"86400": "1 jour",
						},
					},
					isEnabled: { label: "Activé" },
				},
			},
		},

		editFlowMonitor: {
			header: {
				title: "Modifier le moniteur de flux",
				breadcrumb: { flowMonitors: "Moniteurs de flux" },
			},

			lastRun: {
				title: "Dernière exécution",
				description: "Ce que ce flux a conclu lors de sa dernière exécution.",
				summary: "{$passed} tests sur {$total} réussis, {$requests} requêtes, {$duration}ms.",
				failedTest: "Échec : {$test} (ligne {$line :string}).",
			},

			form: {
				cta: "Enregistrer les modifications",
				cancel: "Annuler",
				sections: {
					settings: {
						title: "Flux",
						description: "Ce que fait ce flux, et à quelle fréquence il s'exécute.",
					},
				},
				fields: {
					name: {
						label: "Nom du moniteur",
						placeholder: "Se connecter et charger le tableau de bord",
						description: "Un nom descriptif pour ce flux.",
					},
					source: {
						label: "Flux",
						placeholder: 'test "un membre peut se connecter" \\{ when \\{ … \\} then \\{ … \\} \\}',
						description:
							"Les requêtes et les assertions entre elles. Chaque URL doit être écrite ici afin de pouvoir être confrontée à vos domaines vérifiés.",
						verifiedDomains: "Ce flux peut atteindre : {$domains} — et leurs sous-domaines.",
						noVerifiedDomains:
							"Cette équipe n'a aucun domaine vérifié, aucun flux ne peut donc encore s'exécuter. Vérifiez d'abord un domaine dans les paramètres de l'équipe.",
					},
					interval: {
						label: "Exécuter toutes les",
						description:
							"À quelle fréquence ce flux s'exécute. Un flux HTTP facture une vérification par requête ; un flux navigateur facture une exécution sur le compteur d'exécutions. Un intervalle plus court coûte plus cher dans les deux cas.",
						options: {
							"900": "15 minutes",
							"1800": "30 minutes",
							"3600": "1 heure",
							"10800": "3 heures",
							"21600": "6 heures",
							"43200": "12 heures",
							"86400": "1 jour",
						},
					},
					isEnabled: { label: "Activé" },
				},
			},

			danger: {
				title: "Zone de danger",
				sectionDescription: "Actions irréversibles pour ce moniteur de flux.",
				warning:
					"Supprimer ce moniteur de flux supprime également tous les résultats qu'il a enregistrés.",
				description: "Cette action est irréversible.",
				cta: "Supprimer le moniteur de flux",
			},
		},
		tcpMonitors: {
			filters: {
				toolbar: "Filtrer les moniteurs TCP",
				search: "Rechercher des moniteurs TCP",
				searchPlaceholder: "Rechercher par nom ou hôte",
				status: "Statut",
			},

			noResults: {
				title: "Aucun moniteur TCP ne correspond",
				description:
					"Essayez une autre recherche, ou effacez les filtres pour voir tous les moniteurs.",
			},

			form: {
				issues: {
					summary: "Certains champs sont à corriger. Tout ce que vous avez saisi est conservé.",
					name: "Saisissez un nom de 255 caractères maximum.",
					host: "Saisissez un nom d'hôte ou une adresse IP de 255 caractères maximum.",
					port: "Saisissez un port entre 1 et 65535.",
					interval: "Saisissez un intervalle entre 60 et 86400 secondes.",
					timeout: "Saisissez un délai d'attente entre 100 et 60000 millisecondes.",
				},
			},

			header: {
				title: "Moniteurs TCP",
				action: {
					create: "Créer un moniteur TCP",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
				limitation: {
					title: "Limitation de la surveillance TCP",
					description:
						"La surveillance des ports TCP nécessite un forfait payant Cloudflare Workers avec prise en charge des sockets. Avec le forfait gratuit, les vérifications TCP seront indisponibles. Envisagez d'utiliser la surveillance HTTP comme alternative.",
				},
			},

			empty: {
				title: "Pas encore de moniteurs TCP",
				description: "Créez un moniteur TCP pour vérifier si les ports sont ouverts et réactifs.",
				cta: "Créer un moniteur TCP",
			},

			table: {
				label: "Moniteurs TCP",
				columns: {
					name: "Nom",
					endpoint: "Hôte:Port",
					status: "Statut",
					lastChecked: "Dernière vérification",
					responseTime: "Temps de réponse",
					actions: "Actions",
				},
				status: {
					up: "En ligne",
					down: "Hors ligne",
					timeout: "Délai dépassé",
					disabled: "Désactivé",
					pending: "En attente",
				},
				actions: {
					edit: "Modifier",
					delete: "Supprimer",
				},
			},
		},

		createTcpMonitor: {
			header: {
				title: "Créer un moniteur TCP",
				breadcrumb: {
					tcpMonitors: "Moniteurs TCP",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			form: {
				sections: {
					basics: {
						title: "Informations de base",
						description: "Ce que ce moniteur surveille et à quelle fréquence il le vérifie.",
					},
				},

				fields: {
					name: {
						label: "Nom du moniteur",
						placeholder: "Serveur de base de données",
						description: "Un nom descriptif pour ce moniteur TCP.",
					},
					host: {
						label: "Hôte",
						placeholder: "db.example.com",
						description: "Le nom d'hôte ou l'adresse IP à surveiller.",
					},
					port: {
						label: "Port",
						placeholder: "5432",
						description: "Le port TCP à vérifier (1-65535).",
						decrement: "Diminuer le port",
						increment: "Augmenter le port",
					},
					interval: {
						label: "Intervalle de vérification",
						description: "À quelle fréquence vérifier le port.",
						decrement: "Diminuer l'intervalle de vérification",
						increment: "Augmenter l'intervalle de vérification",
					},
					timeout: {
						label: "Délai de connexion",
						description: "Combien de temps attendre une connexion avant d'expirer.",
						decrement: "Diminuer le délai de connexion",
						increment: "Augmenter le délai de connexion",
					},
				},
				cta: "Créer le moniteur",
			},
		},

		editTcpMonitor: {
			header: {
				title: "Modifier le moniteur TCP",
				breadcrumb: {
					tcpMonitors: "Moniteurs TCP",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			form: {
				sections: {
					settings: {
						title: "Paramètres du moniteur",
						description: "Ce à quoi ce moniteur se connecte et à quelle fréquence il vérifie.",
					},
				},

				fields: {
					name: {
						label: "Nom du moniteur",
						placeholder: "Serveur de base de données",
						description: "Un nom descriptif pour ce moniteur TCP.",
					},
					host: {
						label: "Hôte",
						placeholder: "db.example.com",
						description: "Le nom d'hôte ou l'adresse IP à surveiller.",
					},
					port: {
						label: "Port",
						placeholder: "5432",
						description: "Le port TCP à vérifier (1-65535).",
						decrement: "Diminuer le port",
						increment: "Augmenter le port",
					},
					interval: {
						label: "Intervalle de vérification",
						description: "À quelle fréquence vérifier le port.",
						decrement: "Diminuer l'intervalle de vérification",
						increment: "Augmenter l'intervalle de vérification",
					},
					timeout: {
						label: "Délai de connexion",
						description: "Combien de temps attendre une connexion avant d'expirer.",
						decrement: "Diminuer le délai de connexion",
						increment: "Augmenter le délai de connexion",
					},
					isEnabled: {
						label: "Activer la surveillance",
					},
				},
				cancel: "Annuler",
				cta: "Enregistrer les modifications",
			},

			danger: {
				title: "Zone de danger",
				cta: "Supprimer le moniteur",
				description:
					"Cela supprime également l'historique des résultats de vérification. Cette action est irréversible.",
				sectionDescription: "Les actions de cette section sont irréversibles.",
				warning:
					"Supprimer ce moniteur efface définitivement ses vérifications, son historique et ses alertes.",
			},
		},

		tcpMonitorDetail: {
			overflow: {
				label: "Plus d'actions",
			},

			header: {
				breadcrumb: {
					tcpMonitors: "Moniteurs TCP",
				},
				action: {
					edit: "Modifier",
					checkNow: "Vérifier maintenant",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			info: {
				title: "Configuration du moniteur",
				endpoint: "Point de terminaison",
				status: "Statut",
				interval: "Intervalle de vérification",
				timeout: "Délai",
			},

			stats: {
				uptime: {
					label: "Uptime",
					description: "Basé sur les vérifications récentes",
				},
				avgResponseTime: {
					label: "Temps de réponse moy.",
					description: "Temps de connexion moyen",
				},
				totalChecks: {
					label: "Total des vérifications",
					description: "Nombre de vérifications effectuées",
				},
			},

			history: {
				title: "Historique de l'Uptime",
			},

			results: {
				title: "Historique des vérifications",
				description: "Résultats récents des vérifications de connexion TCP",
				label: "Résultats",
				empty:
					"Pas encore de résultats de vérification. Les résultats apparaîtront après la première vérification.",
				columns: {
					time: "Heure",
					status: "Statut",
					responseTime: "Temps de réponse",
					error: "Erreur",
				},
			},
		},

		apiKeys: {
			header: {
				title: "Clés API",
				action: {
					create: "Créer une clé API",
				},
			},

			list: {
				created: "Créée",
			},

			fieldErrors: {
				name: "Saisissez un nom pour la clé.",
				scopes: "Sélectionnez au moins une autorisation.",
			},

			docsLink: {
				text: "Découvrez comment utiliser les clés API dans notre",
				link: "documentation",
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			empty: {
				title: "Pas encore de clés API",
				description: "Créez une clé API pour accéder à l'API Uptime de manière programmatique.",
				cta: "Créer une clé API",
			},

			newKey: {
				title: "La clé API '{$name}' a été créée !",
				description:
					"Copiez cette clé maintenant. Pour des raisons de sécurité, vous ne pourrez plus la voir.",
				dismiss: "J'ai copié ma clé",
				copyLabel: "Copier la clé",
			},

			form: {
				title: "Créer une nouvelle clé API",
				description: "Les clés API permettent un accès programmatique à vos moniteurs et alertes.",

				sections: {
					details: {
						title: "Détails de la clé",
						description:
							"Nommez la clé pour la reconnaître plus tard, et décidez quand elle doit cesser de fonctionner.",
					},
				},

				fields: {
					name: {
						label: "Nom de la clé",
						placeholder: "Clé API de production",
						description: "Un nom pour identifier cette clé API.",
					},
					scopes: {
						label: "Permissions",
						description: "Sélectionnez ce à quoi cette clé API peut accéder.",
						descriptions: {
							"teams:read":
								"Lire le nom et le logo de l'équipe, et lister ses membres avec leurs rôles.",
							"teams:write":
								"Modifier le nom et le logo de l'équipe. Ne permet ni d'ajouter ou retirer des membres, ni de supprimer l'équipe.",
							"invites:read":
								"Lister les invitations de l'équipe, en attente comme acceptées, y compris l'adresse e-mail destinataire de chacune.",
							"invites:write":
								"Inviter une adresse e-mail dans l'équipe et révoquer une invitation existante. Quiconque accepte une invitation devient membre.",
							"team-domains:read":
								"Lister les domaines revendiqués par l'équipe et l'état de vérification de chacun.",
							"team-domains:write":
								"Revendiquer un domaine pour l'équipe ou en retirer un. Une fois un domaine vérifié, toute personne qui s'inscrit avec une adresse e-mail de ce domaine rejoint automatiquement l'équipe.",
							"monitors:read":
								"Lire les moniteurs HTTP, leurs résultats de vérification, leurs statistiques de disponibilité et le statut global de l'équipe.",
							"monitors:write":
								"Créer et modifier les moniteurs HTTP, et ajouter ou retirer leurs vérifications de contenu.",
							"maintenance:read": "Lister et lire les fenêtres de maintenance de l'équipe.",
							"maintenance:write":
								"Créer, modifier, terminer par anticipation et supprimer des fenêtres de maintenance. Une fenêtre en cours peut suspendre les alertes des moniteurs qu'elle couvre.",
							"dns-monitors:read":
								"Lister et lire les moniteurs DNS et les résultats de résolution qu'ils ont enregistrés.",
							"dns-monitors:write": "Créer et modifier des moniteurs DNS.",
							"tcp-monitors:read":
								"Lister et lire les moniteurs TCP et les résultats de connexion qu'ils ont enregistrés.",
							"tcp-monitors:write": "Créer et modifier des moniteurs TCP.",
							"flow-monitors:read":
								"Lister et lire les moniteurs de flux et les résultats de leurs exécutions. Le code du flux n'est jamais renvoyé, car il contient les identifiants avec lesquels le flux se connecte.",
							"flow-monitors:write": "Créer et modifier des moniteurs de flux.",
							"alerts:read":
								"Lister et lire les alertes et les événements qu'elles ont déclenchés. Les URL de webhook et autres secrets de canal ne sont jamais renvoyés.",
							"alerts:write":
								"Créer, modifier et supprimer des alertes, y compris leurs destinations webhook et chat. Supprimer une alerte arrête toutes les notifications qu'elle envoyait.",
							"status-pages:read":
								"Lister et lire les pages de statut de l'équipe et les moniteurs rattachés à chacune.",
							"status-pages:write":
								"Créer, modifier et supprimer des pages de statut, et remplacer l'ensemble des moniteurs et tâches Cron qu'une page affiche publiquement.",
							"cron-jobs:read":
								"Lister et lire les tâches Cron de l'équipe et leurs planifications.",
							"cron-jobs:write": "Créer et modifier des tâches Cron.",
							"cron-jobs:ping":
								"Présente pour l'URL de ping des tâches Cron, qui est publique et ne vérifie aucune portée. L'accorder ne donne à une clé aucun accès qu'elle n'a déjà.",
							"api-keys:read":
								"Lister les clés API de l'équipe avec leur nom, préfixe, portées et expiration. La clé secrète elle-même n'est jamais renvoyée.",
							"api-keys:write":
								"Créer et supprimer les clés API de l'équipe. Une nouvelle clé peut recevoir n'importe quelle portée, donc celle-ci permet d'accorder toutes les autres.",
							"ping:trigger":
								"Exécuter des vérifications HTTP, DNS et TCP ponctuelles sans créer de moniteur. Chaque vérification est facturée comme un ping et nécessite un abonnement actif.",
							"reports:read":
								"Télécharger les rapports de disponibilité de l'équipe : un résumé par moniteur et la disponibilité quotidienne, sur n'importe quelle période.",
							"monitors:delete":
								"Supprimer des moniteurs HTTP et leur historique de vérifications. Supprimer un moniteur revient à un administrateur : n'accordez cette portée qu'à une clé qui agit pour l'un d'eux.",
							"dns-monitors:delete":
								"Supprimer des moniteurs DNS et leur historique de résolutions.",
							"tcp-monitors:delete":
								"Supprimer des moniteurs TCP et leur historique de connexions.",
							"flow-monitors:delete":
								"Supprimer des moniteurs de flux et l'historique de leurs exécutions.",
							"cron-jobs:delete":
								"Supprimer des tâches Cron. En supprimer une fait cesser l'acceptation de son URL de ping.",
							mcp: "Atteint le point de terminaison MCP Streamable HTTP. Il n’accorde aucune capacité d’API à lui seul — accordez aussi les portées de ressource dont chaque outil a besoin.",
						} satisfies Record<ApiKeyScope, string>,
					},
					expiresAt: {
						label: "Date d'expiration (optionnel)",
						description: "Laissez vide pour une clé qui n'expire jamais.",
					},
				},

				actions: {
					cancel: "Annuler",
					create: "Créer une clé API",
				},
			},

			table: {
				label: "Clés API",

				columns: {
					name: "Nom",
					prefix: "Clé",
					scopes: "Permissions",
					lastUsed: "Dernière utilisation",
					expires: "Expire",
					actions: "Actions",
				},

				lastUsed: {
					never: "Jamais",
				},

				expires: {
					never: "Jamais",
				},

				actions: {
					menu: "Menu d'actions",
					delete: "Supprimer la clé",
				},
			},

			error: {
				forbidden: {
					title: "Vous n'avez pas la permission d'accéder à cette page.",
					description:
						"Veuillez contacter l'administrateur de votre équipe pour obtenir de l'aide.",
				},

				unknown: {
					title: "Une erreur inattendue s'est produite.",
					description: "Veuillez réessayer plus tard ou contacter le support.",
				},
			},
		},

		cronJobs: {
			header: {
				title: "Cron Jobs",
				action: {
					create: "Créer un Cron Job",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			empty: {
				title: "Pas encore de cron jobs",
				description: "Créez un moniteur de cron job pour suivre vos tâches planifiées.",
				cta: "Créer un Cron Job",
			},

			filters: {
				toolbar: "Filtrer les cron jobs",
				tabs: "Vues des cron jobs",
				status: "Statut",
				search: {
					label: "Rechercher des cron jobs",
					placeholder: "Rechercher par nom…",
				},
			},

			noResults: {
				title: "Aucun cron job ne correspond",
				description: "Essayez un autre nom, ou effacez les filtres pour voir tous les cron jobs.",
			},

			form: {
				errors: {
					name: "Saisissez un nom de 255 caractères au plus.",
					description: "Vérifiez la description et réessayez.",
					cronExpression: "Saisissez une expression cron, par exemple 0 * * * *.",
					timezone: "Choisissez un fuseau horaire dans la liste.",
					gracePeriod: "Indiquez une période de grâce entre 60 et 86 400 secondes.",
				},
			},

			table: {
				label: "Moniteurs Cron Job",
				columns: {
					name: "Nom",
					schedule: "Planification",
					status: "Statut",
					lastPing: "Dernier Ping",
					nextExpected: "Prochain Attendu",
					actions: "Actions",
				},
				status: {
					healthy: "Sain",
					late: "En retard",
					missed: "Manqué",
					new: "Nouveau",
				},
				disabled: "Désactivé",
				actions: {
					edit: "Modifier",
					editNamed: "Modifier {$name}",
					delete: "Supprimer",
					confirmation: {
						delete: "Êtes-vous sûr de vouloir supprimer {$name} ?",
					},
				},
			},
		},

		createCronJob: {
			header: {
				title: "Créer un Cron Job",
				breadcrumb: {
					cronJobs: "Cron Jobs",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			form: {
				sections: {
					basics: {
						title: "Informations de base",
						description: "Le nom de ce job et ce qu'il fait.",
					},
					schedule: {
						title: "Planification",
						description:
							"Quand le job est censé s'exécuter, et le retard toléré avant qu'il soit considéré comme manqué.",
					},
					alerting: {
						title: "Alertes",
						description: "Ce qui se passe lorsqu'une exécution attendue n'arrive pas.",
					},
				},

				fields: {
					name: {
						label: "Nom",
						placeholder: "Sauvegarde Quotidienne",
						description: "Un nom descriptif pour ce moniteur de cron job.",
					},
					description: {
						label: "Description",
						placeholder: "Description optionnelle de ce que fait ce job",
						description: "Une description optionnelle pour aider à identifier ce cron job.",
					},
					cronExpression: {
						label: "Expression Cron",
						placeholder: "0 * * * *",
						description: "L'expression de planification cron (ex. '0 * * * *' pour chaque heure).",
					},
					gracePeriod: {
						label: "Période de Grâce",
						description:
							"Combien de temps attendre après l'heure prévue avant de marquer comme en retard.",
						decrement: "Diminuer la période de grâce",
						increment: "Augmenter la période de grâce",
						unit: {
							minutes: "minutes",
							seconds: "secondes",
						},
					},
					timezone: {
						label: "Fuseau Horaire",
						description: "Le fuseau horaire pour la planification cron.",
					},
					alertOnLate: {
						label: "Alerter en Retard",
						description: "Envoyer une alerte lorsque le job manque son heure prévue.",
					},
					enabled: {
						label: "Activé",
						description: "Commencer à surveiller ce cron job immédiatement.",
					},
				},
				cta: "Créer le Cron Job",
			},
		},

		editCronJob: {
			header: {
				title: "Modifier le Cron Job",
				breadcrumb: {
					cronJobs: "Cron Jobs",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			form: {
				sections: {
					basics: {
						title: "Informations de base",
						description: "Le nom de ce job et ce qu'il fait.",
					},
					schedule: {
						title: "Planification",
						description:
							"Quand le job est censé s'exécuter, et le retard toléré avant qu'il soit considéré comme manqué.",
					},
					alerting: {
						title: "Alertes",
						description: "Ce qui se passe lorsqu'une exécution attendue n'arrive pas.",
					},
				},

				fields: {
					name: {
						label: "Nom",
						placeholder: "Sauvegarde Quotidienne",
						description: "Un nom descriptif pour ce moniteur de cron job.",
					},
					description: {
						label: "Description",
						placeholder: "Description optionnelle de ce que fait ce job",
						description: "Une description optionnelle pour aider à identifier ce cron job.",
					},
					cronExpression: {
						label: "Expression Cron",
						placeholder: "0 * * * *",
						description: "L'expression de planification cron (ex. '0 * * * *' pour chaque heure).",
					},
					gracePeriod: {
						label: "Période de Grâce",
						description:
							"Combien de temps attendre après l'heure prévue avant de marquer comme en retard.",
						decrement: "Diminuer la période de grâce",
						increment: "Augmenter la période de grâce",
						unit: {
							minutes: "minutes",
							seconds: "secondes",
						},
					},
					timezone: {
						label: "Fuseau Horaire",
						description: "Le fuseau horaire pour la planification cron.",
					},
					alertOnLate: {
						label: "Alerter en Retard",
						description: "Envoyer une alerte lorsque le job manque son heure prévue.",
					},
					enabled: {
						label: "Activé",
						description: "Si ce cron job doit être activement surveillé.",
					},
				},
				cancel: "Annuler",
				cta: "Enregistrer les modifications",
			},

			danger: {
				title: "Zone de danger",

				description: "Les actions de cette section sont irréversibles.",
				warning:
					"Supprimer ce cron job efface définitivement son historique de pings et ses alertes.",
				delete: {
					trigger: "Supprimer le moniteur",
					confirmDescription:
						"Cela supprime également son historique de pings. Cette action est irréversible.",
				},
			},
		},

		cronJobDetail: {
			header: {
				breadcrumb: {
					cronJobs: "Cron Jobs",
				},
				action: {
					edit: "Modifier",
					delete: "Supprimer",
					more: "Plus d'actions",
				},
			},

			alert: {
				subscription: {
					title: "Vos moniteurs sont en pause !",
					description: "Un abonnement est nécessaire pour continuer la surveillance automatique.",
					cta: "Commencer la surveillance",
				},
			},

			info: {
				title: "Configuration du Cron Job",
				schedule: "Planification",
				timezone: "Fuseau Horaire",
				status: "Statut",
				gracePeriod: "Période de Grâce",
				gracePeriodValue: "{$duration} de grâce",
				description: "Description",
				expression: "Expression",
				alertOnLate: "Alerte en cas de retard",
				monitoring: "Surveillance",
				on: "Activée",
				off: "Désactivée",
				active: "Active",
				paused: "En pause",
			},

			history: {
				label: "Historique des pings, 90 derniers jours",
			},

			stats: {
				totalPings: {
					label: "Total des Pings",
					description: "Nombre de pings reçus",
				},
				onTimeRate: {
					label: "Taux de Ponctualité",
					description: "Pourcentage de pings à l'heure",
				},
				lastPing: {
					label: "Dernier Ping",
					description: "Quand le dernier ping a été reçu",
					never: "Jamais",
				},
				nextExpected: {
					label: "Prochain Attendu",
					description: "Quand le prochain ping est attendu",
				},
			},

			ping: {
				title: "Pinguer ce moniteur",
				description:
					"Faites en sorte que votre tâche envoie une requête POST ici une fois terminée, avec une clé d'API portant la portée {#code}cron-jobs:ping{/code}.",
				snippet: {
					curl: "Depuis un script",
					copyCurl: "Copier la commande",
					crontab: "Depuis la crontab",
					copyCrontab: "Copier la ligne de crontab",
				},
				apiKey: {
					text: "Sans clé portant cette portée, le ping est rejeté avec un 401 et l'exécution est tout de même comptée comme manquée.",
					cta: "Créer une clé d'API",
				},
			},

			uptimeHistory: "Historique de disponibilité",

			pings: {
				title: "Historique des Pings",
				description: "Pings récents reçus de ce cron job",
				empty:
					"Aucun ping reçu encore. Les pings apparaîtront ici après que votre job envoie son premier ping.",
				label: "Pings",
				columns: {
					time: "Heure",
					status: "Statut",
					sourceIp: "IP Source",
				},
				status: {
					onTime: "À l'heure",
					late: "En retard",
				},
			},

			integration: {
				title: "Instructions d'Intégration",
				description:
					"Envoyez une requête POST à ce point de terminaison lorsque votre cron job se termine.",
				endpoint: "Point de Terminaison Ping",
				curlExample: "Exemple cURL",
				codeExamples: {
					title: "Exemples de Code",
					bash: "Bash / Cron",
					python: "Python",
					nodejs: "Node.js",
				},
				apiKeyNote:
					"Vous avez besoin d'une clé API avec la portée 'cron-jobs:ping'. Créez-en une dans les paramètres des Clés API.",
			},

			delete: {
				confirmation: "Êtes-vous sûr de vouloir supprimer {$name} ? Cette action est irréversible.",
			},
		},
	},

	docs: {
		meta: {
			title: "Documentation - Uptime",
			description:
				"Documentation du service de surveillance Uptime. Découvrez comment utiliser les moniteurs, les alertes, les pages de statut et plus encore.",
		},

		header: {
			cta: {
				in: "Ouvrir le tableau de bord",
				out: "Commencer la surveillance",
			},
		},

		sidebar: {
			title: "Documentation",
			description: "Guides et référence",
			searchPlaceholder: "Rechercher…",
			openMenu: "Ouvrir le menu",
			closeMenu: "Fermer le menu",
		},

		nav: {
			gettingStarted: "Premiers pas",
			overview: "Vue d'ensemble",
			quickstart: "Démarrage rapide",

			api: "Référence de l'API",
			apiOverview: "Vue d'ensemble de l'API",
			authentication: "Authentification",
			errors: "Erreurs",

			resources: "Ressources",
			monitors: "Moniteurs",
			dnsMonitors: "Moniteurs DNS",
			tcpMonitors: "Moniteurs TCP",
			cronJobs: "Cron Jobs",
			alerts: "Alertes",
			statusPages: "Pages de statut",
		},

		error: {
			title: "Erreur de documentation",
			description: "Une erreur est survenue lors du chargement de cette page de documentation.",
			notFoundTitle: "Page introuvable",
			notFoundDescription: "La page de documentation que vous recherchez n'existe pas.",
		},

		shell: {
			menu: "Menu docs",
			noResults: "Aucune page ne correspond à votre recherche.",
			toc: "Sur cette page",
			root: "Docs",
			filterLabel: "Filtrer les pages",
			support: "Contacter le support",
			updated: "Dernière mise à jour",
		},

		pager: {
			label: "Pages précédente et suivante",
			previous: "Précédent",
			next: "Suivant",
		},

		code: {
			copy: "Copier le code",
			copied: "Copié",
		},

		alerts: {
			note: "Remarque",
			tip: "Astuce",
			important: "Important",
			warning: "Avertissement",
			caution: "Attention",
		},

		hub: {
			eyebrow: "Documentation",
			title: "Comment pouvons-nous vous aider ?",
			description:
				"Des guides pour configurer vos moniteurs, prévenir les bonnes personnes et tenir vos utilisateurs informés, et des réponses quand quelque chose ne va pas.",
			start: "Par où commencer ?",
			step: "Étape {$number}",
			topicsTitle: "Sujets fréquents",
			sectionsTitle: "Parcourir par section",
			popular: "Autres guides",
			count: ".input {$count :number}\n.match $count\none {{1 page}}\n* {{{$count} pages}}",
			topics: {
				monitors: "Moniteurs",
				alerts: "Alertes",
				statusPages: "Pages de statut",
				troubleshooting: "Résoudre un problème",
				api: "API",
			},
			sections: {
				gettingStarted: "Votre premier moniteur et votre première alerte, en cinq minutes.",
				guides: "Des tâches pas à pas : moniteurs, alertes, pages de statut, tâches cron et flows.",
				troubleshooting:
					"Que vérifier quand les alertes, les vérifications ou les tâches cron ne se comportent pas comme prévu.",
				concepts:
					"Le fonctionnement de chaque type de moniteur, des alertes, des pages de statut, de la maintenance et des rapports.",
				team: "Membres et rôles, invitations, domaines vérifiés et clés d’API.",
				api: "Authentification, pagination, erreurs et limites de débit.",
				apiResources: "Chaque endpoint, avec ses champs, ses autorisations et des exemples.",
			},
		},
		actions: {
			copy: "Copier la page",
			copied: "Copiée",
			failed: "Échec de la copie",
			more: "Plus d’options pour cette page",
			markdown: "Voir en Markdown",
			markdownDescription:
				"Le code source de la page, à coller dans vos notes ou une conversation.",
			claude: "Ouvrir dans Claude",
			chatgpt: "Ouvrir dans ChatGPT",
			assistantDescription: "Posez des questions sur cette page.",
			prompt: "Lis {$url} pour que je puisse te poser des questions dessus.",
		},
		feedback: {
			question: "Cette page vous a-t-elle été utile ?",
			yes: "Oui",
			no: "Non",
			note: "Quelque chose à ajouter ou à corriger ? (facultatif)",
			send: "Envoyer",
			thanks: "Merci, votre réponse nous aide à améliorer cette page.",
		},
		next: {
			title: "Pour continuer",
		},
		questions: {
			title: "Toujours bloqué ?",
			body: "Écrivez-nous en décrivant ce que vous avez essayé, et nous vous aiderons à le faire fonctionner.",
			link: "Contacter le support",
		},
		contact: {
			title: "Contacter le support",
			lead: "Dites-nous ce que vous essayiez de faire et ce qui s’est passé à la place. Nous répondons par e-mail.",
			name: "Nom (facultatif)",
			email: "E-mail",
			emailHint: "L’adresse où nous enverrons notre réponse.",
			message: "Votre question",
			submit: "Envoyer le message",
			sent: {
				title: "Message envoyé",
				body: "Merci, nous avons bien reçu votre question et vous répondrons par e-mail.",
				back: "Retour à la page que vous lisiez",
				hub: "Retour à la documentation",
			},
			errors: {
				email: "Saisissez l’adresse e-mail à laquelle nous devons répondre.",
				message: "Écrivez votre question avant d’envoyer.",
				expired: "Ce formulaire a expiré. Veuillez l’envoyer à nouveau.",
				send: "Nous n’avons pas pu envoyer votre message. Réessayez dans un instant.",
			},
		},
		api: {
			fields: {
				name: "Champ",
				type: "Type",
				default: "Par défaut",
				required: "Obligatoire",
				description: "Description",
				yes: "Oui",
				no: "Non",
				showChildren: "Afficher les champs imbriqués",
				hideChildren: "Masquer les champs imbriqués",
			},
			copyPath: "Copier le chemin",
			requiredScope: "Autorisation requise :",
			operatorKey: "Authentification : la clé d’API de l’opérateur",
			noAuth: "Authentification : aucune",
			errors: "Erreurs ({$count})",
			status: "Statut",
			type: "Type",
			meaning: "Signification",
			requestFields: "Champs du corps de la requête",
			responseFields: "Champs de la réponse ({$status})",
			language: "Langage de l’exemple de requête",
		},
		notFound: {
			eyebrow: "404",
			links: "Pages populaires",
		},
		search: {
			title: "Rechercher dans la documentation",
			label: "Rechercher dans la documentation",
			placeholder: "Recherchez ou posez une question",
			submit: "Rechercher",
			resultsFor: "Résultats pour « {$query} »",
			results: "Résultats de recherche",
			empty: "Aucun résultat pour « {$query} ».",
			emptyHint:
				"Essayez avec moins de mots ou d’autres mots, ou commencez par l’une de ces pages.",
			popular: "Pages populaires",
			contact: "Vous ne trouvez pas ce qu’il vous faut ?",
			kinds: {
				guide: "Guide",
				troubleshooting: "Résoudre un problème",
				concept: "Concept",
				reference: "Référence de l’API",
			},
		},
	},
	support: {
		banner: {
			region: "Visite du support",
			message:
				"{$actor}, du support, utilise Uptime en tant que {$person}. La visite se termine à {$time}.",
			end: "Terminer la visite",
		},
		refused: {
			title: "Hors de cette visite",
			description: "{$person} n'a pas autorisé ceci pour la visite du support.",
			back: "Retour",
		},
		noPage:
			"Les autorisations de cette personne n'ouvrent aucune page d'Uptime, ou elle n'a pas encore d'équipe.",
	},
} satisfies LocaleMessages<typeof en>;
