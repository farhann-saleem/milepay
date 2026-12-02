"""Colour-grade MilePay photos to cal.com's measured film tone (Reinhard transfer in CIELAB).

cal.com's film set is near-neutral, slightly cool in the highlights, darker and contrastier than
our first Codex photos. For each image we move its L/a/b mean and spread toward the cal.com set's
average, by STRENGTH (1 = full match). Originals are kept in art/graded-originals/.

usage: python tools/grade-to-calcom.py <calcom-film-glob> <strength> <in.webp> [...]
"""
import glob, sys
import numpy as np
from PIL import Image

def srgb_to_lab(rgb):
    c = rgb / 255.0
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = lin @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)

def lab_to_srgb(lab):
    fy = (lab[..., 0] + 16) / 116
    fx, fz = fy + lab[..., 1] / 500, fy - lab[..., 2] / 200
    f = np.stack([fx, fy, fz], -1)
    xyz = np.where(f ** 3 > 0.008856, f ** 3, (f - 16 / 116) / 7.787) * np.array([0.95047, 1.0, 1.08883])
    M = np.array([[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]])
    lin = np.clip(xyz @ M.T, 0, 1)
    c = np.where(lin <= 0.0031308, 12.92 * lin, 1.055 * lin ** (1 / 2.4) - 0.055)
    return np.clip(c * 255, 0, 255)

def moments(path):
    lab = srgb_to_lab(np.asarray(Image.open(path).convert("RGB").resize((400, 266)), float))
    return lab.reshape(-1, 3).mean(0), lab.reshape(-1, 3).std(0)

ref_glob, strength, *files = sys.argv[1], float(sys.argv[2]), *sys.argv[3:]
refs = [moments(p) for p in sorted(glob.glob(ref_glob))]
t_mean = np.mean([m for m, _ in refs], 0)
t_std = np.mean([s for _, s in refs], 0)
print("cal.com target  L/a/b mean", t_mean.round(2), "std", t_std.round(2))
for path in files:
    im = Image.open(path).convert("RGB")
    lab = srgb_to_lab(np.asarray(im, float))
    m, s = lab.reshape(-1, 3).mean(0), lab.reshape(-1, 3).std(0)
    graded = (lab - m) * (t_std / np.maximum(s, 1e-6)) + t_mean
    out = lab + (graded - lab) * strength
    Image.fromarray(lab_to_srgb(out).astype(np.uint8)).save(path, "WEBP", quality=82, method=6)
    print(f"graded {path.split('/')[-1]:34s} L {m[0]:.1f}->{t_mean[0]:.1f}  b {m[2]:.1f}->{t_mean[2]:.1f}")
