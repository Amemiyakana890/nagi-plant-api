"""
凪の庭 植物オープンデータ API の OGP 画像 (1200x630) および
apple-touch-icon (180x180) を自動生成するスクリプト。

使い方:
    python scripts/generate_og_image.py

種数やカテゴリ数は `v1/species.json` から自動取得するため、
収録数を更新した際も再実行するだけでOGPカードを最新化できる。
"""

import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

API_ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = API_ROOT / "assets"
SPECIES_JSON = API_ROOT / "v1" / "species.json"
BRAND_ICON = ASSETS_DIR / "brand-monstera.jpg"
OG_OUT = ASSETS_DIR / "og-image.png"
APPLE_ICON_OUT = ASSETS_DIR / "apple-touch-icon.png"


def load_font(candidates: list[str], size: int) -> ImageFont.FreeTypeFont:
    fonts_dir = Path("C:/Windows/Fonts")
    for name in candidates:
        candidate = fonts_dir / name
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size=size)
    return ImageFont.load_default()


def round_corners(img: Image.Image, radius: int) -> Image.Image:
    mask = Image.new("L", img.size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, img.size[0], img.size[1]), radius=radius, fill=255)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img.convert("RGBA"), (0, 0), mask)
    return out


def generate_apple_icon() -> None:
    with Image.open(BRAND_ICON) as src:
        img = ImageOps.fit(src.convert("RGB"), (180, 180), Image.Resampling.LANCZOS)
        img.save(APPLE_ICON_OUT, format="PNG", optimize=True)


def generate_og_image() -> None:
    data = json.loads(SPECIES_JSON.read_text(encoding="utf-8"))
    total = len(data["species"])
    cats = sorted({sp["category"] for sp in data["species"]})

    w, h = 1200, 630
    canvas = Image.new("RGBA", (w, h), (27, 49, 31, 255))
    draw = ImageDraw.Draw(canvas)

    # 滑らかな深緑グラデーション背景（index.html のヒーローと同系統）
    for y in range(h):
        t = y / (h - 1)
        r = int(49 * (1 - t) + 25 * t)
        g = int(88 * (1 - t) + 46 * t)
        b = int(56 * (1 - t) + 30 * t)
        draw.line([(0, y), (w, y)], fill=(r, g, b, 255))

    # 右上のやわらかな光輪アクセント
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    for radius, alpha in [(360, 18), (270, 22), (180, 26)]:
        gdraw.ellipse(
            (960 - radius, 120 - radius, 960 + radius, 120 + radius),
            fill=(155, 224, 168, alpha),
        )
    canvas = Image.alpha_composite(canvas, glow)
    draw = ImageDraw.Draw(canvas)

    # 外枠の控えめなフレームライン
    draw.rounded_rectangle(
        (28, 28, w - 28, h - 28),
        radius=28,
        outline=(191, 224, 186, 65),
        width=2,
    )

    # フォント読み込み
    font_bold = lambda s: load_font(["YuGothB.ttc", "meiryob.ttc", "msgothic.ttc"], s)
    font_reg = lambda s: load_font(["YuGothM.ttc", "meiryo.ttc", "msgothic.ttc"], s)
    font_mono = lambda s: load_font(["consolab.ttf", "consola.ttf", "seguisb.ttf"], s)

    # 上部バッジ群（半透明を正しく合成するため別RGBAレイヤーへ描画）
    badges = [
        f"全{total}種 ・ {len(cats)}カテゴリ",
        "無料・認証不要",
        "CC BY 4.0",
        "日本・本州想定",
    ]
    badge_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(badge_layer)
    bx, by = 72, 76
    bf = font_bold(19)
    for label in badges:
        bbox = bdraw.textbbox((0, 0), label, font=bf)
        tw = bbox[2] - bbox[0]
        bw = tw + 30
        bh = 40
        bdraw.rounded_rectangle(
            (bx, by, bx + bw, by + bh),
            radius=20,
            fill=(255, 255, 255, 32),
            outline=(215, 240, 210, 120),
            width=1,
        )
        bdraw.text((bx + 15, by + 9), label, font=bf, fill=(242, 250, 240, 255))
        bx += bw + 12

    # 影や半透明フレームも別レイヤーで合成
    icon_size = 330
    ix, iy = 808, 150
    bdraw.rounded_rectangle(
        (ix + 10, iy + 14, ix + icon_size + 10, iy + icon_size + 14),
        radius=52,
        fill=(8, 18, 10, 115),
    )
    bdraw.rounded_rectangle(
        (72, 474, 748, 542),
        radius=16,
        fill=(14, 26, 17, 215),
        outline=(155, 224, 168, 110),
        width=2,
    )
    canvas = Image.alpha_composite(canvas, badge_layer)
    draw = ImageDraw.Draw(canvas)

    # メインタイトル
    draw.text((72, 148), "凪の庭", font=font_bold(54), fill=(255, 255, 255, 255))
    draw.text((72, 218), "植物オープンデータ API", font=font_bold(56), fill=(255, 255, 255, 255))

    # 英語サブタイトル
    draw.text(
        (74, 300),
        "NAGI NO NIWA PLANT OPEN API",
        font=font_mono(23),
        fill=(191, 224, 186, 255),
    )

    # 説明文
    desc_lines = [
        "室内・マンションベランダの鉢＆プランター管理向け",
        "季節別閾値・評価ロジック・ペット安全性・2点校正を構造化",
    ]
    dy = 358
    df = font_reg(22)
    for line in desc_lines:
        draw.text((74, dy), line, font=df, fill=(230, 241, 228, 255))
        dy += 36

    # 下部エンドポイントピルのテキスト
    draw.rounded_rectangle((90, 492, 154, 524), radius=8, fill=(71, 120, 70, 255))
    draw.text((102, 497), "GET", font=font_mono(20), fill=(255, 255, 255, 255))
    draw.text(
        (170, 496),
        "/v1/index.json  ·  /v1/species/{key}.json",
        font=font_mono(22),
        fill=(230, 244, 228, 255),
    )

    # 右側：モンステラ公式アイコンカード
    with Image.open(BRAND_ICON) as src:
        icon_resized = ImageOps.fit(src.convert("RGB"), (icon_size, icon_size), Image.Resampling.LANCZOS)
        icon_rounded = round_corners(icon_resized, 48)
        canvas.alpha_composite(icon_rounded, (ix, iy))

    # アイコン下のキャプション
    cap = "Single Source of Truth · JSON API"
    cf = font_mono(17)
    cb = draw.textbbox((0, 0), cap, font=cf)
    cw = cb[2] - cb[0]
    draw.text((ix + (icon_size - cw) // 2, iy + icon_size + 22), cap, font=cf, fill=(191, 224, 186, 230))

    canvas.convert("RGB").save(OG_OUT, format="PNG", optimize=True)
    print(
        f"Generated {OG_OUT.name} ({OG_OUT.stat().st_size / 1024:.1f} KB) and "
        f"{APPLE_ICON_OUT.name} ({APPLE_ICON_OUT.stat().st_size / 1024:.1f} KB)"
    )


if __name__ == "__main__":
    generate_apple_icon()
    generate_og_image()
