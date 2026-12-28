# 凪の庭 植物オープンデータ API（Nagi no Niwa Plant Open API）

日本の本州における **室内およびマンションのベランダ（鉢・プランター）** での植物管理に向けて整備した、**無料・認証不要・CC BY 4.0** の静的 JSON オープンデータ API です。

IoT 植物見守りシステム「凪の庭」でも基準データとして活用しており、個人開発の植物アプリ・電子工作（ESP32 / Raspberry Pi）・スマートホーム自動化などにそのまま組み込めます。

- **公開ポータル＆ライブ試用**: https://amemiyakana890.github.io/nagi-plant-api/
- **全100種公式カタログ**: https://amemiyakana890.github.io/nagi-plant-api/species.html
- **ライセンス**: Creative Commons Attribution 4.0 International ([CC BY 4.0](./LICENSE))

---

## 主な特徴

1. **日本語＆日本の本州（室内・ベランダ）前提**
   - 和名・別表記（`aliases`）・ケアポイントに加え、正式ラテン学名・英名・科/属名を収録。
2. **日本の季節区分（夏・春秋・冬）に対応した土壌水分基準**
   - 夏（6〜9月）・春秋（3〜5・10〜11月）・冬（12〜2月）の3区分で水やり閾値を定義。
3. **根拠の透明性（`basis`）＆ 2点校正換算式（`sensor_calibration`）**
   - 実測ベース（`measured_in_house`）と園芸資料＋運用調整（`literature_and_tuning`）を明示し、センサー個体差を吸収するための乾湿2点校正の換算式を公開。
4. **実用メタ情報も完備**
   - 育てやすさ（`difficulty`）、開花/収穫/休眠期メモ（`season_highlights`）、犬・猫へのペット安全性目安（`pet_safety`）、参考評価ルール（`evaluation`）を収録。

---

## 収録植物（5カテゴリ・全100種）

全種の一覧表は [SPECIES.md](./SPECIES.md) または [公式カタログ](https://amemiyakana890.github.io/nagi-plant-api/species.html) で確認できます。

| カテゴリ | キー | 収録数 | エンドポイント |
| :--- | :--- | ---: | :--- |
| 観葉植物 | `foliage` | 30種 | `v1/categories/foliage.json` |
| 草花・鉢花・花木 | `flowering` | 20種 | `v1/categories/flowering.json` |
| ハーブ | `herb` | 15種 | `v1/categories/herb.json` |
| 家庭菜園・野菜 | `vegetable` | 15種 | `v1/categories/vegetable.json` |
| 多肉植物・サボテン | `succulent` | 20種 | `v1/categories/succulent.json` |
| **合計** | — | **100種** | **`v1/species.json`** |

---

## エンドポイント一覧

ベース URL: `https://amemiyakana890.github.io/nagi-plant-api/`

| メソッド | パス | 内容 |
| :--- | :--- | :--- |
| `GET` | `v1/index.json` | 全100種の軽量インデックス一覧（検索・一覧表示・IoT端末向け） |
| `GET` | `v1/categories/{category}.json` | カテゴリ別のフルデータ |
| `GET` | `v1/species/{key}.json` | 個別植物1種のフルデータ（例：`v1/species/monstera.json`） |
| `GET` | `v1/species.json` | 全100種のマスター JSON（正本） |
| `GET` | `v1/schema.json` | JSON Schema（Draft 2020-12）定義 |
| `GET` | `v1/openapi.yaml` | OpenAPI 3.1.0 仕様書 |

---

## 3行クイックスタート

### JavaScript (`fetch`)
```js
const res = await fetch('https://amemiyakana890.github.io/nagi-plant-api/v1/species/monstera.json');
const { species } = await res.json();
console.log(species.name, species.thresholds.soil.summer);
```

### Python (`requests`)
```python
import requests
species = requests.get("https://amemiyakana890.github.io/nagi-plant-api/v1/species/monstera.json").json()["species"]
print(species["name"], species["thresholds"]["soil"]["summer"])
```

### curl
```bash
curl -s https://amemiyakana890.github.io/nagi-plant-api/v1/species/monstera.json
```

---

## データ更新・品質監査（開発者向け）

`v1/species.json` を唯一の正本（Single Source of Truth）とし、以下のコマンドで必須項目・閾値の論理矛盾・重複キー・画像存在を一括監査し、派生 JSON（`v1/index.json`・カテゴリ別・個別種）と `SPECIES.md` を自動同期できます。

```bash
node scripts/build_api.mjs
```

---

## ライセンス・出典表記

本リポジトリの植物データおよび API 仕様（`v1/` 配下）は **CC BY 4.0** で公開しています。商用・非商用・改変利用が可能ですが、以下の出典表記を添えてご利用ください。

```text
Data by Nagi no Niwa Plant Open API (CC BY 4.0)
https://amemiyakana890.github.io/nagi-plant-api/
```

### お願い（ライセンスの条件ではありません）

使っていただいたときは、一声かけていただけると嬉しいです。「使いました」の一言だけで十分です。

- **連絡先**: このリポジトリの [GitHub Issues](https://github.com/Amemiyakana890/nagi-plant-api/issues) に書き込んでいただくか、[GitHub（Amemiyakana890）](https://github.com/Amemiyakana890) までお願いします。

> **A friendly request (not a condition of the license):**  
> If you use this API or dataset, I'd be happy if you could let me know. A short note like "I used it!" is more than enough.  
> **Contact:** Please open an [Issue on this repository](https://github.com/Amemiyakana890/nagi-plant-api/issues), or find me on [GitHub](https://github.com/Amemiyakana890).

## 免責事項・プライバシー

- 本 API が提供する育成基準・ケアポイント・ペット安全性（`pet_safety`）は、日本の本州における室内・ベランダ鉢植え管理を対象とした参考値です。最終的な育成判断およびペットの誤食時の対応（速やかな獣医師への相談）は利用者自身の責任で行ってください。
- 本公開サイトおよび静的 JSON API は、**Cookie・アクセス解析・個人情報の収集を一切行っていません**。

## 新種リクエスト・データ改善提案

新しい植物種の追加リクエストや閾値・ケア情報の改善提案は、[GitHub Issues](https://github.com/Amemiyakana890/nagi-plant-api/issues/new?template=plant-data-request.md) よりお気軽にお寄せください。
