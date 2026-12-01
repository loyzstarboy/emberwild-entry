#!/usr/bin/env python3
"""Preprocess generated images into game-ready transparent sprites + seamless ground tile.

Input:  raw media-generation files in game/assets/ (magenta background).
Output: game-ready PNGs (ash.png, behemoth.png, wolf.png, flame.png, tree.png,
        campfire.png, shelter.png) + ground.jpg (seamless 1024 tile).
Method: sample bg colour from corners, distance key, flood-fill from border
        (only bg connected to the border is keyed out — interior magenta-ish
        foliage shadows stay opaque), crop to content, downscale, save.
Also prints anchor info (content bbox aspect + base point) for assets.js.
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw

ASSETS = os.path.dirname(os.path.abspath(__file__)) + "/game/assets"
try:
    from scipy import ndimage as _ndi
    HAVE_SCIPY = True
except ImportError:
    HAVE_SCIPY = False

# name -> (source file, max dimension, flip horizontal?, fill enclosed holes RGB or None)
SPRITES = {
    "ash":      ("media-generation-ash-0-99e0e47d-533e-47be-941a-b88b23a1381e.png", 1024, False, None),
    # v8 — Ash combat pose REPLACED (user 02:26 WIB: the v6/v7 sprite's
    # battle-cry face was cut off at the side + not dynamic enough).
    # v8c sprite (parallel sprite subagent, 02:30 WIB): full lunge, face
    # large + fully in frame, shouting battle cry, glowing amber eyes,
    # dark brown hood, clear margin on all four sides, clean magenta
    # corners (median sampling keys clean). Raw kept in rev/ as
    # media-generation-ash-combat-v8c-0-19235cf5-....webp (prompt in
    # README § Art — v8). Processed ash-fight.png is in game/assets/.
    "ash-fight": ("ash-fight-v8c.webp", 1024, False, None),
    # v8 — RABBIT (new creature for the snare/trap system, task 3):
    # small wild forest rabbit, side view facing right, mid-hop, clean
    # magenta corners. Raw kept in rev/ as
    # media-generation-rabbit-v8-0-3401e9ee-....webp (prompt in README).
    "rabbit": ("rabbit-v8.webp", 768, False, None),
    "behemoth": ("media-generation-behemoth-0-fa8c1587-8b69-41c7-bf4f-351b9c177878.png", 1024, True, None),
    "wolf":     ("media-generation-wolf-0-88bace63-ea5a-49f2-b925-d2976ee225c1.png", 1024, False, None),
    "flame":    ("media-generation-flame-0-d3212ee0-f466-4f61-b198-0c82f977f56f.png", 768, False, None),
    "tree":     ("media-generation-tree-0-4fcf5b2f-0bf1-49f3-9495-60c75da67674.png", 768, False, None),
    "campfire": ("media-generation-campfire-base-0-3d6d6dfd-a2bf-4c0e-9d3f-c5734067e8a0.png", 768, False, (43, 28, 18)),
    "shelter":  ("media-generation-shelter-0-de62cd8a-6322-4ba3-b4d6-56ef77c887d6.png", 768, False, None),
    "rock":     ("media-generation-rock-0-8a175657-6e09-4507-a5f6-c3f39a2c4ff4.png", 768, False, None),
    "bush":     ("media-generation-bush-0-ec40c8b1-3b84-4011-8712-f72bfa29f88b.png", 768, False, None),
    # v6 — settlement (lived-in camp: hut, beacon, palisade). Raws in
    # rev/raw-v6-assets/; processed PNGs in game/assets/.
    "hut":      ("media-generation-hut-0-4be65b0a-6dc7-4b5b-be9f-3b49f047e373.png", 768, False, None),
    "beacon":   ("media-generation-beacon-0-01e94325-1de5-4bff-8d34-965a450cbae6.png", 768, False, None),
    "palisade": ("media-generation-palisade-0-f67557cc-6463-4652-b7ee-8c7d86a67540.png", 1024, False, None),
}
GROUND_SRC = "media-generation-ground-texture-0-691789e4-3340-45d0-a115-c4895f93b906.jpg"

def sample_bg(rgb):
    """Median colour of 20x20 patches at the four corners. Median (not
    mean): a few dark generation artifacts in a corner must not pull the
    background estimate off the true magenta (v6 brave sprite: 229/1600
    corner pixels were near-black, the mean landed 37 away from magenta
    and the key failed; the median is the true magenta)."""
    h, w, _ = rgb.shape
    patches = [rgb[:20, :20], rgb[:20, -20:], rgb[-20:, :20], rgb[-20:, -20:]]
    return np.median(np.concatenate([p.reshape(-1, 3) for p in patches]), axis=0)

def key_sprite(src_path, out_path, max_dim, flip, fill_holes=None):
    """Chroma-key a magenta-bg sprite to transparent PNG.
    Pure bg (dist<25) is keyed out ANYWHERE (border bg + interior pockets
    showing through gaps in the subject). Edge pixels adjacent to pure bg
    feather out. Interior magenta-ish pixels (foliage shadows, dist 25-70
    but NOT adjacent to pure bg) stay opaque — no holes in the subject.
    fill_holes: if set, enclosed transparent regions (not connected to the
    border) are filled with this RGB colour — used for the campfire pit,
    which must read as dark ash, not see-through ground.
    """
    im = Image.open(src_path).convert("RGBA")
    rgb = np.asarray(im.convert("RGB")).astype(np.float32)
    h, w, _ = rgb.shape
    bg = sample_bg(rgb)
    dist = np.sqrt(((rgb - bg) ** 2).sum(axis=2))
    pure = dist < 25
    # edge feather: pixels with dist<70 adjacent (1px) to a pure-bg pixel
    if HAVE_SCIPY:
        adj = _ndi.binary_dilation(pure, structure=np.ones((3, 3), bool))
    else:
        adj = pure.copy()
        adj[1:, :] |= pure[:-1, :]
        adj[:-1, :] |= pure[1:, :]
        adj[:, 1:] |= pure[:, :-1]
        adj[:, :-1] |= pure[:, 1:]
    edge = adj & (dist >= 25) & (dist < 70)
    alpha = np.where(pure, 0.0, np.where(edge, (dist - 25) / 45.0 * 255.0, 255.0))
    rgba = np.dstack([np.asarray(im.convert("RGB")).astype(np.uint8), alpha.astype(np.uint8)])
    out = Image.fromarray(rgba, "RGBA")
    if fill_holes is not None:
        # enclosed transparent regions = transparent pixels not connected
        # to the border (via 4-connectivity on the alpha==0 mask)
        a = np.asarray(out)[:, :, 3]
        transparent = a == 0
        if HAVE_SCIPY:
            lab, n = _ndi.label(transparent)
            border_labels = set(np.unique(np.concatenate([
                lab[0, :], lab[-1, :], lab[:, 0], lab[:, -1]])))
            border_labels.discard(0)
            enclosed = transparent & ~np.isin(lab, list(border_labels))
        else:
            enclosed = np.zeros_like(transparent)
        if enclosed.any():
            arr = np.asarray(out).copy()
            # dark ash with a little speckle so it is not a flat blob
            rng = np.random.default_rng(7)
            base = np.array(fill_holes, dtype=np.float32)
            noise = rng.normal(0, 12, size=(int(enclosed.sum()), 3))
            fill = np.clip(base + noise, 0, 255).astype(np.uint8)
            arr[enclosed, 0:3] = fill
            arr[enclosed, 3] = 255
            out = Image.fromarray(arr, "RGBA")
            print(f"  filled {int(enclosed.sum())} enclosed px with {fill_holes}")
    # crop to content (alpha>8) with 4px padding
    a = np.asarray(out)[:, :, 3]
    ys, xs = np.where(a > 8)
    x0, x1, y0, y1 = max(0, xs.min() - 4), min(w, xs.max() + 5), max(0, ys.min() - 4), min(h, ys.max() + 5)
    out = out.crop((x0, y0, x1, y1))
    # base point: centroid x of content in the bottom 5% of rows (trunk/feet)
    aa = np.asarray(out)[:, :, 3]
    hh, ww = aa.shape
    bottom = aa[int(hh * 0.95):, :]
    by, bx = np.where(bottom > 8)
    anchor_x = (bx.mean() / ww) if len(bx) else 0.5
    if flip:
        out = out.transpose(Image.FLIP_LEFT_RIGHT)
        anchor_x = 1.0 - anchor_x
    # downscale
    if max(out.size) > max_dim:
        out.thumbnail((max_dim, max_dim), Image.LANCZOS)
    out.save(out_path, optimize=True)
    print(f"{os.path.basename(out_path)}: {out.size[0]}x{out.size[1]} "
          f"aspect={out.size[0]/out.size[1]:.3f} anchorX={anchor_x:.3f} "
          f"anchorY=1.0 bytes={os.path.getsize(out_path)}")
    return {"w": out.size[0], "h": out.size[1], "aspect": out.size[0] / out.size[1],
            "anchorX": round(float(anchor_x), 3), "anchorY": 1.0}

def make_ground(src_path, out_path, size=1024):
    im = Image.open(src_path).convert("RGB")
    im.thumbnail((size, size), Image.LANCZOS)
    # mirror-tile: 2x2 mirrored -> seamless, then crop the centre tile
    w, h = im.size
    big = Image.new("RGB", (w * 2, h * 2))
    big.paste(im, (0, 0))
    big.paste(im.transpose(Image.FLIP_LEFT_RIGHT), (w, 0))
    big.paste(im.transpose(Image.FLIP_TOP_BOTTOM), (0, h))
    big.paste(im.transpose(Image.FLIP_LEFT_RIGHT).transpose(Image.FLIP_TOP_BOTTOM), (w, h))
    # centre crop of size w x h is seamless (mirrored edges meet)
    tile = big.crop((w // 2, h // 2, w // 2 + w, h // 2 + h))
    tile.save(out_path, quality=82, optimize=True)
    print(f"{os.path.basename(out_path)}: {tile.size[0]}x{tile.size[1]} bytes={os.path.getsize(out_path)}")

def main():
    # v8 — optional argv filter: `python3 preprocess.py ash-fight rabbit`
    # processes only the named sprites. The older raw sources are NOT in
    # game/assets/ (they live in rev/raw-v*-assets/), so a full run would
    # fail on the first missing file — run only the sprites whose raws
    # are present. The ground tile is only rebuilt on a full run.
    wanted = sys.argv[1:] or list(SPRITES)
    manifest = {}
    for name in wanted:
        src, max_dim, flip, fill = SPRITES[name]
        manifest[name] = key_sprite(os.path.join(ASSETS, src),
                                    os.path.join(ASSETS, name + ".png"), max_dim, flip, fill)
    if not sys.argv[1:]:
        make_ground(os.path.join(ASSETS, GROUND_SRC), os.path.join(ASSETS, "ground.jpg"))
    # Merge with the existing manifest (a partial run must not drop the
    # other sprites' aspect/anchor values).
    manifest_path = os.path.join(ASSETS, "manifest.json")
    if os.path.exists(manifest_path):
        with open(manifest_path) as f:
            old = json.load(f)
        old.update(manifest)
        manifest = old
    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)
    print("manifest written")

if __name__ == "__main__":
    main()
