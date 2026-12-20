"""Make a hand-inked comic version of every MTB book photo.

When a photo comes back later in the book, the reader shows this version instead of
the same real shot again. Runs offline once, so phones never do the image work.

Usage: python -X utf8 scripts/mtb-comic.py [public/mtb/book1]
Writes <name>-comic.webp next to each <name>.webp (skips files that already end in -comic).
"""
import sys
from pathlib import Path

import cv2
import numpy as np

MAX_W = 1600
COLORS = 16  # flat paint colors per picture


def comic(img: np.ndarray) -> np.ndarray:
    h, w = img.shape[:2]
    if w > MAX_W:
        img = cv2.resize(img, (MAX_W, round(h * MAX_W / w)), interpolation=cv2.INTER_AREA)

    # Flatten texture into paint-like areas, keeping edges sharp.
    smooth = img
    for _ in range(3):
        smooth = cv2.bilateralFilter(smooth, 9, 60, 9)

    # Quantize to a few flat colors (k-means), then punch the saturation like printed ink.
    lab = cv2.cvtColor(smooth, cv2.COLOR_BGR2LAB)
    data = lab.reshape(-1, 3).astype(np.float32)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 12, 1.0)
    _, labels, centers = cv2.kmeans(data, COLORS, None, crit, 2, cv2.KMEANS_PP_CENTERS)
    flat = cv2.cvtColor(centers[labels.flatten()].reshape(smooth.shape).astype(np.uint8), cv2.COLOR_LAB2BGR)
    hsv = cv2.cvtColor(flat, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.35, 0, 255)
    hsv[..., 2] = np.clip(hsv[..., 2] * 1.06, 0, 255)
    flat = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)

    # Ink lines: edges of the smoothed picture, thickened a touch.
    gray = cv2.cvtColor(smooth, cv2.COLOR_BGR2GRAY)
    gray = cv2.medianBlur(gray, 9)
    lines = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY, 11, 8)
    # Drop specks so grass and gravel don't turn into pepper; keep real outlines.
    _, ids, stats, _ = cv2.connectedComponentsWithStats(255 - lines, connectivity=8)
    lines[np.isin(ids, np.where(stats[:, cv2.CC_STAT_AREA] < 40)[0])] = 255
    lines = cv2.erode(lines, np.ones((2, 2), np.uint8))
    ink = cv2.cvtColor(lines, cv2.COLOR_GRAY2BGR).astype(np.float32) / 255.0
    return (flat.astype(np.float32) * (0.18 + 0.82 * ink)).astype(np.uint8)


def main() -> None:
    folder = Path(sys.argv[1] if len(sys.argv) > 1 else "public/mtb/book1")
    for src in sorted(folder.glob("*.webp")):
        if src.stem.endswith("-comic"):
            continue
        img = cv2.imread(str(src))
        if img is None:
            print("skip (unreadable):", src.name)
            continue
        out = src.with_name(f"{src.stem}-comic.webp")
        cv2.imwrite(str(out), comic(img), [cv2.IMWRITE_WEBP_QUALITY, 72])
        print(f"{out.name}  {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
