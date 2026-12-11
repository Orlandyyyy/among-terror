# =====================================================================
# Among Terror — generador de texturas HD (4K / 2K / 1K), todas hechas desde cero.
# Cada material produce: color (_c), relieve como normal map (_n) y rugosidad (_r).
# Todas son repetibles (tileables) sin costuras.
# Uso: python3 gentex.py [N=4096] [nombres...]
# =====================================================================
import sys, os, time
import numpy as np
from PIL import Image, ImageFile
ImageFile.MAXBLOCK = 2 ** 26

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'tex')
os.makedirs(OUT, exist_ok=True)
F = np.float32

# ---------------- ruido repetible ----------------
def perlin(N, period, seed):
    rng = np.random.default_rng(seed)
    ang = rng.uniform(0, 2 * np.pi, (period, period)).astype(F)
    gx, gy = np.cos(ang), np.sin(ang)
    lin = (np.arange(N, dtype=F) * period / N)
    xi = np.floor(lin).astype(np.int32); xf = (lin - xi).astype(F)
    X0, X1 = xi % period, (xi + 1) % period
    u = xf * xf * xf * (xf * (xf * 6 - 15) + 10)
    out = np.empty((N, N), F)
    # por filas para no gastar memoria
    for y in range(N):
        y0, yf = xi[y], xf[y]; Y0, Y1 = y0 % period, (y0 + 1) % period; v = u[y]
        n00 = gx[Y0, X0] * xf + gy[Y0, X0] * yf
        n10 = gx[Y0, X1] * (xf - 1) + gy[Y0, X1] * yf
        n01 = gx[Y1, X0] * xf + gy[Y1, X0] * (yf - 1)
        n11 = gx[Y1, X1] * (xf - 1) + gy[Y1, X1] * (yf - 1)
        a = n00 + u * (n10 - n00); b = n01 + u * (n11 - n01)
        out[y] = a + v * (b - a)
    return out

def perlin_fast(N, period, seed):
    # versión vectorizada (más memoria, más rápida)
    rng = np.random.default_rng(seed)
    ang = rng.uniform(0, 2 * np.pi, (period, period)).astype(F)
    gx, gy = np.cos(ang), np.sin(ang)
    lin = (np.arange(N, dtype=F) * period / N)
    i0 = np.floor(lin).astype(np.int32); f = (lin - i0).astype(F)
    I0, I1 = i0 % period, (i0 + 1) % period
    fx, fy = f[None, :], f[:, None]
    def g(iy, ix, dx, dy): return gx[iy[:, None], ix[None, :]] * dx + gy[iy[:, None], ix[None, :]] * dy
    n00 = g(I0, I0, fx, fy); n10 = g(I0, I1, fx - 1, fy); n01 = g(I1, I0, fx, fy - 1); n11 = g(I1, I1, fx - 1, fy - 1)
    u = f * f * f * (f * (f * 6 - 15) + 10); ux, uy = u[None, :], u[:, None]
    a = n00 + ux * (n10 - n00); b = n01 + ux * (n11 - n01)
    return (a + uy * (b - a)).astype(F)

def perlin_aniso(N, px, py, seed):
    rng = np.random.default_rng(seed)
    ang = rng.uniform(0, 2 * np.pi, (py, px)).astype(F)
    gx, gy = np.cos(ang), np.sin(ang)
    def axis(P):
        lin = (np.arange(N, dtype=F) * P / N); i0 = np.floor(lin).astype(np.int32); f = (lin - i0).astype(F)
        return i0 % P, (i0 + 1) % P, f, f * f * f * (f * (f * 6 - 15) + 10)
    X0, X1, fx_, ux_ = axis(px); Y0, Y1, fy_, uy_ = axis(py)
    fx, fy, ux, uy = fx_[None, :], fy_[:, None], ux_[None, :], uy_[:, None]
    def g(iy, ix, dx, dy): return gx[iy[:, None], ix[None, :]] * dx + gy[iy[:, None], ix[None, :]] * dy
    n00 = g(Y0, X0, fx, fy); n10 = g(Y0, X1, fx - 1, fy); n01 = g(Y1, X0, fx, fy - 1); n11 = g(Y1, X1, fx - 1, fy - 1)
    a = n00 + ux * (n10 - n00); b = n01 + ux * (n11 - n01)
    return (a + uy * (b - a)).astype(F)

def fbm_aniso(N, px, py, octaves, seed):
    s = np.zeros((N, N), F); amp = 1; tot = 0
    for k in range(octaves):
        if py * 2 ** k > N // 2: break
        s += amp * perlin_aniso(N, max(1, px * 2 ** k), py * 2 ** k, seed + k * 77); tot += amp; amp *= .5
    return s / tot

def cracks(N, seed, density=.72, width=.006):
    # grietas finas solo en algunas zonas
    r = 1 - np.abs(fbm(N, 6, 6, seed)); zone = smooth(density, density + .1, norm01(fbm(N, 3, 4, seed + 1)))
    return smooth(1 - width * 2, 1 - width * .5, r) * zone

def fbm(N, p0, octaves, seed, gain=.5):
    s = np.zeros((N, N), F); amp = 1; tot = 0
    for k in range(octaves):
        p = p0 * 2 ** k
        if p > N // 2: break
        s += amp * perlin_fast(N, p, seed + k * 101); tot += amp; amp *= gain
    return s / tot

def norm01(a):
    lo, hi = np.percentile(a, 1), np.percentile(a, 99)
    return np.clip((a - lo) / (hi - lo + 1e-6), 0, 1).astype(F)

def hash2(i, j, s=0):
    v = np.sin(i * 12.9898 + j * 78.233 + s * 37.719) * 43758.5453
    return (v - np.floor(v)).astype(F)

def grid(N):
    y, x = np.mgrid[0:N, 0:N].astype(F)
    return x / N, y / N  # 0..1

def smooth(e0, e1, x): t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

def lerp(a, b, t): return a + (b - a) * t

def col(*rgb): return np.array(rgb, F) / 255

def mix(c0, c1, t): return c0[None, None, :] * (1 - t[..., None]) + c1[None, None, :] * t[..., None]

# ---------------- salida ----------------
def normal_map(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    n = np.stack([-dx, dy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * .5 + .5

def save(name, albedo, height, rough, strength, N):
    t = time.time()
    # misma fuerza de relieve en 1K, 2K y 4K (en 4K los bordes ocupan más píxeles)
    maps = {'c': np.clip(albedo, 0, 1), 'n': normal_map(height.astype(F), strength * N / 1024), 'r': np.clip(rough, 0, 1)}
    for k, a in maps.items():
        img = Image.fromarray((a * 255 + .5).astype(np.uint8), 'L' if a.ndim == 2 else 'RGB')
        for lab, size in (('4k', 4096), ('2k', 2048), ('1k', 1024)):
            if size > N: continue
            im = img if size == N else img.resize((size, size), Image.LANCZOS)
            im.save(os.path.join(OUT, f'{name}_{k}_{lab}.jpg'), quality=88 if k != 'n' else 92, optimize=True, subsampling=0 if k == 'n' else 2)
    print(f'  {name}: guardado en {time.time() - t:.1f}s', flush=True)

# =====================================================================
# MATERIALES
# =====================================================================
def grime(N, seed, p=6, amt=.35):
    big = norm01(fbm(N, 2, 5, seed)); mid = norm01(fbm(N, p * 2, 5, seed + 9)); fine = norm01(perlin_fast(N, min(N // 4, 256), seed + 19))
    return 1 - amt * (smooth(.35, 1, big) * .55 + smooth(.5, 1, mid) * .3 + fine * .15)

def wood_grain(N, u, v, seed, stretch=18, rings=46):
    # vetas: ruido estirado a lo largo de la tabla + anillos ondulados
    w = fbm(N, 8, 6, seed)
    long = fbm(N, 4, 5, seed + 7)
    r = np.sin((v * rings + w * 3 + long * 6) * np.pi * 2) * .5 + .5
    fine = norm01(fbm(N, 64, 3, seed + 3))
    return r, fine, w

def planks_mat(N, seed, rows, base, dark, vertical=False, worn=.25):
    x, y = grid(N)
    if vertical: x, y = y, x
    row = np.floor(y * rows); fy = y * rows - row
    off = hash2(row, 0, seed) ; L = .5  # largo de tabla = media textura
    xs = x + off; seg = np.floor(xs / L); fx = xs / L - seg
    pid = hash2(row, seg % (1 / L), seed + 1)
    grain = norm01(fbm_aniso(N, 2, rows * 8, 6, seed + 11))           # vetas largas
    warp = fbm_aniso(N, 1, rows * 2, 4, seed + 13) * 4
    rings = np.sin((fy * 3 + warp + pid * 9) * np.pi * 2) * .5 + .5          # anillos ondulados
    knots = smooth(.86, .95, norm01(fbm(N, 6, 3, seed + 14)))
    g = rings * .5 + grain * .5; fine = norm01(perlin_aniso(N, 16, rows * 64 if rows * 64 < N // 2 else N // 2, seed + 3))
    streak = grain * .35 - knots * .3
    tone = (.78 + pid[..., None] * .35)
    alb = mix(dark, base, np.clip(g * .55 + streak + fine * .2, 0, 1)) * tone
    edge = np.minimum(np.minimum(fy, 1 - fy) * 1024 / rows, np.minimum(fx, 1 - fx) * L * 1024) # píxeles al borde
    gap = smooth(0, 3.5, edge)
    alb *= (.25 + .75 * gap)[..., None]
    alb *= grime(N, seed + 5, 5, worn)[..., None]
    height = gap * .7 + (g * .15 + fine * .1) * gap
    rough = .42 + (1 - gap) * .5 + fine * .12 - pid * .08
    if vertical: alb, height, rough = alb.transpose(1, 0, 2), height.T, rough.T
    return alb, height, rough

def m_wood(N): return planks_mat(N, 11, 8, col(118, 66, 34), col(42, 20, 10), worn=.3) + (3.0,)
def m_wood2(N): return planks_mat(N, 23, 8, col(88, 42, 26), col(30, 12, 8), worn=.35) + (3.0,)
def m_woodwall(N):
    a, h, r = planks_mat(N, 31, 8, col(96, 62, 38), col(34, 20, 12), vertical=True, worn=.45)
    return a, h, r + .15, 3.5

def m_parquet(N):
    # parqué en cesta: bloques de 3 tablillas que alternan dirección
    x, y = grid(N); B = 8
    bx, by = np.floor(x * B), np.floor(y * B); fx, fy = x * B - bx, y * B - by
    horiz = ((bx + by) % 2) == 0
    along = np.where(horiz, fx, fy); across = np.where(horiz, fy, fx)
    strip = np.floor(across * 3); fs = across * 3 - strip
    pid = hash2(bx * 3 + strip, by, 5)
    gr = norm01(fbm(N, 16, 5, 41)); fine = norm01(perlin_fast(N, 256, 42))
    rings = np.sin((along * 9 + gr * 2.5 + pid * 5) * np.pi * 2) * .5 + .5
    alb = mix(col(40, 18, 8), col(132, 70, 32), np.clip(rings * .35 + gr * .45 + fine * .2, 0, 1)) * (.7 + pid[..., None] * .5)
    edge = np.minimum(np.minimum(fs, 1 - fs) * 1024 / B / 3, np.minimum(along, 1 - along) * 1024 / B)
    gap = smooth(0, 3, edge)
    alb *= (.3 + .7 * gap)[..., None]; alb *= grime(N, 44, 4, .25)[..., None]
    h = gap * .6 + rings * .08 * gap + fine * .05
    r = .32 + (1 - gap) * .5 + fine * .1
    return alb, h, r, 3.0

def stones(N, nx, ny, seed, mortar_px=10, jitter=.35):
    # bloques de piedra irregulares (filas desplazadas)
    x, y = grid(N)
    warp = fbm(N, 8, 4, seed) * .015
    yy = y + warp; row = np.floor(yy * ny); fy = yy * ny - row
    off = (row % 2) * .5 + hash2(row, 0, seed) * jitter
    xx = x + off / nx + warp; colid = np.floor(xx * nx); fx = xx * nx - colid
    sid = hash2(row, colid % nx, seed + 1)
    ex = np.minimum(fx, 1 - fx) * 1024 / nx; ey = np.minimum(fy, 1 - fy) * 1024 / ny
    e = np.minimum(ex, ey) + fbm(N, 32, 3, seed + 2) * mortar_px * .6
    return sid, e, row, colid

def m_stone(N):
    sid, e, _, _ = stones(N, 6, 9, 3, 12)
    n = norm01(fbm(N, 12, 7, 9)); pits = smooth(.8, .9, norm01(perlin_fast(N, 128, 10)))
    stone = smooth(2, 14, e)
    alb = mix(col(40, 38, 36), col(112, 106, 98), np.clip(n * .7 + sid * .35, 0, 1)) * (1 - pits * .25)[..., None]
    alb = mix(col(26, 24, 22), np.ones(3, F), stone) * alb if False else alb * (.35 + .65 * stone)[..., None]
    alb *= grime(N, 13, 4, .35)[..., None]
    h = stone * .8 + n * .25 - pits * .08
    r = .82 + (1 - stone) * .15 - sid * .1
    return alb, h, r, 5.0

def marble_vein(N, seed, freq=3.0):
    x, y = grid(N); w = fbm(N, 4, 7, seed)
    v = np.abs(np.sin((x * freq + y * freq * .6 + w * 3.2) * np.pi * 2))
    return smooth(.0, .08, v), w

def m_marble(N):
    x, y = grid(N); C = 4
    cx, cy = np.floor(x * C), np.floor(y * C); fx, fy = x * C - cx, y * C - cy
    white = ((cx + cy) % 2) == 1
    v1, w = marble_vein(N, 61); v2, _ = marble_vein(N, 62, 5)
    cloud = norm01(fbm(N, 6, 6, 63))
    wcol = mix(col(196, 188, 176), col(236, 230, 220), cloud) * (.55 + .45 * v1)[..., None] * (.8 + .2 * v2)[..., None]
    bcol = mix(col(14, 12, 13), col(46, 40, 42), cloud); bcol = bcol + (1 - v1)[..., None] * col(70, 60, 55) * .35
    alb = np.where(white[..., None], wcol, bcol)
    e = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) * 1024 / C
    g = smooth(0, 2.5, e); alb *= (.4 + .6 * g)[..., None]; alb *= grime(N, 64, 3, .15)[..., None]
    h = g * .5 + (1 - v1) * .03
    r = .1 + (1 - g) * .5 + norm01(perlin_fast(N, 64, 65)) * .1
    return alb, h, r, 2.0

def m_checker(N):
    x, y = grid(N); C = 2
    cx, cy = np.floor(x * C), np.floor(y * C); fx, fy = x * C - cx, y * C - cy
    light = ((cx + cy) % 2) == 1
    n = norm01(fbm(N, 16, 5, 71)); chips = smooth(.9, .95, norm01(perlin_fast(N, 96, 72))) * smooth(.6, .7, norm01(fbm(N, 3, 3, 74)))
    alb = np.where(light[..., None], mix(col(170, 160, 146), col(222, 214, 198), n), mix(col(10, 9, 11), col(30, 26, 30), n))
    e = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) * 1024 / C
    g = smooth(0, 6, e) * (1 - chips * .7)
    alb *= (.3 + .7 * g)[..., None]; alb *= grime(N, 73, 3, .3)[..., None]
    h = g * .5; r = .15 + (1 - g) * .6 + chips * .3
    return alb, h, r, 2.5

def tile_grid(N, C, seed, grout=3.5):
    x, y = grid(N); cx, cy = np.floor(x * C), np.floor(y * C); fx, fy = x * C - cx, y * C - cy
    e = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) * 1024 / C
    tid = hash2(cx, cy, seed); return cx, cy, e, smooth(0, grout, e), tid

def m_tiles(N):
    cx, cy, e, g, tid = tile_grid(N, 8, 81)
    n = norm01(fbm(N, 16, 5, 82)); alt = ((cx + cy) % 2) == 1
    alb = np.where(alt[..., None], mix(col(108, 100, 82), col(150, 140, 116), n * .6 + tid * .4), mix(col(36, 50, 60), col(62, 80, 92), n * .6 + tid * .4))
    cracks = globals()['cracks'](N, 83, .75) * (tid > .6)
    alb *= (.3 + .7 * g)[..., None] * (1 - cracks * .6)[..., None]; alb *= grime(N, 84, 4, .3)[..., None]
    return alb, g * .5 - cracks * .1, .25 + (1 - g) * .6 + n * .1, 2.5

def m_carpet(N):
    x, y = grid(N); C = 4
    fx, fy = (x * C) % 1, (y * C) % 1
    d = np.abs(fx - .5) + np.abs(fy - .5)
    pat = smooth(.04, .0, np.abs(d - .42)) + smooth(.03, 0, np.abs(d - .3)) * .7 + smooth(.06, .0, d) * .8
    fib = norm01(perlin_fast(N, 512, 91)) * .5 + norm01(perlin_fast(N, 256, 92)) * .5
    worn = smooth(.5, .9, norm01(fbm(N, 3, 5, 93)))
    alb = mix(col(70, 8, 18), col(118, 18, 30), fib * .6) * (1 - worn * .45)[..., None]
    alb = alb * (1 - pat[..., None] * .9) + col(176, 130, 64)[None, None, :] * (pat * (1 - worn * .6))[..., None] * .9
    h = fib * .5 + pat * .2 - worn * .15
    return alb, h, .95 - pat * .1 + 0 * fib, 2.0

def m_metal(N):
    x, y = grid(N); C = 4
    cx, cy = np.floor(x * C), np.floor(y * C); fx, fy = x * C - cx, y * C - cy
    # chapa diamantada
    k = 14; dx = (x * C * k) % 1 - .5; dy = (y * C * k) % 1 - .5; flip = ((np.floor(x * C * k) + np.floor(y * C * k)) % 2) * 2 - 1
    bump = smooth(.18, .05, np.abs(dx * .5 + dy * flip * .5 + 0)) * smooth(.48, .3, np.maximum(np.abs(dx), np.abs(dy)))
    rust = smooth(.45, .8, norm01(fbm(N, 6, 7, 101))); n = norm01(fbm(N, 32, 4, 102))
    e = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) * 1024 / C
    seam = smooth(0, 4, e)
    bolts = np.zeros_like(x)
    for bx_, by_ in ((.06, .06), (.94, .06), (.06, .94), (.94, .94)):
        bolts = np.maximum(bolts, smooth(.035, .02, np.hypot(fx - bx_, fy - by_)))
    alb = mix(col(64, 68, 74), col(104, 108, 112), n * .5 + bump * .5)
    alb = alb * (1 - rust[..., None]) + mix(col(70, 30, 12), col(140, 70, 30), n)[...] * rust[..., None]
    alb *= (.35 + .65 * seam)[..., None]
    h = seam * .4 + bump * .25 + bolts * .3 + rust * .05
    r = .35 + rust * .55 + n * .1 - bump * .1
    return alb, h, r, 3.0

def m_linoleum(N):
    cx, cy, e, g, tid = tile_grid(N, 4, 111, 2)
    n = norm01(fbm(N, 12, 6, 112)); alt = ((cx + cy) % 2) == 1
    alb = np.where(alt[..., None], mix(col(120, 118, 104), col(150, 146, 130), n), mix(col(86, 96, 84), col(112, 122, 108), n))
    scuff = smooth(.75, .95, norm01(perlin_fast(N, 48, 113)) * norm01(fbm(N, 8, 4, 114)) * 1.6)
    stains = smooth(.65, .95, norm01(fbm(N, 3, 6, 115))) * .8
    alb *= (1 - stains * .45)[..., None] * (1 - scuff * .3)[..., None] * (.6 + .4 * g)[..., None]
    alb = alb * (1 - stains[..., None] * .3) + col(70, 50, 20)[None, None, :] * stains[..., None] * .15
    return alb, g * .25 + n * .03, .45 + scuff * .3 - stains * .2 + (1 - g) * .3, 1.5

def small_tiles(N, seed, c0, c1, grimeAmt=.5):
    cx, cy, e, g, tid = tile_grid(N, 8, seed, 4)
    n = norm01(fbm(N, 16, 5, seed + 1))
    alb = mix(c0, c1, n * .5 + tid * .5)
    mold = smooth(.6, .95, norm01(fbm(N, 4, 7, seed + 2))) * .8
    grout_dirt = (1 - g)
    alb *= (.25 + .75 * g)[..., None]
    alb = alb * (1 - mold[..., None] * grimeAmt) + col(30, 34, 18)[None, None, :] * mold[..., None] * grimeAmt * .6
    ck = cracks(N, seed + 3, .7) * (tid > .55)
    alb *= (1 - ck * .7)[..., None]
    return alb, g * .5 - ck * .1, .2 + grout_dirt * .7 + mold * .4, 2.5

def m_tilesG(N): return small_tiles(N, 121, col(72, 104, 92), col(108, 140, 124), .35)
def m_tilesW(N): return small_tiles(N, 131, col(168, 172, 164), col(204, 206, 198), .3)

def m_sawdust(N):
    a = norm01(perlin_fast(N, 512, 141)); b = norm01(perlin_fast(N, 256, 142)); c = norm01(fbm(N, 8, 5, 143))
    chips = smooth(.72, .8, a)
    alb = mix(col(88, 62, 34), col(150, 112, 66), b * .6 + c * .4) * (1 - chips * .3)[..., None]
    alb *= grime(N, 144, 4, .4)[..., None]
    return alb, a * .4 + b * .3 + c * .3, .95 + 0 * a, 4.0

def m_dirt(N):
    c = norm01(fbm(N, 6, 8, 151)); p = norm01(perlin_fast(N, 192, 152))
    pebbles = smooth(.78, .86, p); mud = smooth(.4, .7, norm01(fbm(N, 3, 5, 153)))
    alb = mix(col(34, 26, 18), col(80, 64, 44), c) * (1 - mud * .35)[..., None]
    alb = alb * (1 - pebbles[..., None]) + mix(col(70, 66, 60), col(120, 114, 104), c)[...] * pebbles[..., None]
    return alb, c * .5 + pebbles * .4 - mud * .2, .9 - mud * .45 + 0 * c, 4.0

def m_hay(N):
    x, y = grid(N); rng = np.random.default_rng(161)
    h = np.zeros((N, N), F); alb = np.zeros((N, N, 3), F) + col(60, 44, 18)
    img = Image.new('RGB', (N, N), (60, 44, 18)); hm = Image.new('L', (N, N), 40)
    from PIL import ImageDraw
    d = ImageDraw.Draw(img); dh = ImageDraw.Draw(hm)
    n = int(9000 * (N / 2048) ** 2 / 4) + 6000
    for i in range(n):
        cx, cy = rng.uniform(0, N, 2); a = rng.uniform(0, np.pi); L = rng.uniform(.04, .12) * N; w = max(1, int(rng.uniform(1.5, 4) * N / 2048))
        hue = rng.uniform(0, 1); c = tuple(int(v) for v in (lerp(col(120, 92, 36), col(220, 186, 98), hue) * 255 * rng.uniform(.5, 1)))
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                x0, y0 = cx + ox - np.cos(a) * L / 2, cy + oy - np.sin(a) * L / 2; x1, y1 = cx + ox + np.cos(a) * L / 2, cy + oy + np.sin(a) * L / 2
                if max(x0, x1) < 0 or min(x0, x1) > N or max(y0, y1) < 0 or min(y0, y1) > N: continue
                d.line((x0, y0, x1, y1), fill=c, width=w); dh.line((x0, y0, x1, y1), fill=int(80 + i * 170 / n), width=w)
    alb = np.asarray(img, F) / 255; h = np.asarray(hm, F) / 255
    return alb, h, .9 + 0 * h, 4.0

# ---------------- paredes ----------------
def m_damask(N):
    # papel tapiz neutro (se tiñe con el color de cada sala en el juego)
    x, y = grid(N); C = 4
    fx = (x * C) % 1; fy = (y * C) % 1
    # motivo damasco con funciones de distancia
    def motif(cx, cy):
        dx, dy = (fx - cx) * 1.0, (fy - cy)
        dx = (dx + .5) % 1 - .5; dy = (dy + .5) % 1 - .5
        leaf = np.hypot(dx * 2.2, dy * 1.2 + .05) < .16
        bulb = np.hypot(np.abs(dx) - .07, (dy - .1) * 1.3) < .07
        drop = np.hypot(dx, dy - .2) < .025
        curl = np.abs(np.hypot(np.abs(dx) - .12, dy + .02) - .08) < .012
        return leaf | bulb | drop | curl
    m = (motif(.25, .3) | motif(.75, .8)).astype(F)
    n = norm01(fbm(N, 16, 5, 171)); stain = smooth(.6, 1, norm01(fbm(N, 2, 6, 172))) * .7
    peel = smooth(.9, .93, norm01(fbm(N, 5, 6, 173)))
    base = .78 + n * .12
    alb = np.stack([base] * 3, -1) * (1 - m * .38)[..., None]
    alb *= (1 - stain * .4)[..., None]; alb = alb * (1 - peel[..., None]) + col(70, 60, 50)[None, None, :] * peel[..., None]
    h = n * .1 + m * .12 - peel * .2
    return alb, h, .78 - m * .2 + peel * .15, 2.0

def m_plastertile(N):
    # parte de arriba: yeso viejo · abajo: azulejos (neutros, se tiñen por sala en el juego)
    x, y = grid(N); top = y < .55
    n = norm01(fbm(N, 8, 7, 181)); crack = cracks(N, 182, .6)
    stain = smooth(.45, .85, norm01(fbm(N, 3, 6, 183)) * (1 - y * .3))
    plaster = (.78 + n * .14) * (1 - crack * .6) * (1 - stain * .35)
    yy = (y - .55) / .45; rows = 7
    ry = np.floor(yy * rows); fy = yy * rows - ry; off = (ry % 2) * .5
    xx = x * 8 + off; fx = xx % 1
    e = np.minimum(np.minimum(fx, 1 - fx) * 1024 / 8, np.minimum(fy, 1 - fy) * 1024 * .45 / rows)
    g = smooth(0, 3, e); tid = hash2(np.floor(xx), ry, 184)
    tile = (.62 + tid * .1 + n * .08) * (.35 + .65 * g) * (1 - stain * .25)
    lum = np.where(top, plaster, tile).astype(F)
    tint = np.where(top, 1.0, 0.0).astype(F)  # canal de máscara: R=lum arriba, se colorea en el juego
    alb = np.stack([lum, lum, lum], -1)
    h = np.where(top, n * .15 - crack * .2, g * .5)
    r = np.where(top, .85 - stain * .1, .25 + (1 - g) * .6)
    return alb, h, r, 2.5

def m_padded(N):
    x, y = grid(N); C = 4
    fx, fy = (x * C) % 1, (y * C) % 1
    # cojines con botón en las esquinas (diamante)
    d = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy))
    pill = np.sin(np.clip(d * 2, 0, 1) * np.pi / 2)
    btn = smooth(.05, .03, np.hypot(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)))
    n = norm01(fbm(N, 16, 5, 191)); stain = smooth(.55, 1, norm01(fbm(N, 3, 6, 192))) * .8
    alb = mix(col(150, 142, 118), col(206, 198, 172), pill * .6 + n * .4) * (1 - stain * .45)[..., None]
    alb = alb * (1 - btn[..., None] * .6)
    return alb, pill * .8 - btn * .3, .9 + 0 * n, 4.0

def m_tent(N):
    x, y = grid(N); S = 8
    stripe = ((np.floor(x * S) % 2) == 0)
    weave = (np.sin(x * np.pi * 2 * 600) * np.sin(y * np.pi * 2 * 600)) * .5 + .5
    n = norm01(fbm(N, 8, 6, 201)); stain = smooth(.6, 1.1, norm01(fbm(N, 2, 6, 202)) + y * .2) * .8
    holes = smooth(.95, .97, norm01(fbm(N, 12, 5, 203)))
    alb = np.where(stripe[..., None], mix(col(110, 10, 18), col(160, 20, 28), n), mix(col(200, 186, 156), col(236, 224, 196), n))
    alb *= (.85 + weave * .15)[..., None] * (1 - stain * .5)[..., None]
    alb = alb * (1 - holes[..., None]) + col(8, 6, 6)[None, None, :] * holes[..., None]
    return alb, weave * .2 + n * .1 - holes * .4, .9 + 0 * n, 2.0

def m_brick(N):
    sid, e, row, colid = stones(N, 8, 16, 211, 6, 0)
    n = norm01(fbm(N, 16, 6, 212)); soot = smooth(.5, .9, norm01(fbm(N, 3, 6, 213)))
    b = smooth(1.5, 7, e)
    alb = mix(col(84, 30, 20), col(150, 64, 42), n * .5 + sid * .5)
    alb = alb * b[..., None] + mix(col(54, 50, 44), col(90, 84, 74), n)[...] * (1 - b)[..., None]
    alb *= (1 - soot * .55)[..., None]
    return alb, b * .7 + n * .15, .85 + (1 - b) * .1 + 0 * n, 4.0

def m_concrete(N):
    n = norm01(fbm(N, 6, 8, 221)); p = norm01(perlin_fast(N, 256, 222)); crack = cracks(N, 223, .55)
    leak = smooth(.5, .95, norm01(fbm(N, 3, 6, 224)) + 0)
    alb = mix(col(64, 64, 60), col(118, 116, 108), n * .7 + p * .3) * (1 - leak * .4)[..., None] * (1 - crack * .7)[..., None]
    return alb, n * .3 + p * .15 - crack * .4, .88 - leak * .2 + 0 * n, 3.0

def m_ceiling(N):
    x, y = grid(N); C = 2
    fx, fy = (x * C) % 1, (y * C) % 1
    d = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy))
    frame = smooth(.06, .07, d) * 1.0; inner = smooth(.12, .13, d)
    n = norm01(fbm(N, 8, 6, 231)); water = smooth(.55, .9, norm01(fbm(N, 3, 6, 232)))
    wood = mix(col(28, 14, 8), col(58, 32, 18), n)
    gold = col(140, 108, 50)
    line = (smooth(.002, 0, np.abs(d - .1)))
    alb = wood * (.6 + .4 * inner)[..., None]
    alb = alb * (1 - line[..., None]) + gold[None, None, :] * line[..., None] * .7
    alb *= (1 - water * .4)[..., None]
    return alb, frame * .3 + inner * .3 + n * .05, .7 + 0 * n, 3.0

MATS = {
    'parquet': m_parquet, 'wood': m_wood, 'wood2': m_wood2, 'stone': m_stone, 'marble': m_marble, 'checker': m_checker, 'tiles': m_tiles,
    'carpet': m_carpet, 'metal': m_metal, 'linoleum': m_linoleum, 'tilesG': m_tilesG, 'tilesW': m_tilesW, 'sawdust': m_sawdust, 'dirt': m_dirt, 'hay': m_hay,
    'damask': m_damask, 'plastertile': m_plastertile, 'padded': m_padded, 'tent': m_tent, 'woodwall': m_woodwall, 'brick': m_brick, 'concrete': m_concrete, 'ceiling': m_ceiling,
}

if __name__ == '__main__':
    N = int(sys.argv[1]) if len(sys.argv) > 1 else 4096
    names = sys.argv[2:] or list(MATS)
    for nm in names:
        t = time.time(); a, h, r, s = MATS[nm](N)
        print(f'{nm}: generado en {time.time() - t:.1f}s', flush=True)
        save(nm, a.astype(F), norm01(h), r.astype(F), s, N)
