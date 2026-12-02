"""生成对照工程所需的位图与字体资源（可重复执行）。

用法：
    python tools/build-assets.py --font "C:/Windows/Fonts/Noto Sans SC (TrueType).otf"

产物：
    apps/baseline/public/assets/hero.png 等 4 张未压缩位图
    apps/baseline/public/assets/*.webp    对应的 WebP 版本
    apps/baseline/public/assets/fonts/noto-sans-sc-full.woff2     覆盖 GB2312 一级字库的整包字体
    apps/optimized/public/assets/fonts/noto-sans-sc-subset.woff2  仅包含页面实际用字的子集字体

说明：源字体使用 SIL Open Font License 1.1 授权的思源黑体/Noto Sans SC，
子集化仅保留字形，不改变授权，详见 docs/licenses/README.md。
"""
from __future__ import annotations

import argparse
import math
import random
import re
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
BASE_ASSETS = ROOT / "apps" / "baseline" / "public" / "assets"
OPT_ASSETS = ROOT / "apps" / "optimized" / "public" / "assets"


def add_grain(img, strength=12):
    """叠加胶片颗粒，模拟真实摄影素材（未压缩 PNG 体积明显大于 WebP）。"""
    noise = Image.effect_noise(img.size, strength).convert("L")
    grain = Image.merge("RGB", (noise, noise, noise))
    return ImageChops.add(img.convert("RGB"), grain, scale=1.0, offset=-128)


def vertical_gradient(size, top, bottom):
    img = Image.new("RGB", size)
    draw = ImageDraw.Draw(img)
    w, h = size
    for y in range(h):
        t = y / max(1, h - 1)
        color = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        draw.line([(0, y), (w, y)], fill=color)
    return img


def soft_blob(size, center, radius, color, alpha=90):
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    cx, cy = center
    draw.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=color + (alpha,))
    return layer.filter(ImageFilter.GaussianBlur(radius * 0.45))


def draw_hero(path, size=(1200, 760)):
    w, h = size
    img = vertical_gradient(size, (11, 18, 32), (26, 42, 74)).convert("RGBA")
    img = Image.alpha_composite(img, soft_blob(size, (int(w * 0.72), int(h * 0.30)), 320, (59, 130, 246), 120))
    img = Image.alpha_composite(img, soft_blob(size, (int(w * 0.22), int(h * 0.78)), 260, (56, 189, 248), 70))
    draw = ImageDraw.Draw(img, "RGBA")
    for i in range(22):
        bx = 60 + i * 48
        bh = 120 + int(150 * abs(math.sin(i * 0.55)))
        draw.rounded_rectangle([bx, h - 150 - bh, bx + 34, h - 120], radius=6, fill=(255, 255, 255, 14))
    for i in range(9):
        draw.line([(0, 120 + i * 26), (w, 90 + i * 26)], fill=(255, 255, 255, 8), width=1)
    draw.rounded_rectangle([60, h - 130, w - 60, h - 60], radius=18, fill=(15, 26, 46, 160))
    noise = Image.effect_noise(size, 18).convert("L")
    add_grain(img).save(path, format="PNG")


def draw_feature(path, size, palette, shape):
    w, h = size
    img = vertical_gradient(size, palette[0], palette[1]).convert("RGBA")
    img = Image.alpha_composite(img, soft_blob(size, (int(w * 0.3), int(h * 0.35)), 260, palette[2], 110))
    draw = ImageDraw.Draw(img, "RGBA")
    if shape == "grid":
        for r in range(4):
            for c in range(6):
                x = 80 + c * 110
                y = 120 + r * 84
                draw.rounded_rectangle([x, y, x + 78, y + 56], radius=8, fill=(255, 255, 255, 26))
    elif shape == "rings":
        for i in range(6):
            rad = 70 + i * 46
            draw.ellipse([w // 2 - rad, h // 2 - rad, w // 2 + rad, h // 2 + rad], outline=(255, 255, 255, 40), width=2)
    else:
        for i in range(7):
            x = 90 + i * 96
            bh = 90 + int(180 * abs(math.cos(i * 0.7)))
            draw.rounded_rectangle([x, h - 80 - bh, x + 62, h - 80], radius=10, fill=(255, 255, 255, 30))
    add_grain(img).save(path, format="PNG")


LOGO_INITIALS = ['星', '合', '北', '云', '青', '澄', '恒', '知', '澜', '季', '禾', '拓']
LOGO_COLORS = [
    (37, 99, 235), (14, 165, 233), (16, 185, 129), (124, 58, 237),
    (234, 88, 12), (219, 39, 119), (13, 148, 136), (79, 70, 229),
    (202, 138, 4), (5, 150, 105), (217, 70, 239), (2, 132, 199),
]


def build_logos(font_path: Path):
    """生成 12 张虚构商标图：PNG 为 512 见方的未压缩导出，WebP 为 96 见方的展示尺寸。"""
    from PIL import ImageFont

    png_dir = BASE_ASSETS / "logos"
    webp_dir = OPT_ASSETS / "logos"
    png_dir.mkdir(parents=True, exist_ok=True)
    webp_dir.mkdir(parents=True, exist_ok=True)
    try:
        font = ImageFont.truetype(str(font_path), 260)
    except Exception:
        font = ImageFont.load_default()
    for i, initial in enumerate(LOGO_INITIALS):
        size = 512
        img = Image.new("RGB", (size, size), LOGO_COLORS[i])
        draw = ImageDraw.Draw(img, "RGBA")
        for r in range(size, 0, -12):
            alpha = 8
            draw.ellipse([size - r, -r // 2, size + r, r + r // 2], fill=(255, 255, 255, alpha))
        draw.rounded_rectangle([40, 40, size - 40, size - 40], radius=64, outline=(255, 255, 255, 60), width=8)
        box = draw.textbbox((0, 0), initial, font=font)
        draw.text(((size - (box[2] - box[0])) / 2 - box[0], (size - (box[3] - box[1])) / 2 - box[1]), initial, font=font, fill=(255, 255, 255))
        png = png_dir / f"logo-{i + 1:02d}.png"
        add_grain(img).save(png, format="PNG")
        img.resize((96, 96), Image.LANCZOS).save(webp_dir / f"logo-{i + 1:02d}.webp", format="WEBP", quality=72, method=6)
    print("logos: 12 png + 12 webp")


def build_images():
    BASE_ASSETS.mkdir(parents=True, exist_ok=True)
    OPT_ASSETS.mkdir(parents=True, exist_ok=True)
    jobs = [
        ("hero", (1200, 760), None, None),
        ("banner", (1400, 420), ((14, 22, 40), (28, 44, 78), (59, 130, 246)), "grid"),
        ("feature-meeting", (800, 520), ((12, 30, 52), (22, 52, 88), (37, 99, 235)), "grid"),
        ("feature-space", (800, 520), ((20, 26, 46), (34, 44, 74), (14, 165, 233)), "rings"),
        ("feature-growth", (800, 520), ((10, 34, 32), (18, 58, 54), (16, 185, 129)), "bars"),
    ]
    for name, size, palette, shape in jobs:
        png = BASE_ASSETS / f"{name}.png"
        webp = OPT_ASSETS / f"{name}.webp"
        if name == "hero":
            draw_hero(png, size)
        else:
            draw_feature(png, size, palette, shape)
        with Image.open(png) as im:
            # WebP 版本按 2 倍图原则缩放：首屏 960 宽、卡片 640 宽，质量 70
            target_w = 960 if name in {"hero", "banner"} else 640
            ratio = target_w / im.width
            resized = im.resize((target_w, max(1, round(im.height * ratio))), Image.LANCZOS)
            resized.save(webp, format="WEBP", quality=70, method=6)
        print(f"{name}: png={png.stat().st_size} bytes webp={webp.stat().st_size} bytes")


def gb2312_level1() -> str:
    chars = []
    for hi in range(0xB0, 0xD8):
        for lo in range(0xA1, 0xFF):
            try:
                chars.append(bytes([hi, lo]).decode("gb2312"))
            except UnicodeDecodeError:
                continue
    return "".join(chars)


COMMENT_BLOCK = re.compile(r"/\*[\s\S]*?\*/")
COMMENT_LINE = re.compile(r"(?m)^\s*//.*$")


def strip_comments(src: str, suffix: str) -> str:
    """脚本类文件先剔除注释，避免把注释里的字也算进子集。"""
    if suffix in {".ts", ".tsx", ".js"}:
        return COMMENT_LINE.sub("", COMMENT_BLOCK.sub("", src))
    return src


def used_chars() -> str:
    roots = [ROOT / "apps" / "optimized" / "src", ROOT / "packages" / "shared" / "src"]
    text = []
    for base in roots:
        for path in base.rglob("*"):
            if path.suffix in {".ts", ".tsx", ".css", ".html"}:
                text.append(strip_comments(path.read_text(encoding="utf-8"), path.suffix))
    body = "".join(text)
    keep = {ch for ch in body if ch.isprintable()}
    extra = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
    extra += "，。、；：？！“”‘’（）《》—…·％＃＠－＋／　"
    return "".join(sorted(keep | set(extra)))


def subset_font(src: Path, chars: str, out: Path, label: str):
    opts = Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.name_languages = ["*"]
    opts.notdef_outline = True
    opts.drop_tables += ["DSIG"]
    font = TTFont(str(src))
    ss = Subsetter(options=opts)
    ss.populate(text=chars)
    ss.subset(font)
    font.flavor = "woff2"
    out.parent.mkdir(parents=True, exist_ok=True)
    font.save(str(out))
    print(f"{label}: {len(set(chars))} glyph candidates -> {out.stat().st_size} bytes")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--font", required=True, help="Noto Sans SC Regular 源字体路径（.otf/.ttf）")
    ap.add_argument("--images-only", action="store_true")
    args = ap.parse_args()

    random.seed(20261205)
    build_images()
    if args.images_only:
        return
    src = Path(args.font)
    if not src.exists():
        raise SystemExit(f"源字体不存在: {src}")
    build_logos(src)
    subset_font(src, gb2312_level1(), BASE_ASSETS / "fonts" / "noto-sans-sc-full.woff2", "full")
    subset_font(src, used_chars(), OPT_ASSETS / "fonts" / "noto-sans-sc-subset.woff2", "subset")


if __name__ == "__main__":
    main()