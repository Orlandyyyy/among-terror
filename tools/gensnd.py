# =====================================================================
# Among Terror — generador de sonidos HD, todos creados desde cero (síntesis física).
# Salida: public/snd/*.ogg  (pasos por superficie, ambientes en bucle, reverbs, efectos)
# Uso: python3 gensnd.py
# =====================================================================
import os, json
import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'snd')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
R = lambda a, b: rng.uniform(a, b)
t_ = lambda d: np.arange(int(d * SR)) / SR

def white(n): return rng.standard_normal(n)
def pink(n):
    X = np.fft.rfft(white(n)); f = np.arange(len(X)); f[0] = 1
    return np.fft.irfft(X / np.sqrt(f), n) * 30
def brown(n):
    X = np.fft.rfft(white(n)); f = np.arange(len(X)); f[0] = 1
    return np.fft.irfft(X / f, n) * 300

def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'highpass', fs=SR, output='sos'), x)
def reson(x, f, q):  # resonador (pico estrecho)
    b, a = signal.iirpeak(f, q, fs=SR); return signal.lfilter(b, a, x)

def env_exp(n, tau): return np.exp(-np.arange(n) / SR / tau)
def env_ad(n, a, tau):
    e = env_exp(n, tau); k = max(1, int(a * SR)); e[:k] *= np.linspace(0, 1, k); return e

def modal(d, modes):  # [(freq, decay s, amp)] → suma de senos amortiguados
    t = t_(d); y = np.zeros_like(t)
    for f, dec, a in modes: y += a * np.sin(2 * np.pi * f * t + R(0, 6.28)) * np.exp(-t / dec)
    return y

def place(dst, src, at):
    i = int(at * SR); n = min(len(src), len(dst) - i)
    if n > 0: dst[i:i + n] += src[:n]

def norm(x, peak=.9):
    m = np.max(np.abs(x)) + 1e-9; return x / m * peak

def fade(x, a=.002, b=.02):
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)[:, None] if x.ndim == 2 else np.linspace(0, 1, na)
    if nb: x[-nb:] *= np.linspace(1, 0, nb)[:, None] if x.ndim == 2 else np.linspace(1, 0, nb)
    return x

def save(name, x, q=.5):
    x = np.asarray(x, np.float32)
    sf.write(os.path.join(OUT, name + '.ogg'), x, SR, format='OGG', subtype='VORBIS')

def loopify(x, xf=2.0):
    # bucle sin cortes: el final se funde con el principio
    n = int(xf * SR); a, b = x[:n], x[-n:]; w = np.linspace(0, 1, n)
    if x.ndim == 2: w = w[:, None]
    return np.concatenate([x[n:-n], b * (1 - w) + a * w])

def stereo(l, r): return np.stack([l, r], 1)

# ---------------------------------------------------------------------
# PASOS (6 variantes por superficie; talón + punta)
# ---------------------------------------------------------------------
def crunch(d, rate, lo, hi, amp=1.):
    n = int(d * SR); y = np.zeros(n); k = rng.poisson(rate * d)
    for _ in range(k):
        i = int(R(0, 1) ** 1.6 * (n - 400)); g = rng.standard_normal(int(R(40, 260)))
        g *= np.exp(-np.arange(len(g)) / R(15, 60)); y[i:i + len(g)] += g * R(.2, 1)
    return bp(y, lo, hi) * amp

def impact(surface, strength=1.):
    d = .5; n = int(d * SR); y = np.zeros(n)
    if surface == 'wood':
        y += modal(d, [(R(85, 115), .05, 1.), (R(190, 240), .03, .5), (R(420, 520), .02, .35), (R(780, 980), .012, .2)])
        y += bp(white(n), 300, 2500) * env_exp(n, .006) * .5
        y += hp(white(n), 3000) * env_exp(n, .002) * .15
    elif surface == 'stone':
        y += modal(d, [(R(60, 80), .03, .8), (R(140, 180), .015, .3)])
        y += bp(white(n), 1200, 7000) * env_exp(n, .004) * .9
        y += crunch(d, 220, 2500, 9000, .25) * env_exp(n, .05)
    elif surface == 'tile':
        y += modal(d, [(R(70, 90), .02, .6), (R(280, 340), .02, .35), (R(2200, 2600), .025, .25), (R(3600, 4200), .018, .18)])
        y += hp(white(n), 1800) * env_exp(n, .003) * 1.0
    elif surface == 'lino':
        y += modal(d, [(R(70, 90), .025, .8), (R(250, 300), .015, .3)])
        y += bp(white(n), 800, 5000) * env_exp(n, .004) * .5
        y += bp(white(n), 2000, 6000) * env_ad(n, .01, .03) * .05  # chirrido de goma
    elif surface == 'metal':
        y += modal(d, [(R(110, 140), .08, .7), (R(310, 360), .25, .35), (R(690, 760), .3, .25), (R(1180, 1290), .35, .18), (R(1830, 1990), .28, .12), (R(2710, 2950), .2, .08)])
        y += hp(white(n), 2500) * env_exp(n, .002) * .6
        y += crunch(d, 120, 1500, 6000, .15) * env_exp(n, .12)  # rejilla que vibra
    elif surface == 'carpet':
        y += lp(modal(d, [(R(60, 80), .04, 1.), (R(130, 160), .02, .3)]), 400)
        y += bp(white(n), 200, 1200) * env_ad(n, .004, .03) * .35
    elif surface == 'dirt':
        y += modal(d, [(R(55, 75), .03, .7)])
        y += crunch(.5, 900, 900, 7000, 1.) * env_ad(n, .008, .07)
    elif surface == 'hay':
        y += lp(modal(d, [(R(60, 75), .03, .4)]), 300)
        y += crunch(.5, 1800, 2500, 11000, .9) * env_ad(n, .02, .11)
    return y * strength

def footstep(surface):
    d = .55; y = np.zeros(int(d * SR))
    place(y, impact(surface, 1.), .0)
    place(y, impact(surface, R(.35, .55)), R(.06, .11))  # punta del pie
    if surface == 'wood' and R(0, 1) < .35: place(y, creak(R(.18, .35), R(90, 160), .25), R(.05, .12))
    if surface in ('dirt', 'stone', 'hay'): place(y, crunch(.25, 300, 2500, 9000, .2) * env_ad(int(.25 * SR), .02, .08), .12)  # roce al levantar
    return fade(norm(y, .9), 0, .05)

# ---------------------------------------------------------------------
# CRUJIDOS (fricción "stick-slip" de madera / bisagras)
# ---------------------------------------------------------------------
def creak(d, f0=110, amp=1., body=(420, 980, 1900, 3100)):
    n = int(d * SR); y = np.zeros(n)
    # la frecuencia de los "saltos" de la fricción sube y baja con la presión
    curve = f0 * (1 + .45 * np.sin(np.linspace(0, R(2, 5), n) + R(0, 6)) + .25 * np.cumsum(white(n)) / np.sqrt(n) * 3)
    curve = np.clip(curve, 25, 400)
    ph = np.cumsum(curve / SR); idx = np.nonzero(np.diff(np.floor(ph)))[0]
    for i in idx: y[i] += R(.4, 1.) * (1 if R(0, 1) > .05 else 2.5)
    out = sum(reson(y, f, R(8, 18)) * w for f, w in zip(body, (1, .7, .45, .25)))
    e = np.ones(n); a = int(.04 * SR); e[:a] = np.linspace(0, 1, a); e[-a * 2:] = np.linspace(1, 0, a * 2)
    e *= .6 + .4 * np.abs(np.sin(np.linspace(0, R(3, 7), n)))
    return norm(out * e, amp)

# ---------------------------------------------------------------------
# REVERBS (respuestas de impulso estéreo con amortiguación por frecuencia)
# ---------------------------------------------------------------------
def ir(rt, bright=.5, pre=.01, early=8, size=1., d=None):
    d = d or rt * 1.3; n = int(d * SR); out = []
    for ch in range(2):
        y = np.zeros(n)
        # cola: 4 bandas, las agudas se apagan antes (aire, cortinas, madera…)
        bands = [(20, 300, 1.15), (300, 1500, 1.), (1500, 5000, .65 + bright * .3), (5000, 16000, .35 + bright * .45)]
        for lo, hi, k in bands:
            tau = rt * k / 6.9
            y += bp(white(n), lo, hi) * np.exp(-np.arange(n) / SR / tau)
        y *= np.minimum(1, np.arange(n) / (SR * pre * 2 + 1))  # entrada suave
        # primeras reflexiones (paredes)
        for k in range(early):
            at = pre + R(.003, .06) * size; i = int(at * SR)
            if i < n: y[i] += R(.4, 1.2) * (1 if R(0, 1) > .5 else -1) * 3
        out.append(y)
    s = np.stack(out, 1); return s / np.sqrt(np.sum(s ** 2) / 2) * .9

# ---------------------------------------------------------------------
# AMBIENTES EN BUCLE (estéreo, 40 s)
# ---------------------------------------------------------------------
def slow(n, rate, seed):  # curva lenta y suave 0..1
    r = np.random.default_rng(seed); k = max(4, int(n / SR * rate)); pts = r.uniform(0, 1, k + 3)
    x = np.linspace(0, k, n); return np.interp(x, np.arange(k + 3), pts)

def amb_rain(d=40):
    n = int((d + 2) * SR); ch = []
    for c in range(2):
        bed = bp(pink(n), 500, 9000) * .25 + lp(brown(n), 300) * .04
        drops = np.zeros(n); k = int(1400 * (d + 2))
        for _ in range(k):
            i = int(R(0, n - 2000)); f = R(1800, 7000); L = int(R(60, 300))
            drops[i:i + L] += np.sin(2 * np.pi * f * np.arange(L) / SR * (1 + np.arange(L) / L * .6)) * np.exp(-np.arange(L) / (L / 4)) * R(.02, .25)
        # goteras gruesas de canaletas
        for _ in range(int(10 * d)):
            i = int(R(0, n - 6000)); g = modal(.08, [(R(700, 1300), .02, 1)]) * R(.1, .4); drops[i:i + len(g)] += g
        ch.append(bed + hp(drops, 600))
    return norm(loopify(stereo(*ch)), .6)

def amb_wind(d=40, whistle=True):
    n = int((d + 2) * SR); ch = []
    for c in range(2):
        g = .35 + .65 * slow(n, .25, 10 + c)
        cen = 250 + 500 * slow(n, .12, 20 + c)
        x = pink(n); y = np.zeros(n); blk = 4800
        for i in range(0, n, blk):  # filtro que se mueve (ráfagas)
            f = cen[i]; y[i:i + blk] = bp(x[max(0, i - 2000):i + blk], f * .55, f * 1.8)[-len(y[i:i + blk]):]
        y = lp(y, 2500) * g
        if whistle:  # silbido por las rendijas
            ph = np.cumsum((520 + 260 * slow(n, .2, 30 + c)) / SR)
            y += np.sin(2 * np.pi * ph) * (slow(n, .3, 40 + c) ** 4) * .05
        y += lp(brown(n), 120) * .05 * g
        ch.append(y)
    return norm(loopify(stereo(*ch)), .6)

def amb_hum(d=30):
    n = int((d + 2) * SR); t = np.arange(n) / SR; ch = []
    for c in range(2):
        fl = 1 + .002 * np.sin(2 * np.pi * .3 * t + c)
        y = sum(a * np.sin(2 * np.pi * f * fl * t) for f, a in [(60, .5), (120, .8), (180, .25), (240, .3), (360, .1)])
        y += bp(white(n), 3000, 9000) * .02 * (1 + slow(n, 2, 5 + c))  # chisporroteo del tubo
        y += lp(brown(n), 180) * .12 + bp(pink(n), 200, 900) * .06  # ventilación
        # parpadeos (zumbido más fuerte unos instantes)
        for _ in range(int(d / 6)):
            i = int(R(0, n - SR)); L = int(R(.05, .4) * SR); y[i:i + L] += bp(white(L), 100, 600) * .25 * np.hanning(L)
        ch.append(y)
    return norm(loopify(stereo(*ch)), .5)

def amb_boiler(d=30):
    n = int((d + 2) * SR); t = np.arange(n) / SR; ch = []
    for c in range(2):
        y = lp(brown(n), 140) * .6 + np.sin(2 * np.pi * 38 * t) * .2 * (1 + .3 * np.sin(2 * np.pi * .5 * t))
        y += bp(pink(n), 300, 1200) * .05 * slow(n, 1, 50 + c)
        for _ in range(int(d / 3)):  # golpes metálicos de dilatación
            i = int(R(0, n - SR)); g = modal(.8, [(R(180, 260), .3, 1), (R(520, 640), .2, .5), (R(1100, 1300), .15, .2)]) * R(.05, .2); y[i:i + len(g)] += g
        ch.append(y)
    return norm(loopify(stereo(*ch)), .55)

def amb_tent(d=40):
    n = int((d + 2) * SR); ch = []
    for c in range(2):
        y = np.zeros(n)
        for _ in range(int(d * .7)):  # aleteo de la lona con las ráfagas
            L = int(R(.5, 2.2) * SR); i = int(R(0, n - L))
            fr = R(6, 14); m = (np.sin(2 * np.pi * fr * np.arange(L) / SR) > R(.3, .8)).astype(float)
            m = lp(m, 300)
            y[i:i + L] += lp(pink(L), 900) * m * np.hanning(L) * R(.2, .6)
        y += lp(pink(n), 500) * .1 * slow(n, .2, 60 + c)
        # cuerdas y mástil que crujen
        for _ in range(int(d / 8)):
            g = creak(R(.6, 1.4), R(40, 70), R(.05, .12), (300, 650, 1300, 2200)); i = int(R(0, n - len(g))); y[i:i + len(g)] += g
        ch.append(y)
    return norm(loopify(stereo(*ch)), .55)

def amb_fire(d=20):
    n = int((d + 2) * SR); ch = []
    for c in range(2):
        y = lp(brown(n), 250) * .5 * (.7 + .3 * slow(n, 1.5, 70 + c))
        cr = np.zeros(n)
        for _ in range(int(25 * d)):  # chasquidos de la leña
            i = int(R(0, n - 500)); L = int(R(30, 400)); cr[i:i + L] += white(L) * np.exp(-np.arange(L) / (L / 5)) * R(.05, 1) ** 2
        y += bp(cr, 1500, 9000) * .6
        ch.append(y)
    return norm(loopify(stereo(*ch)), .5)

# ---------------------------------------------------------------------
# EFECTOS
# ---------------------------------------------------------------------
def heartbeat():
    d = .7; y = np.zeros(int(d * SR))
    def thump(f, a):
        t = t_(.22); ph = 2 * np.pi * np.cumsum(f * (1 - .45 * t / .22)) / SR
        return np.sin(ph) * env_ad(len(t), .006, .05) * a + lp(white(len(t)), 120) * env_exp(len(t), .02) * a * .4
    place(y, thump(R(52, 58), 1.), 0); place(y, thump(R(46, 52), .7), R(.2, .24))
    return fade(norm(lp(y, 300), .95), 0, .05)

def thunder():
    d = 9; n = int(d * SR); ch = []
    crack = hp(white(int(.6 * SR)), 300) * env_exp(int(.6 * SR), .12)
    for c in range(2):
        y = np.zeros(n); place(y, crack * .6, R(0, .05))
        rum = lp(brown(n), 220) * (env_ad(n, .4, 2.5))
        bursts = lp(np.abs(white(n)) ** 3, 3) * 30; bursts = np.clip(bursts, 0, 3)
        y += rum * (.5 + bursts) * 1.0 + lp(pink(n), 900) * env_ad(n, .1, .8) * .3
        ch.append(y)
    return fade(norm(stereo(*ch), .95), .001, .5)

def gunshot():
    d = 3.5; n = int(d * SR); ch = []
    for c in range(2):
        y = np.zeros(n)
        y[:int(.004 * SR)] += white(int(.004 * SR)) * 3
        y += bp(white(n), 200, 6000) * env_exp(n, .03) * 1.5
        y += modal(d, [(R(55, 65), .12, 1.5), (R(110, 130), .06, .6)])
        tail = lp(white(n), 2500) * env_ad(n, .06, .7) * .25  # eco del lugar
        for k in range(3): place(y, tail[:n // 2] * .5 / (k + 1), .12 + k * R(.15, .3))
        y += tail
        ch.append(y)
    return fade(norm(stereo(*ch), .98), 0, .3)

def slam():
    d = 2.5; n = int(d * SR)
    y = modal(d, [(R(70, 90), .15, 1.), (R(160, 190), .1, .6), (R(380, 440), .06, .4), (R(900, 1100), .04, .2)])
    y += bp(white(n), 100, 4000) * env_exp(n, .02) * .8
    rat = crunch(.4, 200, 800, 4000, .3) * env_exp(int(.4 * SR), .1); place(y, rat, .02)
    rv = signal.fftconvolve(y, ir(1.2)[:, 0])[:n] * .25
    return fade(norm(stereo(y + rv, y + signal.fftconvolve(y, ir(1.2)[:, 1])[:n] * .25), .95), 0, .3)

def stinger():
    # golpe de orquesta disonante (cuerdas que se clavan) para los sustos
    d = 3.2; n = int(d * SR); t = np.arange(n) / SR; ch = []
    notes = [55, 58.27, 61.74, 77.78, 110, 116.54, 164.81, 233.08]
    for c in range(2):
        y = np.zeros(n)
        for f in notes:
            for det in (-.008, 0, .009):
                ph = 2 * np.pi * np.cumsum(f * (1 + det) * (1 + .004 * np.sin(2 * np.pi * R(4.5, 6) * t)) / SR)
                saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
                y += saw * R(.5, 1)
        y = lp(y, 2600) * env_ad(n, .015, 1.2)
        y += bp(white(n), 40, 200) * env_exp(n, .3) * 4  # golpe grave
        y += hp(white(n), 4000) * env_exp(n, .08) * .8
        ch.append(y)
    s = stereo(*ch); rv = np.stack([signal.fftconvolve(s[:, k], ir(2.4)[:, k])[:n] for k in range(2)], 1)
    return fade(norm(s + rv * .35, .95), 0, .4)

def breath(inhale):
    d = .9 if inhale else 1.1; n = int(d * SR)
    e = np.sin(np.linspace(0, np.pi, n)) ** (1.5 if inhale else 2.5)
    y = bp(pink(n), 500, 3500) * e
    # formante de la boca que se mueve
    y = reson(y, 1200 if inhale else 800, 3) * .5 + y * .5
    return fade(norm(y, .7), .01, .05)

def locker(open_):
    d = 1.3; n = int(d * SR); y = np.zeros(n)
    place(y, modal(.6, [(R(300, 340), .12, 1), (R(760, 820), .1, .6), (R(1550, 1700), .08, .35), (R(2900, 3200), .06, .2)]) * .7, .0 if open_ else .25)
    place(y, creak(R(.4, .6), R(120, 200), .5, (900, 1800, 3200, 4500)), .02 if open_ else 0)
    place(y, crunch(.2, 400, 1500, 6000, .3), .02)
    return fade(norm(y, .9), 0, .1)

def gen():
    mf = {}
    for s in ('wood', 'stone', 'tile', 'lino', 'metal', 'carpet', 'dirt', 'hay'):
        for i in range(6): save(f'step_{s}_{i}', footstep(s))
        mf['step_' + s] = 6
    for i in range(5): save(f'creak_{i}', fade(creak(R(.9, 1.8), R(70, 140), .8)))
    mf['creak'] = 5
    for i in range(3): save(f'heart_{i}', heartbeat())
    mf['heart'] = 3
    for i in range(2): save(f'thunder_{i}', thunder())
    mf['thunder'] = 2
    save('gunshot', gunshot()); save('slam', slam()); save('stinger', stinger())
    save('breath_in', breath(True)); save('breath_out', breath(False))
    save('locker_open', locker(True)); save('locker_close', locker(False))
    print('efectos ok', flush=True)
    save('amb_rain', amb_rain()); save('amb_wind', amb_wind()); save('amb_hum', amb_hum()); save('amb_boiler', amb_boiler()); save('amb_tent', amb_tent()); save('amb_fire', amb_fire())
    print('ambientes ok', flush=True)
    for name, args in {'room': dict(rt=.7, bright=.4, size=.6), 'hall': dict(rt=2.3, bright=.5, size=2), 'tiled': dict(rt=1.5, bright=1., size=1), 'tent': dict(rt=1.0, bright=.2, size=1.6), 'outside': dict(rt=.5, bright=.3, early=3, size=3), 'stone': dict(rt=1.9, bright=.6, size=1.4)}.items():
        save('ir_' + name, ir(**args))
    json.dump(mf, open(os.path.join(OUT, 'manifest.json'), 'w'))
    print('listo', flush=True)


# =====================================================================
# v0.6: gritos, objetos que caen, puertas, pilas del farol
# =====================================================================
def scream(f_lo, f_hi, vowel, d=None, seed=0):
    r = np.random.default_rng(seed); d = d or r.uniform(1.5, 2.3); n = int(d * SR); t = np.arange(n) / SR
    # contorno de la voz: sube de golpe, tiembla y se cae al final (se queda sin aire)
    up = np.clip(t / r.uniform(.08, .16), 0, 1) ** .6; down = np.clip((d - t) / .45, 0, 1)
    f0 = f_lo + (f_hi - f_lo) * up * (.75 + .25 * down)
    f0 *= 1 + .035 * np.sin(2 * np.pi * r.uniform(5.5, 7.5) * t) + .012 * np.cumsum(r.standard_normal(n)) / np.sqrt(SR) * 8
    ph = 2 * np.pi * np.cumsum(f0) / SR
    src = np.zeros(n)
    for k in range(1, 40):
        m = (k * f0 < 9000).astype(float)
        src += m * np.sin(k * ph + r.uniform(0, 6)) / k ** 1.05
    src *= 1 + .35 * np.sin(ph / 2)  # aspereza (voz rota)
    src += hp(white(n), 1500) * .18  # aire
    F = {'a': [(950, 6, 1), (1450, 8, .8), (2900, 10, .5), (3800, 12, .35)], 'e': [(650, 6, 1), (2100, 9, .8), (3000, 10, .5), (3900, 12, .3)], 'o': [(700, 6, 1), (1100, 8, .9), (2800, 10, .4), (3600, 12, .25)]}[vowel]
    y = sum(reson(src, f, q) * a for f, q, a in F)
    y = np.tanh(y / np.max(np.abs(y)) * 2.2)  # garganta forzada
    env = env_ad(n, .03, d) * np.clip((d - t) / .35, 0, 1) ** .8
    y = y * env
    rv = signal.fftconvolve(y, ir(1.4, .6)[:, 0])[:n] * .25
    return fade(norm(y + rv, .9), .002, .15)

def glass_break():
    d = 1.6; n = int(d * SR); y = np.zeros(n)
    y += hp(white(n), 2500) * env_exp(n, .02) * 1.2  # golpe
    for _ in range(int(R(40, 70))):  # trozos que tintinean
        f = R(2500, 9000); at = R(0, .9) ** 2 * 1.2; g = modal(.25, [(f, R(.02, .08), 1), (f * R(1.5, 2.6), R(.01, .05), .5)]) * R(.05, .4)
        place(y, g, at)
    y += modal(d, [(R(1800, 2600), .12, .4), (R(3800, 4600), .08, .25)])
    return fade(norm(y, .9), 0, .1)

def book_fall():
    d = 1.0; n = int(d * SR); y = np.zeros(n)
    hit = lambda a: (lp(white(int(.15 * SR)), 900) * env_exp(int(.15 * SR), .02) + modal(.15, [(R(90, 130), .03, 1), (R(240, 300), .02, .4)]) * .6) * a
    place(y, hit(1), 0); place(y, hit(.35), R(.12, .2))  # rebote
    place(y, bp(white(int(.3 * SR)), 1500, 6000) * env_exp(int(.3 * SR), .06) * .15, .02)  # hojas
    return fade(norm(y, .9), 0, .1)

def metal_fall():
    d = 2.2; n = int(d * SR); y = np.zeros(n)
    for i, (at, a) in enumerate([(0, 1), (R(.18, .28), .5), (R(.36, .5), .25), (R(.55, .7), .12)]):
        place(y, modal(1.5, [(R(380, 460), .4, 1), (R(1010, 1150), .35, .6), (R(1900, 2150), .25, .4), (R(3100, 3400), .18, .25)]) * a, at)
        place(y, hp(white(int(.01 * SR)), 2000) * a * 2, at)
    # rueda un poco en el suelo
    place(y, crunch(.6, 160, 1500, 5000, .12) * env_exp(int(.6 * SR), .3), .8)
    return fade(norm(y, .9), 0, .2)

def frame_fall():
    d = 1.6; n = int(d * SR); y = np.zeros(n)
    place(y, modal(.6, [(R(150, 190), .05, 1), (R(380, 450), .04, .6), (R(900, 1100), .03, .3)]) + lp(white(int(.6 * SR)), 1500) * env_exp(int(.6 * SR), .02) * .8, 0)
    place(y, glass_break() * .55, .01)
    return fade(norm(y, .9), 0, .1)

def door_creak_long(seed):
    global rng
    rng = np.random.default_rng(seed)
    y = creak(R(1.6, 2.6), R(40, 75), .9, (320, 700, 1400, 2300))
    y = y + lp(y, 400) * .6  # cuerpo de madera grande
    rv = signal.fftconvolve(y, ir(1.2, .4)[:, 0])[:len(y)] * .2
    return fade(norm(y + rv, .8), .02, .2)

def click(f=3000, d=.06, a=1.):
    n = int(d * SR); return (bp(white(n), f * .6, f * 1.6) * env_exp(n, .004) + modal(d, [(f, .008, .6)])) * a

def batt_sounds():
    S = {}
    S['lid_open'] = fade(norm(np.concatenate([click(2600), np.zeros(int(.05 * SR)), click(1800, .1, .6)]), .7))
    S['lid_close'] = fade(norm(np.concatenate([click(1700, .08), click(3200, .05, .8)]), .7))
    y = np.zeros(int(.5 * SR)); place(y, modal(.4, [(R(1200, 1400), .05, 1), (R(2700, 3000), .04, .5)]), 0); place(y, click(4000, .04, .5), .05); S['batt_out'] = fade(norm(y, .7))
    y = np.zeros(int(.4 * SR)); place(y, click(2200, .05), 0); place(y, click(3600, .04, .9), .09); S['batt_in'] = fade(norm(y, .75))
    S['switch'] = fade(norm(np.concatenate([click(2400, .03), np.zeros(int(.02 * SR)), click(1500, .05, .7)]), .7))
    y = np.zeros(int(.8 * SR)); place(y, modal(.6, [(1760, .25, 1), (2637, .2, .6)]) * .6, 0); place(y, modal(.6, [(2349, .25, 1), (3520, .2, .5)]) * .6, .09); S['pickup'] = fade(norm(y, .6))
    S['screw'] = fade(norm(crunch(.5, 300, 2500, 7000, 1) * np.sin(np.linspace(0, np.pi, int(.5 * SR))), .5))
    # el farol que se muere: zumbido y chasquido
    n = int(.9 * SR); t = np.arange(n) / SR; y = bp(np.sign(np.sin(2 * np.pi * 120 * t)) * (np.random.rand(n) < .6), 200, 3000) * .3 * env_exp(n, .4); place(y, click(1200, .05, 1), .7); S['lamp_die'] = fade(norm(y, .6))
    return S


# ---------------------------------------------------------------------
# ARRASTRAR CUERPOS: roce de tela en bucle, agarrar, soltar y esfuerzo
# ---------------------------------------------------------------------
def drag_loop(d=4.8):
    n = int(d * SR); t = np.arange(n) / SR
    # cada tirón (1,25 por segundo) hace que el cuerpo avance de golpe y se frene
    ph = (t * 1.25) % 1; pull = np.clip(np.sin(np.pi * np.clip(ph / .55, 0, 1)), 0, 1) ** 1.4
    fric = bp(pink(n), 180, 1400) * (.25 + pull) + bp(white(n), 1500, 5500) * (.1 + pull * .45) * .35
    fric += crunch(d, 70, 600, 4000, .6) * (.3 + pull)  # tela que se engancha en el piso
    y = fric
    for k in range(int(d * 1.25)):  # golpe sordo del cuerpo en cada tirón
        place(y, lp(modal(.35, [(R(55, 75), .07, 1), (R(120, 150), .04, .4)]), 300) * R(.5, .9), k / 1.25 + .02)
        if R(0, 1) < .45: place(y, impact('wood', R(.08, .18)), k / 1.25 + R(.3, .6))  # una mano o el talón que roza
    return norm(loopify(fade(y, .01, .01), .4), .8)

def body_grab():
    d = .9; n = int(d * SR); y = np.zeros(n)
    place(y, crunch(.45, 260, 1200, 7000, .8) * np.sin(np.linspace(0, np.pi, int(.45 * SR))) ** .6, 0)  # agarrar la ropa
    place(y, bp(pink(int(.5 * SR)), 250, 1500) * env_ad(int(.5 * SR), .05, .2) * .6, .25)  # el cuerpo se levanta un poco
    place(y, lp(modal(.3, [(R(70, 90), .05, 1)]), 250) * .5, .38)
    return fade(norm(y, .75), .002, .1)

def body_drop():
    d = 1.2; n = int(d * SR); y = np.zeros(n)
    place(y, lp(modal(.6, [(R(48, 60), .12, 1), (R(95, 120), .07, .6), (R(210, 260), .04, .3)]), 600) * 1.2, 0)  # torso
    place(y, bp(pink(int(.4 * SR)), 200, 2200) * env_exp(int(.4 * SR), .08) * .7, 0)  # tela
    place(y, impact('wood', .45), R(.12, .2))  # un brazo que cae después
    place(y, impact('wood', .25), R(.26, .36))  # la cabeza
    return fade(norm(y, .9), 0, .1)

def strain(seed):
    r = np.random.default_rng(seed); d = r.uniform(.45, .7); n = int(d * SR); t = np.arange(n) / SR
    f0 = r.uniform(95, 125) * (1 - .15 * t / d); ph = 2 * np.pi * np.cumsum(f0) / SR
    src = sum(np.sin(k * ph) / k ** 1.3 for k in range(1, 25)) * .5 + bp(white(n), 400, 4000) * 1.2
    y = reson(src, 450, 5) + reson(src, 900, 7) * .6 + reson(src, 2400, 9) * .2  # vocal "uh"
    env = np.clip(t / .05, 0, 1) * np.clip((d - t) / .25, 0, 1) ** 1.5
    return fade(norm(y * env, .6), .005, .05)

def gen3():
    mf = json.load(open(os.path.join(OUT, 'manifest.json')))
    save('drag_loop', drag_loop())
    for i in range(3): save(f'grab_{i}', body_grab())
    for i in range(3): save(f'bdrop_{i}', body_drop())
    for i in range(4): save(f'strain_{i}', strain(500 + i))
    mf.update({'grab': 3, 'bdrop': 3, 'strain': 4})
    json.dump(mf, open(os.path.join(OUT, 'manifest.json'), 'w'))
    print('v0.7 ok', flush=True)

def gen2():
    mf = json.load(open(os.path.join(OUT, 'manifest.json')))
    V = [(480, 900, 'a'), (520, 1050, 'e'), (260, 470, 'a'), (300, 520, 'o'), (600, 1150, 'a'), (420, 780, 'o')]
    for i, (a, b, v) in enumerate(V): save(f'scream_{i}', scream(a, b, v, seed=100 + i))
    mf['scream'] = len(V)
    for i in range(3): save(f'glass_{i}', glass_break())
    for i in range(3): save(f'book_{i}', book_fall())
    for i in range(2): save(f'metal_{i}', metal_fall())
    for i in range(2): save(f'frame_{i}', frame_fall())
    for i in range(3): save(f'door_{i}', door_creak_long(300 + i))
    mf.update({'glass': 3, 'book': 3, 'metal': 2, 'frame': 2, 'door': 3})
    for k, v in batt_sounds().items(): save(k, v)
    json.dump(mf, open(os.path.join(OUT, 'manifest.json'), 'w'))
    print('v0.6 ok', flush=True)

if __name__ == "__main__":
    A = __import__("sys").argv
    gen3() if "v7" in A else gen2() if "v6" in A else gen()
