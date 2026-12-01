#!/usr/bin/env python3
"""v10 — feather the sprite alphas so no edge reads as a cut-out sticker.

Problem (user 2 Des 03:34-03:36 WIB, TOTAL FIX): even after v9's despill
(the magenta fringe is gone), the sprites still read as stickers — their
alpha edge is a hard 1px cut against ground of a different colour, and the
ground is top-down while the sprites are side-view billboards, so the eye
catches the seam.

Fix: soften ONLY the alpha channel with a small Gaussian blur (sigma 0.8).
RGB is untouched; fully opaque interiors stay opaque; fully transparent
stays transparent. Only the outer ~1px of the edge fades from opaque to
transparent, so the sprite dissolves into whatever is behind it instead
of ending in a line. Combined with the v10 runtime grounding (contact
shadow + ambient occlusion + base burial in render.js), the sprite's base
fades into the terrain.

Method: PIL GaussianBlur on the split alpha channel, then merge back.
Same sprite list as despill.py (ground.jpg / ground-patch.png excluded —
the ground has no cut edge and its rim fade is intentional).

Usage: python3 feather.py [name ...]   (default: all sprite PNGs)
Run from the repo root (repo-v10/).
"""
import os
import sys

from PIL import Image, ImageFilter

ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "game", "assets")
# Every chroma-keyed sprite (same list as despill.py).
SPRITES = ["ash", "ash-fight", "behemoth", "wolf", "flame", "tree",
           "campfire", "shelter", "rock", "bush", "hut", "beacon",
           "palisade", "rabbit"]

SIGMA = 0.8


def feather(path):
    im = Image.open(path).convert("RGBA")
    r, g, b, a = im.split()
    before = list(a.getdata())
    a2 = a.filter(ImageFilter.GaussianBlur(SIGMA))
    after = list(a2.getdata())
    changed = sum(1 for x, y in zip(before, after) if x != y)
    out = Image.merge("RGBA", (r, g, b, a2))
    out.save(path, optimize=True)
    print(f"{os.path.basename(path)}: feathered {changed} alpha px")
    return changed


def main():
    wanted = sys.argv[1:] or SPRITES
    total = 0
    for name in wanted:
        path = os.path.join(ASSETS, name + ".png")
        if not os.path.exists(path):
            print(f"{name}.png: NOT FOUND, skipped")
            continue
        total += feather(path)
    print(f"feather done: {total} alpha px softened in {len(wanted)} sprites")


if __name__ == "__main__":
    main()
