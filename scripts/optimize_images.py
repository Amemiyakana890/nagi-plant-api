"""
assets/images 配下の植物写真(.jpg)をWeb公開向けに一括最適化するスクリプト。

使い方:
    python scripts/optimize_images.py

仕様:
    - 横幅が MAX_WIDTH (800px) を超える場合はアスペクト比を維持して縮小
    - プログレッシブ最適化 JPEG (quality=82) で再保存
    - すでに十分軽量で再保存するとサイズが増えるファイルはそのまま維持
"""

from pathlib import Path
from io import BytesIO
from PIL import Image, ImageOps

MAX_WIDTH = 800
JPEG_QUALITY = 82


def optimize_directory(images_dir: Path) -> None:
    jpg_files = sorted(images_dir.glob("*.jpg"))
    if not jpg_files:
        print(f"No .jpg files found in {images_dir}")
        return

    total_before = 0
    total_after = 0
    updated_count = 0

    for path in jpg_files:
        before_bytes = path.stat().st_size
        total_before += before_bytes

        with Image.open(path) as img:
            img = ImageOps.exif_transpose(img)
            if img.mode != "RGB":
                img = img.convert("RGB")

            w, h = img.size
            if w > MAX_WIDTH:
                new_h = max(1, round(h * (MAX_WIDTH / w)))
                img = img.resize((MAX_WIDTH, new_h), Image.Resampling.LANCZOS)

            buf = BytesIO()
            img.save(
                buf,
                format="JPEG",
                quality=JPEG_QUALITY,
                optimize=True,
                progressive=True,
                subsampling="4:2:0",
            )
            optimized_data = buf.getvalue()

        if len(optimized_data) < before_bytes:
            path.write_bytes(optimized_data)
            after_bytes = len(optimized_data)
            updated_count += 1
        else:
            after_bytes = before_bytes

        total_after += after_bytes

    saved_pct = (1 - (total_after / total_before)) * 100 if total_before else 0.0
    avg_kb = (total_after / len(jpg_files)) / 1024
    print(
        f"Optimized {updated_count}/{len(jpg_files)} images: "
        f"{total_before / (1024 * 1024):.2f} MB -> {total_after / (1024 * 1024):.2f} MB "
        f"(-{saved_pct:.1f}%, avg {avg_kb:.1f} KB/image)"
    )


if __name__ == "__main__":
    repo_images = Path(__file__).resolve().parent.parent / "assets" / "images"
    optimize_directory(repo_images)
