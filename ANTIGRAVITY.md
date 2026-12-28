# ANTIGRAVITY.md — 凪の庭 植物オープンデータ API（`nagi-plant-api`）

本ドキュメントは、独立公開プロジェクト **「凪の庭 植物オープンデータ API（Nagi no Niwa Plant Open API）」** の仕様・設計方針・安全管理ルールを定めるプロジェクト憲法です。

---

## 1. プロジェクト概要・目的・ターゲット

- **プロジェクト名**: 凪の庭 植物オープンデータ API（Nagi no Niwa Plant Open API）
- **リポジトリ名**: `nagi-plant-api`（GitHub Public）
- **公開 URL（GitHub Pages）**: `https://amemiyakana890.github.io/nagi-plant-api/`
- **GitHub URL**: `https://github.com/Amemiyakana890/nagi-plant-api`
- **データライセンス**: Creative Commons Attribution 4.0 International（CC BY 4.0）

### 目的
営農・露地農家向けではなく、**日本の本州における室内およびマンションのベランダ（鉢・プランター）**で育てる植物を対象に、日本語ケア情報・日本の季節区分（夏／春秋／冬）別土壌水分閾値・温度／湿度／照度基準・ペット安全性目安・評価メタ情報・2点校正換算式までを構造化した、**無料・認証不要・静的 JSON 形式のオープンデータ API** を単体プロジェクトとして継続公開すること。

### ターゲットと利用シーン
1. **IoT・電子工作の開発者**：土壌水分・温湿度・照度センサーを用いた水やり通知や見守りシステムの基準値データとして利用
2. **植物ケアアプリ・Web 図鑑の制作者**：和名・別表記・ラテン学名・育てやすさ・季節メモ・ペット安全性目安を初期データとして利用
3. **スマートホーム・卓上ロボット等の自動化用途**：JSON を HTTPS GET するだけで植物ごとの育成基準を取り込み可能

---

## 2. 公開境界と安全管理ルール（最上位ルール）

本リポジトリは **全世界に公開される Public リポジトリ** です。以下を厳守します。

### 公開対象（含めてよいもの）
- 植物オープンデータ正本および派生 JSON（`v1/` 配下：全100種・5カテゴリ・JSON Schema・OpenAPI 3.1 仕様書）
- 公開ポータル＆全100種公式カタログ（`index.html`, `species.html`, `404.html`, `assets/`, `favicon.svg`, `robots.txt`, `sitemap.xml`, `.nojekyll`）
- ブランド名「凪の庭 植物オープンデータ API」および「IoT 植物見守りシステム『凪の庭』から生まれた公開オープンデータ API」という概要レベルの説明
- API の品質監査・自動生成・画像最適化スクリプト（`scripts/` ※GitHub Pages 公開物には含めない）
- CC BY 4.0 `LICENSE`、公開用 `CHANGELOG.md`、`README.md`、GitHub Actions デプロイ設定・Issue テンプレート

### 禁止事項（絶対に含めないもの）
- 関連アプリ・バックエンドサーバー・ハードウェア制御・機械学習モデルなどの非公開ソースコードや詳細設計・内部ファイルパス
- `.env`、API キー、認証情報、データベースファイル、個人のローカル環境パス
- 開発途中の内輪メモ、個人・団体を特定しうる非公開情報、他リポジトリの非公開履歴

---

## 3. 技術スタック・ディレクトリ構成

- **API 配信形式**: 静的 JSON（UTF-8）＋ JSON Schema（Draft 2020-12）＋ OpenAPI 3.1.0
- **フロントエンド（ポータル＆カタログ）**: 素の HTML5 / CSS3 / Vanilla JavaScript（ビルド不要・フレームワーク依存ゼロ）
- **自動生成＆品質監査**: Node.js（`scripts/build_api.mjs`）、Python（`scripts/optimize_images.py`, `scripts/generate_og_image.py`）
- **ホスティング＆CI/CD**: GitHub Pages ＋ GitHub Actions（`.github/workflows/deploy-pages.yml`）

### 予定ディレクトリ構成
```text
nagi-plant-api/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   └── plant-data-request.md   # 新種リクエスト・改善提案テンプレート
│   └── workflows/
│       └── deploy-pages.yml        # GitHub Pages 自動デプロイ（公開ファイルのみステージング）
├── assets/
│   ├── images/                     # 全100種の軽量化済み植物写真 (JPEG)
│   ├── apple-touch-icon.png
│   ├── brand-monstera.jpg
│   └── og-image.png
├── scripts/                        # 開発用ツール（GitHub Pages には配信しない）
│   ├── build_api.mjs               # 正本監査＆派生JSON自動生成
│   ├── generate_og_image.py        # OGP画像生成
│   └── optimize_images.py          # 画像最適化
├── v1/
│   ├── categories/                 # カテゴリ別 JSON (5種)
│   ├── species/                    # 個別植物 JSON (100種)
│   ├── index.json                  # 軽量インデックス一覧
│   ├── openapi.yaml                # OpenAPI 3.1.0 仕様書
│   ├── schema.json                 # JSON Schema 定義
│   └── species.json                # 正本マスター JSON (Single Source of Truth)
├── .gitignore
├── .nojekyll
├── 404.html
├── ANTIGRAVITY.md                  # 本ドキュメント（GitHub Pages には配信しない）
├── CHANGELOG.md                    # 公開用変更履歴・互換性ポリシー
├── LICENSE                         # CC BY 4.0
├── README.md                       # リポジトリ概要・使い方（GitHub Pages には配信しない）
├── favicon.svg
├── index.html                      # API ポータル（Playground・2点校正シミュレーター）
├── robots.txt
├── sitemap.xml
└── species.html                    # 全100種公式カタログ
```

---

## 4. MVP の範囲と段階的開発ステップ

最小構成で「安全に・確実に動く公開 API」を完成させるため、以下の順で1ステップずつ進めます。

- [x] **Step 1：プロジェクト初期化＆憲法作成**
  - 新規フォルダ作成および本 `ANTIGRAVITY.md` の整備
- [x] **Step 2：MVP コア整備（公開 API 一式の構築＆安全化）**
  - 公開用静的ファイル・全100種 JSON・画像・スクリプトを新リポジトリ直下へ配置
  - 全 URL・リンク・OGP・OpenAPI・`sitemap.xml`・`LICENSE` を `nagi-plant-api` へ統一
  - `index.html` の連携アーキテクチャ図・活用例・FAQ を「概要レベル（API 単体で完結）」へシンプル化
  - 公開用の `CHANGELOG.md`・`README.md`・`.gitignore`・GitHub Actions・Issue テンプレートを整備
  - `node scripts/build_api.mjs` で全100種の整合性監査と派生 JSON 再生成を実行し PASS を確認
- [x] **Step 3：ローカル動作確認（味見）＆ 全世界公開前の「守りの三柱」強制監査**
  - ローカル HTTP サーバーでトップページ・100種カタログ・ライブ JSON・2点校正シミュレーター・404ページを動作確認
  - 以下の「守りの三柱」を全項目チェックして承認を取得
- [x] **Step 4：クリーンな新規 Git 初期化 → GitHub Public 公開 → GitHub Pages 有効化**
  - 過去履歴を持たない新規 `git init` ＆ 初回コミット
  - GitHub に Public リポジトリ `nagi-plant-api` を作成・プッシュし、`https://amemiyakana890.github.io/nagi-plant-api/` の公開を確認

---

## 5. 全世界公開前の「守りの三柱」監査基準

GitHub へプッシュ・GitHub Pages へ公開する直前に、以下3点を必ず確認します。

1. **技術的防御（データ安全・非公開情報遮断）**
   - 静的 JSON API のみで構成し、データベースやユーザー認証テーブルを持たない（DB / RLS 対象外）。
   - リポジトリ全体に対し、非公開情報・旧URL・内部ファイルパス・機密ファイル（`.env` 等）の混入ゼロを自動スキャンで確認する。
   - GitHub Pages 公開ワークフローでは、`scripts/`・`ANTIGRAVITY.md`・`README.md`・`.github/`・`.git/` を除外し、公開用静的ファイルのみを `_site/` にステージングしてデプロイする。
2. **法的防御（ライセンス・免責事項・プライバシー）**
   - `LICENSE`（CC BY 4.0）および `index.html` / `species.html` 内の出典表記・免責事項（育成判断・ペット安全性の注意）が最新 URL と整合していること。
   - Cookie・アクセス解析・個人情報収集を一切行わない旨のプライバシー表記があること。
3. **通信の安全（HTTPS）**
   - GitHub Pages の `Enforce HTTPS` を有効化し、サイト内の全リンク・OGP・OpenAPI・`sitemap.xml` が `https://` で統一されていること。

---

## 6. 現在のステップ

- **完了**: Step 1〜Step 4 すべて完了（独立公開＆GitHub Pages 本番配信中：`https://amemiyakana890.github.io/nagi-plant-api/`）
- **運用フェーズ**: 新種追加・閾値改善提案（GitHub Issues）および定期メンテナンス
