# Wi-Fi / URL / Text QR Code Generator

React + TypeScript + Vite + MUI で Wi-Fi／URL／テキストの QR コードを生成する、**完全クライアントサイド**のシングルページアプリです。入力情報（SSID・パスワード・URL・テキスト）はブラウザ内でのみ処理され、サーバーへ送信されません。ホスティングは **Cloudflare Workers** の静的配信を本番とします。

## ミニマル構成ポリシー
- フロントエンドのみのリポジトリ。QR 生成はブラウザ内で完結し、バックエンドAPIは持たない。
- アプリ本体はリポジトリルートに配置し、Cloudflare Workers からそのままビルドできる構成にする。
- UI は MUI（Emotion）で構築。スタイルは [`src/lib/theme.ts`](src/lib/theme.ts) のテーマに一元化。
- 静的配信とSPAルーティングは Cloudflare Workers の標準挙動を利用し、キャッシュ／セキュリティヘッダは `_headers` で宣言。
- ドキュメントは README のみに集約。

## ディレクトリ構成
```
.
├── content/                   # FAQ / policy の Markdown 原稿（ja / en）
├── public/
│   ├── _headers               # キャッシュ + セキュリティ (CSP 等) ヘッダ
│   ├── robots.txt             # クローラ許可 + sitemap 参照
│   ├── sitemap.xml            # / · /faq · /policy
│   ├── llms.txt               # AI エージェント向けサイト案内
│   ├── favicon.svg            # ブランドファビコン
│   └── og/                    # OGP 画像
├── src/
│   ├── components/            # UI コンポーネント（MUI）
│   ├── content/               # Markdown 読み込み・ページ定義
│   ├── lib/                   # i18n 初期化・MUI テーマ
│   ├── locales/               # ja / en 翻訳
│   └── styles/                # 基本リセット・デザイントークン
├── index.html
├── seo.config.ts              # ルート別メタ/OGP/JSON-LD + Markdown Return 生成プラグイン
├── package*.json
├── tsconfig.json
├── vite.config.ts
├── .nvmrc                     # Node 24
└── build/                     # vite build の出力（未コミット）
```

## SEO / AI 検索対応
完全クライアントサイド SPA は初期 HTML に本文を持たないため、OGP スクレイパや JS を実行しない AI クローラに情報が届かない。これを補うため、[`seo.config.ts`](seo.config.ts) の Vite プラグインがビルド時に以下を生成する。

- **ルート別の静的 `<head>`**: `/`・`/faq`・`/policy` ごとに `title` / `meta description` / `canonical` / OGP / Twitter Card / JSON-LD（`WebSite` + `WebApplication`）を埋め込み、`build/faq/index.html`・`build/policy/index.html` をプリレンダリング出力する。
- **Markdown Return**: `content/ja/*.md` から `/faq.md`・`/policy.md` を生成（重複定義なし）。`_headers` で `X-Robots-Tag: noindex` と canonical を付与し、検索インデックスからは除外しつつ AI からは読めるようにする。
- **静的アセット**: `public/robots.txt`・`public/sitemap.xml`・`public/llms.txt`・`public/favicon.svg`・`public/og/qr-code-generator.png`。

ヘッダ要素（title 等）の編集は [`seo.config.ts`](seo.config.ts) の `routes` を変更する。本番ドメインは同ファイルの `SITE_URL`（`https://qr.takumi-tokunaga.com`）。ナビゲーションは実 `<a href>` でクローラが辿れ、クリック時のみ SPA ルーティングに切り替わる。

> 補足: ローカルの `vite preview` は `/faq` を SPA フォールバックでルート `index.html` に解決するため、プリレンダリングされた `/faq/index.html` を確認するには `/faq/` を開く。Cloudflare Workers は静的ファイルを優先するため本番では `/faq` がそのまま `/faq/index.html` を配信する。

## ローカル開発
```bash
npm install           # もしくは npm ci
npm run dev           # http://localhost:3000

# 型チェック
npm run typecheck

# 本番ビルド（tsc --noEmit で型検査 → vite build）
npm run build         # 出力: build
```

## Cloudflare Workers

`main` への push または `gh workflow run deploy.yml --ref main` で本番を更新します。
GitHub Actions は Node.js 24 で `npm ci`、型検査、`npm run build` を実行し、
`cf deploy build --dry-run` で検証した成果物を `cf deploy --prebuilt` で配信します。
Worker は `qr-code-generator`、公開先は https://qr.takumi-tokunaga.com/ です。
production 環境に `CLOUDFLARE_ACCOUNT_ID` と `CLOUDFLARE_API_TOKEN` を設定します。

## 検証ログ
最新のルート配置構成で、以下を確認済みです。

- `npm run build`（`tsc --noEmit` 型検査込み）
- ブラウザで Wi-Fi / URL / テキスト入力 → QR 生成 → ダウンロードまで正常動作

## AdSense

トップの QR 生成エリア下部の手動広告枠は GitHub のリポジトリ変数 `VITE_ADSENSE_SLOT` に発行済みの10桁のユニット ID を登録し、再デプロイすると有効になります。未設定時は枠も広告スクリプトも読み込みません。
