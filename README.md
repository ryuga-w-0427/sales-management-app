# 実績管理システム

携帯販売・通信商材の実績を管理するWebアプリです。

---

## スタッフに配布するURLの作り方（Vercelデプロイ）

スタッフ各自のスマホから使えるようにするには、Vercelへのデプロイが必要です。  
`localhost` や `192.168.x.x` はスタッフのスマホからは使えません。

### 手順

#### 1. PostgreSQLデータベースを作成する

[Neon](https://neon.tech)（無料）でアカウントを作成し、新しいプロジェクトを作成します。  
「Connection string」として表示される以下の形式のURLを控えておきます。

```
postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
```

#### 2. GitHubにコードをプッシュする

```bash
git init
git add .
git commit -m "initial commit"
# GitHubで新しいリポジトリを作成後↓
git remote add origin https://github.com/[ユーザー名]/[リポジトリ名].git
git push -u origin main
```

#### 3. Vercelにデプロイする

1. [vercel.com](https://vercel.com) にアクセス（GitHubアカウントでログイン可）
2. 「**New Project**」→ 2で作成したGitHubリポジトリを選択
3. 「**Environment Variables**」に以下を設定する

| 変数名 | 設定する値 |
|--------|-----------|
| `DATABASE_URL` | Neonの接続URL（`postgresql://...`） |
| `AUTH_SECRET` | 32文字以上のランダム文字列（後述） |
| `AUTH_TRUST_HOST` | `true` |
| `NEXT_PUBLIC_APP_URL` | `https://[プロジェクト名].vercel.app` |

**AUTH_SECRET の生成方法（どれか一つ実行）：**
```bash
openssl rand -base64 32
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

4. 「**Deploy**」をクリック → 数分でデプロイ完了

#### 4. 本番DBに初期データを投入する

デプロイ完了後、ローカルから1回だけ実行します。

```bash
# .env.production.local を作成（gitには含まれません）
echo 'DATABASE_URL="postgresql://..."' > .env.production.local

# 本番DBを初期化（スキーマ作成 + 初期データ投入）
DATABASE_URL="postgresql://..." npm run db:init:prod
```

#### 5. 動作確認する

スマホのブラウザで開く：
```
https://[プロジェクト名].vercel.app/login
```

- 拠点コード：`K074834`
- 名前：`渡邊竜雅`
- パスワード：`K074834`（初回ログイン後に変更すること）

#### 6. スタッフにURLを共有する

```
https://[プロジェクト名].vercel.app
```

スタッフは `/register` から自分のアカウントを作成できます。

---

## スタッフに共有するURL

| ページ | URL |
|--------|-----|
| ログイン | `https://[プロジェクト名].vercel.app/login` |
| アカウント作成 | `https://[プロジェクト名].vercel.app/register` |

---

## URLの種類と違い

| URL | 誰が使えるか |
|-----|------------|
| `http://localhost:3000` | PCの本人のみ（スタッフは使えない） |
| `http://192.168.x.x:3000` | 同じWi-Fi内のみ（外出先は使えない） |
| `https://xxxxx.vercel.app` | スタッフ全員がどこからでも使える ✅ |

---

## 技術スタック

- **Next.js 15** (App Router・全ページ Client Component)
- **TypeScript / Tailwind CSS / shadcn/ui**
- **Prisma ORM** + SQLite（ローカル）/ PostgreSQL（本番）
- **JWT認証** (jose) / httpOnly Cookie

---

## ローカル開発

### 初回セットアップ

```bash
npm install
cp .env.example .env       # AUTH_SECRET を変更すること
npm run db:push            # SQLiteスキーマ作成
npm run db:seed            # 初期データ投入
npm run dev                # http://localhost:3000 で起動
```

### 同じWi-Fi内のスマホで確認（開発時のみ）

```bash
ipconfig getifaddr en0     # PCのIPアドレスを確認
# スマホで → http://[IPアドレス]:3000
```

---

## 初期ログイン情報

| 項目 | 値 |
|------|-----|
| 店舗名 | エディオン京都河原町本店 |
| 拠点コード | `K074834` |
| 名前 | `渡邊竜雅` |
| 初期パスワード | `K074834` |
| 権限 | SUPER_ADMIN（システム管理者） |

> 初回ログイン後、アカウント設定からパスワードを変更してください。

---

## 環境変数一覧

| 変数名 | ローカル | 本番（Vercel） |
|--------|---------|--------------|
| `DATABASE_URL` | `file:./dev.db` | `postgresql://...` |
| `AUTH_SECRET` | 任意の文字列 | 32文字以上のランダム文字列 |
| `AUTH_TRUST_HOST` | `true` | `true` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | `https://xxxxx.vercel.app` |

---

## npm コマンド一覧

```bash
# 開発
npm run dev                  # 開発サーバー起動
npm run build                # ビルド（prisma generate 込み）
npm run lint                 # ESLintチェック

# DB（ローカル SQLite）
npm run db:push              # スキーマをローカルDBに反映
npm run db:seed              # 初期データ投入
npm run db:reset             # DBリセット + seed
npm run db:studio            # Prisma Studio（DB GUI）

# DB（本番 PostgreSQL）
npm run db:push:prod         # スキーマを本番DBに反映
npm run db:init:prod         # 本番DB初期化（スキーマ + seed）一括実行

# Prisma
npm run prisma:generate      # SQLite用クライアント生成
npm run prisma:generate:prod # PostgreSQL用クライアント生成
npm run prisma:deploy        # 本番DBにmigration適用
```

---

## DBスキーマファイル

| ファイル | 用途 |
|---------|------|
| `prisma/schema.prisma` | ローカル開発用（SQLite） |
| `prisma/schema.prod.prisma` | 本番環境用（PostgreSQL） |

Vercelは `vercel.json` の設定により、自動的に `schema.prod.prisma` でビルドします。

---

## 権限

| ロール | できること |
|--------|-----------|
| `STAFF` | 自店舗の実績入力・閲覧、パスワード変更 |
| `STORE_ADMIN` | 自店舗の管理・スタッフ管理 |
| `SUPER_ADMIN` | 全機能・全店舗管理・全ユーザー管理 |

---

## セキュリティ

- パスワードは bcrypt でハッシュ化（平文保存なし）
- JWT は httpOnly Cookie で管理
- 本番環境では Cookie は HTTPS のみ有効
- STAFF は自店舗データのみアクセス可能
- `.env` と `prisma/dev.db` は `.gitignore` で除外済み
