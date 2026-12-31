/**
 * Japanese (ja) translation dictionary for the Uptime app. It maps every UI copy key
 * to its Japanese string across the landing page, dashboard, monitors, alerts, teams,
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
			title: "エージェントが",
			highlight: "操作できる監視",
			description:
				"Streamable HTTP MCP で監視 API 全体をツールに。モニターの作成、ステータスの確認、アラートの管理を、リモートサーバーに届く任意のクライアントから行えます。",
			ctaOut: "サインインして MCP を設定",
		},
		protocol: {
			badge: "Streamable HTTP",
		},
		tools: {
			badge: "エージェントファーストの監視",
			title: "REST API をそのままツールに",
			description:
				"使い捨てのスクリプトはもう不要です。権限を絞った API キーをエージェントに渡せば、REST API と同じように Uptime を操作できます。",
			api: "公開 API のすべての機能がツールになります。モニター、DNS、TCP、フロー、cron ジョブ、アラート、メンテナンス、ステータスページ、レポート、チーム管理。",
			scopes: "接続には mcp 権限が必要で、その先は REST API と同じリソース権限を使います。",
			remote:
				"mcp-bridge（@sdxc/mcp）を通じて、プロトコル 2026-07-28 の Streamable HTTP で接続します。",
		},
		setup: {
			badge: "セットアップ",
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
				"UPTIME_MCP_TOKEN に API キーを設定してください。接続には mcp 権限が必要で、さらに使いたいツールが求める権限もすべて付与します（例: monitors:read）。",
			copy: "Copy config",
			openKeys: "Open the dashboard",
		},
		finalCta: {
			title: "エージェントに見張りを任せる",
			body: "サインインし、mcp と必要なリソース権限を付けたキーを発行して、設定をクライアントに貼り付けてください。",
			cta: "サインインして MCP を設定",
		},
	},

	landing: {
		meta: {
			title: "Uptime by Sergio Xalambrí",
			description: "開発者向けのシンプルで信頼性の高いUptime監視",
		},

		header: {
			title: "Uptime",

			menu: {
				label: "メイン",
				open: "メニューを開く",
				close: "メニューを閉じる",
			},

			groups: {
				features: {
					checks: "チェック",
					respond: "対応",
					platform: "プラットフォーム",
				},
				solutions: {
					label: "ソリューション",
					useCases: "ユースケース別",
					audiences: "チーム別",
				},
			},

			descriptions: {
				features: {
					monitors: "9 リージョンから HTTP チェック、1〜60 分間隔",
					dns: "A、MX、TXT などの変更を監視",
					ssl: "証明書の期限切れ前にアラート",
					cronJobs: "実行ごとに ping、遅れたらアラート",
					contentMonitoring: "表示されるべき語、されてはいけない語",
					flowMonitors: "サインインしてトークンを読み、API を呼ぶ",
					browserFlows: "実際のブラウザでページを操作",
					alerts: "ダウンと復旧のアラート、クールダウン付き",
					integrations: "Slack、Discord、メール、署名付き Webhook",
					statusPages: "ブランドに合わせた履歴付きの公開ページ",
					maintenance: "アラートを止める計画メンテナンス枠",
					teams: "メンバー無制限、ロール、ドメイン参加",
					analytics: "稼働率と P99 レイテンシを 365 日保存",
					api: "REST でスクリプトからモニターを管理",
				},
				docs: {
					mcp: "エージェントが MCP でモニターを管理",
				},
				useCases: {
					websiteMonitoring: "9 リージョンから応答時間と SSL を確認",
					apiMonitoring: "エンドポイントごとのステータスとレイテンシ",
					saas: "API、ダッシュボード、ジョブを一か所で",
					ecommerce: "売上を失う前に壊れた決済を検知",
					cronJobs: "ジョブの遅延や未実行をアラート",
					microservices: "障害が連鎖する前に検知",
					healthChecks: "任意の間隔でヘルスエンドポイントを確認",
					loginFlows: "今もサインインできることを確認",
				},
				solutions: {
					indieHackers: "無料で開始、使った分だけ支払い",
					soloDevs: "個人予算でサイドプロジェクトを監視",
					startups: "チームと共に伸びる従量課金",
					agencies: "全クライアントサイトを一つのダッシュボードで",
					enterprises: "ドメイン認証とロールベースのアクセス",
					devops: "パイプラインに API、MCP、Webhook",
				},
			},

			nav: {
				pricing: "料金",
				features: "機能",
				compare: "比較",
				docs: "ドキュメント",

				cta: {
					in: "ダッシュボードを開く",
					out: "監視を始める",
				},
			},
		},

		try: {
			title: "任意の URL を無料でチェック",
			description:
				"アカウントは不要です。1 回チェックを実行し、モニターが報告する内容をそのままお見せします。",
			label: "URL をチェック",
			placeholder: "https://example.com",
			submit: "チェックを実行",
		},

		hero: {
			pill: "稼働時間監視",
			title: "トップページが 200 でも{#strong}ログインは壊れているかもしれない{/strong}",
			description:
				"Uptime はすべてのリージョンから URL をチェックし、その先のログインを定期的に実行して、ステップが失敗した瞬間にチームへ通知します。すべての操作は MCP でエージェントからも使えます。",

			cta: {
				in: "ダッシュボードを開く",
				out: "監視を始める",
				pricing: "料金を見る",
				try: "{$days}日間無料でモニタリング",
			},

			try: {
				label: "URL をチェック",
				placeholder: "https://example.com",
				submit: "チェックを実行",
			},

			trustIndicators: {
				freeToStart: "無料で開始",
				payForAutomation: "自動化に課金",
				cancelAnytime: "いつでもキャンセル可能",
			},
		},

		trustIndicators: {
			monitorTypes: "モニタータイプ",
			globalRegions: "グローバルリージョン",
			daysDataRetention: "日間の履歴",
			minCheckInterval: "最短チェック間隔",
		},

		/**
		 * The three things that stay true however much somebody ends up monitoring. Price
		 * and allowance values are interpolated from `~/config/pricing.ts`, so they move
		 * automatically with pricing; `app/services/public-claims.ts` enforces that at build time.
		 */
		benefits: {
			badge: "Uptime を選ぶ理由",
			title: "1 つのプランに、すべてのチェック。数える必要はありません",
			description: "どれだけ監視を増やしても変わらない 3 つのことです。",

			list: {
				everythingIncluded: {
					title: "すべて込み",
					description:
						"HTTP、DNS、TCP、SSL のチェック、cron ジョブのハートビート、複数ステップのフロー（本物のブラウザでのクリック操作を含む）、アラート、ステータスページ。1 つのプランにすべて含まれ、追加オプションとして別売りするものはありません。",
				},
				noMonitorMath: {
					title: "モニター数の計算は不要",
					description:
						"モニターもチームメンバーも無制限です。見守りたいものをすべて追加し、見る必要のある人を全員招待できます。",
				},
				payForUsage: {
					title: "実際に使った分だけお支払い",
					description:
						"月 {$price} に {$included} 回のチェックが含まれます。それを超えた分は、実際に実行したチェックの分だけをお支払いいただきます。ブラウザフローは別メーターで {$flowRunPrice} / 1,000 実行で計測されます。",
				},
			},
		},

		features: {
			title: "サイトが壊れるあらゆる形をチェック",
			description:
				"稼働率、レイテンシ、証明書、DNS、cron ジョブ、複数ステップのフローを監視し、チームが普段見ているチャンネルにアラートを届けます。",
			badge: "機能",
			learnMore: "詳細を見る",

			list: {
				first: {
					title: "Uptimeを監視",
					description:
						"9つのリージョンから、1分間隔で24時間365日サービスを追跡します。詳細なメトリクスとパフォーマンスのインサイトを一目で確認できます。",
				},
				second: {
					title: "どこでもアラートを受信",
					description:
						"サービスがダウンタイムやパフォーマンスの問題を経験した時に、メール、Slack、Discord、またはwebhookを通じて即座に通知を受け取れます。",
				},
				third: {
					title: "使った分だけ支払い",
					description:
						"隠れた料金のない透明な価格設定。必要に応じてスケールアップまたはダウンでき、監視ニーズに合わせて成長するプランです。",
				},
				fourth: {
					title: "ステータスページ",
					description:
						"ブランドに合わせた公開ステータスページ。ロゴを追加するか、Liquid で独自のマークアップ、フォント、色を使ってページ全体をデザインできます。",
				},
				fifth: {
					title: "SSL監視",
					description:
						"証明書の有効期限を追跡し、SSL証明書が期限切れになる前にアラートを受け取ることで、セキュリティ警告を防ぎます。",
				},
				sixth: {
					title: "DNS監視",
					description:
						"DNSレコードの変更や伝播の問題がユーザーに影響を与える前、またはハイジャックされる前に検出します。",
				},
				seventh: {
					title: "ネイティブ統合",
					description:
						"基本的なwebhookだけでなく、リッチな通知を備えたSlackとDiscordの直接統合を提供します。",
				},
				eighth: {
					title: "フロー全体を監視",
					description:
						"複数のリクエストを順番に実行し、返ってきた内容を検証します。ログインしてトークンを読み取り、そのトークンで認可されたエンドポイントを呼び出す——単一のチェックでは問えないことを確かめられます。",
				},
				ninth: {
					title: "本物のブラウザでテスト",
					description:
						"ライブページを開き、フィールドに入力し、ボタンをクリックし、JavaScript 実行後に訪問者が見る内容を検証します。HTTP チェックでは見逃すログインやチェックアウトの障害を検知します。",
				},
			},
		},

		flows: {
			badge: "フローモニター",
			title: "URL ひとつではなく、一連の流れ全体をチェック",
			description:
				"フローモニターは短い実行可能なスペックをスケジュールどおりに実行します。サインインし、トークンを読み取り、そのトークンで許可されたエンドポイントを呼び出し、すべてのレスポンスを検証します。HTTP でも実ブラウザでも実行できます。",
			link: "フローモニターの仕組み",

			diagram: {
				name: "フローモニターの実行をステップごとに表示",
				pause: "アニメーションを一時停止",
				schedule: "スケジュールが実行を開始",
				scheduleDetail: "最短 {$minutes} 分ごと",
				signIn: "サインイン",
				token: "トークンを読み取る",
				call: "許可されたエンドポイントを呼び出す",
				check: "返ってきた内容を確認",
				passed: "実行成功",
				alert: "失敗したステップはチームに通知されます",
			},

			runs: {
				name: "サインインフローの最近の実行（新しい順）",
				title: "サインインフロー、{$minutes}分ごと",
				label: "サインインフロー",
				passed: "{$steps}ステップ・{$seconds}秒",
				failed: "ステップ{$step}/{$steps}で失敗",
				running: "ステップ{$step}/{$steps}",
				recovered: "復旧・{$steps}ステップ・{$seconds}秒",
				footnote: "チームへのアラートには失敗した行が示されます",
				statuses: {
					ok: "成功",
					warn: "低速",
					fail: "失敗",
					pending: "実行中",
				},
			},
		},

		browserExamples: {
			badge: "ブラウザフロー",
			title: "本物のブラウザチェックの例",
			description:
				"短い実行可能な仕様がライブの Browser Run セッションを操作します——訪問者と同じクリック操作です。チームが定期実行する 3 つの例です。",
			learnMore: "ブラウザフローを見る",

			list: {
				signIn: {
					title: "サインインでダッシュボードへ",
					description:
						"メールとパスワードを入力し、サインインをクリックし、クライアントがルーティングしたあとのダッシュボード見出しを期待します。",
				},
				checkout: {
					title: "チェックアウトが確認まで到達",
					description:
						"カートから支払いまで進み、支払い成功後にだけ描画される確認見出しを検証します。",
				},
				spa: {
					title: "クライアント描画ページが表示される",
					description:
						"SPA のルートを開き、ハイドレーションが表示すべき見出しを待ちます——シェルの 200 だけでは足りません。",
				},
			},
		},

		completeFeatureSet: {
			badge: "こちらも含まれます",
			title: "意味のあるアラートだけ",
			description:
				"メンテナンスウィンドウ、クールダウン、コンテンツチェックで、アラートは本当の障害のときだけ届きます。",

			list: {
				maintenanceWindows: {
					title: "メンテナンスウィンドウ",
					description: "計画されたメンテナンス中のダウンタイムをスケジュールし、アラートを抑制",
				},
				contentMonitoring: {
					title: "コンテンツ監視",
					description: "ページに特定のキーワードやコンテンツが表示されているかを確認",
				},
				recoveryAlerts: {
					title: "復旧アラート",
					description: "インシデント後にサービスが復旧した時に通知を受け取る",
				},
				apiAccess: {
					title: "APIアクセス",
					description: "自動化のためのキー管理を備えた完全なREST API",
				},
				alertCooldowns: {
					title: "アラートクールダウン",
					description: "設定可能なクールダウン期間でアラート疲れを防止",
				},
				customHeaders: {
					title: "カスタムヘッダー",
					description: "認証ヘッダーとカスタムリクエストパラメータを追加",
				},
				cronMonitoring: {
					title: "Cronジョブ監視",
					description:
						"スケジュールされたジョブとバックグラウンドタスクをハートビートチェックで監視",
				},
			},
		},

		useCases: {
			badge: "ユースケース",
			title: "ブログから多数のサービスまで",
			description:
				"ランディングページも決済 API も、その裏で動くジョブも、同じチェックでカバーします。",
			learnMore: "詳細を見る",
			tailoredFor: "対象ソリューション：",

			websiteMonitoring: {
				meta: {
					title: "ウェブサイト監視 | Uptime",
					description:
						"世界 9 リージョンからウェブサイトの稼働状況とパフォーマンスを監視。応答時間と SSL 証明書を追跡し、ダウン時にはすぐにアラートを受け取れます。",
				},
			},

			apiMonitoring: {
				meta: {
					title: "API 監視 | Uptime",
					description:
						"詳細なステータスチェックで REST API とエンドポイントを監視。レスポンスコードを追跡し、レイテンシを計測して、API の健全性を確認します。",
				},
			},

			cronJobs: {
				meta: {
					title: "cron ジョブ監視 | Uptime",
					description:
						"スケジュールされたタスクと cron ジョブを監視。ジョブの遅延、実行ウィンドウの見逃し、未完了をアラートでお知らせします。",
				},
			},

			healthcheck: {
				meta: {
					title: "ヘルスチェック監視 | Uptime",
					description:
						"サービスの自動ヘルスチェック。エンドポイント、データベース、内部サービスを任意の間隔で監視します。",
				},
			},

			ecommerce: {
				meta: {
					title: "E コマース監視 | Uptime",
					description:
						"稼働監視でオンラインストアを守りましょう。チェックアウト、決済、商品ページを見張り、売上の損失を防ぎます。",
				},
			},

			saas: {
				meta: {
					title: "SaaS アプリケーション監視 | Uptime",
					description:
						"包括的な監視で SaaS プロダクトの信頼性を保ちます。API、ダッシュボード、バックグラウンドジョブをひとつのプラットフォームで追跡できます。",
				},
			},

			microservices: {
				meta: {
					title: "マイクロサービス監視 | Uptime",
					description:
						"分散システムとマイクロサービスアーキテクチャを監視。障害がインフラ全体に連鎖する前に検知します。",
				},
			},

			list: {
				websiteMonitoring: {
					title: "ウェブサイト監視",
					description:
						"ランディングページ、ブログ、ウェブアプリケーションのアップタイムとパフォーマンスを追跡。",
				},
				apiMonitoring: {
					title: "API監視",
					description: "REST API、GraphQLエンドポイント、webhookの可用性を監視。",
				},
				saas: {
					title: "SaaSアプリケーション",
					description: "プロアクティブな監視と即座のアラートでSaaS製品の信頼性を維持。",
				},
				microservices: {
					title: "マイクロサービス",
					description: "分散システムを監視し、障害がカスケードする前にキャッチ。",
				},
				healthChecks: {
					title: "ヘルスチェック",
					description: "スケジュールされたpingでサービスの状態とデータベース接続を確認。",
				},
				ecommerce: {
					title: "Eコマース",
					description: "チェックアウトフロー、決済API、商品ページを監視して収益を保護。",
				},
			},

			audiences: {
				indieHackers: "インディーハッカー",
				soloDevelopers: "ソロ開発者",
				startups: "スタートアップ",
				agencies: "代理店",
				enterprises: "エンタープライズ",
				devops: "DevOps",
			},
		},

		pricing: {
			estimate: {
				title: "月額料金を見積もる",
				description:
					"モニター頻度から月間 ping コストを見積もります。ブラウザフローの実行は別途 {$flowRunPrice} / 1,000 で課金されます。",
				monitor: "モニター {$index} のチェック間隔",
				minutes: "分",
				remove: "モニター {$index} を削除",
				add: "モニターを追加",
				submit: "見積もりを更新",
				bill: "月額料金の見積もり",
				subscription: "サブスクリプション",
				subscriptionDetail: "{$included} ping を含む",
				extra: "追加 ping",
				extraNone: "月 {$pings} ping、すべて込み",
				extraDetail:
					".input {$blocks :number}\n.match $blocks\none {{超過 {$over} → 1 ブロック × {$blockPrice}}}\n* {{超過 {$over} → {$blocks} ブロック × {$blockPrice}}}",
				total: "月額",
				totalDetail: "月 {$pings} ping",
				footnote: "1 か月を 28 日として計算するため、これは最低額です。",
			},
			badge: "料金",
			title: "モニター数ではなく Ping 数で課金",
			description:
				"単一のサブスクリプション、階層なし。わかりやすい料金モデルで使った分だけお支払い",

			howItWorks: {
				title: "料金の仕組み",

				list: {
					first: {
						title: "基本サブスクリプション",
						description: "月額{$price}で最初の{$included}回のpingを含む",
					},

					second: {
						title: "追加ping",
						description: "以降は{$blockSize}pingごとに{$blockPrice}（ブロック単位での課金）",
					},

					third: {
						title: "ブラウザフロー",
						description:
							"別メーターでブラウザ実行 1,000 回あたり {$flowRunPrice} — サブスクリプションには含まれません",
					},

					fourth: {
						title: "隠れた料金なし",
						description:
							"シートや機能の追加料金はありません。使用した ping とブラウザ実行の分だけお支払いください。",
					},
				},
			},
		},

		faq: {
			badge: "FAQ",
			title: "よくある質問",
			description: "Uptimeに関するよくある質問への回答",

			list: {
				first: {
					q: "Uptimeはどのようにサービスを監視しますか？",
					a: "Uptimeはエンドポイントに定期的なHTTPまたはHTTPSリクエストを送信します。レスポンスコードとレスポンス時間をチェックして、サービスが利用可能で応答しているかを判断します。",
				},

				second: {
					q: "障害が検出されるとどうなりますか？",
					a: "Uptimeが障害を検出すると、設定されたチャネルを通じて即座にアラートを送信します。",
				},

				third: {
					q: "内部サービスを監視できますか？",
					a: "はい、内部サービスがインターネットからアクセス可能であれば監視できます。リクエストを認証するためにカスタムヘッダーを設定することもできます。",
				},

				fourth: {
					q: "どのように始めればいいですか？",
					a: "サインアップして、最初のモニターを作成し、アラート設定を行うだけです。1分以内に稼働を開始できます。",
				},

				fifth: {
					q: "無料プランはありますか？",
					a: "はい！無制限のモニターを作成し、手動でpingをトリガーすることが永久に無料でできます。スケジュールされた自動監視にはサブスクリプションが必要です。",
				},

				sixth: {
					q: "pingデータはどのくらいの期間保存されますか？",
					a: "ping結果は365日間保存されます。その後、自動的に削除されます。",
				},

				seventh: {
					q: "認証が必要なサービスを監視できますか？",
					a: "はい。トークンや認証情報を含むカスタムヘッダーを設定してリクエストを認証できます。",
				},

				eighth: {
					q: "複数のURLを監視できますか？",
					a: "はい。各URLに対して別々のモニターを作成するだけです。各モニターは独自のチェック頻度、HTTPメソッド、期待されるステータスコードなどを持つことができます。",
				},

				ninth: {
					q: "APIを監視できますか？",
					a: "もちろんです。UptimeはウェブサイトとAPIの両方を監視するように設計されています。エンドポイント、メソッド、ヘッダー、期待されるレスポンスを設定して、APIを効果的に監視できます。",
				},

				tenth: {
					q: "各pingにタイムアウトを設定できますか？",
					a: "はい。各モニターにタイムアウトを設定できます。レスポンスが予想より長くかかった場合、失敗として扱われます。これにより遅いサービスを検出できます。",
				},

				eleventh: {
					q: "モニターを一時的に停止または無効にできますか？",
					a: "はい。いつでも任意のモニターを個別に一時停止できます。",
				},

				twelfth: {
					q: "モニター作成直後にテストできますか？",
					a: "はい。モニターを作成した直後にpingが自動的にトリガーされます。",
				},

				thirteenth: {
					q: "ステータスページに対応していますか？",
					a: "はい！ユーザーとサービスの状態を共有するためのカスタマイズ可能な公開ステータスページを作成できます。任意のモニターを含め、ブランディングを追加できます。",
				},

				fourteenth: {
					q: "過去のパフォーマンストレンドを見ることができますか？",
					a: "すべての過去の結果を保存しているので、完全な履歴を取得できます。パフォーマンストレンドチャートは将来のリリースで予定されています。",
				},

				fifteenth: {
					q: "どのアラートチャネルに対応していますか？",
					a: "メール、Slack、Discord、webhookに対応しています。ネイティブ統合により、チームが既に使用している場所でアラートを簡単に受け取れます。webhookを使用して他のサービスに接続することもできます。",
				},

				sixteenth: {
					q: "チームや共有モニターに対応していますか？",
					a: "はい！各ユーザーはチームから始まります。異なる役割（オーナー、管理者、メンバー）でチームメンバーを招待できます。ドメイン自動プロビジョニングにより、確認済みの会社メールドメインを持つユーザーが自動的に追加されます。",
				},

				seventeenth: {
					q: "プランの制限を超えるとどうなりますか？",
					a: "サブスクリプションに含まれる{$included}回を超える利用は、{$blockSize}pingのブロック単位で1ブロックあたり{$blockPrice}が課金されます（1回の超過でも1ブロック分）。ブラウザフローの実行は最初の1回から別メーターで {$flowRunPrice} / 1,000 で計測されます — サブスクリプションには含まれません。",
				},

				eighteenth: {
					q: "リクエストやレスポンスのボディを保存していますか？",
					a: "いいえ。ボディデータは一切保存しません。プライバシーと効率性を高めるために、`HEAD`メソッドの使用をお勧めします。",
				},

				nineteenth: {
					q: "どのリージョンからサービスを監視できますか？",
					a: "Uptimeは複数のリージョンからの監視に対応しています：アフリカ、アジア太平洋、東ヨーロッパ、西ヨーロッパ、東北アメリカ、西北アメリカ、中東、オセアニア、南アメリカ。\n\nモニターごとに1つのリージョンを選択できます。リージョンはヒントとして扱われ、実際のpingはそのリージョン内またはその近くのサーバーから発信されます。",
				},

				twentieth: {
					q: "ログインや購入手続きのフローを監視できますか？",
					a: "はい。フローモニターは複数のステップを順番に実行し、その間にアサーションを挟みます。HTTP フローはログインしてトークンを読み取り、そのトークンで認可されたエンドポイントを呼び出せます。ブラウザフローは本物の Browser Run セッションを開き、訪問者と同じように入力・クリックし、JavaScript 実行後にライブページが公開する内容を検証します。どちらもチームが検証済みのドメインに対してのみ実行されます。",
				},

				twentyFirst: {
					q: "ブラウザフローはどのように課金されますか？",
					a: "ブラウザ実行ごとに、別のフロー実行メーターへ {$flowRunPrice} / 1,000 実行で1イベントが課金されます — ping 枠からは差し引かれません。HTTP のみのフローは、これまでどおりサブスクリプションに含まれる共有の {$included} 回から、リクエストごとに1 ping が課金されます。",
				},
			},
		},

		footer: {
			name: "Uptime",
			description: "ウェブサイトとAPIのためのシンプルで信頼性の高い監視。",
			copyright: "© {$year :string} Uptime by Sergio Xalambrí. All rights reserved.",
			sections: {
				product: {
					title: "製品",
					features: "機能",
					pricing: "料金",
					faq: "よくある質問",
				},
				features: {
					title: "機能",
					monitors: "モニター",
					alerts: "アラート",
					statusPages: "ステータスページ",
					ssl: "SSL監視",
					dns: "DNS監視",
					cronJobs: "Cronジョブ監視",
					contentMonitoring: "コンテンツ監視",
					maintenance: "メンテナンスウィンドウ",
					integrations: "インテグレーション",
					teams: "チーム",
					analytics: "分析",
					api: "APIアクセス",
					flowMonitors: "フローモニター",
					browserFlows: "ブラウザフロー",
				},
				useCases: {
					title: "ユースケース",
					websiteMonitoring: "ウェブサイト監視",
					apiMonitoring: "API監視",
					saas: "SaaSアプリケーション",
					ecommerce: "Eコマース",
					cronJobs: "Cronジョブ監視",
					microservices: "マイクロサービス",
					healthChecks: "ヘルスチェック",
					loginFlows: "ログインフロー監視",
				},
				solutions: {
					title: "ソリューション",
					indieHackers: "インディーハッカー向け",
					soloDevs: "個人開発者向け",
					startups: "スタートアップ向け",
					agencies: "代理店向け",
					enterprises: "企業向け",
					devops: "DevOps向け",
				},
				compare: {
					title: "比較",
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
					title: "ドキュメント",
					overview: "概要",
					quickstart: "クイックスタート",
					apiReference: "APIリファレンス",
					mcp: "エージェント向け MCP",
				},
				legal: {
					title: "法的情報",
					terms: "利用規約",
					privacy: "プライバシーポリシー",
				},
			},
		},

		/** Text alternatives for the product mockups, one per product area. */
		mockups: {
			dashboard:
				"Uptime のダッシュボード：チームの稼働率と HTTP モニター数、その下にレイテンシの推移とステータスを示すモニター一覧。",
			monitor:
				"Uptime の HTTP モニター：稼働率と p99 応答時間、90 日間の稼働バー、2 つのリージョンからの 1 日分の応答時間。",
			alerts:
				"Uptime のアラート：対象範囲付きの PagerDuty・Slack・メールのチャンネルと、1 件の障害と復旧の通知履歴。",
			statusPage:
				"公開ステータスページ：すべてのシステムが正常に稼働中で、3 つのサービスと 90 日間の稼働バー。",
			dns: "Uptime の DNS モニター：ドメインの監視対象レコードと変更が検出された TXT レコード、その下に証明書の有効期限。",
			tcp: "Uptime の TCP モニター：データベース・キャッシュ・メールのポートと接続時間、その下にドメインの監視対象 DNS レコード。",
			ssl: "Uptime の SSL 監視：発行元付きで 64 日後に期限切れとなる有効な証明書、その下にドメインの監視対象 DNS レコード。",
			cron: "Uptime の cron ジョブ監視：スケジュールと最終 ping を示す 4 つのジョブ（1 つは遅延）と、バックアップの 1 か月分の ping。",
			flow: "Uptime のブラウザーフローモニター：成功率 99.6%、最新の実行の 4 ステップのタイムライン、15 分間隔の実行履歴。",
			maintenance:
				"Uptime のメンテナンス期間：予定された 3 つの期間（1 つは定期）と、ステータスページでの次回の告知。",
			reports:
				"Uptime のレポート：1 か月分の日次応答時間と、モニターごとの稼働率・レイテンシ・ダウン日数のサマリー。",
			team: "Uptime のチームアクセス：オーナー・管理者・メンバーの各ロールのメンバーと、権限付きの API キー。",
			apiKeys:
				"Uptime の API キー：CI・MCP エージェント・ダッシュボード用のキーと権限、最終使用日時、その横にチームメンバー。",
		},
		comparison: {
			tableLabel: "Uptime と {$competitor} の比較",
			tableCategoryHeader: "項目",
			tableProductHeader: "Uptime",
			whyTeamsSwitchTitle: "チームが Uptime に移行する理由",
			gettingStartedTitle: "はじめかた",
			finalCtaTitle: "Uptime に移行する",
			tableTitle: "{$competitor} との比較",
			costLink: "コストを比較",
			othersTitle: "Uptime をほかのツールと比較",
			tableBadge: "機能比較",
			switchBadge: "乗り換える理由",
			stepsBadge: "はじめかた",

			honestTake: {
				badge: "正直な評価",
				title: "{$competitor} のほうが適している場合",
				description:
					"私たちは透明性を大切にしています。次のような場合は {$competitor} が適した選択かもしれません。",
			},

			pricing: {
				badge: "料金",
				title: "実際のコスト比較",
				description: "一般的な監視構成でどれだけ節約できるかをご確認ください。",
				tableLabel: "コスト比較: Uptime と {$competitor}",
				scenarioHeader: "ユースケース",
				savingsHeader: "削減額",
				savingsPerYear: "年間~{$amount}",
				footnote:
					"一般的な利用パターンに基づく概算です。{$competitor} の料金は変更される場合があり、実際の費用は構成によって異なります。",
			},
		},

		finalCta: {
			body: "2分以内に最初のモニターを作成できます。開始にクレジットカードは不要です。",
		},

		marketingPage: {
			everythingBadge: "詳しく見る",
			everythingTitle: "必要なすべてを",
			everythingDescription:
				"最初のチェックから届くアラートまで、提供される内容を詳しくご紹介します。",
			howItWorksBadge: "はじめに",
			howItWorksTitle: "仕組み",
			howItWorksDescription:
				"空のダッシュボードから自動で走るチェックまで、3つのステップで完了します。",
			faqBadge: "FAQ",
			faqTitle: "よくある質問",
			faqDescription: "監視を始める前によく寄せられる質問をまとめました。",
			finalCtaTitle: "サービスの監視を始めましょう",
			/** Text alternatives for the scenes a feature page's steps sit beside. */
			companions: {
				alerts: "1 回の障害で届く 2 つのアラート：api.example.com のダウンと復旧。",
				integrations: "1 つのアラートを Slack、PagerDuty、Discord、メール、Webhook に配信。",
				ssl: "有効期限までのカウントダウン中の 3 つの証明書：2 つは有効、status.example.com はあと 9 日で期限切れ。",
			},
			/** Each `/features/:slug` page's own band titles, keyed by slug. */
			featureBands: {
				monitors: {
					features: "すべてのリージョンから、毎分",
					steps: "URL から 1 年分の履歴へ",
				},
				alerts: {
					features: "障害の通知と、復旧の通知",
					steps: "一度設定すれば、障害を見逃さない",
				},
				"status-pages": {
					features: "問い合わせが来る前に答える",
					steps: "モニターからブランドに合わせたページへ",
				},
				analytics: {
					features: "90 日間の稼働率をひと目で",
					steps: "チェックが走り、履歴がたまる",
				},
				teams: {
					features: "全員が同じ障害を見る",
					steps: "招待からアラートの共有まで",
				},
				api: {
					features: "ダッシュボードの操作をすべてスクリプトで",
					steps: "スコープ付きキーから自動化へ",
				},
				integrations: {
					features: "アラートはチームのチャットに届く",
					steps: "Webhook を貼るだけでアラートが届く",
				},
				maintenance: {
					features: "デプロイは静かに、障害は確実に",
					steps: "メンテナンス中、アラートは待機する",
				},
				flows: {
					features: "サインインの各ステップを検証",
					steps: "スペックから失敗した行まで",
				},
				dns: {
					features: "レコードの変更をすべて報告",
					steps: "ドメインからレコードの差分へ",
				},
				ssl: {
					features: "更新するまで通知が続く",
					steps: "有効期限から更新まで",
				},
				"cron-jobs": {
					features: "黙ったジョブがアラートになる",
					steps: "Ping URL から実行漏れの検知まで",
				},
				"content-monitoring": {
					features: "ページが違えば 200 でも失敗",
					steps: "フレーズから不一致アラートまで",
				},
			},
		},
	},

	/**
	 * `/trust` — how the monitoring works and who runs it.
	 */
	browserFlows: {
		terminal: {
			passed: "✓ {$steps}ステップ · {$seconds}秒",
			nextRun: "次回の実行は{$minutes}分後",
		},
		eyebrow: "ブラウザフロー",
		figures: {
			fastest: { label: "最短の間隔", value: "{$minutes} 分" },
			default: { label: "既定の間隔", value: "{$hours} 時間" },
		},
		faq: {
			title: "ブラウザフローに関する質問",
			description: "ブラウザセッションを使う場面、実行の課金方法、短いスペックで表現できること。",
		},
	},

	trust: {
		meta: {
			title: "信頼性について | Uptime",
			description:
				"Uptime の仕組み：誰が運営しているのか、チェックはどこから実行されるのか、インシデントはどう確定されるのか、そして何を保存し何を保存しないのか。",
		},
		footerLink: "信頼性",
		heading: "信頼性について",
		intro:
			"モニターの価値は、それをどれだけ信じられるかで決まります。このページでは、このサービスが実際にどう動いているのか——誰が運営し、チェックはどこから来て、障害がどうやって通知になり、何を保持しているのか——を、頼るかどうか判断できる程度の詳しさで説明します。ここに書かれているのはすべて、計画ではなく現在実装されているとおりのシステムです。",
		regions: {
			afr: "アフリカ",
			apac: "アジア太平洋",
			eeur: "東ヨーロッパ",
			enam: "北米東部",
			me: "中東",
			oc: "オセアニア",
			sam: "南米",
			weur: "西ヨーロッパ",
			wnam: "北米西部",
		},
		sections: {
			accountability: {
				badge: "運営体制",
				title: "アラートの裏にいるのは誰か",
			},
			whoRuns: {
				title: "運営者",
				bodyPrefix: "Uptime は",
				founderName: "Sergio Xalambrí",
				bodySuffix:
					"が個人で開発・運営しています。その名前の後ろにサポートの当番表やオンコールチームはありません。1 人がコードを書き、デプロイし、メールに返信しています。",
				second:
					"これは良い面と悪い面の両方で知っておく価値があります。チェックの挙動についての質問は、それを書いた本人に届きます。一方で、その人が眠っている間に起きた問題は、目を覚ますまで待つことになります。",
			},

			/**
			 * Code-available under its own license terms: the repository is visible, so
			 * the claim is only that a reader can check the code.
			 */
			source: {
				title: "コードを読めます",
				bodyPrefix:
					"このサービスを動かしているコードは公開されています。チェックがどう分類されるか、保存される結果に何が含まれるか、通知がいつ送られるか — このページの記述は、信じるしかないものではなく確認できるものです: ",
				linkText: "GitHub の apps/uptime",
				bodySuffix: "。",
				caveat:
					"そこで見えるのはコードであって、今動いているデプロイそのものではありません。ご自身で確認できることが一つ増えるという話で、それ自体が保証ではありません。",
			},
			ownStatus: {
				title: "当サービス自身のステータスページ",
				bodyPrefix:
					"このサービスは、製品として提供しているものと同じ cron ジョブ監視を使って、自身についてのステータスページを公開しています：",
				linkText: "uptime.sergiodxa.com/status/uptime",
				bodySuffix: "。",
				scope:
					"そのページが扱う範囲は、名前から想像されるより狭いので、正確なところをお伝えします。サービスの内部で定期実行される各ジョブ——モニターの巡回、日次統計の夜間集計、保持期間切れデータの削除——は、完了時に報告を送ります。そのためこのページからは、それらの定期処理が予定どおり動いているかが分かります。サービス全体を外部から独立に監視するものではなく、アプリ本体と同じプラットフォーム上で動いているため、アプリを止めるほど広範囲の障害が起きれば、このページの報告も止まり得ます。",
			},
			whereChecksRun: {
				title: "チェックの実行場所",
				intro: "各モニターは、選択したリージョンからチェックされます。次の 9 つが利用できます。",
				hint: "リージョンは目安であり、約束ではありません。チェックは選んだリージョンの近くに配置されたインフラで実行されますが、プラットフォームの都合で別の場所に配置されることもあります。例外はヨーロッパの 2 リージョンで、こちらは EU に固定されており、希望ではなく確実な制約です。",
				timing:
					"チェックで記録される応答時間は、あなたのエンドポイントへのリクエストのみを測っており、その周辺で当社が行う処理は含みません。そのため、その数値はそのリージョンにいる人が体験するものと比較できるままです。",
			},
			incidents: {
				title: "インシデントの確定方法",
				classification:
					"すべてのチェックは 3 つの結果のいずれかで終わります。「停止」は、エンドポイントにまったく到達できなかった、期待したものとは異なるステータスで応答した、または設定したコンテンツチェックに失敗したことを意味します。「劣化」は、正しく応答したものの、設定したしきい値より遅かったことを意味します。「正常」は、すべてが一致したことを意味します。",
				noConfirmation:
					"最初の通知の前に、確認のための 2 回目のチェックは行いません。1 回の失敗したチェックだけで、モニターを停止と判定してアラートを送ります。これは意図的なトレードオフです——確認のための追加チェックを挟めば、本物のアラートがすべて 1 間隔分遅れます——が、その代わりに、たまたま一度ネットワークが不調だっただけでも受信箱に届き得ることを意味します。",
				falsePositivesIntro: "その代わりにノイズを抑えているのは、次の仕組みです。",
				infraFault: {
					label: "当社側の失敗をあなたの失敗にはしません。",
					body: "チェックを実行する当社のインフラ自体が失敗した場合、その結果は記録せず再試行します。当社側の不具合が、あなたの履歴の停止記録や受信箱のアラートになることはありません。",
				},
				yourThresholds: {
					label: "タイムアウトもしきい値もあなたのもの。",
					body: "タイムアウト、期待するステータス、劣化のしきい値はすべてあなたが設定します。そのため、チェックが遅いか失敗かは、あなたが与えた定義によってのみ判断されます。",
				},
				cooldown: {
					label: "再送には間隔があり、復旧の通知は必ず届きます。",
					body: "インシデントの最初のアラートは即座に送信されます。モニターがダウンし続けている間、再送はそのアラートのクールダウン（既定では 1 時間）の間隔で送られるため、長引く障害は沈黙せずに知らせ続けます。復旧すると、その旨をお知らせする通知がもう 1 通届きます。",
				},
				recovery: {
					label: "復旧の通知は、本当に失敗があったときだけ。",
					body: "復旧のメッセージは、モニターがそれ以前に失敗状態だった場合にのみ送られます。モニターの一番最初のチェックが、復旧したと名乗ることはありません。",
				},
				maintenance: {
					label: "メンテナンス期間中はアラートを抑止します。",
					body: "メンテナンス期間がモニターに適用されている間、その通知は完全にスキップされます。そのため、計画された作業で誰かを起こすことはありません。",
				},
				accounting: {
					label: "抑止された通知も報告します。",
					body: "インシデントが終わると、復旧のメッセージが、何件の通知を送り、何件を抑止したかを報告します。そのため、静かなインシデントと、失われたアラートを区別できます。",
				},
			},
			storage: {
				title: "保存するものと、保存しないもの",
				noBodies:
					"レスポンスの本文は一切保存しません。切り詰めても、ハッシュ化しても、サンプリングしてもいません。データベースのどこにも、そのための列自体が存在しません。",
				contentChecks:
					"レスポンスの本文をダウンロードするのは、そのモニターにコンテンツチェックを設定した場合のみです。設定した場合は、チェックの最中にメモリ上であなたのルールと照合し、リクエストの残りとともに破棄します。コンテンツチェックのないモニターは、本文を読むことがありません。",
				storedIntro: "保持しているものと、その期間は次のとおりです。",
				httpResults: {
					label: "個々の HTTP チェックの記録：",
					body: "返されたステータスコード、リクエストにかかった時間、終了した時刻。1 週間保持します。直近の表示と使用量の集計が読むのはこれだけです。",
				},
				dailyStats: {
					label: "日次統計：",
					body: "毎晩、前日のチェックがモニターごとに 1 行へ集計されます。この集計がアプリ内のすべての稼働状況グラフの裏にある長期履歴で、365 日間保持されます。",
				},
				otherResults: {
					label: "DNS と TCP のチェック記録：",
					body: "90 日間保持します。モニターの詳細ページや事後検証が直接読む履歴だからです。",
				},
				alertHistory: {
					label: "アラート履歴：",
					body: "送信した通知、送信に失敗した通知、意図的に抑止した通知のすべてを 90 日間保持します。何が伝えられ、何が伝えられなかったかを確認できます。",
				},
				cronPings: {
					label: "cron ジョブのチェックイン：",
					body: "365 日間保持します。それに付随して記録されるリクエスト元のアドレスとユーザーエージェントは 30 日後に消去され、チェックイン自体は残ります。",
				},
			},
			customerData: {
				title: "アカウントのデータ",
				bodyPrefix:
					"アカウント情報、決済の扱い、Cookie、そしてそれらすべてに対するあなたの権利については、",
				privacyLinkText: "プライバシーポリシー",
				bodySuffix:
					"が定めています。要約を二重に書くのではなく、そちらが正式な文書です。短く言えば、あなたのデータは販売されず、監視データはあなたのチームのものです。",
			},
			ourIncidents: {
				title: "Uptime 自身にインシデントが起きたとき",
				retries:
					"チェックはその場で実行するのではなくキューに入れられ、当社側の不具合で完了できなかったチェックは、記録せずに再試行されます。当社側の問題が、あなたのサービスの障害としてモニターの履歴に書き込まれることはありません。",
				gaps: "問題が長引けば、チェックは遅れるかスキップされます。スキップされたチェックは何も書き込まないため、その期間は、実際にはなかったダウンタイムではなく、データのない空白として履歴に現れます。数値は実際に実行されたチェックから計算されます。",
				missedAlerts:
					"理解しておく価値があるのは、その次にくる失敗の形です。当社の障害中にあなたのエンドポイントが停止した場合、アラートは遅れて届くか、まったく届かないことがあります。監視サービスは自身が停止している間はあなたに知らせられません。このサービスも例外ではありません。",
				noSlaPrefix:
					"当社はサービスレベル契約（SLA）を提供しておらず、自らを縛る可用性の数値も公表していません。",
				termsLinkText: "利用規約",
				noSlaSuffix:
					"にもそのとおり書かれており、このページがそれと違うことをひそかに言うことはありません。代わりにあるのは、上記のステータスページと、メールに返信する人間です。",
			},
		},
	},

	legal: {
		terms: {
			meta: {
				title: "利用規約 | Uptime",
				description: "Sergio Xalambrí が運営する稼働監視サービス Uptime の利用規約です。",
			},

			lastUpdated: "最終更新: 2026年2月11日",
			title: "利用規約",

			sections: {
				introduction: {
					title: "1. はじめに",
					body: "Uptime へようこそ。本利用規約は、Sergio Xalambrí が運営する稼働監視サービスのご利用について定めるものです。Uptime にアクセスまたは利用した時点で、本規約に同意したものとみなされます。",
				},
				serviceDescription: {
					title: "2. サービスの説明",
					body: "Uptime は、稼働監視と定期タスク監視のサービスを提供します。HTTP エンドポイント監視、DNS 監視、TCP ポート監視、SSL 証明書監視、cron ジョブ監視が含まれます。これらのサービスは、あなたのサービスや定期タスクの状態を把握するのに役立ちます。世界各地の複数のリージョンからエンドポイントを監視し、問題を検知したらお知らせします。",
				},
				accountTerms: {
					title: "3. アカウントに関する条件",
					first: "アカウントを作成する際は、正確かつ完全な情報を提供してください。",
					second:
						"アカウントの認証情報を安全に管理する責任、およびアカウントで行われたすべての操作についての責任は、あなたにあります。",
					third:
						"ご利用には、18歳以上であること、または組織を代表して本規約に同意する法的な権限があることが必要です。",
					fourth: "アカウントが不正に利用されていることに気づいた場合は、すぐにご連絡ください。",
				},
				acceptableUse: {
					title: "4. 利用上のルール",
					intro: "Uptime を利用するにあたり、次の行為を行わないことに同意していただきます。",
					first:
						"サービスを濫用したり、過度な負荷をかけたり、妨害したりすること。また、利用上限を回避しようとすること。",
					second:
						"自分が所有していない、または監視する権限のない URL やエンドポイントを監視すること。",
					third:
						"自分が所有していない、または監視する権限のない cron ジョブや定期タスクを監視すること。",
					fourth:
						"cron ジョブの ping エンドポイントを、正当な定期タスク監視以外の目的で使用すること。",
					fifth: "違法な目的、または許可されていない目的でサービスを利用すること。",
					sixth: "当方のシステムや他の利用者のアカウントに不正にアクセスしようとすること。",
					seventh: "書面による同意なくサービスを再販または再配布すること。",
				},
				paymentTerms: {
					title: "5. 支払いについて",
					first:
						"Uptime は従量課金制です。設定したモニターの数とチェック頻度に応じて料金が決まります。",
					second: "サブスクリプションの管理と決済は Polar を通じて行われます。",
					third: "解約した場合、サブスクリプションの未使用分については日割りで返金します。",
					fourth:
						"30日前の通知をもって価格を変更する場合があります。価格変更後も利用を続けた場合は、変更に同意したものとみなされます。",
				},
				dataAndPrivacy: {
					title: "6. データとプライバシー",
					firstPrefix: "Uptime のご利用には、データの収集・利用・保護の方法を説明した",
					firstLinkText: "プライバシーポリシー",
					firstSuffix: "も適用されます。",
					second:
						"監視データは365日間保持されます。この期間を過ぎた履歴データは自動的に削除されます。",
					third:
						"データの削除はいつでもご依頼いただけます。アカウントを解約した場合、データは30日以内に削除されます。",
				},
				serviceAvailability: {
					title: "7. サービスの可用性",
					first:
						"99.9% の可用性を目標としていますが、これはあくまで目標であり、保証ではありません。金銭的な補償を伴うサービスレベル契約 (SLA) は提供していません。",
					second:
						"計画的なメンテナンスは、可能な限り余裕をもって事前にお知らせします。緊急のメンテナンスは予告なく行うことがあります。",
					third:
						"計画の有無にかかわらず、サービスの停止によって生じたダウンタイム、データの消失、損害について、当方は責任を負いません。",
				},
				limitationOfLiability: {
					title: "8. 責任の制限",
					first:
						"Uptime は「現状のまま」「利用可能な範囲で」提供され、明示・黙示を問わずいかなる保証も行いません。",
					second:
						"監視対象のエンドポイントで発生するすべての停止を検知できることは保証できません。監視は、ネットワークの状況など当方が制御できない要因の影響を受けます。",
					third:
						"サービスの利用に起因する請求について当方が負う責任の総額は、その請求より前の12か月間にお支払いいただいた金額を上限とします。",
					fourth:
						"間接的、付随的、特別、結果的、または懲罰的な損害について、当方は責任を負いません。",
				},
				termination: {
					title: "9. 解約と終了",
					first:
						"アカウントはいつでも、アカウント設定から、またはご連絡いただくことで解約できます。",
					second:
						"本規約に違反した場合、またはその他の理由がある場合には、相応の予告をしたうえでアカウントを停止または終了することがあります。",
					third: "終了後はサービスを利用できなくなり、データは30日以内に削除されます。",
				},
				changesToTerms: {
					title: "10. 規約の変更",
					body: "本利用規約は随時更新することがあります。重要な変更がある場合は、メールまたはサービス内でお知らせします。変更の発効後も Uptime の利用を続けた場合は、変更後の規約に同意したものとみなされます。",
				},
				contact: {
					title: "11. お問い合わせ",
					prefix: "本利用規約についてご不明な点がありましたら、次のアドレスまでご連絡ください: ",
					email: "hello@sergiodxa.com",
				},
			},
		},
		privacy: {
			meta: {
				title: "プライバシーポリシー | Uptime",
				description:
					"Uptime のプライバシーポリシー。稼働監視サービスのご利用にあたり、データをどのように収集・利用・保護しているかをご説明します。",
			},

			lastUpdated: "最終更新: 2026年8月2日",
			title: "プライバシーポリシー",

			sections: {
				introduction: {
					title: "1. はじめに",
					first:
						"本プライバシーポリシーでは、Sergio Xalambrí が運営する Uptime (以下「当方」) が、稼働監視サービスのご利用にあたって、あなたの個人情報をどのように収集・利用・保護しているかを説明します。",
					second:
						"本ポリシーは当サービスのすべての利用者に適用され、ウェブサイトおよび監視プラットフォームを通じて収集されるデータを対象とします。",
				},
				dataCollected: {
					title: "2. 収集するデータ",
					accountData: {
						title: "アカウント情報",
						body: "GitHub 認証でサインアップすると、GitHub のプロフィールからメールアドレスと表示名を取得します。",
					},
					monitoringData: {
						title: "監視データ",
						body: "作成したモニターに関するデータを収集します。監視対象として指定した URL、応答時間、HTTP ステータスコード、稼働・停止のイベントなどが含まれます。",
					},
					cronJobData: {
						title: "cron ジョブの監視データ",
						intro: "cron ジョブ (定期タスク) の監視では、次のデータを収集します。",
						first: "ping のタイムスタンプ (定期タスクが完了を報告した時刻)",
						second: "ping リクエストの送信元 IP アドレス",
						third: "ping リクエストのユーザーエージェント文字列",
						fourth: "スケジュールの設定 (cron 式、タイムゾーン、猶予時間)",
						outro:
							"これらのデータは、定期タスクが時間どおりに実行されているかを把握するのに役立ち、想定された ping が届かないときにお知らせするために使われます。",
					},
					usageData: {
						title: "利用データ",
						body: "ページビュー、機能の利用状況、エラーログなど、サービスの使われ方に関する分析データとログを収集します。",
					},
					paymentData: {
						title: "決済情報",
						body: "決済処理は Polar が行います。クレジットカード情報を当方が保存することはありません。Polar からは、サブスクリプションの状態と請求履歴の確認情報のみを受け取ります。",
					},
				},
				dataUsage: {
					title: "3. データの利用目的",
					first: {
						label: "監視サービスを提供するため：",
						body: "指定された URL を監視し、その可用性を記録するためにデータを利用します。",
					},
					second: {
						label: "アラートや通知を送るため：",
						body: "ダウンタイムのアラートやステータスの通知を送るために、メールアドレスを利用します。",
					},
					third: {
						label: "サービスを改善するため：",
						body: "利用状況の傾向を分析し、機能の改善や不具合の修正に役立てます。",
					},
					fourth: {
						label: "ご連絡するため：",
						body: "サービスの更新情報、セキュリティに関するお知らせ、サポートのメッセージをお送りすることがあります。",
					},
				},
				dataSharing: {
					title: "4. データの共有",
					noSell: "個人データを販売することはありません。",
					intro: "Uptime の運営を支える次の外部サービスとデータを共有しています。",
					first: {
						label: "Cloudflare：",
						body: "インフラ、ホスティング、コンテンツ配信、メール配信",
					},
					second: { label: "Polar：", body: "決済処理とサブスクリプションの管理" },
					third: { label: "GitHub：", body: "認証" },
					outro:
						"法令で求められる場合、または当方の権利や利用者の安全を守るために必要な場合には、データを開示することがあります。",
				},
				dataRetention: {
					title: "5. データの保持期間",
					first: { label: "監視データ：", body: "収集から365日間" },
					second: { label: "アカウント情報：", body: "アカウントを削除するまで" },
					third: { label: "ログ：", body: "30日間" },
				},
				rights: {
					title: "6. あなたの権利 (GDPR)",
					intro: "EU 一般データ保護規則 (GDPR) にもとづき、あなたには次の権利があります。",
					first: {
						label: "データへのアクセス：",
						body: "当方が保持しているあなたの個人データの写しを請求できます",
					},
					second: {
						label: "データの訂正：",
						body: "正確でない個人データの訂正を請求できます",
					},
					third: { label: "データの削除：", body: "個人データの削除を請求できます" },
					fourth: { label: "データの持ち出し：", body: "持ち運べる形式でデータを受け取れます" },
					fifth: {
						label: "処理への異議：",
						body: "特定の種類のデータ処理に異議を申し立てられます",
					},
					outro: "これらの権利を行使したい場合は、下記のメールアドレスまでご連絡ください。",
				},
				security: {
					title: "7. セキュリティ",
					intro: "データを守るために、次のような対策を講じています。",
					first: {
						label: "通信の暗号化：",
						body: "すべてのデータは HTTPS/TLS で送信されます",
					},
					second: { label: "保存データの暗号化：", body: "保存したデータは暗号化しています" },
					third: {
						label: "アクセス制御：",
						body: "厳格なアクセス制御により、データに触れられる範囲を限定しています",
					},
					fourth: {
						label: "定期的なセキュリティの見直し：",
						body: "セキュリティ対策を定期的に見直しています",
					},
				},
				cookies: {
					title: "8. Cookie",
					intro: "サービスの動作に必要な最小限の Cookie だけを使用しています。",
					first: {
						label: "セッション Cookie：",
						body: "認証とログイン状態の維持に使用します",
					},
					outro:
						"トラッキング Cookie、第三者の広告 Cookie、マーケティング目的の Cookie は一切使用していません。",
				},
				turnstile: {
					title: "9. ボット対策",
					first:
						"アカウントがなくても誰でも URL を確認できる公開ページは、Cloudflare Turnstile で保護されています。人間とボットを見分けて、無料の確認機能が自動化されたトラフィックで使い果たされないようにするためのものです。",
					second:
						"そのために、Cloudflare はあなたの IP アドレスとブラウザに関する情報を受け取り、確認に成功したことを覚えておくためにブラウザにトークンを保存する場合があります。",
					third:
						"Turnstile が動作するのはその公開ページだけです。ログイン後のアプリでは一切使用していません。",
					referencePrefix: "Cloudflare がそのデータをどのように扱うかについては、Cloudflare の",
					referenceLinkText: "Turnstile プライバシー補遺",
					referenceSuffix: "をご覧ください。",
				},
				childrensPrivacy: {
					title: "10. 子どものプライバシー",
					body: "Uptime は18歳未満の方の利用を想定していません。18歳未満の子どもから個人情報を意図的に収集することはありません。",
				},
				internationalTransfers: {
					title: "11. データの国外移転",
					first:
						"データは Cloudflare のグローバルネットワークを介して処理されることがあります。EU にお住まいの場合、データが米国に移転され、そこで処理されることがあります。",
					second:
						"GDPR の要件に沿ってデータが保護されるよう、Cloudflare の標準契約条項をはじめとする適切な保護措置を利用しています。",
				},
				changesToPolicy: {
					title: "12. 本ポリシーの変更",
					first:
						"本プライバシーポリシーは随時更新することがあります。重要な変更がある場合は、新しいポリシーをこのページに掲載し、「最終更新」の日付を更新してお知らせします。",
					second: "大きな変更については、アカウントをお持ちの方にはメールでもお知らせします。",
				},
				contact: {
					title: "13. お問い合わせ",
					body: "本プライバシーポリシーについてのご質問や、データに関する権利の行使をご希望の場合は、次のアドレスまでご連絡ください。",
					email: "hello+privacy@sergiodxa.com",
				},
			},
		},
	},

	notFound: {
		title: "ページが見つかりません",
		description: "お探しのページは存在しないか、移動された可能性があります。",
		goBackHome: "ホームに戻る",
	},

	errors: {
		backHome: "ホームに戻る",
	},

	app: {
		/** A signed-in page's document title reads "Team · Page", so a tab names its team first. */
		titles: {
			dashboard: "{$team} · ダッシュボード",
			httpMonitors: "{$team} · HTTPモニター",
			dnsMonitors: "{$team} · DNSモニター",
			tcpMonitors: "{$team} · TCPモニター",
			apiKeys: "{$team} · APIキー",
			billing: "{$team} · 請求",
			record: "{$team} · {$name}",
		},

		/**
		 * A destructive confirmation names the record it removes, and its button repeats the
		 * verb of the control that opened it.
		 */
		confirm: {
			deleteMonitor: { title: "モニター「{$name}」を削除しますか？", action: "モニターを削除" },
			deleteDnsMonitor: { title: "DNSモニター「{$name}」を削除しますか？" },
			deleteTcpMonitor: { title: "TCPモニター「{$name}」を削除しますか？" },
			deleteCronJob: { title: "Cronジョブ「{$name}」を削除しますか？" },
			deleteFlowMonitor: {
				title: "フローモニター「{$name}」を削除しますか？",
				action: "フローモニターを削除",
			},
			deleteAlert: { title: "アラート「{$name}」を削除しますか？" },
			deleteMaintenance: { title: "メンテナンス期間「{$name}」を削除しますか？" },
			deleteStatusPage: {
				title: "ステータスページ「{$name}」を削除しますか？",
				action: "ステータスページを削除",
			},
			deleteApiKey: {
				title: "APIキー「{$name}」を削除しますか？",
				description:
					"このキーを使っているものはすぐにアクセスできなくなります。元に戻すことはできません。",
			},
			deleteContentCheck: {
				title: "コンテンツチェック「{$value}」を削除しますか？",
				description: "モニターはレスポンス内でこれを確認しなくなります。元に戻すことはできません。",
				action: "コンテンツチェックを削除",
			},
		},

		meta: {
			title: "Uptime by Sergio Xalambrí",
			description: "開発者向けのシンプルで信頼性の高いUptime監視",
		},

		layout: {
			filters: {
				options: "表示",
				filters: "フィルター",
				apply: "適用",
				is: "が次の値",
				isAnyOf: "が次のいずれか",
				clear: "フィルターをクリア",
				remove: "解除",
			},
			palette: {
				title: "コマンドメニュー",
				open: "コマンドメニューを開く",
				placeholder: "ページを検索、またはコマンドを実行…",
				recent: "最近",
				noResults: "次の結果はありません:",
				noResultsHint:
					"「アラート」のようなページ名や「モニターを作成」のようなコマンドを試してください。",
				results: "\\{count\\} 件の結果",
				back: "戻る",
				close: "閉じる",
				trigger: "検索または移動…",
				groups: { navigate: "移動", create: "作成", team: "チーム" },
				switchTeam: "チームを切り替え…",
				switchTeamPlaceholder: "チームを検索…",
				alertHistory: "アラート履歴",
				create: {
					http: "HTTP モニターを作成",
					dns: "DNS モニターを作成",
					tcp: "TCP モニターを作成",
					flow: "フローモニターを作成",
					cron: "Cron ジョブを作成",
					alert: "アラートを作成",
					statusPage: "ステータスページを作成",
					maintenance: "メンテナンスを予定",
				},
			},
			help: {
				title: "キーボードショートカット",
				description: "このページで使えるすべてのキー。",
				close: "閉じる",
				or: "または",
				open: "キーボードショートカットを表示",
				general: "一般",
				other: "その他",
				trigger: "キーボードショートカット",
			},
			attention: "{$count} 件に対応が必要",
			keys: {
				group: "リスト",
				next: "次の行",
				previous: "前の行",
				open: "行を開く",
				toggle: "行を選択",
				search: "リストを検索",
				selected: "行を選択しました",
				deselected: "行の選択を解除しました",
			},
			shell: {
				nav: "メイン",
				skip: "コンテンツへスキップ",
				menu: "ナビゲーションを開く",
				close: "ナビゲーションを閉じる",
				collapse: "サイドバーを折りたたむ",
				groups: { monitors: "モニター", respond: "対応", team: "チーム" },
			},
			sidebar: {
				teamPicker: { label: "チームを選択" },
				userMenu: { label: "ユーザーメニュー" },

				navigation: {
					items: {
						reports: "レポート",
						dashboard: "ダッシュボード",
						alerts: "アラート",
						maintenance: "メンテナンス",
						monitors: "モニター",
						httpMonitors: "HTTPモニター",
						statusPages: "ステータスページ",
						tcpMonitors: "TCPモニター",
						dnsMonitors: "DNSモニター",
						flowMonitors: "フローモニター",
						cronJobs: "Cronジョブ",
						settings: "設定",
						billing: "請求",
						domains: "ドメイン",
						members: "メンバー",
						team: "チーム",
						docs: "ドキュメント",
						apiKeys: "APIキー",
					},
				},

				account: {
					title: "アカウント",
					overview: "概要",
					teams: "チーム一覧",
					manage: "アカウントを管理",
					signOut: "ログアウト",
				},
			},
			breadcrumbs: { label: "パンくずリスト" },
			toasts: {
				region: "通知",
				dismiss: "閉じる",
			},
		},

		errors: {
			notFound: {
				title: "404 見つかりません",
				description: "お探しのチームは存在しません。",
			},
		},
	},

	monitorDetail: {
		header: {
			region: "{$emoji} {$code}",
		},
		stats: {
			title: "統計",
			uptime: "Uptime",
			totalChecks: "総チェック数",
			lastCheck: "最終チェック",
			neverRan: "N/A",
		},

		actions: {
			refresh: "更新",
			delete: {
				confirm: "このモニターを削除してもよろしいですか？",
				cta: "モニターを削除",
			},
		},
	},

	monitorList: {
		header: {
			title: "Uptimeモニター",
			cta: "モニターを作成",
			subscribe: "モニターが一時停止されています。監視を続けるにはサブスクリプションが必要です",
		},
	},

	statusPage: {
		banner: {
			operational: "すべてのシステムが正常に稼働中",
			degraded: "部分的なシステム障害",
			down: "重大なシステム障害",
		},
		status: {
			operational: "稼働中",
			degraded: "低下",
			down: "ダウン",
			unknown: "不明",
		},
		uptimeBar: {
			daysAgo: "90日前",
			today: "今日",
			legend: {
				full: "100%",
				partial: "一部",
				down: "ダウン",
				noData: "データなし",
			},
			tooltip: {
				uptime: "{$percentage}% 稼働率",
				noData: "データなし",
			},
		},
		cronJobs: {
			title: "スケジュールされたジョブ",
			lastPing: "最終Ping",
			never: "なし",
			schedule: "スケジュール",
		},
		empty: {
			description: "このステータスページにはサービスが設定されていません。",
		},
		footer: {
			lastUpdated: "最終更新: {$date}",
			poweredBy: "Uptime提供",
		},
		error: {
			title: "ステータスページが見つかりません",
			description: "お探しのステータスページは存在しないか、公開されていません。",
			goHome: "ホームページへ",
		},
		dns: {
			coverage: "このドメインで追跡中のすべての DNS レコード",
		},
		maintenance: {
			title: "予定されたメンテナンス",
			none: "予定されたメンテナンスはありません。",
			inProgress: "実施中",
			when: "{$range} UTC",
			affects: "影響範囲: {$services}",
			addToCalendar: "カレンダーに追加",
			subscribe: "メンテナンスをカレンダーで受け取る:",
			subscribeCalendar: "購読する",
			subscribeGoogle: "Google カレンダーに追加",
			feedUrl: "カレンダーフィードの URL",
			calendarName: "{$title} のメンテナンス",
		},
	},

	contentMonitoring: {
		title: "コンテンツ監視",
		description:
			"特定のキーワードやパターンのレスポンスコンテンツをチェックします。いずれかのチェックが通らない場合、モニターは失敗となります。",
		empty:
			"コンテンツチェックが設定されていません。レスポンス内の特定のキーワードやパターンを監視するためのチェックを追加してください。",
		addButton: "コンテンツチェックを追加",

		form: {
			title: "チェックを追加",
			description: "各チェックはピングごとにレスポンス本文に対して実行されます。",
			checkType: {
				label: "チェックタイプ",
				description: "レスポンスコンテンツのマッチング方法を選択",
				options: {
					contains: "含む",
					notContains: "含まない",
					regex: "正規表現パターン",
				},
			},
			value: {
				label: "値",
				placeholder: "キーワードまたはパターンを入力",
				description: "チェックするテキストまたは正規表現パターン",
			},
			caseSensitive: "大文字小文字を区別",
			cancel: "キャンセル",
			add: "チェックを追加",
		},

		item: {
			type: "タイプ",
			status: "ステータス",
			caseSensitive: "大文字小文字を区別",
			enabled: "有効",
			disabled: "無効",
			yes: "はい",
			no: "いいえ",
			delete: "削除",
		},

		types: {
			contains: "含む",
			notContains: "含まない",
			regex: "正規表現",
		},
	},

	auth: {
		error: {
			title: "認証エラー",
			errorCode: "エラーコード: {$code}",
			description: "説明: {$description}",
			uri: "URI:",
			tryAgain: "もう一度お試しいただくか、問題が解決しない場合はサポートにお問い合わせください。",

			signInFailedTitle: "サインインに失敗しました",
			signInFailedGeneric: "サインインを完了できませんでした。もう一度お試しください。",
			missingIdToken: "IDプロバイダーがIDトークンを返しませんでした。",
		},
	},

	dashboard: {
		header: {
			title: "Uptimeモニター",
			cta: "モニターを作成",
			subscribe: "モニターが一時停止されています。監視を続けるにはサブスクリプションが必要です",
		},

		monitor: {
			stats: {
				title: "統計",
				uptime: "Uptime",
				totalChecks: "総チェック数",
				lastCheck: "最終チェック",
				neverRan: "N/A",
			},

			actions: {
				refresh: "更新",
				delete: {
					confirm: "このモニターを削除してもよろしいですか？",
					cta: "モニターを削除",
				},
			},
		},
	},

	createMonitor: {
		title: "新しいモニターを作成",
		fields: {
			name: {
				label: "モニター名",
				placeholder: "ランディングページ",
				description: "モニターの説明的な名前。",
			},
			url: {
				label: "監視するURL",
				placeholder: "https://example.com/healthcheck",
				description: "監視したいサービスのURL。",
			},
			method: {
				label: "リクエストメソッド",
				placeholder: "HEAD",
				description: "リクエストに使用するHTTPメソッド。",
			},
			status: {
				label: "期待されるステータスコード",
				placeholder: "200",
				description: "受信を期待するHTTPステータスコード。",
			},
			interval: {
				label: "チェック間隔",
				placeholder: "60",
				description: "秒単位の間隔。最小は60秒です。",
			},
			visibility: {
				label: "公開設定",
				description: "公開モニターは誰とでも共有できます。",
				options: { public: "公開", private: "非公開" },
			},
			region: {
				label: "リージョン",
				description: "pingが実行されるリージョン。",
				placeholder: "wnam",
				options: {
					afr: "{$emoji} アフリカ",
					apac: "{$emoji} アジア太平洋",
					eeur: "{$emoji} 東ヨーロッパ",
					enam: "{$emoji} 東北アメリカ",
					me: "{$emoji} 中東",
					oc: "{$emoji} オセアニア",
					sam: "{$emoji} 南アメリカ",
					weur: "{$emoji} 西ヨーロッパ",
					wnam: "{$emoji} 西北アメリカ",
				},
			},
		},
		cta: "モニターを作成",
	},

	emails: {
		accountDeleted: {
			subject: "Uptimeアカウントを削除しました",
			preview: "アカウントとそのデータを削除しました。",
			heading: "アカウントを削除しました",
			body: "Uptimeアカウントの削除をご依頼いただき、削除を完了しました。各種設定と、あなただけが参加していたチームは、モニター、アラート、ステータスページとともに失われました。他の人と共有していた所有チームは、そのメンバーの1名に引き継がれました。サブスクリプションは解約されました。",
			retained: {
				intro: "削除できなかったものがいくつかありますので、状況を正確にお伝えしておきます：",
				billing:
					"決済プロバイダーが保持している請求書と支払い記録。税法により保管が義務付けられており、データ保護法もその理由での保管を認めています。",
				analytics:
					"分析ストアに保存されたモニターのチェック結果。追記専用のため、レコードを削除する手段はなく、保持期間の満了で消えるのを待つしかありません。",
				logs: "サーバーのリクエストログも同じ理由です。保持期間の満了で消えるまで、前倒しで削除することはできません。",
				identity:
					"サインインに使われるID情報そのもの。これは当サービスではなく、サインインに使用したIDプロバイダーが保持しています。",
			},
			address:
				"このメールアドレスは、このメッセージをお送りするためだけに保存していました。こちらも今削除しました。",
			footer:
				"このメールは、Uptimeアカウントの削除をご依頼いただいたため送信されました。このアドレスに今後メールが送られることはありません。",
		},

		teamHandedOver: {
			subject: "Uptimeの{$team}の所有者になりました",
			preview: "所有者がアカウントを削除したため、あなたが新しい所有者になりました。",
			heading: "{$team}の所有者になりました",
			body: "{$team}の所有者がUptimeアカウントを削除したため、チームはあなたに引き継がれました。モニター、履歴、アラート、ステータスページ、メンバーはすべてそのまま残っています。",
			paused:
				"定期チェックは、以前の所有者のサブスクリプションで支払われていたため、一時停止しています。あなたがサブスクリプションに登録すると再開します。",
			running:
				"チェックはあなたのサブスクリプションで引き続き実行されるため、今後はあなたの料金に含まれます。",
			subscribe: "サブスクリプションに登録",
			open: "チームを開く",
			footer: "このメールは、あなたがUptimeの{$team}のメンバーであるため送信されました。",
		},

		teamInvite: {
			subject: "Uptimeの{$team}に招待されました",
			preview: "Uptimeで{$team}に参加",
			heading: "{$team}に招待されました",
			body: "{$team}はUptimeを使ってサービスを監視しています。招待を承認してチームに参加してください。",
			action: "招待を承認",
			footer:
				"このメールは、Uptimeでどなたかがあなたをチームに招待したため送信されました。心当たりがない場合は、このメッセージを無視してください。",
		},

		alert: {
			subject: "[Uptimeアラート] {$monitor}：{$status}",
			preview: "{$monitor}：{$status}",
			heading: "{$monitor}：{$status}",
			action: "ダッシュボードを開く",
			incidentCooldown:
				"このインシデントの通知：{$sent}件送信、{$suppressed}件はアラートのクールダウンにより保留されました。",
			footer:
				"このメールは、チームのアラートのいずれかがこのイベントに一致したため送信されました。",

			status: {
				up: "復旧",
				down: "ダウン",
				degraded: "低下",
			},

			fields: {
				monitor: "モニター",
				status: "ステータス",
				time: "時刻",
				url: "URL",
				responseStatus: "応答ステータス",
				responseTime: "応答時間",
				domain: "ドメイン",
				endpoint: "エンドポイント",
				schedule: "スケジュール",
				lastPing: "最終Ping",
				nextExpected: "次回予定",
				hostname: "ホスト名",
				expiresAt: "有効期限",
				records: "レコード",
				findings: "変更点",
				tests: "テスト",
				failedTest: "失敗したテスト",
				failureDetail: "失敗の内容",
				duration: "所要時間",
				registrar: "レジストラ",
				eppStatuses: "レジストリのステータス",
			},

			values: {
				none: "—",
				never: "なし",
				monitor: "{$name}（{$type}）",
				responseStatus: "{$actual}（期待値：{$expected}）",
				milliseconds: "{$value}ms",
				endpoint: "{$host}:{$port :string}",
				schedule: "{$expression}（{$timezone}）",
				dnsRecordCounts: "消失 {$missing} 件、変更 {$changed} 件、新規 {$new} 件",

				/** One finding, written out per outcome so each reads as its own sentence. */
				dnsFinding: {
					missing: "解決しなくなりました：{$name} {$type} {$value}",
					changed: "現在の解決先：{$name} {$type} {$value}",
					new: "新たに確認：{$name} {$type} {$value}",
				},

				dnsMoreFindings: "…ほか {$count} 件",
				flowTests: "{$total}件中{$passed}件成功",
				flowFailedTest: "{$title}（{$line :string}行目）",
			},

			/** Said only where it applies: what a DNS diff means, not what it found. */
			dns: {
				recordSetEditNote:
					"複数の値を持つレコードセットには、DNS 上でレコードごとの識別子がありません。そのため、セット内の値を変更すると「解決しなくなったレコード 1 件」と「新規レコード 1 件」として報告されます。",
				newRecordsNote:
					"新たに確認されたレコードはまだ監視していません。想定どおりのものはモニターを開いて承認するか、DNS を修正してください。",
			},
		},

		teamDigest: {
			action: "ダッシュボードを開く",
			footer: "このメールは、あなたがUptimeの{$team}のメンバーであるため送信されました。",
			manageAction: "受け取るメールを選ぶ",

			status: {
				up: "正常",
				degraded: "低下",
				down: "ダウン",
				noData: "未チェック",
			},

			types: {
				http: "HTTP",
				dns: "DNS",
				tcp: "TCP",
				cron: "Cronジョブ",
				flow: "フロー",
			},

			columns: {
				monitor: "モニター",
				status: "ステータス",
				uptime: "稼働率",
			},

			values: {
				none: "—",
				percentage: "{$value}%",
			},

			bar: {
				uptime: "稼働率{$value}%",
				legend: {
					up: "正常",
					degraded: "低下",
					down: "ダウン",
					noData: "データなし",
				},
			},

			daily: {
				subject:
					".input {$count :number}\n.match $count\n* {{{$team}：昨日はモニター{$count}件中{$up}件が正常}}",
				subjectAll:
					".input {$count :number}\n.match $count\n* {{{$team}：昨日はモニター{$count}件すべてが正常}}",
				preview: "{$team}の直近1日分のチェック結果",
				heading: "昨日の{$team}",
				summaryAll:
					".input {$count :number}\n.match $count\n* {{{$date}はモニター{$count}件すべてが正常でした。}}",
				summary:
					".input {$count :number}\n.match $count\n* {{{$date}はモニター{$count}件中{$up}件が正常でした。}}",
			},

			traces: {
				heading: "Performance トレースの準備ができました",
				summary:
					".input {$count :number}\n.match $count\n* {{昨日 {$count} 件のフローが Performance トレースを記録しました。7 日以内にダウンロードしてください。}}",
				download: "{$monitor} のトレースをダウンロード",
			},

			weekly: {
				subject:
					".input {$count :number}\n.match $count\n* {{{$team}：1週間でモニター{$count}件中{$up}件が正常}}",
				subjectAll:
					".input {$count :number}\n.match $count\n* {{{$team}：1週間でモニター{$count}件すべてが正常}}",
				preview: "{$team}の過去7日間のチェック結果",
				heading: "過去7日間の{$team}",
				summaryAll:
					".input {$count :number}\n.match $count\n* {{モニター{$count}件すべてが毎日正常でした。}}",
				summary:
					".input {$count :number}\n.match $count\n* {{モニター{$count}件中{$up}件が毎日正常でした。}}",
			},
		},

		trial: {
			stopAction: "配信を停止する",

			/**
			 * The report page every per-target trial report links, shared because the wrap-up and the
			 * repeat-submission answer point at the same page with the same sentence.
			 */
			reportLink: {
				body: "このレポートは、後から開いたり共有したりできるリンクでもご覧いただけます。",
				action: "オンラインで見る",
			},
			stop: "1回のクリックで、監視をご依頼いただいたすべてのURLのチェックを終了し、メールアドレスとデータを削除します。またいつでも当サイトからやり直せます。",

			status: {
				up: "正常",
				degraded: "低下",
				down: "ダウン",
			},

			fields: {
				url: "URL",
				status: "ステータス",
				previousStatus: "以前のステータス",
				responseStatus: "応答ステータス",
				responseTime: "応答時間",
				checkedAt: "チェック時刻",
				changedAt: "変化した時刻",
				checks: "実行したチェック数",
				uptime: "稼働率",
				slowest: "最も遅い応答",
			},

			values: {
				none: "—",
				milliseconds: "{$value}ms",
				percentage: "{$value}%",
			},

			bar: {
				uptime: "稼働率{$value}%",
				legend: {
					up: "正常",
					degraded: "低下",
					down: "ダウン",
					noData: "データなし",
				},
			},

			confirmation: {
				subject: "{$url}を1時間ごとにチェックしています",
				preview: "{$url}の1時間ごとのチェックを開始しました",
				heading: "{$url}を1時間ごとにチェックしています",
				body: "こちらが今実行されたチェックの結果です。{$until}まで同じチェックを1時間ごとに実行し、結果が変化したらメールでお知らせします。1日1回、まとめもお送りします。",
				footer: "このメールは、当サイトからこのURLのチェックをご依頼いただいたため送信されました。",
			},

			change: {
				subject: "{$url}：{$status}",
				preview: "{$url}：{$status}",
				heading: "{$url}：{$status}",
				body: "{$time}の定時チェックが、直前のチェックとは異なる結果を返しました。",
				footer: "このメールは、このURLを1週間監視するようご依頼いただいたため送信されました。",
			},

			daily: {
				subject: "日次レポート：{$url}",
				subjectMany: "日次レポート：{$total}件のURL",
				preview: "{$url}の過去24時間のチェック結果",
				previewMany: "{$total}件のURLの過去24時間のチェック結果",
				heading: "過去24時間の{$url}",
				headingMany: "過去24時間の{$total}件のURL",
				summaryAll: "最後のチェックでは{$total}件すべてが正常でした。",
				summary: "最後のチェックでは{$total}件中{$up}件が正常でした。",
				target: "{$url} — {$status}",
				rangeStart: "24時間前",
				rangeEnd: "現在",
				footer: "このメールは、当サイトからこれらのチェックをご依頼いただいたため送信されました。",
			},

			weekly: {
				subject: "7日間レポート：{$url}",
				preview: "{$url}の1週間分のチェック結果",
				heading: "過去7日間の{$url}",
				rangeStart: "7日前",
				rangeEnd: "今日",
				closing: "7日目が終わりましたので、{$url}の無料チェックはここで終了します。",
				action: "このURLのチェックを続ける",
				footer:
					"このメールは、このURLを1週間監視するようご依頼いただいたため送信されました。これが最後のメールです。",
			},

			repeat: {
				subject: "{$url}のこれまでのチェック結果",
				preview: "{$url}ですでに実施したチェックの結果",
				heading: "{$url}はすでにチェック中です",
				intro:
					"{$since}に{$url}の監視をご依頼いただきました。これまでのチェックで分かったことをお伝えします。",
				rangeStart: "1日目",
				rangeEnd: "7日目",
				closing:
					"1つのURLにつき無料の1週間は30日ごとに1回のため、今回のお申し込みでは新しく開始していません。{$url}のチェックを続けるには、お好きな間隔で実行でき、変化があればすぐにお知らせするUptimeをご利用ください。",
				action: "このURLのチェックを続ける",
				footer:
					"このメールは、当サイトでこのURLをお送りいただき、すでにレポートがあったため送信されました。",
			},
		},
	},

	components: {
		copyButton: {
			label: "コピー",
			copied: "コピーしました！",
		},

		selectAll: {
			select: "すべて選択",
			clear: "選択を解除",
		},

		/**
		 * The scope picker, shared by the alert and maintenance-window forms. A monitor type
		 * is named the same wherever it is offered, so the option copy lives here once; the
		 * sentence describing what narrowing does to a given form stays on that form's page.
		 */
		monitorScope: {
			label: "対象範囲",
			teamWide: "チーム全体（すべてのモニター）",
			unknownMonitor: "すでに存在しないモニター",
			types: {
				http: "HTTP モニター",
				dns: "DNS モニター",
				tcp: "TCP モニター",
				cron: "Cron ジョブ",
				flow: "フローモニター",
			},
			allOfType: {
				http: "すべての HTTP モニター",
				dns: "すべての DNS モニター",
				tcp: "すべての TCP モニター",
				cron: "すべての Cron ジョブ",
				flow: "すべてのフローモニター",
			},
		},
	},

	cron: {
		error: {
			empty: "cron 式を入力してください。",
			"field-count": "cron 式には「分・時・日・月・曜日」の 5 つのフィールドが必要です。",
			"seconds-not-supported":
				"秒は指定できません。分から始まる 5 フィールド形式を使用してください。",
			"unknown-macro":
				"その省略形は使用できません。@hourly、@daily、@weekly、@monthly、@yearly のいずれかを使用してください。",
			syntax: "いずれかのフィールドが値・範囲・リスト・間隔のいずれでもありません。",
			"unknown-name":
				"月または曜日の名前を認識できません。JAN や MON のような 3 文字の略称を使用してください。",
			"out-of-range": "いずれかの値がそのフィールドで許可された範囲を超えています。",
			"reversed-range": "範囲の開始が終了より後になっています。",
			"invalid-step": "間隔は 0 より大きい整数で指定してください。",
			"impossible-date": "指定された月にその日は存在しません。",
		},
	},

	schedule: {
		interval: {
			minute: ".input {$count :number}\n.match $count\n* {{{$count} 分ごと}}",
			hour: ".input {$count :number}\n.match $count\n* {{{$count} 時間ごと}}",
		},
		hourly: {
			onTheHour: "毎時",
			atMinutes: "毎時 {$minutes} 分",
		},
		daily: "毎日 {$times}",
		weekly: "毎週{$days} {$times}",
		monthly: "毎月 {$days} 日 {$times}",
		yearly: "毎年 {$months}{$days} 日 {$times}",
		expression: "カスタムスケジュール ({$expression})",
	},

	actions: {
		checks: {
			queued: "「{$name}」のチェックをキューに追加しました。",
			subscriptionRequired: "チェックを実行するには有効なサブスクリプションが必要です。",
		},

		/** Shared by every action that sends to an address its form accepted. */
		emailAddress: {
			noMailServer:
				"{$domain} はメールを受信できません。アドレスを確認して、もう一度お試しください。",
		},

		addDomain: {
			errors: {
				generic: "エラーが発生しました。",
				notAllowed: "このチームにドメインを追加する権限がありません。",
				alreadyExists: "{$hostname}は{$verifiedAt}に追加されました。",
				invalidHostname: "有効なドメインを入力してください。",
				alreadyVerified: "{$hostname}はこのチームで既に確認済みです。",
			},

			success: {
				accepted: "{$hostname}は確認待ちの状態です。",
				created: "{$hostname}が{$team}に追加されました。確認は保留中です。",
			},
		},

		changeRole: {
			errors: {
				generic: "エラーが発生しました。",
				notAllowed: "このチームで役割を変更する権限がありません。",
				cannotChangeOwner: "チームオーナーの役割は変更できません。",
			},

			success: "{$name}の役割が{$team}で{$role}に変更されました。",
			updated: "役割を更新しました。",
		},

		createAlert: {
			errors: {
				generic: "エラーが発生しました。",
				notAllowed: "このチームでアラートを作成する権限がありません。",
				limitExceeded: "このチームのアラート上限（{$limit}個）に達しました。",
			},
			success: { created: "{$name}アラートが作成されました。" },
		},

		createInvite: {
			email: {
				subject: "Uptimeの{$team}に招待されました",
			},

			errors: {
				generic: "エラーが発生しました。",
				notAllowed: "このチームにメンバーを招待する権限がありません。",
				alreadyAccepted: "このメールアドレスは既に{$team}のメンバーです。",
				invalidEmail: "有効なメールアドレスを入力してください。",
			},

			success: "{$email}が{$team}に招待されました。",
		},

		createMonitor: {
			errors: {
				generic: "エラーが発生しました。",
			},

			success: "{$name}モニターが作成されました。",
		},

		/**
		 * A bulk import reports two numbers, and `partial` is the one that matters: a
		 * submission where some lines landed is a success with a to-do list, so it says
		 * how many monitors exist before it says how many lines need fixing.
		 */
		importMonitors: {
			errors: {
				none: "そのリストからは何もインポートできませんでした。下記の理由を確認して、もう一度お試しください。",
			},

			success:
				".input {$count :number}\n.match $count\n* {{{$count}件のモニターが作成されました。}}",
			partial:
				".input {$count :number}\n.match $count\n* {{{$count}件のモニターが作成されました。残り{$rejected}件は作成できませんでした。詳細は下記をご覧ください。}}",
		},

		updateMonitor: {
			errors: {
				generic: "エラーが発生しました。",
				notFound: "このモニターは存在しません。",
			},

			success: "{$name}モニターが更新されました。",
		},

		updateSsl: {
			errors: {
				generic: "エラーが発生しました。",
				notFound: "このモニターは存在しません。",
			},

			success: "{$name}のSSL設定が更新されました。",
		},

		deleteMonitor: {
			errors: {
				generic: "エラーが発生しました。",
				notAllowed: "このチームでモニターを削除する権限がありません。",
				notFound: "このモニターは存在しません。",
			},
			success: "{$name}モニターが削除されました。",
		},

		removeAlert: {
			errors: {
				generic: "エラーが発生しました。",
				forbidden: "このチームでアラートを削除する権限がありません。",
				notFound: "{$name}は存在しません。",
			},
			success: "{$name}アラートが削除されました。",
		},

		removeDomain: {
			errors: {
				generic: "エラーが発生しました。",
				notAllowed: "このチームからドメインを削除する権限がありません。",
				notFound: "{$hostname}は存在しません。",
			},

			success: "{$hostname}が{$team}から削除されました。",
		},

		removeMember: {
			errors: {
				generic: "エラーが発生しました。",
				notAllowed: "このチームからメンバーを削除する権限がありません。",
				cannotRemoveOwner: "チームオーナーは削除できません。",
			},

			success: "{$name}が{$team}から削除されました。",
		},

		retryDomainVerification: {
			errors: {
				generic: "エラーが発生しました。",
				notAllowed: "このチームでドメイン確認を再試行する権限がありません。",
				notFound: "{$hostname}は存在しません。",
				workflowFailed:
					"{$hostname}の確認プロセスを開始できませんでした。後でもう一度お試しください。",
			},

			success: {
				alreadyVerified: "{$hostname}は既に確認済みです。",
				requested: "{$hostname}の確認再試行がリクエストされました。",
			},
		},

		revokeInvite: {
			errors: {
				generic: "エラーが発生しました。",
				notAllowed: "このチームで招待を取り消す権限がありません。",
				notFound: "この招待は存在しません。",
				alreadyAccepted: "この招待は既に受け入れられています。",
			},

			success: "{$email}の{$team}への招待が取り消されました。",
		},

		updateTeam: {
			errors: {
				generic: "エラーが発生しました。",
				forbidden: "チーム設定を更新する権限がありません。",
			},

			success: {
				updated: "チーム設定が正常に更新されました。",
			},
		},

		deleteTeam: {
			errors: {
				generic: "チームの削除中にエラーが発生しました。",
				forbidden: "チームを削除できるのはチームオーナーのみです。",
				confirmationRequired: "確認のためDELETEと入力してください。",
				nameMismatch: "確認のためチーム名を入力してください。",
			},

			success: "{$team}が削除されました。",
		},

		leaveTeam: {
			errors: {
				generic: "エラーが発生しました。",
				notMember: "あなたはこのチームのメンバーではありません。",
				ownerCannotLeave:
					"チームオーナーはチームを離れることができません。先にオーナー権限を移譲してください。",
				adminCannotLeave:
					"管理者はチームを離れることができません。オーナーに降格を依頼してください。",
			},

			success: "{$team}を離れました。",
		},

		createStatusPage: {
			errors: {
				generic: "エラーが発生しました。",
				slugTaken: "このスラッグは既に使用されています。",
			},
		},

		updateStatusPage: {
			errors: {
				generic: "エラーが発生しました。",
				notFound: "このステータスページは存在しません。",
				slugTaken: "このスラッグは既に使用されています。",
			},
		},

		deleteStatusPage: {
			errors: {
				generic: "エラーが発生しました。",
				notFound: "このステータスページは存在しません。",
			},

			success: "ステータスページが削除されました。",
		},

		createMaintenance: {
			errors: {
				generic: "エラーが発生しました。",
				invalidDates: "終了時刻は開始時刻より後である必要があります。",
			},

			success: {
				created: "メンテナンスウィンドウ「{$name}」が作成されました。",
			},
		},

		deleteMaintenance: {
			errors: {
				generic: "エラーが発生しました。",
				notFound: "このメンテナンスウィンドウは存在しません。",
				forbidden: "このメンテナンスウィンドウを削除する権限がありません。",
			},

			success: "メンテナンスウィンドウ「{$name}」が削除されました。",
		},

		endMaintenance: {
			errors: {
				generic: "エラーが発生しました。",
				notFound: "このメンテナンスウィンドウは存在しません。",
				forbidden: "このメンテナンスウィンドウを終了する権限がありません。",
			},

			success: "メンテナンスウィンドウ「{$name}」が早期終了されました。",
		},

		createTeam: {
			errors: {
				generic: "チームの作成中にエラーが発生しました。",
				name: "255文字以内でチーム名を入力してください。",
			},

			success: {
				created: "{$name}チームが正常に作成されました。",
			},
		},

		createDnsMonitor: {
			errors: {
				limitExceeded: "このチームのDNSモニター上限（{$limit}個）に達しました。",
			},

			success: {
				created: "{$name} DNSモニターが作成されました。",
			},
		},

		updateDnsMonitor: {
			errors: {
				notFound: "このDNSモニターは存在しません。",
				forbidden: "このDNSモニターを更新する権限がありません。",
			},

			success: "{$name} DNSモニターが更新されました。",
		},

		deleteDnsMonitor: {
			errors: {
				generic: "エラーが発生しました。",
				notFound: "このDNSモニターは存在しません。",
				forbidden: "このDNSモニターを削除する権限がありません。",
			},

			success: "{$name} DNSモニターが削除されました。",
		},

		checkDnsMonitor: {
			success: { checked: "「{$name}」をチェックしました。" },
		},

		reviewDnsMonitor: {
			errors: { generic: "監視するレコードを保存できませんでした。もう一度お試しください。" },
			success: {
				saved:
					".input {$count :number}\n.match $count\none {{{$count}件のレコードを監視しています。}}\n* {{{$count}件のレコードを監視しています。}}",
			},
		},

		toggleDnsMonitorRecord: {
			errors: { generic: "このレコードを変更できませんでした。もう一度お試しください。" },
			success: {
				enabled: "{$name}の監視を開始しました。",
				disabled: "{$name}の監視を停止しました。",
			},
		},

		importDnsMonitorZoneFile: {
			errors: {
				generic: "このゾーンファイルを読み取れませんでした。もう一度お試しください。",
				tooLarge: "ゾーンファイルは{$limit}以下である必要があります。",
				tooManyNames:
					"このゾーンには{$limit}件を超える名前があり、1つのモニターでは処理しきれません。",
			},
			success: {
				imported:
					".input {$count :number}\n.match $count\none {{ゾーンファイルから{$count}件の名前をインポートしました。}}\n* {{ゾーンファイルから{$count}件の名前をインポートしました。}}",
			},
		},

		createTcpMonitor: {
			errors: {
				generic: "TCPモニターの作成中にエラーが発生しました。",
			},
			success: "{$name} TCPモニターが作成されました。",
		},

		updateTcpMonitor: {
			errors: {
				generic: "TCPモニターの更新中にエラーが発生しました。",
				notFound: "このTCPモニターは存在しません。",
			},
			success: "{$name} TCPモニターが更新されました。",
		},

		deleteTcpMonitor: {
			errors: {
				generic: "TCPモニターの削除中にエラーが発生しました。",
				notAllowed: "このチームでTCPモニターを削除する権限がありません。",
				notFound: "このTCPモニターは存在しません。",
			},
			success: "{$name} TCPモニターが削除されました。",
		},

		createApiKey: {
			errors: {
				generic: "APIキーの作成中にエラーが発生しました。",
				limitExceeded: "このチームのAPIキー上限（{$limit}個）に達しました。",
			},
			success: {
				created: "APIキー「{$name}」が作成されました。",
			},
		},

		deleteApiKey: {
			errors: {
				generic: "APIキーの削除中にエラーが発生しました。",
				notFound: "このAPIキーは存在しません。",
			},
			success: "APIキー「{$name}」が削除されました。",
		},

		updateLanguage: {
			errors: {
				generic: "言語設定の更新中にエラーが発生しました。",
			},
			success: "言語設定が正常に更新されました。",
		},

		createCronJob: {
			errors: {
				generic: "エラーが発生しました。",
				limitExceeded: "このチームのCronジョブ上限（{$limit}個）に達しました。",
			},
			success: "Cronジョブ「{$name}」が作成されました。",
		},

		updateCronJob: {
			errors: {
				generic: "エラーが発生しました。",
				notFound: "このCronジョブは存在しません。",
			},
			success: "Cronジョブ「{$name}」が更新されました。",
		},

		deleteCronJob: {
			errors: {
				generic: "エラーが発生しました。",
				notFound: "このCronジョブは存在しません。",
				forbidden: "このCronジョブを削除する権限がありません。",
			},
			success: "Cronジョブ「{$name}」が削除されました。",
		},

		updateEmails: {
			errors: { invalid: "受け取るメールを選んで、もう一度お試しください。" },
			success: "メール設定を保存しました",
		},

		cancelAccountDeletion: { success: "アカウントの削除をキャンセルしました" },

		createContentCheck: {
			errors: {
				invalid: "コンテンツチェックの種類と値を確認して、もう一度お試しください。",
				limitExceeded:
					"1つのモニターに追加できるコンテンツチェックは{$limit}件までです。追加するには1件削除してください。",
			},
			success: "コンテンツチェック「{$value}」を追加しました",
		},

		deleteContentCheck: { success: "コンテンツチェック「{$value}」を削除しました" },

		saveSsl: {
			errors: { invalid: "SSL設定を確認して、もう一度お試しください。" },
			success: "「{$name}」のSSL設定を保存しました",
		},

		checkTcpMonitor: { success: "「{$name}」をチェックしました" },

		runFlowMonitor: { success: "「{$name}」を実行しました：{$total}件中{$passed}件のテストに合格" },

		/** Why a flow's source was refused, shown under the source field it came from. */
		flowSource: {
			unverifiedHosts:
				"このフローは{$hosts}にアクセスしますが、このチームの検証済みドメインはどれもそれを含みません。チーム設定でそのドメインを検証するか、検証済みのドメインにフローを向けてください。",
			noHosts:
				"このフローにはアクセス先のホストがありません。チームの検証済みドメインと照合できるよう、リクエストするすべてのURLをスペックに記述してください。",
		},

		downloadReports: {
			errors: {
				archive:
					"レポートのアーカイブを作成できませんでした。しばらくしてからもう一度お試しください。",
			},
		},
	},

	page: {
		dashboard: {
			header: {
				title: "ダッシュボード",
			},

			/** The toast an owner reads when their first subscription starts, monitors or none. */
			monitoringOn: "{$team}の監視が有効になりました。",

			quickPing: {
				title: "クイックチェック",
				description: "URLを1回チェック。保存もアラートもなし、pingを1回消費します。",
				field: {
					label: "チェックするURL",
					placeholder: "https://example.com/healthcheck",
				},
				action: {
					submit: "1回チェック",
					/** Names the icon button that opens the bar as a sheet, below the width it is a row at. */
					open: "クイックチェックを開く",
				},
				result: {
					/** Names the toast region a finished check is reported in. */
					label: "チェック結果",
					noResponse: "応答なし",
					status: {
						up: "稼働中",
						degraded: "低下",
						down: "停止中",
					},
				},
				error: {
					invalidUrl: "http:// または https:// から始まる完全なURLを入力してください。",
					subscriptionRequired: "チェックを実行するには有効なサブスクリプションが必要です。",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			empty: {
				title: "モニターがありません",
				description: "最初のモニターを作成してサービスの追跡を開始しましょう。",
				cta: "モニターを作成",
			},

			stats: {
				monitors: {
					label: "月間ping使用量",
					value: "{$consumed}{#small} 使用済み{/small}",
					description: "推定{$estimated}のうち",
					unavailable: "推定値は利用できません",
				},

				uptime: {
					label: "Uptime率",
					description: "システム全体のUptime",
				},

				httpMonitors: {
					label: "HTTPモニター",
					create: "新しいHTTPモニター",
					breakdown: {
						up: "{$up} 稼働中",
						down: "{$down} 停止中",
					},
				},
				dnsMonitors: {
					label: "DNSモニター",
					create: "新しいDNSモニター",
					/** One monitor is one domain, so this count is smaller than the work behind it. */
					hint: "1つのモニターがドメイン全体と、そこで追跡しているすべてのレコードを対象とします。",
					breakdown: {
						ok: "{$ok} 正常",
						changed: "{$changed} 変更",
						error: "{$error} エラー",
					},
				},
				flowMonitors: {
					label: "フローモニター",
					create: "新しいフローモニター",
					breakdown: {
						up: "{$up} 成功",
						down: "{$down} 失敗",
						error: "{$error} 実行不可",
					},
				},
				tcpMonitors: {
					label: "TCPモニター",
					create: "新しいTCPモニター",
					breakdown: {
						up: "{$up} 稼働中",
						down: "{$down} 停止中",
					},
				},
				cronJobs: {
					label: "Cronジョブ",
					create: "新しいCronジョブ",
					breakdown: {
						healthy: "{$healthy} 正常",
						late: "{$late} 遅延",
						missed: "{$missed} 未実行",
					},
				},

				slowestEndpoint: {
					label: {
						default: "最も遅いエンドポイント「{#em}{$name}{/em}」",
						noData: "最も遅いエンドポイント",
					},
					value: { noData: "N/A" },
					description: "過去24時間",
				},
			},

			tabs: {
				http: "HTTP",
				dns: "DNS",
				tcp: "TCP",
				cronJobs: "Cronジョブ",
			},

			loading: "読み込み中…",

			panel: {
				tabsLabel: "モニタータイプ",
				tabPanelLabel: "{$tab}モニター",
				autoRefresh: {
					trigger: "自動更新",
					updated: "更新",
					off: "オフ",
				},
				columns: {
					responseTime: "応答時間",
					lastChecked: "最終チェック",
					lastPing: "最終ping",
				},
				dnsStatus: {
					ok: "OK",
					changed: "変更あり",
					error: "エラー",
				},
				latencyTrend: "{$name}の応答時間の推移",

				sparkline: {
					empty: "最近のデータはまだありません。",
					label: "直近{$count}回のチェックの応答時間",
				},
			},

			groups: {
				summary: "使用量と稼働率",
				counts: "種類別のモニター",
			},

			error: {
				card: {
					description: "データの読み込みに失敗しました",
				},
				table: {
					message: "モニターの読み込みに失敗しました。もう一度お試しください。",
				},
				analytics: {
					message: "分析データは一時的に利用できません。しばらくしてからもう一度お試しください。",
				},
			},

			table: {
				label: "モニター",

				columns: {
					name: "名前",
					latencyChart: "レイテンシトレンド",
					status: "ステータス",
				},

				status: {
					up: "稼働中",
					down: "ダウン",
					degraded: "低下",
					unknown: "データなし",
				},

				lastIncident: { never: "-" },
				responseTime: "約{$value}",

				actions: {
					menu: "アクションメニュー",
					edit: "モニターを編集",
					delete: "モニターを削除",
					play: "モニターを実行",
				},

				confirmation: {
					deleteMonitor: "モニター{$name}を削除してもよろしいですか？この操作は取り消せません。",
				},
			},
		},

		monitors: {
			header: {
				title: "Uptimeモニター",
				cta: "モニターを作成",
				subscribe: "モニターが一時停止されています。監視を続けるにはサブスクリプションが必要です",
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},
		},

		createMonitor: {
			header: {
				title: "モニターを作成",
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			form: {
				fields: {
					name: {
						label: "モニター名",
						placeholder: "ランディングページ",
						description: "モニターの説明的な名前。",
					},
					url: {
						label: "監視するURL",
						placeholder: "https://example.com/healthcheck",
						description: "監視したいサービスのURL。",
					},
					method: {
						label: "リクエストメソッド",
						placeholder: "HEAD",
						description: "リクエストに使用するHTTPメソッド。",
					},
					status: {
						label: "期待されるステータスコード",
						placeholder: "200",
						description: "受信を期待するHTTPステータスコード。",
					},
					interval: {
						label: "チェック間隔",
						placeholder: "60",
						description: "秒単位の間隔。最小は60秒です。",
					},
					visibility: {
						label: "公開設定",
						description: "公開モニターは誰とでも共有できます。",
						options: { public: "公開", private: "非公開" },
					},
					region: {
						label: "リージョン",
						description: "pingが実行されるリージョン。",
						placeholder: "リージョンを選択",
						options: {
							afr: "{$emoji} アフリカ",
							apac: "{$emoji} アジア太平洋",
							eeur: "{$emoji} 東ヨーロッパ",
							enam: "{$emoji} 東北アメリカ",
							me: "{$emoji} 中東",
							oc: "{$emoji} オセアニア",
							sam: "{$emoji} 南アメリカ",
							weur: "{$emoji} 西ヨーロッパ",
							wnam: "{$emoji} 西北アメリカ",
						},
					},
				},

				sections: {
					basics: {
						title: "基本情報",
						description: "このモニターが監視する対象。",
					},
					checks: {
						title: "チェック設定",
						description: "モニターの実行間隔、期待するレスポンス、実行リージョン。",
					},
				},

				cta: "モニターを作成",
			},
		},

		editMonitor: {
			header: {
				title: "モニターを編集",
				named: "{$name}を編集",
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			form: {
				fields: {
					name: {
						label: "モニター名",
						placeholder: "ランディングページ",
						description: "モニターの説明的な名前。",
					},
					url: {
						label: "監視するURL",
						placeholder: "https://example.com/healthcheck",
						description: "監視したいサービスのURL。",
					},
					method: {
						label: "リクエストメソッド",
						placeholder: "HEAD",
						description: "リクエストに使用するHTTPメソッド。",
					},
					status: {
						label: "期待されるステータスコード",
						placeholder: "200",
						description: "受信を期待するHTTPステータスコード。",
					},
					interval: {
						label: "チェック間隔",
						placeholder: "60",
						description: "秒単位の間隔。最小は60秒です。",
					},
					visibility: {
						label: "公開設定",
						description: "公開モニターは誰とでも共有できます。",
						options: { public: "公開", private: "非公開" },
					},
					region: {
						label: "リージョン",
						description: "pingが実行されるリージョン。",
						placeholder: "wnam",
						options: {
							afr: "{$emoji} アフリカ",
							apac: "{$emoji} アジア太平洋",
							eeur: "{$emoji} 東ヨーロッパ",
							enam: "{$emoji} 東北アメリカ",
							me: "{$emoji} 中東",
							oc: "{$emoji} オセアニア",
							sam: "{$emoji} 南アメリカ",
							weur: "{$emoji} 西ヨーロッパ",
							wnam: "{$emoji} 西北アメリカ",
						},
					},
					ssl: {
						enabled: {
							label: "SSL監視を有効化",
							description: "SSL証明書の有効期限を監視し、期限切れ前にアラートを受け取ります。",
						},
						expiresAt: {
							label: "証明書の有効期限",
							placeholder: "有効期限を選択",
							description:
								"空欄のままにすると、Certificate Transparencyログから読み取ります。Uptimeは毎日、このモニターのホスト向けに発行された最新の有効な証明書を探します。プライベートCAの証明書などでログを上書きする場合は日付を入力してください。",
						},
						issuer: {
							label: "証明書発行者",
							placeholder: "Let's Encrypt、DigiCertなど",
							description:
								"手入力した有効期限と併用します。それ以外はログから発行者を取得します（任意）。",
						},
						warningDays: {
							label: "期限前アラート",
							description: "証明書の有効期限の何日前にアラートを受け取るか。",
						},
					},
				},

				sections: {
					basics: {
						title: "基本情報",
						description: "このモニターが監視する対象。",
					},
					checks: {
						title: "チェック設定",
						description: "モニターの実行間隔、期待するレスポンス、実行リージョン。",
					},
				},

				cancel: "キャンセル",
				cta: "変更を保存",
			},

			ssl: {
				title: "SSL証明書の監視",
				description: "証明書の有効期限を追跡し、訪問者より先に把握できます。",
				cta: "SSL設定を保存",
			},

			dangerZone: {
				title: "危険ゾーン",
				description: "ここでの操作は取り消せません。",
				warning: "このモニターを削除すると、チェック、履歴、アラートが完全に失われます。",
				delete: "モニターを削除",
			},
		},

		monitor: {
			header: {
				title: "モニター「{$name}」",

				action: {
					play: "モニターを実行",
					running: "実行中…",
					edit: "モニターを編集",
					refresh: "更新",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			stats: {
				monitors: {
					label: "月間ping使用量",
					value: "{$consumed}{#small} 使用済み{/small}",
					description: "推定{$estimated}のうち",
					estimateUnavailable: "見積もりが利用できません",
				},

				uptime: {
					label: "Uptime率",
					description: "過去90日間",
				},

				slowestResult: {
					label: "最も遅い結果",
					description: "過去24時間",
				},

				p99ResponseTime: {
					label: "P99応答時間",
					value: "{$value} ms",
					description: "p99、過去24時間",
				},
			},

			ssl: {
				title: "SSL証明書",
				status: {
					valid: "有効",
					expiring: "まもなく期限切れ",
					expired: "期限切れ",
					error: "エラー",
					unknown: "未設定",
				},
				expiresAt: "有効期限",
				expiresIn: "{$days}日",
				issuer: "発行者",
				lastChecked: "最終チェック",
				notConfigured: "このモニターではSSL監視が有効になっていません。",
				certificate: {
					manual: "有効期限は手入力です。",
					found: "Certificate Transparencyログから読み取りました。",
					pending: "Certificate Transparencyログでこのホストを検索しています。",
					"not-found":
						"Certificate Transparencyログにこのホストの有効な証明書がありません。プライベートCAの証明書の場合は有効期限を手入力してください。",
					unavailable:
						"前回のチェックでCertificate Transparencyログに接続できませんでした。ステータスは最後に見つかった証明書を使用しています。",
				},
				configure: "SSL監視を設定",
			},
			run: {
				toast: {
					up: "{$name} は稼働中です",
					down: "{$name} はダウンしています",
					degraded: "{$name} の状態が低下しています",
					changed: "実行したチェックにより、このモニターのステータスが変わりました。",
					notQueued: {
						title: "チェックは実行されませんでした",
						description: "チェックを実行するには有効なサブスクリプションが必要です。",
					},
				},
			},
		},

		billing: {
			header: {
				title: "請求",
			},
			ownerOnly: "このチームの請求情報を閲覧・管理できるのはチームオーナーのみです。",
			unavailable: "請求機能は一時的にご利用いただけません。数分後にもう一度お試しください。",
			retry: "再試行",

			banner: {
				region: "請求",
				owner:
					"前回のお支払いが完了しなかったため、監視は一時停止しています。チェックを再開するには支払い方法を更新してください。",
				member:
					"チームオーナーの前回のお支払いが完了しなかったため、監視は一時停止しています。オーナーに支払い方法の更新を依頼してください。",
				cta: "支払い方法を更新",
				unsubscribed: {
					owner:
						"サブスクリプションがないため、定期チェックは一時停止しています。開始するにはサブスクリプションに登録してください。",
					member:
						"チームオーナーにサブスクリプションがないため、定期チェックは一時停止しています。オーナーに登録を依頼してください。",
					cta: "登録する",
				},
			},
		},

		members: {
			header: {
				title: "チームメンバー",

				action: {
					invite: "メンバーを招待",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			sections: {
				members: {
					title: "メンバー",
					description: "チームメンバーと役割を管理します。",
				},
			},

			membersTable: {
				label: "現在のメンバー",
				description: "このチームにアクセスできるメンバー。",

				columns: {
					name: "名前",
					role: "チームの役割",
					actions: "アクション",
				},

				role: {
					member: "メンバー",
					admin: "管理者",
					owner: "オーナー",
				},

				actions: {
					menu: "アクションメニュー",
					remove: "チームから削除",
					transfer: "オーナー権限を移譲",
					changeRole: {
						member: "管理者に変更",
						admin: "メンバーに変更",
						owner: "オーナーは変更できません",
					},
				},

				confirmation: {
					removeMember: "{$name}をチームから削除してもよろしいですか？",
				},
			},

			invitedMembersTable: {
				label: "保留中の招待",
				description: "招待されたがまだ参加していないメンバー。",

				columns: {
					email: "メール",
					actions: "アクション",
				},

				actions: {
					menu: "アクションメニュー",
					copy: "招待リンクをコピー",
					revoke: "招待を取り消し",
				},

				confirmation: {
					revokeInvite: "{$email}の招待を取り消してもよろしいですか？",
				},
			},

			error: {
				forbidden: {
					title: "このページにアクセスする権限がありません。",
					description: "チーム管理者にお問い合わせください。",
				},

				unknown: {
					title: "予期しないエラーが発生しました。",
					description: "後でもう一度お試しいただくか、サポートにお問い合わせください。",
				},
			},
		},

		invite: {
			header: {
				title: "チームメンバーを招待",
				description: "チームへの参加招待を送信します。",
			},

			dialog: {
				close: "ダイアログを閉じる",
			},

			form: {
				fields: {
					email: {
						label: "メールアドレス",
						placeholder: "john.doe@example.com",
						description: "{$team}に招待したい方のメールアドレス。",
					},
				},

				cancel: "キャンセル",
				cta: "メンバーを招待",
			},
		},

		acceptInvite: {
			errors: {
				pageTitle: "招待は無効です",
				notFound: "この招待は存在しません。",
				gone: "この招待は既に受け入れられています。",
				forbidden: "この招待はあなた宛てではありません。",
				badRequest: "メールアドレスが見つかりません。再度ログインしてください。",
				wrongEmail:
					"この招待は{$email}宛に送信されました。そのメールアドレスでサインインして承諾してください。",
			},
		},

		domains: {
			header: {
				title: "チームドメイン",
				action: { addDomain: "ドメインを追加" },
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			sections: {
				domains: {
					title: "ドメイン",
					description: "チームの確認済みドメインを管理します。",
				},
			},

			form: {
				fields: {
					hostname: {
						label: "ドメイン",
						placeholder: "example.com",
						description: "{$team}に追加したいドメイン。",
					},
				},

				cta: "ドメインを追加",
			},

			table: {
				label: "確認済みドメイン",
				description: "チームメンバーの自動プロビジョニングに使用できるドメイン。",

				columns: {
					hostname: "ホスト名",
					id: "確認ID",
					verifiedAt: "確認日時",
					actions: "アクション",
				},

				verifiedAt: {
					pending: "確認待ち",
				},

				actions: {
					menu: "アクションメニュー",
					copy: "確認IDをコピー",
					remove: "ドメインを削除",
					retryVerification: "確認を再試行",
				},

				confirmation: {
					removeDomain: "{$hostname}をチームから削除してもよろしいですか？",
				},
			},

			instructions: {
				title: "ドメインを確認する方法",

				description:
					"ドメインを確認するには、DNS設定に以下の{#code}TXT{/code}レコードを追加してください：",

				record: {
					name: {
						label: "名前",
						value: "_ping-verification",
					},
					content: {
						label: "内容",
						value: "VERIFICATION_ID",
					},
				},

				note: "{#code}VERIFICATION_ID{/code}を上に表示されている実際の確認IDに置き換えてください。",

				disclaimer: "DNS変更の反映には時間がかかる場合があるため、確認が遅れることがあります。",
			},

			error: {
				forbidden: {
					title: "このページにアクセスする権限がありません。",
					description: "チーム管理者にお問い合わせください。",
				},

				unknown: {
					title: "予期しないエラーが発生しました。",
					description: "後でもう一度お試しいただくか、サポートにお問い合わせください。",
				},
			},
		},

		alerts: {
			header: {
				title: "アラート",

				action: {
					create: "アラートを作成",
					history: "履歴を表示",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			empty: {
				title: "アラートが設定されていません",
				description: "モニターがダウンした時に通知を受け取るためのアラートを作成してください。",
				cta: "アラートを作成",
			},

			limitReached: "このチームはアラートの上限（{$limit}件）に達しました。",

			form: {
				fields: {
					name: {
						label: "名前",
						placeholder: "CTOアラート",
						description: "アラートを識別するための名前。",
					},

					/**
					 * The picker's own copy is shared with the maintenance-window form; only this
					 * sentence, which is about alerts, stays here. See `components.monitorScope`.
					 */
					scope: {
						description:
							"このアラートが監視する対象です。チーム全体のままにするか、モニターの種類で絞り込むか、特定の 1 つだけを指定できます。",
					},

					channel: {
						label: "チャンネル",
						description: "アラートに使用するチャンネル。",
						options: {
							webhook: "Webhook",
							email: "メール",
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
								description: "アラートペイロードを送信するURL。",
							},
							secret: {
								label: "署名シークレット（任意）",
								placeholder: "オプションのシークレット",
								description:
									"各リクエストの署名に使うオプションのシークレット。エンドポイントはUptimeから送られたことを検証できます。",
							},
							signature: {
								label: "署名方式",
								options: {
									"standard-webhooks": "Standard Webhooks",
									legacy: "従来方式（Webhook-Signature: sha256）",
								},
							},
							signatureNote:
								"Standard Webhooksは{#code}webhook-id{/code}、{#code}webhook-timestamp{/code}、{#code}webhook-signature: v1,<base64>{/code}を送信し、任意のStandard Webhooksライブラリで検証できます。従来方式は生のJSONボディのHMAC-SHA256である{#code}Webhook-Signature: sha256=<hex>{/code}を送信します。両者は同じヘッダー名を使うため、各リクエストにはどちらか一方が付きます。",
							standardSecret:
								"受信側に設定するStandard Webhooksシークレット：{#code}{$secret}{/code}",
						},
						email: {
							to: {
								label: "受信者",
								placeholder: "cto@example.com",
								description: "アラートを送信するメールアドレス。",
							},

							subjectPrefix: {
								label: "件名プレフィックス（任意）",
								placeholder: "[Uptimeアラート]",
								description:
									"メール件名に追加するオプションのプレフィックス。受信箱でアラートをフィルタリングするのに便利です。",
							},
						},
						slack: {
							webhookUrl: {
								label: "Webhook URL",
								placeholder: "https://hooks.slack.com/services/...",
								description:
									"Slackの受信Webhook URL。api.slack.com/apps > 受信Webhookで作成できます。",
							},
						},
						discord: {
							webhookUrl: {
								label: "Webhook URL",
								placeholder: "https://discord.com/api/webhooks/...",
								description:
									"DiscordのWebhook URL。サーバー設定 > 連携サービス > Webhookで作成できます。",
							},
						},
						pagerduty: {
							routingKey: {
								label: "インテグレーションキー",
								placeholder: "0123456789abcdef0123456789abcdef",
								description:
									"PagerDutyサービスのEvents API v2インテグレーションのキーです。Service > Integrations > Events API V2 で確認できます。",
							},
						},
					},

					notifyOnRecovery: {
						label: "復旧時に通知",
						description:
							"モニターがダウン状態から復旧した時にアラートを送信します。復旧時間とダウンタイムの期間が含まれます。",
					},

					cooldown: {
						label: "アラートクールダウン",
						description:
							"同じタイプのアラート間の最小時間。継続的な障害中のアラート疲れを防ぎます。",
						options: {
							none: "クールダウンなし",
							"5min": "5分",
							"15min": "15分",
							"30min": "30分",
							"1hour": "1時間",
							"2hours": "2時間",
							custom: "カスタム",
						},
						custom: {
							label: "カスタムクールダウン（分）",
							placeholder: "分を入力",
							description: "アラート間の分数を入力してください。",
						},
					},

					cooldownMinutes: {
						label: "クールダウン（分単位）",
						description:
							"モニターがダウンし続けている間、アラートを再送するまでに待つ時間です。インシデントの最初のアラートは常に即座に送信され、復旧の通知も常に送信されます。再送の間隔は、ここで設定した値にかかわらず {$floor} 分より短くなることはありません。",
					},

					legends: {
						email: "メール設定",
						webhook: "Webhook設定",
						slack: "Slack設定",
						discord: "Discord設定",
						pagerduty: "PagerDuty設定",
					},
				},

				/** Shown beside the field a refused save needs fixed, saying what to enter instead. */
				issues: {
					generic: "強調表示された項目を確認して、もう一度お試しください。",
					name: "アラート名を255文字以内で入力してください。",
					scope: "リストから範囲を選んでください。指定されていたモニターは削除されています。",
					strategy: "リストからチャネルを選んでください。",
					cooldownMinutes: "0〜1440の整数で分数を入力してください。",
					emailTo: "アラートの送信先メールアドレスを入力してください。",
					webhookUrl: "https:// から始まるエンドポイントの完全なURLを入力してください。",
					slackWebhookUrl: "hooks.slack.com のSlack Incoming Webhook URLを入力してください。",
					discordWebhookUrl: "discord.com/api/webhooks のDiscord Webhook URLを入力してください。",
					pagerdutyRoutingKey: "PagerDutyサービスのインテグレーションキーを入力してください。",
				},

				cta: "アラートを作成",
			},

			toasts: {
				created: "アラート「{$name}」を作成しました",
				updated: "アラート「{$name}」を保存しました",
				deleted: "アラート「{$name}」を削除しました",
			},

			table: {
				label: "アラート",

				columns: {
					name: "名前",
					scope: "対象範囲",
					strategy: "タイプ",
					notifyOnRecovery: "復旧通知",
					cooldown: "クールダウン",
					actions: "アクション",
				},

				scope: {
					unknownMonitor: "不明なモニター",
					teamWide: "チーム全体",
					allOfType: {
						http: "すべての HTTP モニター",
						dns: "すべての DNS モニター",
						tcp: "すべての TCP モニター",
						cron: "すべての Cron ジョブ",
						flow: "すべてのフローモニター",
					},
				},

				cooldown: {
					none: "可能な限り最短",
					minutes: "{$count}分",
					hours: "{$count}時間",
				},

				actions: {
					menu: "アクションメニュー",
					edit: "アラートを編集",
					remove: "アラートを削除",
				},

				types: {
					webhook: "Webhook",
					email: "メール",
					slack: "Slack",
					discord: "Discord",
					pagerduty: "PagerDuty",
				},

				broken: {
					label: "無効",
					description:
						"送信先がもう存在しないと応答しました: {$reason}。チャネルを保存し直すとこの表示は消えます。",
				},

				notifyOnRecovery: {
					enabled: "はい",
					disabled: "いいえ",
				},

				confirmation: {
					deleteAlert: "アラート{$name}を削除してもよろしいですか？",
				},
			},
		},

		statusPages: {
			header: {
				title: "ステータスページ",

				action: {
					create: "ステータスページを作成",
				},
			},

			empty: {
				title: "ステータスページがありません",
				description:
					"ユーザーとシステムステータスを共有するためのステータスページを作成してください。",
				cta: "ステータスページを作成",
			},

			table: {
				label: "ステータスページ",

				columns: {
					name: "名前",
					slug: "URL",
					services: "サービス",
					monitors: "モニター",
					visibility: "公開設定",
					actions: "アクション",
				},

				visibility: {
					public: "公開",
					private: "非公開",
				},

				actions: {
					menu: "アクションメニュー",
					view: "ページを表示",
					edit: "ページを編集",
				},
			},

			form: {
				fields: {
					name: {
						label: "内部名",
						placeholder: "本番ステータス",
						description: "ステータスページを内部で識別するための名前。",
					},
					slug: {
						label: "URLスラッグ",
						placeholder: "production",
						description: "公開ステータスページのURLパス（例：/status/production）。",
					},
					title: {
						label: "公開タイトル",
						placeholder: "Acme Inc. ステータス",
						description: "公開ステータスページに表示されるタイトル。",
					},
					description: {
						label: "説明",
						placeholder: "Acme Inc.サービスの現在のステータス",
						description: "ステータスページのオプションの説明。",
					},
					logoUrl: {
						label: "ロゴURL",
						placeholder: "https://example.com/logo.png",
						description: "ステータスページに表示するオプションのロゴ。",
					},
					isPublic: {
						label: "公開",
						description:
							"リンクを知っている人なら誰でもこのステータスページにアクセスできるようにします。",
					},
					showOverallStatus: {
						label: "全体ステータスを表示",
						description: "ページの上部にシステム全体のステータスバナーを表示します。",
					},
					monitors: {
						label: "含めるモニター",
						description: "このステータスページに表示するモニターを選択してください。",
					},
					cronJobs: {
						label: "含める Cron ジョブ",
						description: "このステータスページに表示する Cron ジョブを選択してください。",
					},
				},

				/** Shown beside the field a refused save needs fixed, saying what to enter instead. */
				issues: {
					generic: "強調表示された項目を確認して、もう一度お試しください。",
					name: "内部名を255文字以内で入力してください。",
					slug: "小文字の英字・数字・ハイフンを63文字以内で使ってください（例:「acme-status」）。",
					slugTaken:
						"このスラッグは別のステータスページで使われています。別のものを選んでください。",
					title: "公開タイトルを255文字以内で入力してください。",
				},

				cta: "ステータスページを作成",
				ctaUpdate: "変更を保存",
			},

			toasts: {
				themeSaved: "「{$name}」のテーマを保存しました",
				created: "ステータスページ「{$name}」を作成しました",
				updated: "ステータスページ「{$name}」を保存しました",
				deleted: "ステータスページ「{$name}」を削除しました",
			},
		},

		createStatusPage: {
			header: {
				title: "ステータスページを作成",
			},
			form: {
				sections: {
					branding: {
						title: "ブランディング",
						description: "このページの名乗り方です。社内向けにも、訪問者向けにも使われます。",
					},
					visibility: {
						title: "公開設定",
						description: "このページにアクセスできる人と、ひと目でどこまで伝えるかです。",
					},
					services: {
						title: "サービス",
						description: "このページで状況を公開するモニターと Cron ジョブを選びます。",
						empty:
							"モニターや Cron ジョブがまだありません。作成すると、あとでこのページに追加できます。",
					},
				},
			},
		},

		themeEditor: {
			heading: "テーマ",
			enabled: "公開ページで使用",
			narrow: {
				title: "より広い画面でテーマを編集してください",
				description:
					"テーマエディターはコードをファイル一覧とリファレンスの横に表示するため、幅 900 ピクセル以上のウィンドウが必要です。",
				back: "ステータスページに戻る",
			},
			files: {
				title: "ファイル",
				close: "ファイルを閉じる",
				layout: "レイアウト",
				partials: "パーシャル",
				add: "新しいパーシャル",
				newEntry: "新しいパーシャル",
				problems: "問題: {$count}",
			},
			layout: {
				description: "公開ページが描画するテンプレートです。render タグでパーシャルを配置します。",
			},
			partial: {
				name: "名前",
				placeholder: "incident-row",
				delete: "パーシャルを削除",
			},
			problems: {
				at: "{$line} 行 {$column} 列: {$message}",
			},
			view: {
				label: "表示",
				editor: "エディター",
				preview: "プレビュー",
				split: "分割",
			},
			font: {
				label: "文字サイズ",
				hint: "ピクセル（{$min}〜{$max}）",
			},
			discard: {
				open: "破棄",
				title: "保存していない変更を破棄しますか？",
				description:
					"最後に保存してからの編集はすべて失われ、保存済みのテーマでエディターが開き直します。",
				cancel: "編集を続ける",
				confirm: "変更を破棄",
			},
			settings: {
				open: "設定",
				title: "エディタの設定",
				done: "完了",
				close: "閉じる",
				code: "コード",
				checking: "チェックとプレビュー",
				indent: "インデント",
				indentTabs: "タブ",
				indentOption: "スペース {$count} 個",
				wrap: "長い行を折り返す",
				lineNumbers: "行番号を表示",
				liveCheck: "入力中に問題をチェック",
				autoRefresh: "入力中にプレビューを更新",
				delay: "チェックまでの待ち時間",
				delayHint: "ミリ秒（{$min}〜{$max}）",
				saveData:
					"データセーバーがオンのため、問題とプレビューは保存または更新したときだけ更新されます。",
			},
			preview: {
				title: "プレビュー",
				refresh: "プレビューを更新",
				frame: "保存していないテーマのプレビュー",
				failed: "このテーマはまだプレビューできません。エディターで次の問題を修正してください:",
				width: "プレビューの幅",
				fit: "合わせる",
				scheme: "カラースキーム",
				schemes: {
					system: "システム",
					light: "ライト",
					dark: "ダーク",
				},
			},
			reference: {
				title: "リファレンス",
				close: "リファレンスを閉じる",
				variables: "変数",
				elements: "要素",
			},
		},
		editStatusPage: {
			theme: {
				title: "テーマ",
				description:
					"公開ページのマークアップを Liquid で記述します。組み込みデザインから始まるので、必要な部分だけ変更できます。",
				enabled: {
					label: "公開ページをこのテーマで表示する",
					description:
						"オフの間は訪問者に組み込みデザインが表示され、テーマはここに保存されたままです。",
				},
				layout: {
					label: "レイアウト",
					description:
						"公開ページが表示するテンプレートです。render タグでパーシャルを、下記の要素でステータス表示を配置します。",
				},
				partials: {
					title: "パーシャル",
					description:
						"レイアウトが名前で表示するテンプレートです。名前とソースを空にすると削除され、最後の組を入力すると追加されます。",
				},
				partial: {
					name: "パーシャル名",
					source: "パーシャルのソース",
					newName: "新しいパーシャル名",
					newSource: "新しいパーシャルのソース",
				},
				reference: {
					title: "変数と要素",
					variables: "すべてのテンプレートで次の変数を使えます:",
					elements: "次の要素は組み込みのステータス表示を描画します:",
					variable: {
						page: "ステータスページそのもの",
						overall_status: "ページ全体のステータス: operational、degraded、down のいずれか",
						overall_status_label: "バナーが表示する全体ステータスの文言(訪問者の言語)",
						show_overall_status: "ページの設定で全体バナーを表示するかどうか",
						monitors: "ページ上の各サービスとそのステータス・履歴",
						cron_jobs: "ページ上の各 cron ジョブとそのスケジュール・最後の ping",
						incidents: "現在ダウンまたは低下している各サービスと、その開始時刻",
						maintenance: "公開中の進行中または予定のメンテナンス期間",
						calendar: "ページのメンテナンスカレンダーのアドレス",
						updated_at: "ページを生成した日時(ISO 8601)",
						home_url: "Uptime のホームページのアドレス",
						labels: "訪問者の言語で書かれた組み込みページの文言",
					},
					element: {
						"uptime-bar": "サービスの履歴を表す 90 日間のバー",
						"status-badge": "ステータスのバッジ。中に書いたテキストがラベルの代わりになります",
						"status-icon": "ステータスを表す色付きのアイコン",
						"status-banner": "全体バナー。中に書いたテキストが見出しの代わりになります",
					},
					attribute: {
						history: "monitor.history に入っているサービスの履歴",
						status: "直接書くかサービスから出力するステータス",
					},
					fields: "フィールド: {$fields}",
					attributes: "属性: {$attributes}",
				},
				state: {
					on: "オン",
					off: "オフ",
					onDescription: "訪問者にはテーマを適用したページが表示されます。",
					offDescription: "訪問者には標準のデザインが表示されます。",
				},
				edit: "テーマを編集",
				save: "テーマを保存",
				issues: {
					summary: "テーマは保存されませんでした。次の問題を修正してもう一度保存してください。",
					at: "{$template}、{$line} 行 {$column} 列: {$message}",
					inTemplate: "{$template}: {$message}",
				},
				problems: {
					tooManyPartials: "テーマに含められるパーシャルは最大 {$limit} 個です。",
					partialName:
						"パーシャル名は「layout」以外の、40 文字以内の小文字・数字・ハイフン・アンダースコアにしてください。",
					tooLong: "テンプレートは最大 {$limit} 文字です。",
					unnamedPartial:
						"名前のないパーシャルがあります。名前を付けるか、ソースを空にしてください。",
					duplicatePartial:
						"「{$name}」という名前のパーシャルが 2 つあります。それぞれ別の名前にしてください。",
					trialRender: "サンプルデータでの表示に失敗しました: {$message}",
					parse: {
						"unterminated-output": "出力に閉じる \\}\\} がありません。",
						"unterminated-tag": "タグに閉じる %\\} がありません。",
						"missing-tag-name": "タグに名前がありません。",
						"unclosed-tag": "{$tag} タグが {$end} で閉じられていません。",
						"unexpected-tag": "{$tag} が使えない位置にあります。",
						"invalid-loop": "{$tag} は「item in collection」の形で書いてください。",
						"invalid-loop-attribute": "{$name} の後にコロンを書いてください。",
						"invalid-assign": "assign は「name = value」の形で書いてください。",
						"invalid-capture": "capture には名前が必要です。",
						"invalid-counter": "{$tag} には変数名が必要です。",
						"unquoted-partial-name":
							"render の partial 名は render 'card' のように引用符で囲んでください。",
						"unterminated-string": "「{$markup}」で文字列が閉じられていません。",
						"unexpected-character": "「{$markup}」に予期しない文字 {$character} があります。",
						"unexpected-token": "「{$markup}」に予期しない {$token} があります。",
						"expected-value": "「{$markup}」に値がありません。",
						"expected-name": "「{$markup}」に名前がありません。",
						"expected-property": "「{$markup}」のドットの後にプロパティ名がありません。",
						"expected-range-dots": "「{$markup}」の範囲には両端の間に .. が必要です。",
						"unclosed-range": "「{$markup}」の範囲に閉じ括弧がありません。",
						"unclosed-bracket": "「{$markup}」に ] がありません。",
						"bare-bracket": "「{$markup}」の角括弧アクセスの前には変数が必要です。",
						"expected-argument": "「{$markup}」の引数は name: value の形で書いてください。",
					},
					render: {
						"undefined-variable": "変数 {$name} は存在しません。",
						"undefined-filter": "フィルター {$name} は存在しません。",
						"filter-failed": "フィルター {$name} が失敗しました: {$reason}",
						"tag-failed": "タグ {$name} が失敗しました: {$reason}",
						"unknown-tag": "タグ {$name} は存在しません。",
						"invalid-tag-markup": "{$tag} タグは「{$markup}」を読み取れません: {$reason}",
						incomparable: "{$left} と {$right} は比較できません。",
						"invalid-integer": "数値が必要です。",
						"missing-partial": "partial {$name} は存在しません。",
						"include-in-render":
							"render で表示する partial の中では include を使えません。render を使ってください。",
						"limit-exceeded": "テーマが {$limit} の上限を超えました。",
						"value-in-tag": "属性値しか書けないタグの中に値が出力されました: 「{$text}」",
						"invalid-attributes": "<{$element}> の属性が正しくありません。",
						"async-attribute-schema": "<{$element}> の属性を検証できません。",
					},
					check: {
						"unknown-filter": "フィルター {$name} は存在しません。",
						"unknown-partial":
							"partial {$name} は存在しません。Partials に追加するか、名前を修正してください。",
						"unknown-tag": "タグ {$name} は存在しません。",
						"invalid-attributes": "<{$element}> の属性が正しくありません: {$issue}",
						"async-attribute-schema": "<{$element}> の属性を検証できません。",
					},
				},
			},
			header: {
				title: "ステータスページを編集",
				named: "{$name}を編集",
			},
			form: {
				sections: {
					branding: {
						title: "ブランディング",
						description: "このページの名乗り方です。自分にも訪問者にも表示されます。",
					},
					visibility: {
						title: "公開設定",
						description: "このページにアクセスできる人と、上部に表示する内容です。",
					},
					services: {
						title: "サービス",
						description: "このページで状況を公開するモニターと Cron ジョブを選びます。",
						empty: "追加できるモニターや Cron ジョブがまだありません。",
					},
				},
			},
			dangerZone: {
				title: "危険な操作",
				description: "ここでの操作は元に戻せません。",
				warning: "このステータスページを削除すると、公開 URL は二度と使えなくなります。",
			},
		},

		monitorsImport: {
			meta: { title: "モニターをインポート" },
			header: { title: "モニターをインポート" },

			form: {
				sections: {
					urls: {
						title: "インポートする対象",
						description: "監視したいアドレスを 1 行に 1 つずつ貼り付けてください。",
					},
					schedule: {
						title: "チェックの頻度",
						description:
							"このインポートで作成されるすべてのモニターに適用されます。あとから個別に変更できます。",
					},
				},

				fields: {
					urls: {
						label: "監視する URL",
						description:
							"1 行に 1 つの URL を、最大 {$limit} 件まで。example.com のようなホスト名だけの場合は https://example.com になります。空行と同じアドレスの重複はスキップされます。",
						placeholder: "example.com\nhttps://www.example.org/health\nstatus.example.net",
					},
					interval: {
						label: "チェック間隔",
						description: "このリストのすべてのモニターに適用されます。あとから個別に変更できます。",
					},
				},
				cta: "モニターをインポート",
			},

			/**
			 * The rejected lines, shown above the box they get re-pasted into. It leads
			 * with what *was* created, so a partial import reads as progress with a
			 * to-do list.
			 */
			report: {
				section: { title: "前回のインポート" },
				title:
					".input {$count :number}\n.match $count\n* {{{$count}件のモニターが作成されました。次の行は作成されていません：}}",
				overflow:
					".input {$count :number}\n.match $count\n* {{さらに {$count} 行が対象外になりました。1 回のインポートで扱えるのは {$limit} 行までです。残りを貼り付けてインポートしてください。}}",
				table: {
					label: "インポートされなかった行",
					columns: { line: "行", input: "貼り付けた内容", reason: "理由" },
				},
				reasons: {
					invalidUrl: "チェックできる URL ではありません。",
					duplicate: "前の行と同じアドレスです。",
					tooLong: "URL としては長すぎます。",
				},
			},
		},

		httpMonitorsList: {
			filters: {
				toolbar: "モニターを絞り込む",
				tabs: "モニターの表示",
				status: "ステータス",
				search: {
					label: "モニターを検索",
					placeholder: "名前または URL で検索…",
				},
			},
			noResults: {
				title: "一致するモニターはありません",
				description:
					"別の語句で検索するか、フィルターをクリアしてすべてのモニターを表示してください。",
			},
		},

		monitorDetail: {
			more: "その他の操作",
			statsLabel: "モニターの統計",
			history: {
				title: "過去 90 日間",
				label: "稼働率、過去 90 日間",
				period: "{$percentage}% · {$total} 回中 {$successful} 回成功",
				noData: "チェックなし",
			},
			properties: {
				title: "設定",
				url: "URL",
				interval: "チェック",
				intervalValue: "{$minutes} 分ごと",
				expectedStatus: "期待するステータス",
				region: "リージョン",
				noRegion: "既定のリージョン",
				lastResponse: "最後の応答",
				lastChecked: "最終チェック",
			},
		},

		monitorForm: {
			errors: {
				name: "255 文字以内で名前を入力してください。",
				url: "http:// または https:// で始まる完全な URL を入力してください。",
				expectedStatus: "100 から 599 までの HTTP ステータスコードを選んでください。",
				interval: "1 分から 60 分までの間隔を選んでください。",
				region: "一覧からリージョンを選んでください。",
				importUrls: "1 行に 1 つずつ、{$limit} 件までの URL を貼り付けてください。",
			},
		},

		httpMonitors: {
			header: {
				title: "HTTPモニター",
				action: {
					create: "モニターを作成",
					import: "インポート",
				},
			},
			empty: {
				title: "HTTPモニターがありません",
				description: "HTTPモニターを作成してエンドポイントの監視を開始します。",
				cta: "モニターを作成",
			},
			table: {
				label: "HTTPモニター",
				columns: {
					name: "名前",
					url: "URL",
					status: "ステータス",
					responseTime: "応答時間",
					lastChecked: "最終確認",
					actions: "アクション",
				},
				neverChecked: "未確認",
				disabled: "無効",
				actions: {
					menu: "アクションメニュー",
					view: "表示",
					edit: "編集",
					delete: "削除",
				},
				status: {
					up: "稼働中",
					down: "停止中",
					degraded: "低下",
					unknown: "不明",
				},
				confirmation: {
					deleteDescription:
						"コンテンツチェックとチェック結果の履歴も削除されます。この操作は元に戻せません。",
				},
			},
		},

		dnsMonitors: {
			filters: {
				toolbar: "DNSモニターを絞り込む",
				search: "DNSモニターを検索",
				searchPlaceholder: "名前またはドメインで検索",
				status: "ステータス",
			},

			noResults: {
				title: "一致するDNSモニターはありません",
				description:
					"別のキーワードで検索するか、フィルターをクリアしてすべてのモニターを表示してください。",
			},

			form: {
				issues: {
					summary: "修正が必要な項目があります。入力した内容はそのまま残っています。",
					name: "255文字以内で名前を入力してください。",
					domain: "255文字以内でドメイン名を入力してください（例: example.com）。",
					interval: "一覧から間隔を選択してください。",
					registrationWarningDays: "1から365までの日数を入力してください。",
				},
			},

			header: {
				title: "DNSモニター",

				action: {
					create: "DNSモニターを作成",
				},
			},

			empty: {
				title: "DNSモニターがありません",
				description: "DNSレコードの変更を追跡するためのDNSモニターを作成してください。",
				cta: "DNSモニターを作成",
			},

			table: {
				label: "DNSモニター",

				columns: {
					name: "名前",
					domain: "ドメイン",
					records: "レコード",
					status: "ステータス",
					registration: "ドメイン登録",
					lastChecked: "最終チェック",
					actions: "アクション",
				},

				records: "{$total}件中{$enabled}件を監視中",
				noRecords: "まだありません",
				disabled: "無効",
				neverChecked: "未実行",
				notChecked: "未確認",

				actions: {
					menu: "アクションメニュー",
					check: "今すぐチェック",
					edit: "編集",
					delete: "削除",
				},
			},
		},

		createDnsMonitor: {
			header: {
				title: "DNSモニターを作成",
			},

			form: {
				sections: {
					basics: {
						title: "基本情報",
						description: "このモニターの監視対象です。",
					},
					checks: {
						title: "チェック設定",
						description: "追跡中のすべての名前を解決する頻度です。",
					},
					zoneFile: {
						title: "ゾーンファイル",
						description:
							"サブドメインを監視するには、ゾーンを貼り付けてください。貼り付けない場合、監視できるのはドメインのApexのみです。",
					},
				},

				fields: {
					name: {
						label: "モニター名",
						placeholder: "本番DNS",
						description: "このDNSモニターの説明的な名前。",
					},

					domain: {
						label: "ドメイン",
						placeholder: "example.com",
						description: "DNSレコードを監視するドメイン。",
					},

					zoneFile: {
						label: "ゾーンファイル",
						placeholder: "example.com.\t1\tIN\tA\t192.0.2.1",
						description:
							"任意。DNSプロバイダーからエクスポートしたBIND形式のゾーンファイルを貼り付けてください。内容は一度読み取るだけで保存されません。ゾーン内の名前を把握できる唯一の方法です。",
						limits: "テキストは最大 {$size}、モニターあたり {$limit} 個の名前までです。",
					},

					interval: {
						label: "チェック間隔",
						description: "追跡中のすべての名前を解決する頻度。",
						options: {
							"5m": "5分",
							"15m": "15分",
							"30m": "30分",
							"1h": "1時間",
							"6h": "6時間",
							"12h": "12時間",
							"24h": "24時間",
						},
					},

					isEnabled: {
						label: "監視を有効化",
						description: "このドメインの監視を直ちに開始します。",
					},
				},

				/** Shown on the setup screen as well as in the docs, since it bounds what the monitor can watch. */
				apexOnlyNotice:
					"DNSでは、ゾーン内のレコードを一覧表示することは誰にもできません。ゾーンファイルがない場合、監視できるのはドメインのApexのみで、サブドメインは監視できません。",

				cta: "DNSモニターを作成",
			},
		},

		editDnsMonitor: {
			header: {
				title: "DNSモニターを編集",
			},

			form: {
				sections: {
					basics: {
						title: "基本情報",
						description: "このモニターの監視対象と、チェックの間隔です。",
					},
				},

				fields: {
					registrationWarningDays: {
						label: "登録期限の通知（日数）",
						description:
							"ドメイン登録の期限切れの何日前から通知を始めるか。リマインダーは30日、14日、7日、1日前に繰り返されます。",
						decrement: "日数を減らす",
						increment: "日数を増やす",
					},

					name: {
						label: "モニター名",
						placeholder: "本番DNS",
						description: "このDNSモニターの説明的な名前。",
					},

					domain: {
						label: "ドメイン",
						placeholder: "example.com",
						description: "DNSレコードを監視するドメイン。",
					},

					zoneFile: {
						label: "ゾーンファイル",
						placeholder: "example.com.\t1\tIN\tA\t192.0.2.1",
						description:
							"任意。DNSプロバイダーからエクスポートしたBIND形式のゾーンファイルを貼り付けてください。内容は一度読み取るだけで保存されません。ゾーン内の名前を把握できる唯一の方法です。",
					},

					interval: {
						label: "チェック間隔",
						description: "追跡中のすべての名前を解決する頻度。",
						options: {
							"5m": "5分",
							"15m": "15分",
							"30m": "30分",
							"1h": "1時間",
							"6h": "6時間",
							"12h": "12時間",
							"24h": "24時間",
						},
					},

					isEnabled: {
						label: "監視を有効化",
						description: "このドメインを積極的に監視するかどうか。",
					},
				},

				cancel: "キャンセル",
				cta: "変更を保存",
			},

			zoneFileImport: {
				title: "ゾーンファイル",
				description:
					"前回のインポート以降に追加された名前を取り込むには、ゾーンを再度貼り付けてください。テキストは一度読み取るだけで保存されないため、更新のたびにファイルをお願いしています。",
				lastImported: "最終インポート：{$date}。",
				neverImported:
					"ゾーンファイルはまだインポートされていません。このモニターはApexのみを対象としています。",
				cta: "ゾーンファイルをインポート",
			},

			dangerZone: {
				title: "危険な操作",
				deleteMonitor: "モニターを削除",
				deleteDescription: "レコードとチェック履歴も削除されます。この操作は元に戻せません。",
				description: "ここでの操作は元に戻せません。",
				warning: "このモニターを削除すると、DNS チェック、履歴、アラートが完全に失われます。",
			},
		},

		dnsMonitorDetail: {
			overflow: {
				label: "その他の操作",
				review: "レコードを確認",
			},

			configuration: "設定",

			header: {
				title: "DNSモニター「{$name}」",

				action: {
					check: "今すぐチェック",
					refresh: "更新",
					edit: "編集",
				},
			},

			uptimeHistory: "稼働履歴",
			notChecked: "未確認",

			info: {
				domain: "ドメイン",
				status: "ステータス",
				recordsWatched: "監視中のレコード",
				recordsWatchedValue: "{$total}件中{$enabled}件",
				zoneFileImported: "ゾーンファイルのインポート",
				zoneFileNeverImported: "なし — Apexのみ",
			},

			/** The domain's registration as its registry publishes it. */
			registration: {
				title: "ドメイン登録",
				description:
					"1日に1回、ドメインのレジストリから取得します。登録の期限切れの{$days}日前から通知します。",
				status: "登録状態",
				expiresAt: "有効期限",
				registrar: "レジストラ",
				checkedAt: "最終取得",
				eppStatuses: "レジストリのステータス",
				never: "なし",
				notPublished: "公開されていません",
				hiddenByRegistry: "レジストリにより非公開",
				registrant: "登録者",

				statuses: {
					unknown: "未取得",
					valid: "有効",
					expiring: "期限間近",
					expired: "期限切れ",
					unavailable: "利用不可",
					error: "取得に失敗",
				},

				/** Why there is no current registration data, one sentence per fix. */
				reasons: {
					notFound:
						"レジストリにこのドメインの記録がありません。サブドメインではなく登録済みのドメイン名か確認してください。",
					unsupportedTld:
						"このドメインのレジストリはRDAPで登録データを公開していないため、有効期限を取得できません。",
					failing:
						"前回の取得に失敗しました（{$code}）。自動的に再試行され、その間は最後に確認した有効期限に基づいて通知が続きます。",
				},
			},

			/** Email-authentication findings for the monitored domain, one sentence per finding. */
			emailAuth: {
				title: "メール認証",
				description:
					"DMARC・SPF・MTA-STS・TLS-RPT レコードから、受信者がこのドメインの正規のメールを偽装メールと見分けられるかを確認します。",
				empty: "問題は見つかりませんでした。",

				severity: {
					critical: "重大",
					warning: "警告",
					notice: "お知らせ",
				},

				findings: {
					dmarcMissing:
						"{$domain} は DMARC ポリシーを公開していません。認証に失敗したメールへの指示がないため、誰でもこのドメインを名乗って送信できます。",
					dmarcMultiple:
						"{$domain} は複数の DMARC レコードを公開しているため、受信者はすべてを無視します。1 つだけにしてください。",
					dmarcPolicyNone:
						"{$domain} の DMARC ポリシーは p=none で、監視のみを行います。正規のメールが通過していることをレポートで確認したら、p=quarantine または p=reject に変更してください。",
					dmarcTesting:
						"{$domain} の DMARC ポリシーは t=y を指定しているため、受信者は公開ポリシーより 1 段階弱い処理を適用します。テストが終わったら t=y を削除してください。",
					dmarcNoReports:
						"{$domain} の DMARC ポリシーには rua アドレスがないため、このドメインを使うメールについての集計レポートはどの受信者からも届きません。",
					dmarcInvalidTags:
						"{$domain} の DMARC ポリシーには受信者が無視する値があります: {$tags}。",
					spfMissing:
						"{$domain} は SPF レコードを公開していないため、受信者はどのサーバーがメールを送信できるかを確認できません。",
					spfMultiple:
						"{$domain} は複数の SPF レコードを公開しているため、すべての SPF チェックが恒久的エラーで失敗します。1 つにまとめてください。",
					spfInvalid:
						"{$domain} の SPF レコードに構文エラーがあり、すべての SPF チェックが恒久的エラーで失敗します。",
					spfTooManyLookups:
						"{$domain} の SPF レコードには {$count} 回の DNS 参照が必要です。受信者は 10 回で打ち切ってチェックを失敗させるため、include を削除するか展開してください。",
					spfBrokenInclude:
						"{$domain} の SPF レコードが含める {$target} には有効な SPF レコードがないため、そこに到達したチェックは恒久的エラーで失敗します。",
					spfPermissiveAll:
						"{$domain} の SPF レコードは +all で終わっており、インターネット上のあらゆるサーバーにこのドメインとしての送信を許可しています。",
					spfPtr:
						"{$domain} の SPF レコードは ptr メカニズムを使用しています。これは低速で、多くの受信者が無視します。",
					mtaStsMissing:
						"{$domain} は MTA-STS ポリシーを公開していないため、送信者は TLS が提示されたときだけ使用し、メールサーバーの証明書を検証しません。",
					mtaStsInvalid:
						"{$domain} の MTA-STS レコードが無効または重複しているため、送信者はポリシーを無視します。",
					mtaStsTesting:
						"{$domain} の MTA-STS ポリシーはテストモードです。送信者は TLS の失敗を報告しますが、検証されていない接続でも配信します。",
					mtaStsPolicyUnreachable:
						"{$url} の MTA-STS ポリシーファイルを取得できなかったため、送信者はこのドメインにポリシーがないものとして扱います。",
					mtaStsMxMismatch:
						"メールサーバー {$host} は {$domain} の MTA-STS ポリシーに記載されていないため、ポリシーを適用する送信者はこのサーバーに配信しません。",
					tlsRptMissing:
						"{$domain} は TLS-RPT レコードを公開していないため、送信者から TLS 配信エラーの報告が届きません。",
					tlsRptInvalid:
						"{$domain} の TLS-RPT レコードが無効または重複しているため、送信者はレポートを送りません。",
					bimiMissing:
						"{$domain} は BIMI レコードを公開していません。DMARC ポリシーはすでに条件を満たしているため、公開すると対応するメールボックスでメールの横にロゴが表示されます。",
					bimiInvalid:
						"{$domain} の BIMI レコードが無効または重複しているため、メールボックスにロゴは表示されません。",
					bimiDmarcTooWeak:
						"{$domain} は BIMI ロゴを公開していますが、表示されません。DMARC ポリシーを p=quarantine または p=reject にし、t=y・sp=none・100 未満の pct を使わないでください。",
					lookupFailed: "{$record} レコードを参照できませんでした。次回の実行時に再度確認します。",
				},
			},

			stats: {
				totalChecks: {
					label: "総チェック数",
					description: "実行されたDNSチェックの数",
				},

				successRate: {
					label: "成功率",
					description: "成功したチェックの割合",
				},
			},

			results: {
				title: "チェック履歴",
				empty: "まだチェックが実行されていません。",

				table: {
					columns: {
						checkedAt: "チェック日時",
						status: "ステータス",
						findings: "検出結果",
						responseTime: "最も遅いクエリ",
					},
				},

				findings: "{$changed}件変更 · {$missing}件消失 · {$new}件新規",
				noFindings: "変更なし",
				/** A failed query stays out of the diff, so a partial sweep reads as partial. */
				queriesFailed:
					".input {$count :number}\n.match $count\none {{{$count}件のクエリが応答しませんでした}}\n* {{{$count}件のクエリが応答しませんでした}}",
			},

			records: {
				title: "追跡中のレコード",
				description:
					"このドメインでこれまでに確認したすべてのレコードです。監視していないレコードも保持されるため、新規レコードとして再び検出されることはありません。",
				empty: "追跡中のレコードはまだありません。",

				table: {
					columns: {
						name: "名前",
						type: "タイプ",
						value: "値",
						source: "取得元",
						state: "状態",
						watched: "監視",
					},
				},

				source: {
					resolver: "解決結果",
					zone_file: "ゾーンファイル",
				},

				state: {
					ok: "正常",
					changed: "変更",
					missing: "消失",
					new: "新規",
					error: "エラー",
				},

				actions: {
					enable: "監視する",
					disable: "監視を停止",
				},
			},
		},

		/**
		 * The review step between creating a domain monitor and monitoring anything with
		 * it, kept as its own page so a reload lands back on the same pending decision.
		 */
		dnsMonitorReview: {
			header: {
				title: "「{$name}」のレコードを確認",
				description:
					"見つかったレコードは既定ですべて監視します。通知が不要なものはチェックを外してください。いずれの場合もレコードは保持されるため、除外したものが後から新規レコードとして現れることはありません。",
			},

			/** Every line the parser rejects surfaces here, each with its own reason. */
			unparsed: {
				title:
					".input {$count :number}\n.match $count\none {{{$count}行はインポートされませんでした}}\n* {{{$count}行はインポートされませんでした}}",
				description:
					"これらの行は読み取り対象の範囲に含まれません。そこで宣言されている内容は監視されません。",
				line: "{$line :string}行目：{$reason}",

				/** One sentence per parser outcome, so each names the fix it points at. */
				reasons: {
					includeDirective: "手元になく、取得もしないファイルを指しています",
					generateDirective: "一度に多数の名前へ展開されます",
					unsupportedDirective: "読み取り対象のディレクティブではありません",
					nonInternetClass: "インターネットクラスのレコードではありません",
					unsupportedType: "監視対象の 10 種類のレコードタイプに含まれません",
					outOfZone: "別のドメインに属しています",
					malformed: "レコードとして読み取れませんでした",
				},
			},

			groups: {
				resolving: {
					title: "現在解決できるもの",
					description:
						"既知のすべての名前について、対応するすべてのレコードタイプを解決して見つかりました。",
				},
				discovered: {
					title: "新たに見つかったもの",
					description:
						"現在は解決できますが、前回の確認時にはありませんでした。承認されるまで監視しません。知らないうちに現れたレコードを、こちらの判断で期待値にすることはないためです。",
				},
				declared: {
					title: "宣言されているが解決できないもの",
					description:
						"ゾーンファイルには記載されていますが、現時点では応答がありません。指定がない限り監視しません。貼り付けたゾーンはその時点のスナップショットであり、時間とともに古くなるためです。",
					proxiedNote:
						"プロキシ経由のレコードは自身のゾーンのエクスポートには現れず、代わりにプロキシのアドレスを返します。プロキシを使うゾーンではこれが通常の動作であり、何かが壊れている兆候ではありません。",
				},
			},

			/**
			 * A line repeating a record an earlier line declared. Reported apart from the
			 * rejections, since nothing was lost — the record is already tracked from the
			 * first line that declared it.
			 */
			duplicates: {
				title:
					".input {$count :number}\n.match $count\none {{{$count}行は、別の行がすでに宣言しているレコードを宣言していました}}\n* {{{$count}行は、別の行がすでに宣言しているレコードを宣言していました}}",
				description:
					"失われたものはありません。DNS は重複したレコードにも一度だけ応答するため、最初に宣言した行から取り込まれています。",
				line: "{$line :string}行目：{$name} {$type} は{$firstLine :string}行目ですでに宣言されています。",
			},

			/** Said at review, the point where the cap is enforced. */
			namesCap: {
				title: "1 つのモニターで監視できる名前の数を超えています",
				description:
					"このモニターは現在 {$count} 個の名前を対象としていますが、1 回のチェックで確認できるのは {$limit} 個までです。すべての名前を引き続きチェックするには、ゾーンを複数のモニターに分けてください。",
			},

			/** Column headings match the monitor's own record list, so both screens read alike. */
			table: {
				columns: {
					watched: "監視",
					name: "名前",
					type: "タイプ",
					value: "値",
				},

				/** Each box names the record it decides, since the heading appears once, above the whole list. */
				watchRecord: "{$name} の {$type} レコードを監視します",
			},

			empty: "このドメインでは何も見つかりませんでした。",
			cancel: "キャンセル",
			cta: "レコードを保存",
		},

		maintenance: {
			header: {
				title: "メンテナンスウィンドウ",

				action: {
					create: "メンテナンスをスケジュール",
				},
			},

			empty: {
				title: "メンテナンスウィンドウがありません",
				description:
					"計画されたダウンタイム中にアラートを抑制するためのメンテナンスウィンドウをスケジュールしてください。",
				cta: "メンテナンスをスケジュール",
			},

			tabs: {
				label: "メンテナンスステータス",
				active: "実行中",
				upcoming: "予定",
				past: "過去",
			},

			noActive: "実行中のメンテナンスウィンドウはありません",
			noUpcoming: "予定されたメンテナンスウィンドウはありません",
			noPast: "過去のメンテナンスウィンドウはありません",

			table: {
				columns: {
					name: "名前",
					schedule: "スケジュール",
					monitor: "モニター",
					status: "ステータス",
					actions: "アクション",
					scope: "範囲",
					starts: "開始",
					ends: "終了",
				},

				allMonitors: "すべてのモニター",
				recurring: "繰り返し",
				unknownMonitor: "不明なモニター",
				endedEarly: "早期終了",
				edit: "編集",

				status: {
					active: "実行中",
					upcoming: "予定",
					past: "完了",
				},

				actions: {
					menu: "アクションメニュー",
					end: "今すぐ終了",
					delete: "削除",
				},

				confirmation: {
					endMaintenance: "「{$name}」メンテナンスを早期終了してもよろしいですか？",
					deleteMaintenance: "「{$name}」を削除してもよろしいですか？",
				},
			},

			toasts: {
				created: "メンテナンス「{$name}」を予定しました",
				updated: "メンテナンス「{$name}」を保存しました",
				deleted: "メンテナンス「{$name}」を削除しました",
				ended: "メンテナンス「{$name}」を終了しました",
			},
		},

		createMaintenance: {
			header: {
				title: "メンテナンスをスケジュール",
			},

			form: {
				sections: {
					coverage: {
						title: "対象範囲",
						description: "このメンテナンス期間に名前を付け、適用するモニターを選びます。",
					},
					schedule: {
						title: "スケジュール",
						description: "メンテナンス期間の開始と終了です。",
					},
					behavior: {
						title: "動作",
						description: "期間中の動作と、繰り返すかどうかです。",
					},
				},

				fields: {
					name: {
						label: "名前",
						placeholder: "データベースアップグレード",
						description: "メンテナンス作業の説明。",
					},

					monitor: {
						label: "モニター",
						description:
							"特定のモニターを選択するか、すべてのモニターの場合は空のままにしてください。",
						all: "すべてのモニター",
					},

					startsAt: {
						label: "開始時刻",
						description: "メンテナンスウィンドウが始まる時刻。",
					},

					duration: {
						label: "期間",
						description: "メンテナンスウィンドウの長さ。",
						options: {
							"15m": "15分",
							"30m": "30分",
							"1h": "1時間",
							"2h": "2時間",
							"4h": "4時間",
							"8h": "8時間",
						},
					},

					suppressAlerts: {
						label: "アラートを抑制",
						description: "このメンテナンスウィンドウ中はアラートを送信しません。",
					},

					showOnStatusPage: {
						label: "ステータスページに表示",
						description: "公開ステータスページにメンテナンス通知を表示します。",
					},

					isRecurring: {
						label: "繰り返し",
						description: "このメンテナンスウィンドウをスケジュールに従って繰り返します。",
					},

					recurringPattern: {
						label: "繰り返しパターン",
						placeholder: "weekly:monday:02:00-04:00",
						description:
							"パターン形式：'daily:HH:MM-HH:MM'、'weekly:曜日:HH:MM-HH:MM'、または'monthly:日:HH:MM-HH:MM'",
					},
				},

				preview: {
					label: "メンテナンスウィンドウ",
				},

				cta: "メンテナンスをスケジュール",
			},
		},

		editMaintenance: {
			header: {
				title: "{$name} を編集",
			},

			form: {
				cta: "変更を保存",
				cancel: "キャンセル",
				sections: {
					coverage: {
						title: "対象範囲",
						description: "このメンテナンス期間に名前を付け、適用するモニターを選びます。",
					},
					schedule: {
						title: "スケジュール",
						description: "メンテナンス期間の開始と終了です。",
					},
					behavior: {
						title: "メンテナンス中",
						description: "期間中のアラートとステータスページの挙動です。",
					},
					recurrence: {
						title: "繰り返し",
						description: "1 回だけでなく、スケジュールに沿ってこの期間を繰り返します。",
					},
				},
			},

			endNow: {
				cta: "メンテナンスを今すぐ終了",
				title: "この期間を終了する",
				description: "この期間は現在進行中です。",
				warning:
					"今すぐ終了すると、アラートが再開され、ステータスページからメンテナンスのお知らせが消えます。期間の設定自体は残ります。",
			},

			danger: {
				title: "危険な操作",

				description: "このメンテナンス期間に対する取り消せない操作です。",
				warning: "このメンテナンス期間の削除は元に戻せません。",
				delete: {
					trigger: "メンテナンスウィンドウを削除",
				},
			},
		},

		maintenanceWindows: {
			form: {
				fields: {
					name: {
						label: "名前",
					},

					scope: {
						description:
							"このメンテナンスウィンドウが対象とする範囲です。チーム全体のままにするか、モニターの種類で絞り込むか、特定の 1 つだけを指定できます。",
					},

					startsAt: {
						label: "開始時刻",
					},

					endsAt: {
						label: "終了時刻",
					},

					suppressAlerts: {
						label: "この期間中はアラートを抑制",
					},

					showOnStatusPage: {
						label: "ステータスページに表示",
					},

					recurring: {
						label: "繰り返し",
					},

					recurringPattern: {
						label: "繰り返しパターン（繰り返しの場合）",
						placeholder: "weekly:monday:02:00-04:00",
						description:
							"daily:HH:MM-HH:MM、weekly:<曜日>:HH:MM-HH:MM、または monthly:<日>:HH:MM-HH:MM（UTC）。",
					},
				},

				/** Shown beside the field a refused save needs fixed, saying what to enter instead. */
				issues: {
					generic: "強調表示された項目を確認して、もう一度お試しください。",
					name: "ウィンドウ名を255文字以内で入力してください。",
					scope: "リストから範囲を選んでください。指定されていたモニターは削除されています。",
					startsAt: "ウィンドウの開始日時をUTCで入力してください。",
					endsAt: "ウィンドウの終了日時をUTCで入力してください。",
					endsBeforeStart: "終了日時は開始日時より後にしてください。",
				},
			},
		},

		reports: {
			header: {
				title: "レポート",
				description:
					"1か月、四半期、または任意の日付範囲の稼働率レポートをCSVでダウンロードし、保管したりクライアントに送ったりできます。",
			},
			form: {
				range: {
					legend: "日付範囲（UTCの日）",
					from: "開始日",
					to: "終了日",
					presets: "クイック選択",
				},
				presets: {
					lastMonth: "先月",
					last30Days: "過去30日間",
					lastQuarter: "前四半期",
					yearToDate: "年初から今日まで",
				},
				monitors: {
					label: "モニター",
					all: "すべてのモニター",
					statusPages: "ステータスページのモニター",
					types: "種類別のモニター",
				},
				dialect: {
					legend: "形式",
					spreadsheet: {
						label: "スプレッドシート",
						description:
							"Excel、Numbers、Googleスプレッドシートで、あなたの言語の列名と数値形式で開けます。",
					},
					standard: {
						label: "標準CSV",
						description:
							"カンマ区切り、固定の列名、小数点はドットで、スクリプトやインポート向けです。",
					},
				},
				submit: {
					summary: "稼働率の概要をダウンロード",
					summaryDescription: "範囲全体について、モニターごとに1行です。",
					daily: "日別の稼働率をダウンロード",
					dailyDescription: "モニターごと、1日ごとに1行です。",
					archive: "両方をZIPでダウンロード",
					archiveDescription: "概要と日別レポートを、2つのCSVファイルとして1つのZIPにまとめます。",
				},
			},
			errors: {
				invalid: "両方の日付に、カレンダーに存在する日を入力してください。",
				reversed: "開始日は終了日と同じか、それより前にしてください。",
				future: "今日のチェック結果はまだ集計中のため、レポートは遅くとも昨日までです。",
				tooLong: "1つのレポートの範囲は最大366日です。",
				scope: "このチームのステータスページか、モニターの種類を選んでください。",
			},
			about: {
				title: "数値の計算方法",
				uptime:
					"稼働率は、範囲内の全チェックに対する成功したチェックの割合で、ダッシュボードやダイジェストと同じ値です。HTTPモニターでは、低下したチェックは失敗として数えます。",
				days: "日付はUTCです。チェックの記録がない日は、稼働として数えずに除外します。",
				maintenance:
					"メンテナンス時間（分）はモニターごとに記載します。メンテナンス中のチェックも稼働率に含まれます。",
			},
			columns: {
				monitor: "モニター",
				type: "種類",
				target: "対象",
				days_with_data: "データのある日数",
				total_checks: "チェック総数",
				successful_checks: "成功したチェック",
				failed_checks: "失敗したチェック",
				uptime_percent: "稼働率 %",
				avg_response_time_ms: "平均応答時間 (ms)",
				max_response_time_ms: "最大応答時間 (ms)",
				days_down: "ダウンした日数",
				days_degraded: "低下した日数",
				maintenance_minutes: "メンテナンス（分）",
				date: "日付 (UTC)",
				status: "ステータス",
			},
			types: {
				http: "HTTP",
				dns: "DNS",
				tcp: "TCP",
				cron: "Cronジョブ",
				flow: "フロー",
			},
			statuses: {
				up: "稼働",
				degraded: "低下",
				down: "ダウン",
			},
		},
		alertHistory: {
			header: {
				title: "アラート履歴",
				description: "直近{$limit}件の送信を新しい順に表示しています。",
			},

			filters: {
				toolbar: "アラート履歴を絞り込む",
				event: "イベント",
				status: "送信",
			},

			noResults: {
				title: "条件に一致する送信はありません",
				description: "フィルターを外すと、さらに履歴が表示されます。",
			},

			breadcrumbs: {
				alerts: "アラート",
			},

			empty: {
				title: "アラートイベントがありません",
				description:
					"モニターがアラートをトリガーすると、アラートイベントがここに表示されます。アラートを設定して開始してください。",
				cta: "アラートを表示",
			},

			table: {
				label: "アラートイベント",

				columns: {
					alert: "アラート",
					monitor: "モニター",
					eventType: "イベント",
					status: "ステータス",
					sentAt: "時刻",
				},

				unknownAlert: "不明なアラート",
				unknownMonitor: "不明なモニター",

				eventType: {
					down: "ダウン",
					up: "復旧",
					degraded: "低下",
				},

				status: {
					pending: "保留中",
					sent: "送信済み",
					skipped_cooldown: "スキップ（クールダウン）",
					skipped_cap: "スキップ（繰り返し上限）",
					skipped: "スキップ",
					failed: "失敗",
				},
			},
		},

		createAlert: {
			header: {
				title: "アラートを作成",
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			form: {
				sections: {
					basics: {
						title: "基本情報",
						description: "このアラートの名前と、監視するモニターです。",
					},
					channel: {
						title: "通知チャンネル",
						description: "通知の送信先です。選んだチャンネルの項目だけが必須です。",
					},
					delivery: {
						title: "配信ルール",
						description:
							"復旧を通知するかどうかと、モニターがダウンしている間に通知を繰り返す間隔です。",
					},
				},

				fields: {
					name: {
						label: "名前",
						placeholder: "CTOアラート",
						description: "アラートを識別するための名前。",
					},

					strategy: {
						label: "戦略",
						description: "アラートに使用する戦略。",
						options: {
							webhook: "Webhook",
							email: "メール",
							slack: "Slack",
							discord: "Discord",
							pagerduty: "PagerDuty",
						},
					},

					config: {
						webhook: {
							url: {
								label: "Webhook URL",
								placeholder: "https://example.com/webhook",
								description: "アラートペイロードを送信するURL。",
							},
							secret: {
								label: "シークレット",
								placeholder: "オプションのシークレット",
								description:
									"リクエストヘッダーに含めるオプションのシークレット。このシークレットを使用したペイロードのHMAC SHA256署名が`Webhook-Signature`ヘッダーとして追加されます。",
							},
						},
						email: {
							to: {
								label: "メールアドレス",
								placeholder: "cto@example.com",
								description: "アラートを送信するメールアドレス。",
							},

							subjectPrefix: {
								label: "件名プレフィックス",
								placeholder: "[Uptimeアラート]",
								description:
									"メール件名に追加するオプションのプレフィックス。受信箱でアラートをフィルタリングするのに便利です。",
							},
						},
						slack: {
							webhookUrl: {
								label: "Slack Webhook URL",
								placeholder: "https://hooks.slack.com/services/...",
								description:
									"Slackの受信Webhook URL。api.slack.com/apps > 受信Webhookで作成できます。",
							},
						},
						discord: {
							webhookUrl: {
								label: "Discord Webhook URL",
								placeholder: "https://discord.com/api/webhooks/...",
								description:
									"DiscordのWebhook URL。サーバー設定 > 連携サービス > Webhookで作成できます。",
							},
						},
					},

					notifyOnRecovery: {
						label: "復旧時に通知",
						description:
							"モニターがダウン状態から復旧した時にアラートを送信します。復旧時間とダウンタイムの期間が含まれます。",
					},

					cooldown: {
						label: "アラートクールダウン",
						description:
							"同じタイプのアラート間の最小時間。継続的な障害中のアラート疲れを防ぎます。",
						options: {
							none: "クールダウンなし",
							"5min": "5分",
							"15min": "15分",
							"30min": "30分",
							"1hour": "1時間",
							"2hours": "2時間",
							custom: "カスタム",
						},
						custom: {
							label: "カスタムクールダウン（分）",
							placeholder: "分を入力",
							description: "アラート間の分数を入力してください。",
						},
					},
				},

				cta: "アラートを作成",
			},
		},

		editAlert: {
			header: {
				title: "アラートを編集",
				named: "{$name}を編集",
			},

			form: {
				cta: "変更を保存",
				cancel: "キャンセル",
				sections: {
					basics: {
						title: "監視対象",
						description:
							"このアラートに名前を付け、すべてのモニターを対象にするか、1 つだけにするかを選びます。",
					},
					channel: {
						title: "通知方法",
						description: "チャンネルを選び、送信先を入力します。",
					},
					delivery: {
						title: "配信ルール",
						description: "復旧通知と、障害中にアラートを繰り返す間隔を設定します。",
					},
				},
			},

			danger: {
				title: "危険な操作",

				description: "このアラートに対する取り消せない操作です。",
				warning:
					"このアラートを削除すると、送信されるすべての通知が停止します。この操作は元に戻せません。",
				delete: {
					trigger: "アラートを削除",
				},
			},
		},

		logout: {
			title: "ログアウトしてもよろしいですか？",
			cta: "ログアウト",
		},
		devLogin: {
			title: "開発用サインイン",
			description:
				"IDプロバイダーを使わず、シードユーザー {$email} としてサインインします。ローカル実行でのみ応答します。",
			cta: "{$name} としてサインイン",
			link: "開発用ログイン",
		},

		trial: {
			/**
			 * The report as its own page, reachable by the watch's token. Every figure is
			 * computed from stored checks, so a watch with no completed check shows an em
			 * dash and wording admitting nothing has been observed yet.
			 */
			report: {
				meta: {
					title: "{$days} 日間のサイト健全性レポート — Uptime",
					description:
						"無料の 1 週間の監視で、あなたのサイトについて記録した稼働率、チェック回数、インシデントです。",
				},
				eyebrow: "{$days} 日間の健全性レポート",
				period: "{$start} 〜 {$end}（{$zone}）を監視",
				bar: {
					caption: "{$days} 日間を 1 日 1 ブロックで、古い順に表示しています。",
					status: {
						up: "終日正常",
						degraded: "1 回以上低速",
						down: "1 回以上停止",
						noData: "この日はチェックなし",
					},
				},
				summary: {
					title: "記録した内容",
					uptime: "稼働率",
					checks: "完了したチェック",
					healthy: "完全に正常だったチェック",
					noChecks:
						"まだ完了したチェックがないため、この URL について報告できることはありません。最初の 1 時間ごとのチェックは、監視の開始から 1 時間後に実行されます。",
				},
				incidents: {
					title: "インシデント",
					unknown:
						"まだ完了したチェックがないため、この URL にインシデントがあったかどうかは分かりません。",
					none: ".input {$count :number}\n.match $count\n* {{インシデントなし：完了した {$count} 件のチェックはすべて期待どおりに応答しました。}}",
					summary: ".input {$count :number}\n.match $count\n* {{{$count} 件のインシデント。}}",
					entry:
						".input {$count :number}\n.match $count\n* {{最初の失敗を {$started} に検知——{$count} 件のチェックが連続して失敗しました。}}",
				},
				timing: {
					title: "応答時間",
					fastest: "最速",
					average: "平均",
					slowest: "最遅",
					basis:
						".input {$count :number}\n.match $count\n* {{応答した {$count} 件のチェックを対象に計測しました。}}",
				},
				cta: {
					title: "月 {$price} でこのサイトの監視を続ける",
					action: "監視を始める",
					convertible: {
						body: "サインインしていただければ、この URL を実際のモニターに変え、上記の履歴もそのまま引き継ぎます。",
					},
					expired: {
						body: "この無料の 1 週間は引き継ぎ可能な期間を過ぎているため、上記の履歴はここに残ります。とはいえ、この URL の本格的な監視はいつでも始められます。",
					},
					converted: {
						title: "この URL はすでに監視されています",
						body: "この対象はモニターに変換済みのため、現在はあなた自身のスケジュールでチェックされています。",
						action: "ダッシュボードを開く",
					},
				},
			},

			meta: {
				title: "無料の {$days} 日間ウェブサイト健全性レポート — Uptime",
				description:
					"いますぐあなたのサイトをチェックし、その後 {$days} 日間 1 時間ごとにチェックして、分かったことをメールでお送りします。アカウントもカードも不要です。",
			},

			heading: "あなたのサイトの無料 {$days} 日間健全性レポート",
			intro:
				"URL を入力すると、当社ネットワークからいますぐチェックを実行します。有料モニターが実行するものと同じチェックです。そのあとメールアドレスを入力いただければ、{$days} 日間 1 時間ごとにチェックを続け、最後にレポートをお送りします。",

			form: {
				url: {
					label: "チェックする URL",
					description: "公開インターネット上の http:// または https:// のアドレス。",
					placeholder: "https://example.com",
				},
				submit: "最初のチェックを実行する",
			},

			expired: {
				title: "このフォームは送信前に期限切れになりました",
				description:
					"前回の更新より前に開かれたため、受け付けられませんでした。入力内容はそのまま残っています。もう一度送信してください。",
			},

			refusal: {
				title: "チェックは実行されませんでした",
				blockedTarget:
					"そのアドレスは代理でチェックできません。ポート 80 または 443 の公開された http:// もしくは https:// の URL で、ユーザー名とパスワードを含まず、公開インターネット上のアドレスに解決される必要があります。",
				challengeIncomplete: "認証を完了していただければ、チェックを実行できます。",
				failedChallenge:
					"リクエストがブラウザーから送られたことを確認できませんでした。ページを再読み込みしてやり直してください。",
				rateLimited: "1 分後にもう一度チェックできます。",
				rateLimitedFor: "{$seconds} 秒後にもう一度チェックできます。",
				budgetExhausted:
					"本日分の無料チェックはすべて実行済みです。これは当社側の事情で、あなたの URL の問題ではありません。明日また来ていただくか、監視を始めていただければ 1 分ごとにチェックします。",
				unavailable:
					"当社側の事情でチェックを実行できなかったため、URL について何も分かりませんでした。これは当社側の問題で、お客様の問題ではありません。少し時間をおいてお試しください。",
			},

			result: {
				checkAnother: "別の URL をチェック",
				noResponse: "応答なし",
				httpStatus: "HTTP {$status}",
				milliseconds: "{$value} ms",
				checkedAt: "{$time} に実行",

				redirect: {
					badge: "リダイレクト",
					title: "この URL は別の場所へリダイレクトします",
					description:
						"応答はありましたが、その内容は別のアドレスへの案内でした。そこへは行っていません。入力された URL だけをチェックする方針で、これがこの入力欄を本来届くべきでない場所への踏み台にさせない仕組みです。転送先を指定して調べれば、その実際の結果が得られます。",
					destination: "転送先は {$url} です",
					action: "そちらをチェックする",
					unknownDestination:
						"転送先は読み取っていません。ブラウザーでこの URL を開いて到達先を確認し、そのアドレスをここでチェックしてください。",
				},

				status: {
					up: "正常",
					degraded: "低速",
					down: "停止",
				},
			},

			lead: {
				title: "無料の {$days} 日間レポートを受け取る",
				description:
					"いまご覧になったチェックが 1 回目です。メールアドレスを入力いただければチェックを継続し、{$days} 日間のチェックで分かったことをお伝えします。",
				consent: "Uptime 自体についても、ときどきメールを送ってよい。",
				consentNote: "どちらを選んでもチェックは届きます。",
				promise:
					"すべてのメールに、ワンクリックでチェックを止めてアドレスを削除するリンクが付いています。",
				submit: "無料の {$days} 日間レポートを開始する",

				/**
				 * What a visitor is agreeing to, placed beside the field so it reads before
				 * submission. Each line matches what the system actually does: the probed
				 * address, the watch's own cadence and length, and the three emails that exist.
				 */
				expectations: {
					target:
						"チェックを続けるのは {$url} です。いまチェックしたアドレスそのものだけで、それ以外は対象になりません。",
					cadence: "{$days} 日間、1 時間ごとに 1 回。",
					emails:
						"1 日 1 通のまとめ、ステータスが変化したときのお知らせ、そして最後に完全なレポート。",
					noAccount: "カードもパスワードも不要、作成するアカウントもありません。",
				},

				email: {
					label: "メールアドレス",
					placeholder: "you@example.com",
					error: "メールアドレスの形式ではないようです。",
					disposable:
						"使い捨てメールサービスのアドレスは使用できません。普段お使いのアドレスを入力してください。",
					noMailServer: "{$domain} はメールを受信できません。アドレスをご確認ください。",
					typo: "{$suggestion} のことですか？ {$email} のままにする場合は、もう一度送信してください。",
				},
			},

			monitor: {
				title: "この URL の監視を続ける",
				description:
					"この 1 回のチェックをモニターにしましょう。同じチェックをお好みの間隔で実行し、変化があればすぐにお知らせします。",
				subscribeDescription:
					"この 1 回のチェックをモニターにしましょう。同じチェックをお好みの間隔で実行し、変化があればすぐにお知らせします。サブスクリプションが有効になり次第、実行を開始します。",
				create: "この URL のモニターを作成",
				subscribe: "サブスクリプションを開始",
			},

			watching: {
				title: "監視を開始しました",
				description:
					"{$url} の最初の 1 時間ごとのチェックは 1 時間後に実行され、{$days} 日間チェックを続けます。いま実行したチェックの控えはすでに受信箱に届いています。",
			},

			repeated: {
				title: "このURLはすでにチェック済みです",
				description:
					"{$url} は以前のお申し込みですでに無料レポートをご利用済みです。1 つの URL につき 30 日ごとに 1 回となります。これまでのチェック結果はメールでお送りしましたので、新しい監視は開始していません。",
			},

			benefits: {
				title: "レポートに含まれる内容",
				description:
					"有料モニターがこの URL について教えてくれることをすべて、{$days} 日間、無料で。",

				list: {
					hourly: {
						title: "1 時間ごとのチェック",
						description: "{$days} 日間、有料モニターと同じネットワークから。",
					},
					changes: {
						title: "変化したときのメール",
						description:
							"落ちても戻っても分かります。1 日 1 通までなので、不安定なサイトでも受信箱があふれません。",
					},
					digest: {
						title: "1 日 1 通のまとめ",
						description:
							"URL の状態が一目で分かります。最後には {$days} 日間の全体を 1 通のレポートにまとめます。",
					},
					noAccount: {
						title: "アカウントもカードも不要",
						description: "登録は不要で、ワンクリックで完全に停止できます。",
					},
				},
			},

			more: {
				title: "ウェブサイトだけではありません",
				description:
					"無料レポートは HTTP が対象です。有料アカウントでは、さらに 3 つを見守ります。",

				list: {
					tcp: {
						title: "TCP",
						description:
							"ポートが応答し続けていることが分かります。データベース、メールサーバー、ゲームサーバーなど、ウェブサイト以外にも。",
					},
					dns: {
						title: "DNS",
						description:
							"レコードが本来の宛先を指したままであることが分かります。乗っ取りや設定ミスを見逃しません。",
					},
					cron: {
						title: "cron ジョブ",
						description:
							"夜間バックアップが終わったことが分かり、終わらなかった夜には知らせが届きます。",
					},
				},
			},

			cta: {
				badge: "レポートが終わったあとに",
				title: "月 {$price} でこのサイトの監視を続ける",
				description:
					"登録すると、この URL は実際のモニターになり、チェック履歴もそのまま引き継がれるので、何もやり直しにはなりません。1 時間ごとではなく 1 分ごとのチェック、好きなだけの URL、普段使っている場所へのアラート、ステータスページ、そして 1 年分の履歴が付きます。",
				action: "このサイトの監視を続ける",
				pricing: "料金を見る",
			},
		},

		unsubscribe: {
			confirm: {
				title: "これらのメールを停止しますか？",
				body: "このアドレスが依頼したチェックをすべて終了し、アドレスとそれに紐づく記録をすべて削除します。何も残らないため元に戻すことはできませんが、いつでも当社サイトからやり直せます。",
				cta: "はい、停止して削除する",
			},

			done: {
				title: "配信を停止しました",
				body: "そのアドレスはリストから外れ、依頼されていたチェックも停止しました。今後そのアドレスへ何かを送ることはありません。いつでも当社サイトからやり直せます。",
				cta: "サイトに戻る",
			},
		},
		digestUnsubscribe: {
			confirm: {
				title: "このレポートを停止しますか？",
				body: "所属するすべてのチームについて、このレポートが届かなくなります。アラートと招待は引き続き届き、アカウント設定からいつでも再開できます。",
				cta: "はい、停止する",
			},

			done: {
				title: "レポートを停止しました",
				body: "このレポートは今後届きません。アラートと招待は引き続き届き、アカウント設定からいつでも再開できます。",
				cta: "サイトに戻る",
			},

			invalid: {
				title: "このリンクは無効です",
				body: "この配信停止リンクは不完全か、変更されています。最新のレポートにあるリンクを使うか、サインインしてアカウント設定から受け取るレポートを選んでください。",
				cta: "サイトに戻る",
			},
		},
		splat: {
			notFound: {
				title: "見つかりません",
				description: "お探しのページは存在しません。",
			},
		},

		account: {
			meta: {
				title: "アカウント - Uptime",
				description: "アカウント設定とチームを管理します。",
			},

			header: {
				title: "アカウント",
			},

			nav: "アカウントのセクション",

			deleteConfirm: {
				title: "アカウントを削除しますか?",
			},

			form: {
				actions: {
					cancel: "キャンセル",
				},
			},

			profile: {
				title: "プロフィール",
				description: "個人情報。",

				card: {
					title: "プロフィール詳細",
					description: "お名前、メールアドレス、アバター。",
				},

				manage: {
					title: "情報を変更する",
					description:
						"お名前、画像、メールアドレス、パスワードは、ログインに使うアカウントで管理されています。変更はそちらで行ってください。",
					cta: "アカウントを管理",
				},
			},

			language: {
				title: "言語設定",
				description: "インターフェースの優先言語を選択してください。",

				card: {
					title: "言語",
					description: "ダッシュボードとメール通知に適用されます。",
				},

				form: {
					fields: {
						language: {
							label: "優先言語",
							description: "優先言語を選択してください。自動検出はブラウザの設定を使用します。",
							options: {
								auto: "自動検出",
								en: "English",
								es: "Español",
								de: "Deutsch",
								ja: "日本語",
								fr: "Français",
								it: "Italiano",
							},
						},
					},

					cta: "言語を保存",
				},
			},

			emails: {
				title: "メール",
				description: "お送りするメールを選択してください。",

				card: {
					title: "メール通知",
					description: "所属しているすべてのチームに適用されます。アラートと招待には影響しません。",
				},

				list: {
					teamDailyDigest: {
						name: "モニターの日次レポート",
						description: "毎朝、チームごとに1通、前日の各モニターの状態をまとめてお送りします。",
					},
					teamWeeklyDigest: {
						name: "モニターの週次レポート",
						description:
							"月曜日に、過去7日間の同じレポートを、1週間の稼働率を日ごとに添えてお送りします。",
					},
				},

				form: {
					cta: "メール設定を保存",
				},
			},

			teams: {
				title: "参加中のチーム",
				description: "あなたがメンバーになっているチームです。",

				actions: {
					createTeam: "チームを作成",
				},

				empty: {
					title: "チームがまだありません",
					description: "チームを作成して、サービスの監視を始めましょう。",
					cta: "チームを作成",
				},

				table: {
					label: "チーム",
					description: "あなたが所属しているすべてのチームです。",

					columns: {
						team: "チーム",
						role: "ロール",
						actions: "操作",
					},

					role: {
						member: "メンバー",
						admin: "管理者",
						owner: "オーナー",
					},

					actions: {
						menu: "アクションメニュー",
						leave: "チームから脱退",
					},

					confirmation: {
						leaveTeam: "{$name}から脱退してもよろしいですか？",
					},
				},
			},

			dataExport: {
				title: "あなたのデータ",
				description: "このアプリが保持しているあなたに関するすべてをダウンロードできます。",

				card: {
					title: "データをエクスポート",
					description: "JSONファイル1つ。ご依頼をいただいた時点で生成し、保存はしません。",
					includes:
						"プロフィールと各種設定、所属しているすべてのチームとそこでの役割、そして所有しているチームについてはそのモニター、アラート、メンテナンスウィンドウ、ステータスページ、認証済みドメインが含まれます。",
					excludes:
						"持ち出す権利のないものは含まれません：他のメンバーの情報、招待先のアドレス、APIキーのハッシュ、Webhookのシークレット、SlackやDiscordのWebhook URL。チェック履歴も含まれません——上記の設定から生成されるものであり、ファイル内にもそう記載されています。",
				},

				form: {
					cta: "JSONをダウンロード",
				},
			},

			deleteAccount: {
				title: "アカウントを削除",
				description: "アカウントを閉鎖し、その背後にあるデータを削除します。",

				queued: {
					title: "削除を受け付けました",
					description:
						"アカウントは削除の順番待ちに入っており、まだ何も削除されていません。1日以内に実行され、完了したらメールでお知らせします。まだ止められます——実行前であれば、下からいつでも取り消せます。",
					requestedAt: "{$date}に依頼されました。",
					cta: "削除を取り消す",
				},

				card: {
					title: "アカウントを削除",
					description:
						"アカウントを削除の順番待ちに入れます。このフォームを送信した時点では何も削除されません。",

					whatHappens:
						"ご依頼は順番待ちに入り、あなたはサインアウトされます。1日以内にサブスクリプションを解約し、データを削除し、完了をメールでお知らせします。それまでは何も失われておらず、サインインしなおせば取り消せます。",

					noOwnedTeams:
						"所有しているチームはないため、削除されるのはあなた自身の所属情報と各種設定だけです。所属しているチームは、あなたが抜けたあともそのまま続きます。",

					ownedTeamsIntro:
						"他の人と共有しているチームは、最も長く在籍している管理者に引き継がれます。他に管理者がいない場合は、最も長く在籍しているメンバーに引き継がれ、その方にメールでお知らせします。あなただけが参加しているチームは、モニター、アラート、ステータスページ、APIキーとともに、アカウントと一緒に削除されます：",
					ownedTeam:
						".input {$count :number}\n.match $count\n* {{{$name} — 他のメンバー（{$count}名）の1名に引き継がれます。}}",
					ownedTeamAlone: "{$name} — 他に参加者がいないため削除されます。",

					checksStop:
						"所有しているチームのチェックの料金は、あなたのサブスクリプションで支払われています。共有しているチームでは、新しい所有者がサブスクリプションに登録するまで、定期チェックが停止します。",

					retained: {
						intro: "削除できないものもあり、それを隠さずお伝えします：",
						billing:
							"決済プロバイダーが保持している請求書と支払い記録——税法により保管が義務付けられています。",
						analytics:
							"分析ストアに保存されたモニターのチェック結果。追記専用のため、レコードは保持期間の満了で消えるまで、前倒しで削除できません。",
						logs: "サーバーのリクエストログ。これも同じ種類の保持期間で消えます。",
						identity:
							"サインインに使われるID情報。これは当サービスではなく、サインインに使用しているIDプロバイダーに属します。",
					},

					confirmation: {
						label: "確認のため「DELETE」と入力してください",
						placeholder: "DELETE",
					},

					cta: "アカウントの削除を予約する",
				},
			},
		},

		createTeam: {
			header: {
				title: "チームを作成",
				description: "サービスを監視するための新しいチームを作成します。",
			},

			dialog: {
				close: "ダイアログを閉じる",
			},

			form: {
				fields: {
					name: {
						label: "チーム名",
						placeholder: "最高のチーム",
						description: "新しいチームの名前を選択してください。",
					},
				},

				cancel: "キャンセル",
				cta: "チームを作成",
			},
		},

		settings: {
			header: {
				title: "チーム設定",
			},

			nav: "チーム設定",

			fieldErrors: {
				name: "チーム名を入力してください。",
			},

			deleteConfirm: {
				title: "{$name} を削除しますか?",
				label: "確認のため「{$name}」と入力してください",
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			sections: {
				general: {
					title: "一般",
					description: "チームの基本情報を管理します。",
				},
			},

			form: {
				card: {
					title: "チームプロフィール",
					description: "チームの名前とロゴを更新します。",
				},

				fields: {
					logo: {
						label: "ロゴURL",
						placeholder: "https://example.com/logo.png",
						description: "チームのロゴ画像のURL。",
						error: "https:// で始まる完全なURLを入力するか、空欄にしてロゴを削除してください。",
					},
					name: {
						label: "チーム名",
						placeholder: "マイチーム",
						description: "チームの名前。",
					},
				},

				actions: {
					cancel: "キャンセル",
					save: "変更を保存",
				},
			},

			members: {
				title: "メンバー",
				description: "チームメンバーと役割を管理します。",

				actions: {
					invite: "メンバーを招待",
				},

				table: {
					label: "現在のメンバー",
					description: "このチームにアクセスできるメンバー。",

					columns: {
						name: "名前",
						role: "役割",
						actions: "アクション",
					},

					role: {
						member: "メンバー",
						admin: "管理者",
						owner: "オーナー",
					},

					actions: {
						menu: "アクションメニュー",
						remove: "チームから削除",
						transfer: "オーナー権限を移譲",
						changeRole: {
							member: "管理者に変更",
							admin: "メンバーに変更",
							owner: "オーナーは変更できません",
						},
					},

					confirmation: {
						removeMember: "{$name}をチームから削除してもよろしいですか？",
					},
				},

				invitedTable: {
					label: "保留中の招待",
					description: "招待されたがまだ参加していないメンバー。",

					columns: {
						email: "メール",
						expires: "有効期限",
						actions: "アクション",
					},

					expires: {
						expired: "期限切れ",
					},

					actions: {
						menu: "アクションメニュー",
						copy: "招待リンクをコピー",
						revoke: "招待を取り消し",
					},

					confirmation: {
						revokeInvite: "{$email}の招待を取り消してもよろしいですか？",
					},

					empty: {
						description: "保留中の招待はありません。",
					},
				},
			},

			domains: {
				title: "ドメイン",
				description: "チームの確認済みドメインを管理します。",

				actions: {
					addDomain: "ドメインを追加",
				},

				table: {
					label: "確認済みドメイン",

					columns: {
						hostname: "ホスト名",
						id: "確認ID",
						verifiedAt: "確認日時",
						actions: "アクション",
					},

					verifiedAt: {
						pending: "確認待ち",
					},

					actions: {
						menu: "アクションメニュー",
						copy: "確認IDをコピー",
						remove: "ドメインを削除",
						retryVerification: "確認を再試行",
					},

					confirmation: {
						removeDomain: "{$hostname}をチームから削除してもよろしいですか？",
					},

					empty: {
						description: "確認済みドメインはまだありません。",
					},
				},

				form: {
					title: "ドメインを追加",

					fields: {
						hostname: {
							label: "ドメイン",
							placeholder: "example.com",
							description: "{$team}に追加したいドメイン。",
						},
					},

					cta: "ドメインを追加",
				},

				instructions: {
					title: "ドメインを確認する方法",
					description:
						"ドメインを確認するには、DNS設定に以下の{#code}TXT{/code}レコードを追加してください：",

					record: {
						name: {
							label: "名前",
							value: "_ping-verification",
						},
						content: {
							label: "内容",
							value: "VERIFICATION_ID",
						},
					},

					note: "{#code}VERIFICATION_ID{/code}を上に表示されている実際の確認IDに置き換えてください。",
					disclaimer: "DNS変更の反映には時間がかかる場合があるため、確認が遅れることがあります。",
				},
			},

			billing: {
				title: "請求",
				description: "サブスクリプションと支払い詳細を管理します。",

				card: {
					title: "サブスクリプションと支払い",
					description: "請求書の確認、支払い方法の更新、サブスクリプションの管理。",
					notice: "請求設定を管理するためにPolarのカスタマーポータルにリダイレクトされます。",
					cta: "請求ポータルを開く",
				},
			},

			danger: {
				title: "危険ゾーン",
				description: "チームに影響を与える取り消し不可能なアクション。",

				card: {
					title: "チームを削除",
					description: "このチームとすべてのデータを完全に削除します。この操作は取り消せません。",
					warning:
						"サブスクリプションがキャンセルされ、すべてのモニター、アラート、ドメイン、メンバー、招待が削除されます。",
					confirmation: {
						label: "確認のためDELETEと入力",
						placeholder: "DELETE",
					},
					cta: "チームを削除",
				},
			},

			error: {
				forbidden: {
					title: "このページにアクセスする権限がありません。",
					description: "チーム管理者にお問い合わせください。",
				},

				unknown: {
					title: "予期しないエラーが発生しました。",
					description: "後でもう一度お試しいただくか、サポートにお問い合わせください。",
				},
			},
		},

		flowMonitorDetail: {
			header: {
				breadcrumb: { flowMonitors: "フローモニター" },
				action: { edit: "編集", more: "その他の操作" },
			},

			info: {
				status: "ステータス",
				interval: "実行間隔",
				lastChecked: "最終チェック",
				enabled: "有効",
				monitoring: "監視",
				active: "有効",
			},

			stats: {
				passRate: { label: "成功率" },
				avgDuration: { label: "平均所要時間" },
				totalRuns: { label: "総実行回数" },
			},

			failure: {
				title: "最後の失敗",
				failedTest: "{$test}が{$line :string}行目で失敗しました。",
			},

			source: { title: "フロー" },

			results: {
				title: "実行履歴",
				empty: "まだ実行されていません。",
				label: "フローの実行",
				columns: {
					time: "時刻",
					status: "ステータス",
					tests: "テスト",
					requests: "リクエスト",
					duration: "所要時間",
					trace: "トレース",
				},
			},

			trace: {
				download: "Performance トレースをダウンロード",
				missing: "この実行には Performance トレースがありません。",
				expired: "この Performance トレースは期限切れです。トレースは 7 日間保存されます。",
			},
		},

		flowMonitors: {
			header: {
				title: "フローモニター",
				action: { create: "作成" },
			},

			empty: {
				title: "フローモニターがありません",
				description:
					"フローモニターは複数のリクエストを順番に実行し、返ってきた内容を検証します。ログインしてトークンを読み取り、そのトークンで認可されたエンドポイントを呼び出す——単一のリクエストでは答えられない問いに答えます。",
				cta: "最初のフローモニターを作成",
			},

			filters: {
				toolbar: "フローモニターを絞り込む",
				tabs: "フローモニターの表示",
				status: "ステータス",
				search: {
					label: "フローモニターを検索",
					placeholder: "名前で検索…",
				},
			},

			noResults: {
				title: "一致するフローモニターはありません",
				description:
					"別の名前で検索するか、フィルターをクリアしてすべてのフローモニターを表示してください。",
			},

			form: {
				errors: {
					name: "255文字以内で名前を入力してください。",
					source: "フローを20,000文字以内で記述してください。",
					interval: "フローの実行間隔を選択してください。",
					generic: "フローモニターの内容を確認して、もう一度お試しください。",
				},
			},

			toast: {
				created: "フローモニター「{$name}」を作成しました",
				updated: "{$name}を更新しました",
				deleted: "{$name}を削除しました",
			},

			table: {
				label: "フローモニター",
				columns: {
					name: "名前",
					interval: "間隔",
					status: "ステータス",
					lastChecked: "最終チェック",
					actions: "アクション",
				},
				status: {
					pending: "未チェック",
					up: "成功",
					down: "失敗",
					error: "実行不可",
					disabled: "無効",
				},
				actions: {
					menu: "アクションメニュー",
					view: "表示",
					edit: "編集",
					delete: "削除",
				},
			},

			run: {
				cta: "今すぐ実行",
				toast: {
					up: "{$name}が成功しました",
					down: "{$name}が失敗しました",
					error: "{$name}を実行できませんでした",
					refused: "{$name}は実行されませんでした",
					summary: "{$total}件中{$passed}件のテストが成功、{$requests}リクエスト、{$duration}ms。",
					failedTest: "失敗：{$test}（{$line :string}行目）。",
				},
			},
		},

		createFlowMonitor: {
			header: {
				title: "フローモニターを作成",
				breadcrumb: { flowMonitors: "フローモニター" },
			},

			form: {
				cta: "フローモニターを作成",
				sections: {
					basics: {
						title: "フロー",
						description: "このフローが何をするか、どのくらいの頻度で実行するかを設定します。",
					},
				},
				fields: {
					name: {
						label: "モニター名",
						placeholder: "ログインしてダッシュボードを開く",
						description: "このフローの説明的な名前。",
					},
					source: {
						label: "フロー",
						placeholder: 'test "メンバーがログインできる" \\{ when \\{ … \\} then \\{ … \\} \\}',
						description:
							"リクエストと、その間に挟むアサーションです。検証済みドメインと照合できるよう、すべてのURLをここに記述する必要があります。",
						verifiedDomains:
							"このフローがアクセスできる範囲：{$domains} — およびそのサブドメイン。",
						noVerifiedDomains:
							"このチームには検証済みドメインがないため、まだフローを実行できません。先にチーム設定でドメインを検証してください。",
					},
					interval: {
						label: "実行間隔",
						description:
							"このフローを実行する頻度です。HTTP フローはリクエストごとに1チェック分、ブラウザフローはフロー実行メーターに1実行分が課金されます。どちらも間隔を短くするほど費用が増えます。",
						options: {
							"900": "15分",
							"1800": "30分",
							"3600": "1時間",
							"10800": "3時間",
							"21600": "6時間",
							"43200": "12時間",
							"86400": "1日",
						},
					},
					isEnabled: { label: "有効" },
				},
			},
		},

		editFlowMonitor: {
			header: {
				title: "フローモニターを編集",
				breadcrumb: { flowMonitors: "フローモニター" },
			},

			lastRun: {
				title: "前回の実行",
				description: "このフローが前回実行されたときの結果です。",
				summary: "{$total}件中{$passed}件のテストが成功、{$requests}リクエスト、{$duration}ms。",
				failedTest: "失敗：{$test}（{$line :string}行目）。",
			},

			form: {
				cta: "変更を保存",
				cancel: "キャンセル",
				sections: {
					settings: {
						title: "フロー",
						description: "このフローが何をするか、どのくらいの頻度で実行するかを設定します。",
					},
				},
				fields: {
					name: {
						label: "モニター名",
						placeholder: "ログインしてダッシュボードを開く",
						description: "このフローの説明的な名前。",
					},
					source: {
						label: "フロー",
						placeholder: 'test "メンバーがログインできる" \\{ when \\{ … \\} then \\{ … \\} \\}',
						description:
							"リクエストと、その間に挟むアサーションです。検証済みドメインと照合できるよう、すべてのURLをここに記述する必要があります。",
						verifiedDomains:
							"このフローがアクセスできる範囲：{$domains} — およびそのサブドメイン。",
						noVerifiedDomains:
							"このチームには検証済みドメインがないため、まだフローを実行できません。先にチーム設定でドメインを検証してください。",
					},
					interval: {
						label: "実行間隔",
						description:
							"このフローを実行する頻度です。HTTP フローはリクエストごとに1チェック分、ブラウザフローはフロー実行メーターに1実行分が課金されます。どちらも間隔を短くするほど費用が増えます。",
						options: {
							"900": "15分",
							"1800": "30分",
							"3600": "1時間",
							"10800": "3時間",
							"21600": "6時間",
							"43200": "12時間",
							"86400": "1日",
						},
					},
					isEnabled: { label: "有効" },
				},
			},

			danger: {
				title: "危険ゾーン",
				sectionDescription: "このフローモニターに対する取り消せない操作です。",
				warning: "このフローモニターを削除すると、記録されたすべての実行結果も削除されます。",
				description: "この操作は取り消せません。",
				cta: "フローモニターを削除",
			},
		},
		tcpMonitors: {
			filters: {
				toolbar: "TCPモニターを絞り込む",
				search: "TCPモニターを検索",
				searchPlaceholder: "名前またはホストで検索",
				status: "ステータス",
			},

			noResults: {
				title: "一致するTCPモニターはありません",
				description:
					"別のキーワードで検索するか、フィルターをクリアしてすべてのモニターを表示してください。",
			},

			form: {
				issues: {
					summary: "修正が必要な項目があります。入力した内容はそのまま残っています。",
					name: "255文字以内で名前を入力してください。",
					host: "255文字以内でホスト名またはIPアドレスを入力してください。",
					port: "1から65535までのポート番号を入力してください。",
					interval: "60から86400秒までの間隔を入力してください。",
					timeout: "100から60000ミリ秒までのタイムアウトを入力してください。",
				},
			},

			header: {
				title: "TCPモニター",
				action: {
					create: "TCPモニターを作成",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
				limitation: {
					title: "TCP監視の制限",
					description:
						"TCPポート監視にはソケットサポート付きのCloudflare Workers有料プランが必要です。無料プランでは、TCPチェックは利用不可と表示されます。代替としてHTTP監視の使用をご検討ください。",
				},
			},

			empty: {
				title: "TCPモニターがありません",
				description:
					"ポートが開いていて応答しているかを確認するためのTCPモニターを作成してください。",
				cta: "TCPモニターを作成",
			},

			table: {
				label: "TCPモニター",
				columns: {
					name: "名前",
					endpoint: "ホスト:ポート",
					status: "ステータス",
					lastChecked: "最終チェック",
					responseTime: "応答時間",
					actions: "アクション",
				},
				status: {
					up: "稼働中",
					down: "ダウン",
					timeout: "タイムアウト",
					disabled: "無効",
					pending: "保留中",
				},
				actions: {
					edit: "編集",
					delete: "削除",
				},
			},
		},

		createTcpMonitor: {
			header: {
				title: "TCPモニターを作成",
				breadcrumb: {
					tcpMonitors: "TCPモニター",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			form: {
				sections: {
					basics: {
						title: "基本情報",
						description: "このモニターの監視対象と、チェックの間隔です。",
					},
				},

				fields: {
					name: {
						label: "モニター名",
						placeholder: "データベースサーバー",
						description: "このTCPモニターの説明的な名前。",
					},
					host: {
						label: "ホスト",
						placeholder: "db.example.com",
						description: "監視するホスト名またはIPアドレス。",
					},
					port: {
						label: "ポート",
						placeholder: "5432",
						description: "チェックするTCPポート（1-65535）。",
						decrement: "ポートを減らす",
						increment: "ポートを増やす",
					},
					interval: {
						label: "チェック間隔",
						description: "ポートをチェックする頻度。",
						decrement: "チェック間隔を減らす",
						increment: "チェック間隔を増やす",
					},
					timeout: {
						label: "接続タイムアウト",
						description: "タイムアウトまでに接続を待つ時間。",
						decrement: "接続タイムアウトを減らす",
						increment: "接続タイムアウトを増やす",
					},
				},
				cta: "モニターを作成",
			},
		},

		editTcpMonitor: {
			header: {
				title: "TCPモニターを編集",
				breadcrumb: {
					tcpMonitors: "TCPモニター",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			form: {
				sections: {
					settings: {
						title: "モニター設定",
						description: "このモニターの接続先と、チェックの間隔です。",
					},
				},

				fields: {
					name: {
						label: "モニター名",
						placeholder: "データベースサーバー",
						description: "このTCPモニターの説明的な名前。",
					},
					host: {
						label: "ホスト",
						placeholder: "db.example.com",
						description: "監視するホスト名またはIPアドレス。",
					},
					port: {
						label: "ポート",
						placeholder: "5432",
						description: "チェックするTCPポート（1-65535）。",
						decrement: "ポートを減らす",
						increment: "ポートを増やす",
					},
					interval: {
						label: "チェック間隔",
						description: "ポートをチェックする頻度。",
						decrement: "チェック間隔を減らす",
						increment: "チェック間隔を増やす",
					},
					timeout: {
						label: "接続タイムアウト",
						description: "タイムアウトまでに接続を待つ時間。",
						decrement: "接続タイムアウトを減らす",
						increment: "接続タイムアウトを増やす",
					},
					isEnabled: {
						label: "監視を有効化",
					},
				},
				cancel: "キャンセル",
				cta: "変更を保存",
			},

			danger: {
				title: "危険ゾーン",
				cta: "モニターを削除",
				description: "これによりチェック結果の履歴も削除されます。この操作は取り消せません。",
				sectionDescription: "ここでの操作は元に戻せません。",
				warning: "このモニターを削除すると、チェック、履歴、アラートが完全に失われます。",
			},
		},

		tcpMonitorDetail: {
			overflow: {
				label: "その他の操作",
			},

			header: {
				breadcrumb: {
					tcpMonitors: "TCPモニター",
				},
				action: {
					edit: "編集",
					checkNow: "今すぐチェック",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			info: {
				title: "モニター設定",
				endpoint: "エンドポイント",
				status: "ステータス",
				interval: "チェック間隔",
				timeout: "タイムアウト",
			},

			stats: {
				uptime: {
					label: "Uptime",
					description: "最近のチェックに基づく",
				},
				avgResponseTime: {
					label: "平均応答時間",
					description: "平均接続時間",
				},
				totalChecks: {
					label: "総チェック数",
					description: "実行されたチェック数",
				},
			},

			history: {
				title: "Uptime履歴",
			},

			results: {
				title: "チェック履歴",
				description: "最近のTCP接続チェック結果",
				label: "結果",
				empty: "まだチェック結果がありません。最初のチェックが実行された後に結果が表示されます。",
				columns: {
					time: "時刻",
					status: "ステータス",
					responseTime: "応答時間",
					error: "エラー",
				},
			},
		},

		apiKeys: {
			header: {
				title: "APIキー",
				action: {
					create: "APIキーを作成",
				},
			},

			list: {
				created: "作成日",
			},

			fieldErrors: {
				name: "キーの名前を入力してください。",
				scopes: "権限を1つ以上選択してください。",
			},

			docsLink: {
				text: "APIキーの使い方については、こちらの",
				link: "ドキュメント",
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			empty: {
				title: "APIキーがありません",
				description: "Uptime APIにプログラムでアクセスするためのAPIキーを作成してください。",
				cta: "APIキーを作成",
			},

			newKey: {
				title: "APIキー「{$name}」が作成されました！",
				description:
					"今すぐこのキーをコピーしてください。セキュリティ上の理由から、再度表示することはできません。",
				dismiss: "キーをコピーしました",
				copyLabel: "キーをコピー",
			},

			form: {
				title: "新しいAPIキーを作成",
				description: "APIキーを使用すると、モニターとアラートにプログラムでアクセスできます。",

				sections: {
					details: {
						title: "キーの詳細",
						description:
							"あとで見分けられるようにキーに名前を付け、いつ使えなくなるかを決めてください。",
					},
				},

				fields: {
					name: {
						label: "キー名",
						placeholder: "本番APIキー",
						description: "このAPIキーを識別するための名前。",
					},
					scopes: {
						label: "権限",
						description: "このAPIキーがアクセスできる内容を選択してください。",
						descriptions: {
							"teams:read": "チームの名前とロゴを読み取り、メンバーとその役割を一覧表示します。",
							"teams:write":
								"チームの名前とロゴを変更します。メンバーの追加や削除、チームの削除はできません。",
							"invites:read":
								"保留中と承諾済みの両方を含め、チームの招待を一覧表示します。送信先のメールアドレスも含まれます。",
							"invites:write":
								"メールアドレスをチームに招待し、既存の招待を取り消します。招待を承諾した相手はチームのメンバーになります。",
							"team-domains:read":
								"チームが登録したドメインと、それぞれの検証状況を一覧表示します。",
							"team-domains:write":
								"チームのドメインを登録または削除します。ドメインが検証されると、そのドメインのメールアドレスで登録した人は自動的にチームに参加します。",
							"monitors:read":
								"HTTPモニター、そのチェック結果、稼働率の統計、およびチームの全体ステータスを読み取ります。",
							"monitors:write":
								"HTTPモニターを作成・更新し、そのコンテンツチェックを追加・削除します。",
							"maintenance:read": "チームのメンテナンスウィンドウを一覧表示して読み取ります。",
							"maintenance:write":
								"メンテナンスウィンドウを作成・更新・早期終了・削除します。実行中のウィンドウは、対象モニターのアラートを抑制できます。",
							"dns-monitors:read":
								"DNSモニターと記録された名前解決の結果を一覧表示して読み取ります。",
							"dns-monitors:write": "DNSモニターを作成・更新します。",
							"tcp-monitors:read": "TCPモニターと記録された接続結果を一覧表示して読み取ります。",
							"tcp-monitors:write": "TCPモニターを作成・更新します。",
							"flow-monitors:read":
								"フローモニターと各実行の結果を一覧表示して読み取ります。フローのソースにはログインに使う認証情報が含まれるため、返されることはありません。",
							"flow-monitors:write": "フローモニターを作成・更新します。",
							"alerts:read":
								"アラートと発生したイベントを一覧表示して読み取ります。WebhookのURLなどチャネルの秘密情報が返されることはありません。",
							"alerts:write":
								"Webhookやチャットの送信先を含め、アラートを作成・更新・削除します。アラートを削除すると、そのアラートによる通知はすべて停止します。",
							"status-pages:read":
								"チームのステータスページと、各ページに紐づくモニターを一覧表示して読み取ります。",
							"status-pages:write":
								"ステータスページを作成・更新・削除し、ページが公開するモニターとCronジョブの組み合わせを差し替えます。",
							"cron-jobs:read": "チームのCronジョブとそのスケジュールを一覧表示して読み取ります。",
							"cron-jobs:write": "Cronジョブを作成・更新します。",
							"cron-jobs:ping":
								"CronジョブのpingURLのために用意されていますが、このURLは公開でスコープを確認しません。付与しても、キーの権限は変わりません。",
							"api-keys:read":
								"チームのAPIキーを名前・プレフィックス・スコープ・有効期限とともに一覧表示します。キーの本体が返されることはありません。",
							"api-keys:write":
								"チームのAPIキーを作成・削除します。新しいキーには任意のスコープを与えられるため、この権限があれば他のすべての権限を付与できます。",
							"ping:trigger":
								"モニターを作成せずに、単発のHTTP・DNS・TCPチェックを実行します。1回のチェックにつき1pingとして課金され、有効なサブスクリプションが必要です。",
							"reports:read":
								"チームの稼働率レポートをダウンロードします。任意の日付範囲について、モニターごとの概要と日別の稼働率を取得できます。",
							"monitors:delete":
								"HTTPモニターとそのチェック履歴を削除します。モニターの削除は管理者の判断なので、管理者の代わりに動くキーにだけ付与してください。",
							"dns-monitors:delete": "DNSモニターとその名前解決の履歴を削除します。",
							"tcp-monitors:delete": "TCPモニターとその接続履歴を削除します。",
							"flow-monitors:delete": "フローモニターとその実行履歴を削除します。",
							"cron-jobs:delete":
								"Cronジョブを削除します。削除すると、そのping URLは受け付けられなくなります。",
							mcp: "Streamable HTTP の MCP エンドポイントに接続します。これだけでは API 権限は付与されません。各ツールに必要なリソーススコープも付与してください。",
						} satisfies Record<ApiKeyScope, string>,
					},
					expiresAt: {
						label: "有効期限（任意）",
						description: "有効期限のないキーの場合は空のままにしてください。",
					},
				},

				actions: {
					cancel: "キャンセル",
					create: "APIキーを作成",
				},
			},

			table: {
				label: "APIキー",

				columns: {
					name: "名前",
					prefix: "キー",
					scopes: "権限",
					lastUsed: "最終使用",
					expires: "有効期限",
					actions: "アクション",
				},

				lastUsed: {
					never: "未使用",
				},

				expires: {
					never: "無期限",
				},

				actions: {
					menu: "アクションメニュー",
					delete: "キーを削除",
				},
			},

			error: {
				forbidden: {
					title: "このページにアクセスする権限がありません。",
					description: "チーム管理者にお問い合わせください。",
				},

				unknown: {
					title: "予期しないエラーが発生しました。",
					description: "後でもう一度お試しいただくか、サポートにお問い合わせください。",
				},
			},
		},

		cronJobs: {
			header: {
				title: "Cronジョブ",
				action: {
					create: "Cronジョブを作成",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			empty: {
				title: "Cronジョブがありません",
				description:
					"スケジュールされたタスクを追跡するためのCronジョブモニターを作成してください。",
				cta: "Cronジョブを作成",
			},

			filters: {
				toolbar: "Cronジョブを絞り込む",
				tabs: "Cronジョブの表示",
				status: "ステータス",
				search: {
					label: "Cronジョブを検索",
					placeholder: "名前で検索…",
				},
			},

			noResults: {
				title: "一致するCronジョブはありません",
				description:
					"別の名前で検索するか、フィルターをクリアしてすべてのCronジョブを表示してください。",
			},

			form: {
				errors: {
					name: "255文字以内で名前を入力してください。",
					description: "説明を確認して、もう一度お試しください。",
					cronExpression: "0 * * * * のようなcron式を入力してください。",
					timezone: "一覧からタイムゾーンを選択してください。",
					gracePeriod: "猶予期間は60〜86,400秒の範囲で設定してください。",
				},
			},

			table: {
				label: "Cronジョブモニター",
				columns: {
					name: "名前",
					schedule: "スケジュール",
					status: "ステータス",
					lastPing: "最終Ping",
					nextExpected: "次回予定",
					actions: "アクション",
				},
				status: {
					healthy: "正常",
					late: "遅延",
					missed: "未実行",
					new: "新規",
				},
				disabled: "無効",
				actions: {
					edit: "編集",
					editNamed: "{$name}を編集",
					delete: "削除",
					confirmation: {
						delete: "{$name}を削除してもよろしいですか？",
					},
				},
			},
		},

		createCronJob: {
			header: {
				title: "Cronジョブを作成",
				breadcrumb: {
					cronJobs: "Cronジョブ",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			form: {
				sections: {
					basics: {
						title: "基本情報",
						description: "このジョブの名前と、その内容です。",
					},
					schedule: {
						title: "スケジュール",
						description: "ジョブの実行予定と、未実行と見なすまでに許容する遅れです。",
					},
					alerting: {
						title: "アラート",
						description: "予定していた実行が届かなかったときの動作です。",
					},
				},

				fields: {
					name: {
						label: "名前",
						placeholder: "日次バックアップ",
						description: "このCronジョブモニターの説明的な名前。",
					},
					description: {
						label: "説明",
						placeholder: "このジョブが何をするかの任意の説明",
						description: "このCronジョブを識別するための任意の説明。",
					},
					cronExpression: {
						label: "Cron式",
						placeholder: "0 * * * *",
						description: "Cronスケジュール式（例：'0 * * * *'は毎時）。",
					},
					gracePeriod: {
						label: "猶予期間",
						description: "遅延とマークする前に予定時刻からどれくらい待つか。",
						decrement: "猶予期間を減らす",
						increment: "猶予期間を増やす",
						unit: {
							minutes: "分",
							seconds: "秒",
						},
					},
					timezone: {
						label: "タイムゾーン",
						description: "Cronスケジュールのタイムゾーン。",
					},
					alertOnLate: {
						label: "遅延時にアラート",
						description: "ジョブが予定時刻に実行されなかった場合にアラートを送信します。",
					},
					enabled: {
						label: "有効",
						description: "このCronジョブの監視をすぐに開始します。",
					},
				},
				cta: "Cronジョブを作成",
			},
		},

		editCronJob: {
			header: {
				title: "Cronジョブを編集",
				breadcrumb: {
					cronJobs: "Cronジョブ",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			form: {
				sections: {
					basics: {
						title: "基本情報",
						description: "このジョブの名前と、その内容です。",
					},
					schedule: {
						title: "スケジュール",
						description: "ジョブの実行予定と、未実行と見なすまでに許容する遅れです。",
					},
					alerting: {
						title: "アラート",
						description: "予定していた実行が届かなかったときの動作です。",
					},
				},

				fields: {
					name: {
						label: "名前",
						placeholder: "日次バックアップ",
						description: "このCronジョブモニターの説明的な名前。",
					},
					description: {
						label: "説明",
						placeholder: "このジョブが何をするかの任意の説明",
						description: "このCronジョブを識別するための任意の説明。",
					},
					cronExpression: {
						label: "Cron式",
						placeholder: "0 * * * *",
						description: "Cronスケジュール式（例：'0 * * * *'は毎時）。",
					},
					gracePeriod: {
						label: "猶予期間",
						description: "遅延とマークする前に予定時刻からどれくらい待つか。",
						decrement: "猶予期間を減らす",
						increment: "猶予期間を増やす",
						unit: {
							minutes: "分",
							seconds: "秒",
						},
					},
					timezone: {
						label: "タイムゾーン",
						description: "Cronスケジュールのタイムゾーン。",
					},
					alertOnLate: {
						label: "遅延時にアラート",
						description: "ジョブが予定時刻に実行されなかった場合にアラートを送信します。",
					},
					enabled: {
						label: "有効",
						description: "このCronジョブを有効に監視するかどうか。",
					},
				},
				cancel: "キャンセル",
				cta: "変更を保存",
			},

			danger: {
				title: "危険な操作",

				description: "ここでの操作は元に戻せません。",
				warning: "この Cron ジョブを削除すると、ping の履歴とアラートが完全に失われます。",
				delete: {
					trigger: "モニターを削除",
					confirmDescription: "Ping履歴も削除されます。この操作は元に戻せません。",
				},
			},
		},

		cronJobDetail: {
			header: {
				breadcrumb: {
					cronJobs: "Cronジョブ",
				},
				action: {
					edit: "編集",
					delete: "削除",
					more: "その他の操作",
				},
			},

			alert: {
				subscription: {
					title: "モニターが一時停止されています！",
					description: "自動監視を続けるにはサブスクリプションが必要です。",
					cta: "監視を開始",
				},
			},

			info: {
				title: "Cronジョブ設定",
				schedule: "スケジュール",
				timezone: "タイムゾーン",
				status: "ステータス",
				gracePeriod: "猶予期間",
				gracePeriodValue: "猶予 {$duration}",
				description: "説明",
				expression: "cron式",
				alertOnLate: "遅延時に通知",
				monitoring: "監視",
				on: "オン",
				off: "オフ",
				active: "有効",
				paused: "一時停止中",
			},

			history: {
				label: "Pingの履歴（過去90日間）",
			},

			stats: {
				totalPings: {
					label: "総Ping数",
					description: "受信したPingの数",
				},
				onTimeRate: {
					label: "時間通り率",
					description: "時間通りのPingの割合",
				},
				lastPing: {
					label: "最終Ping",
					description: "最後のPingを受信した時刻",
					never: "未受信",
				},
				nextExpected: {
					label: "次回予定",
					description: "次のPingが予定されている時刻",
				},
			},

			ping: {
				title: "このモニターにPingを送信",
				description:
					"ジョブの完了後、{#code}cron-jobs:ping{/code} スコープを持つ API キーを添えて、ここに POST リクエストを送信してください。",
				snippet: {
					curl: "スクリプトから",
					copyCurl: "コマンドをコピー",
					crontab: "crontab から",
					copyCrontab: "crontab の行をコピー",
				},
				apiKey: {
					text: "そのスコープを持つキーがない場合、Ping は 401 で拒否され、その実行は未受信として扱われます。",
					cta: "API キーを作成",
				},
			},

			uptimeHistory: "稼働履歴",

			pings: {
				title: "Ping履歴",
				description: "このCronジョブから受信した最近のPing",
				empty:
					"まだPingを受信していません。ジョブが最初のPingを送信した後、ここにPingが表示されます。",
				label: "Ping",
				columns: {
					time: "時刻",
					status: "ステータス",
					sourceIp: "送信元IP",
				},
				status: {
					onTime: "時間通り",
					late: "遅延",
				},
			},

			integration: {
				title: "統合ガイド",
				description:
					"Cronジョブが完了したら、このエンドポイントにPOSTリクエストを送信してください。",
				endpoint: "Pingエンドポイント",
				curlExample: "cURLの例",
				codeExamples: {
					title: "コード例",
					bash: "Bash / Cron",
					python: "Python",
					nodejs: "Node.js",
				},
				apiKeyNote:
					"'cron-jobs:ping'スコープを持つAPIキーが必要です。APIキー設定で作成してください。",
			},

			delete: {
				confirmation: "{$name}を削除してもよろしいですか？この操作は取り消せません。",
			},
		},
	},

	docs: {
		meta: {
			title: "ドキュメント - Uptime",
			description:
				"監視サービス Uptime のドキュメントです。モニター、アラート、ステータスページなどの使い方をご紹介します。",
		},

		header: {
			cta: {
				in: "ダッシュボードを開く",
				out: "監視を始める",
			},
		},

		sidebar: {
			title: "ドキュメント",
			description: "ガイドとリファレンス",
			searchPlaceholder: "検索...",
			openMenu: "メニューを開く",
			closeMenu: "メニューを閉じる",
		},

		nav: {
			gettingStarted: "はじめかた",
			overview: "概要",
			quickstart: "クイックスタート",

			api: "APIリファレンス",
			apiOverview: "API概要",
			authentication: "認証",
			errors: "エラー",

			resources: "リソース",
			monitors: "モニター",
			dnsMonitors: "DNSモニター",
			tcpMonitors: "TCPモニター",
			cronJobs: "Cronジョブ",
			alerts: "アラート",
			statusPages: "ステータスページ",
		},

		error: {
			title: "ドキュメントの読み込みエラー",
			description: "このドキュメントページの読み込み中にエラーが発生しました。",
			notFoundTitle: "ページが見つかりません",
			notFoundDescription: "お探しのドキュメントページは存在しません。",
		},

		shell: {
			menu: "ドキュメント一覧",
			noResults: "検索に一致するページはありません。",
			toc: "このページの内容",
			root: "ドキュメント",
			filterLabel: "ページを絞り込む",
			support: "サポートに問い合わせる",
			updated: "最終更新",
		},

		pager: {
			label: "前後のページ",
			previous: "前へ",
			next: "次へ",
		},

		code: {
			copy: "コードをコピー",
			copied: "コピーしました",
		},

		alerts: {
			note: "注記",
			tip: "ヒント",
			important: "重要",
			warning: "警告",
			caution: "注意",
		},

		hub: {
			eyebrow: "ドキュメント",
			title: "どのようなことでお困りですか？",
			description:
				"モニターの設定、適切な担当者へのアラート、ユーザーへの状況共有のためのガイドと、問題が起きたときの対処法をまとめています。",
			start: "どこから始めればいいですか？",
			step: "ステップ {$number}",
			topicsTitle: "よく見られるトピック",
			sectionsTitle: "セクションから探す",
			popular: "その他のガイド",
			count: "{$count} ページ",
			topics: {
				monitors: "モニター",
				alerts: "アラート",
				statusPages: "ステータスページ",
				troubleshooting: "問題を解決する",
				api: "API",
			},
			sections: {
				gettingStarted: "5 分で最初のモニターとアラートを設定します。",
				guides: "モニター、アラート、ステータスページ、cron ジョブ、フローの手順ガイド。",
				troubleshooting:
					"アラートやチェック、cron ジョブが想定どおりに動かないときに確認すること。",
				concepts: "各モニタータイプ、アラート、ステータスページ、メンテナンス、レポートの仕組み。",
				team: "メンバーとロール、招待、認証済みドメイン、API キー。",
				api: "認証、ページネーション、エラー、レート制限。",
				apiResources: "すべてのエンドポイントとそのフィールド、スコープ、例。",
			},
		},
		actions: {
			copy: "ページをコピー",
			copied: "コピーしました",
			failed: "コピーできませんでした",
			more: "このページのその他の操作",
			markdown: "Markdown で表示",
			markdownDescription: "ページのソース。メモやチャットに貼り付けられます。",
			claude: "Claude で開く",
			chatgpt: "ChatGPT で開く",
			assistantDescription: "このページについて質問できます。",
			prompt: "{$url} を読んで、内容についての質問に答えてください。",
		},
		feedback: {
			question: "このページは役に立ちましたか？",
			yes: "はい",
			no: "いいえ",
			note: "追加や修正してほしい点はありますか？（任意）",
			send: "フィードバックを送信",
			thanks: "ありがとうございます。いただいた回答はこのページの改善に役立てます。",
		},
		next: {
			title: "次のステップ",
		},
		questions: {
			title: "まだ解決しませんか？",
			body: "試したことを添えてご連絡ください。解決までお手伝いします。",
			link: "サポートに問い合わせる",
		},
		contact: {
			title: "サポートに問い合わせる",
			lead: "何をしようとして、代わりに何が起きたかをお知らせください。メールで返信します。",
			name: "お名前（任意）",
			email: "メールアドレス",
			emailHint: "返信先のアドレスです。",
			message: "ご質問",
			submit: "メッセージを送信",
			sent: {
				title: "送信しました",
				body: "ありがとうございます。ご質問を受け付けました。メールで返信します。",
				back: "読んでいたページに戻る",
				hub: "ドキュメントに戻る",
			},
			errors: {
				email: "返信先のメールアドレスを入力してください。",
				message: "送信する前にご質問を入力してください。",
				expired: "フォームの有効期限が切れました。もう一度送信してください。",
				send: "メッセージを送信できませんでした。しばらくしてからもう一度お試しください。",
			},
		},
		api: {
			fields: {
				name: "フィールド",
				type: "型",
				default: "デフォルト",
				required: "必須",
				description: "説明",
				yes: "はい",
				no: "いいえ",
				showChildren: "ネストされたフィールドを表示",
				hideChildren: "ネストされたフィールドを隠す",
			},
			copyPath: "パスをコピー",
			requiredScope: "必要なスコープ：",
			operatorKey: "認証：運営者の API キー",
			noAuth: "認証：不要",
			errors: "エラー（{$count}）",
			status: "ステータス",
			type: "タイプ",
			meaning: "意味",
			requestFields: "リクエストボディのフィールド",
			responseFields: "レスポンスのフィールド（{$status}）",
			language: "リクエスト例の言語",
		},
		notFound: {
			eyebrow: "404",
			links: "よく読まれているページ",
		},
		search: {
			title: "ドキュメントを検索",
			label: "ドキュメントを検索",
			placeholder: "検索、または質問を入力",
			submit: "検索",
			resultsFor: "「{$query}」の検索結果",
			results: "検索結果",
			empty: "「{$query}」に一致するページはありません。",
			emptyHint: "語句を減らすか言い換えるか、下のページから始めてください。",
			popular: "よく読まれているページ",
			contact: "お探しの情報が見つかりませんか？",
			kinds: {
				guide: "ガイド",
				troubleshooting: "問題を解決する",
				concept: "コンセプト",
				reference: "API リファレンス",
			},
		},
	},
	support: {
		banner: {
			region: "サポートの訪問",
			message:
				"サポートの{$actor}が{$person}としてUptimeを使用しています。訪問は{$time}に終了します。",
			end: "訪問を終了",
		},
		refused: {
			title: "この訪問の対象外です",
			description: "{$person}はサポートの訪問にこの操作を許可していません。",
			back: "戻る",
		},
		noPage: "この人の権限で開けるUptimeのページがないか、まだチームがありません。",
	},
} satisfies LocaleMessages<typeof en>;
