#!/usr/bin/env python3
"""v9 — despill the chroma-key fringe off the processed sprite PNGs.

Problem (user 2 Des 03:13 WIB): the pasted sprites do not blend with the
background. One cause is the chroma-key fringe: preprocess.py keys magenta
to transparent, but the semi-transparent edge pixels (alpha 1-254) keep
their ORIGINAL magenta-ish RGB. Composited over the ground, they read as
a 1px magenta halo on wispy edges (Ash v8c's cloak, the beacon brazier).

Fix: recolor ONLY the semi-transparent edge pixels to the colour of their
nearest opaque neighbours (a 1px colour bleed, standard sprite-pipeline
despill). Alpha is NOT touched, so the sprite's shape and softness are
unchanged — no blur, no erosion, no lost wisps. Opaque pixels (alpha 255)
and fully transparent pixels (alpha 0) are untouched.

Method: for each PNG, blur RGB weighted by alpha (sigma 1) and divide by
the blurred alpha — that is the local opaque colour at every pixel. Where
0 < alpha < 255, replace RGB with that local colour. numpy + scipy
(same deps as preprocess.py).

Usage: python3 despill.py [name ...]   (default: all sprite PNGs in
game/assets/, except ground.jpg / ground-patch.png — the ground has no
chroma-key fringe and its rim fade is intentional).
Run from the repo root (repo-v9/).
"""
import os
import sys

import numpy as np
from PIL import Image

try:
    from scipy import ndimage as _ndi
    HAVE_SCIPY = True
except ImportError:
    HAVE_SCIPY = False

ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "game", "assets")
# Every chroma-keyed sprite (the ones preprocess.py keyed from magenta).
SPRITES = ["ash", "ash-fight", "behemoth", "wolf", "flame", "tree",
           "campfire", "shelter", "rock", "bush", "hut", "beacon",
           "palisade", "rabbit"]


def despill(path):
    im = Image.open(path).convert("RGBA")
    arr = np.asarray(im).astype(np.float32)
    rgb = arr[:, :, :3]
    alpha = arr[:, :, 3] / 255.0
    edge = (alpha > 0) & (alpha < 1)
    n_edge = int(edge.sum())
    if n_edge == 0:
        print(f"{os.path.basename(path)}: no semi-transparent edge pixels, skipped")
        return 0
    if HAVE_SCIPY:
        # Local opaque colour: alpha-weighted blur of RGB / blur of alpha.
        w = _ndi.gaussian_filter(rgb * alpha[:, :, None], sigma=1)
        d = _ndi.gaussian_filter(alpha, sigma=1)
        local = w / np.maximum(d[:, :, None], 1e-6)
    else:
        # Fallback: 3x3 box average of the opaque neighbours.
        local = rgb.copy()
        padded = np.pad(rgb * alpha[:, :, None], ((1, 1), (1, 1), (0, 0)))
        apad = np.pad(alpha, ((1, 1), (1, 1)))
        acc = np.zeros_like(rgb)
        cnt = np.zeros_like(alpha)
        for dy in range(3):
            for dx in range(3):
                acc += padded[dy:dy + rgb.shape[0], dx:dx + rgb.shape[1]]
                cnt += apad[dy:dy + alpha.shape[0], dx:dx + alpha.shape[1]]
        local = acc / np.maximum(cnt[:, :, None], 1e-6)
    # Only the edge band takes the local colour; alpha untouched.
    out = arr.copy()
    out[edge, :3] = np.clip(local[edge], 0, 255)
    Image.fromarray(out.astype(np.uint8), "RGBA").save(path, optimize=True)
    print(f"{os.path.basename(path)}: despelled {n_edge} edge px")
    return n_edge


def main():
    wanted = sys.argv[1:] or SPRITES
    total = 0
    for name in wanted:
        path = os.path.join(ASSETS, name + ".png")
        if not os.path.exists(path):
            print(f"{name}.png: NOT FOUND, skipped")
            continue
        total += despill(path)
    print(f"despill done: {total} edge px recolored in {len(wanted)} sprites")


if __name__ == "__main__":
    main()
