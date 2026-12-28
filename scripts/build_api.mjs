/**
 * 凪の庭 植物オープンデータ API (Nagi no Niwa Plant Open API) 自動ビルド＆品質監査スクリプト。
 *
 * 使い方:
 *   node scripts/build_api.mjs
 *
 * 処理内容:
 *   1. 正本 `v1/species.json` を読み込み、全種の必須項目・閾値論理矛盾・重複キー・画像存在を監査
 *   2. 軽量一覧 `v1/index.json` を自動生成
 *   3. カテゴリ別 `v1/categories/{category}.json` を自動生成
 *   4. 個別種 `v1/species/{key}.json` を正本から完全同期
 *   5. 登録植物の一覧表 `SPECIES.md` を自動生成
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const apiRoot = resolve(__dirname, '..');
const v1Dir = join(apiRoot, 'v1');
const speciesPath = join(v1Dir, 'species.json');
const speciesOutDir = join(v1Dir, 'species');
const categoriesOutDir = join(v1Dir, 'categories');
const imagesDir = join(apiRoot, 'assets', 'images');
const docsListOutPath = join(apiRoot, 'SPECIES.md');
const TARGET_SPECIES_COUNT = 100;

const ENV_LABELS_JA = {
  indoor: '室内',
  outdoor: '屋外・ベランダ',
  indoor_or_outdoor: '室内 / 屋外',
};

const DIFF_LABELS_JA = {
  beginner: '初心者向け',
  intermediate: '中級者向け',
  advanced: '上級者向け',
};

const CATEGORY_LABELS = {
  foliage: { name: '観葉植物', name_en: 'Foliage Plants' },
  flowering: { name: '草花・鉢花・花木', name_en: 'Flowering Plants & Shrubs' },
  herb: { name: 'ハーブ', name_en: 'Herbs' },
  vegetable: { name: '家庭菜園・野菜', name_en: 'Home Garden Vegetables' },
  succulent: { name: '多肉植物・サボテン', name_en: 'Succulents & Cacti' },
};

const VALID_BASES = new Set(['measured_in_house', 'literature_and_tuning']);
const VALID_ENVS = new Set(['indoor', 'outdoor', 'indoor_or_outdoor']);
const VALID_DIFFS = new Set(['beginner', 'intermediate', 'advanced']);
const VALID_PET = new Set(['safe', 'caution', 'toxic']);

function assertCondition(condition, message) {
  if (!condition) {
    throw new Error(`[Plant API Audit Error] ${message}`);
  }
}

export function auditSpeciesDataset(data) {
  assertCondition(data.api_version === 'v1', 'api_version must be "v1"');
  assertCondition(Array.isArray(data.species) && data.species.length > 0, 'species array must not be empty');

  const seenKeys = new Set();

  for (const sp of data.species) {
    assertCondition(typeof sp.key === 'string' && /^[a-z0-9_-]+$/.test(sp.key), `Invalid key: ${sp.key}`);
    assertCondition(!seenKeys.has(sp.key), `Duplicate species key detected: ${sp.key}`);
    seenKeys.add(sp.key);

    assertCondition(Object.prototype.hasOwnProperty.call(CATEGORY_LABELS, sp.category), `Unknown category on ${sp.key}: ${sp.category}`);
    assertCondition(VALID_ENVS.has(sp.environment), `Invalid environment on ${sp.key}: ${sp.environment}`);
    assertCondition(VALID_DIFFS.has(sp.difficulty), `Invalid difficulty on ${sp.key}: ${sp.difficulty}`);
    assertCondition(typeof sp.name === 'string' && sp.name.length > 0, `Missing name on ${sp.key}`);
    assertCondition(typeof sp.name_en === 'string' && sp.name_en.length > 0, `Missing name_en on ${sp.key}`);
    assertCondition(/^[A-Z][a-z]+ (× )?[a-z]+/.test(sp.scientific_name), `Invalid Latin scientific_name on ${sp.key}: ${sp.scientific_name}`);
    assertCondition(Array.isArray(sp.care_tips) && sp.care_tips.length > 0, `Missing care_tips on ${sp.key}`);
    assertCondition(
      Array.isArray(sp.season_highlights?.active_months) && sp.season_highlights.active_months.length > 0,
      `Missing season_highlights.active_months on ${sp.key}`,
    );
    assertCondition(VALID_PET.has(sp.pet_safety?.status), `Invalid pet_safety.status on ${sp.key}`);
    assertCondition(VALID_PET.has(sp.pet_safety?.dogs), `Invalid pet_safety.dogs on ${sp.key}`);
    assertCondition(VALID_PET.has(sp.pet_safety?.cats), `Invalid pet_safety.cats on ${sp.key}`);

    // 閾値の論理整合監査
    const { temperature: t, humidity: h, illuminance: l, soil: s } = sp.thresholds;

    for (const [axisName, axisObj] of [
      ['temperature', t],
      ['humidity', h],
      ['illuminance', l],
      ['soil', s],
    ]) {
      assertCondition(VALID_BASES.has(axisObj?.basis), `Invalid basis on ${sp.key}.${axisName}`);
      assertCondition(typeof axisObj?.evaluation === 'object' && axisObj.evaluation !== null, `Missing evaluation on ${sp.key}.${axisName}`);
    }

    assertCondition(
      t.danger_min < t.healthy_min && t.healthy_min < t.healthy_max && t.healthy_max < t.danger_max,
      `Temperature range invalid on ${sp.key}: danger_min=${t.danger_min}, healthy=[${t.healthy_min},${t.healthy_max}], danger_max=${t.danger_max}`,
    );
    assertCondition(
      h.needs_care_min >= 0 &&
        h.needs_care_min < h.healthy_min &&
        h.healthy_min < h.healthy_max &&
        h.healthy_max <= h.needs_care_max &&
        h.needs_care_max <= 100,
      `Humidity range invalid on ${sp.key}: needs_care=[${h.needs_care_min},${h.needs_care_max}], healthy=[${h.healthy_min},${h.healthy_max}]`,
    );
    assertCondition(
      l.caution_min >= 0 && l.caution_min < l.healthy_min && l.healthy_min < l.healthy_max,
      `Illuminance range invalid on ${sp.key}: caution_min=${l.caution_min}, healthy=[${l.healthy_min},${l.healthy_max}]`,
    );

    for (const season of ['summer', 'winter', 'default']) {
      const band = s[season];
      assertCondition(
        band && band.needs_care > 0 && band.needs_care < band.healthy && band.healthy <= 100,
        `Soil(${season}) range invalid on ${sp.key}: needs_care=${band?.needs_care}, healthy=${band?.healthy}`,
      );
    }

    const imgFile = join(imagesDir, `${sp.key}.jpg`);
    assertCondition(existsSync(imgFile), `Missing image asset for ${sp.key}: ${imgFile}`);
  }
}

function buildAll() {
  const data = JSON.parse(readFileSync(speciesPath, 'utf8'));
  auditSpeciesDataset(data);

  const commonMeta = {
    api_version: data.api_version,
    name: data.name,
    name_ja: data.name_ja,
    license: data.license,
    license_url: data.license_url,
    attribution: data.attribution,
    updated_at: data.updated_at,
    region: data.region,
  };

  // 1. 個別JSON (v1/species/{key}.json) を正本から完全同期
  mkdirSync(speciesOutDir, { recursive: true });
  for (const item of data.species) {
    const individual = {
      $schema: '../schema.json',
      ...commonMeta,
      seasons: data.seasons,
      basis_definitions: data.basis_definitions,
      sensor_calibration: data.sensor_calibration,
      species: item,
    };
    writeFileSync(
      join(speciesOutDir, `${item.key}.json`),
      `${JSON.stringify(individual, null, 2)}\n`,
      'utf8',
    );
  }

  // 2. カテゴリ別JSON (v1/categories/{category}.json) を自動生成
  mkdirSync(categoriesOutDir, { recursive: true });
  const categorySummaries = [];
  for (const [catKey, catInfo] of Object.entries(CATEGORY_LABELS)) {
    const items = data.species.filter((sp) => sp.category === catKey);
    const catPayload = {
      $schema: '../schema.json',
      ...commonMeta,
      category: {
        key: catKey,
        name: catInfo.name,
        name_en: catInfo.name_en,
        count: items.length,
      },
      seasons: data.seasons,
      basis_definitions: data.basis_definitions,
      sensor_calibration: data.sensor_calibration,
      species: items,
    };
    writeFileSync(
      join(categoriesOutDir, `${catKey}.json`),
      `${JSON.stringify(catPayload, null, 2)}\n`,
      'utf8',
    );
    categorySummaries.push({
      key: catKey,
      name: catInfo.name,
      name_en: catInfo.name_en,
      count: items.length,
      endpoint: `v1/categories/${catKey}.json`,
    });
  }

  // 3. 軽量インデックスJSON (v1/index.json) を自動生成
  const lightIndex = {
    ...commonMeta,
    count: data.species.length,
    endpoints: {
      index: 'v1/index.json',
      all_species: 'v1/species.json',
      schema: 'v1/schema.json',
      categories: Object.fromEntries(
        categorySummaries.map((c) => [c.key, c.endpoint]),
      ),
    },
    categories: categorySummaries,
    species: data.species.map((sp) => ({
      key: sp.key,
      category: sp.category,
      environment: sp.environment,
      difficulty: sp.difficulty,
      name: sp.name,
      name_en: sp.name_en,
      aliases: sp.aliases,
      scientific_name: sp.scientific_name,
      family_name: sp.family_name,
      traits: sp.traits,
      pet_safety_status: sp.pet_safety.status,
      soil_basis: sp.thresholds.soil.basis,
      endpoint: `v1/species/${sp.key}.json`,
      image: `assets/images/${sp.key}.jpg`,
    })),
  };

  const indexOutPath = join(v1Dir, 'index.json');
  writeFileSync(indexOutPath, `${JSON.stringify(lightIndex, null, 2)}\n`, 'utf8');

  // 4. 把握用の簡易リスト表 (SPECIES.md) を正本から自動生成
  const docsLines = [
    '# 凪の庭 植物オープンデータ API 収録植物リスト（全100種）',
    '',
    `> 本一覧は \`v1/species.json\`（正本）から \`node scripts/build_api.mjs\` により自動生成されます。`,
    '',
    `- **最終更新日**: ${data.updated_at}`,
    `- **現在の収録数**: **${data.species.length} 種**（5カテゴリ）`,
    `- **ライセンス**: ${data.license}`,
    '',
    '## カテゴリ別サマリー',
    '',
    '| カテゴリ | key | 収録数 | エンドポイント |',
    '|---|---|---:|---|',
    ...categorySummaries.map(
      (c) => `| ${c.name} | \`${c.key}\` | ${c.count} 種 | \`${c.endpoint}\` |`,
    ),
    `| **合計** | — | **${data.species.length} 種** | \`v1/species.json\` |`,
    '',
  ];

  let globalNo = 1;
  for (const cat of categorySummaries) {
    const items = data.species.filter((sp) => sp.category === cat.key);
    docsLines.push(`## ${cat.name}（${items.length} 種）`);
    docsLines.push('');
    if (items.length === 0) {
      docsLines.push('> ※現在収録準備中のカテゴリです（正本JSONへ追加すると自動で一覧・APIへ反映されます）。');
      docsLines.push('');
      continue;
    }
    docsLines.push('| No. | key | 和名 | 科名 | 推奨環境 | 育てやすさ | 季節メモ |');
    docsLines.push('|---:|---|---|---|---|---|---|');
    for (const sp of items) {
      const env = ENV_LABELS_JA[sp.environment] ?? sp.environment;
      const diff = DIFF_LABELS_JA[sp.difficulty] ?? sp.difficulty;
      const peak = (sp.season_highlights?.peak_label ?? '').replace(/\|/g, '／');
      docsLines.push(
        `| ${globalNo++} | \`${sp.key}\` | ${sp.name} | ${sp.family_name} | ${env} | ${diff} | ${peak} |`,
      );
    }
    docsLines.push('');
  }

  mkdirSync(dirname(docsListOutPath), { recursive: true });
  writeFileSync(docsListOutPath, `${docsLines.join('\n')}`, 'utf8');

  const indexKb = (Buffer.byteLength(JSON.stringify(lightIndex, null, 2), 'utf8') / 1024).toFixed(1);
  console.log(
    `OK: Audited ${data.species.length} species; generated v1/index.json (${indexKb} KB), ` +
      `${categorySummaries.length} category JSONs, ${data.species.length} individual species JSONs, ` +
      `and SPECIES.md.`,
  );
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  buildAll();
}
