"""the ink-seep mask: how a new dye spreads over the site when the seal re-dyes it (apps/web/src/scripts/dye.ts).
a blot of dye wicking into woven cotton: the edge is broken up by noise smeared along the warp and the weft, it runs
a little further along the threads than across them, and it spreads in slow lobes rather than as a circle.

  python3 ink_seep.py ../../apps/web/public/orn/ink-seep.webp

needs numpy and ImageMagick (magick). the seed is fixed, so the same mask comes out every time.
"""
import sys, numpy as np, subprocess
N = 512
rng = np.random.default_rng(20270101)

def blur1(a, r, axis):
    # box blur of radius r along one axis, wrapped (cheap separable smoothing)
    k = 2 * r + 1
    c = np.cumsum(np.concatenate([np.take(a, range(-r - 1, 0), axis=axis), a, np.take(a, range(0, r), axis=axis)], axis=axis), axis=axis)
    s = np.take(c, range(k, c.shape[axis]), axis=axis) - np.take(c, range(0, c.shape[axis] - k), axis=axis)
    return s / k

def smooth(a, r, passes=3):
    for _ in range(passes):
        a = blur1(blur1(a, r, 0), r, 1)
    return a

def norm(a):
    a = a - a.mean()
    return a / (np.abs(a).max() + 1e-9)

y, x = np.mgrid[0:N, 0:N]
u = (x - N / 2 + 0.5) / (N / 2)
v = (y - N / 2 + 0.5) / (N / 2)
d = np.sqrt(u * u + v * v)
theta = np.arctan2(v, u)

# the threads: noise smeared hard along the warp (x) and the weft (y), so the edge breaks into fibres
warp = norm(blur1(blur1(rng.standard_normal((N, N)), 14, 1), 1, 0))
weft = norm(blur1(blur1(rng.standard_normal((N, N)), 14, 0), 1, 1))
fibres = 0.5 * (warp + weft)
# the blot's lobes: slow noise, so it spreads unevenly rather than as a circle
lobes = norm(smooth(rng.standard_normal((N, N)), 22))
# wicking: dye runs a little further along the threads than across them
weave = 0.07 * np.cos(4 * theta)

reach = d * (1 - weave) - 0.11 * lobes - 0.075 * fibres
R, feather = 0.78, 0.085
alpha = np.clip((R - reach) / feather, 0, 1)
# a soft bloom of the dye just behind the edge, the way a wet front is paler than the soaked middle
alpha = np.clip(alpha, 0, 1) ** 1.6

rgba = np.zeros((N, N, 4), np.uint8)
rgba[..., :3] = 255
rgba[..., 3] = (alpha * 255).astype(np.uint8)
out = sys.argv[1]
subprocess.run(['magick', '-size', f'{N}x{N}', '-depth', '8', 'rgba:-', '-define', 'webp:lossless=false', '-quality', '82', out], input=rgba.tobytes(), check=True)
