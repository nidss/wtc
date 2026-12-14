# วิธีใช้: python3 music.py out.wav  (ต้องมี numpy)
# สังเคราะห์เพลงประกอบ Motion Graphics WTC 2027 (ต้นฉบับ ไม่ใช้ sample ใดๆ)
# 120 BPM, คอร์ด Dm - Bb - F - C, จังหวะตรงกับการเปลี่ยนฉากใน motion/index.html
import numpy as np, wave, sys

SR = 44100
DUR = 30.5
N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)
BEAT = 0.5
mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)

def add(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N: return
    sig = sig[: N - i]
    L[i:i + len(sig)] += sig * gain * np.sqrt((1 - pan) / 2)
    R[i:i + len(sig)] += sig * gain * np.sqrt((1 + pan) / 2)

def env_adsr(n, a, d, s, r, sr=SR):
    a, d, r = int(a * sr), int(d * sr), int(r * sr)
    e = np.full(n, s, float)
    e[:a] = np.linspace(0, 1, a) if a else e[:a]
    e[a:a + d] = np.linspace(1, s, len(e[a:a + d]))
    if r: e[-r:] *= np.linspace(1, 0, min(r, n))
    return e

def saw(f, n, harm=10, detune=0.0):
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(1, harm + 1):
        if f * k > 9000: break
        out += np.sin(2 * np.pi * f * k * t * (1 + detune)) / k * (0.85 ** k)
    return out

# ---- โครงคอร์ด (บาร์ละ 2 วินาที) ----
CHORDS = [[50, 53, 57, 62], [46, 50, 53, 58], [53, 57, 60, 65], [48, 52, 55, 60]]  # Dm Bb F C
chord_at = lambda t: CHORDS[int(t // 2) % 4]

# ---- Pad (ตลอดเพลง) ----
for bar in range(16):
    t0 = bar * 2.0
    if t0 >= DUR: break
    n = int(2.2 * SR)
    sig = np.zeros(n)
    for m in chord_at(t0):
        sig += saw(mtof(m), n, 8, 0.003) + saw(mtof(m), n, 8, -0.003)
    lvl = 0.05 if t0 < 4 else (0.035 if t0 < 26 else 0.06)
    add(sig * env_adsr(n, 0.6, 0.2, 0.9, 0.6), t0, lvl)

# ---- Arp (16th notes) จาก 2 วินาที ----
step = BEAT / 4
t = 2.0
k = 0
while t < 29.5:
    ch = chord_at(t)
    seq = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[2] + 24, ch[3] + 12]
    m = seq[k % 8]
    n = int(0.35 * SR)
    tt = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * mtof(m) * tt) + 0.3 * np.sin(2 * np.pi * mtof(m) * 2 * tt)) * np.exp(-tt * 14)
    g = 0.05 if t < 5 else 0.07
    pan = 0.35 if k % 2 else -0.35
    add(tone, t, g, pan)
    add(tone, t + 0.375, g * 0.35, -pan)   # เสียงสะท้อน (delay)
    t += step; k += 1

# ---- Bass (8th) ตั้งแต่ 5 วินาที ----
t = 5.0
while t < 29.5:
    root = chord_at(t)[0] - 12
    n = int(0.24 * SR)
    tt = np.arange(n) / SR
    b = np.tanh(2.2 * np.sin(2 * np.pi * mtof(root) * tt)) * env_adsr(n, 0.005, 0.08, 0.6, 0.06)
    add(b, t, 0.13)
    t += BEAT / 2

# ---- กลอง ----
def kick():
    n = int(0.45 * SR); tt = np.arange(n) / SR
    f = 45 + 110 * np.exp(-tt * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 7)
def hat():
    n = int(0.06 * SR); x = rng.standard_normal(n)
    x = np.diff(x, prepend=0); return x * np.exp(-np.arange(n) / SR * 70)
def clap():
    n = int(0.25 * SR); x = rng.standard_normal(n); x = np.diff(x, prepend=0) * 0.5 + x * 0.2
    return x * np.exp(-np.arange(n) / SR * 18)

t = 5.0
while t < 29.0:
    b = round((t - 5.0) / BEAT)
    if 25.6 <= t < 26.2: t += BEAT; continue      # เว้นช่วงก่อนฉากปิด
    add(kick(), t, 0.5 if t > 10 else 0.38)
    add(hat(), t + BEAT / 2, 0.06, 0.25)
    if t >= 10 and b % 2 == 1: add(clap(), t, 0.09, -0.1)
    t += BEAT

# ---- Riser / Whoosh / Impact ----
def whoosh(length, rise=True):
    n = int(length * SR); x = rng.standard_normal(n)
    spec = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR)
    spec *= np.exp(-((fr - 2500) / 2500) ** 2) + 0.15
    x = np.fft.irfft(spec, n)
    e = np.linspace(0, 1, n) ** 2 if rise else np.exp(-np.linspace(0, 6, n))
    return x / np.abs(x).max() * e
def impact():
    n = int(2.5 * SR); tt = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(38 + 80 * np.exp(-tt * 12)) / SR) * np.exp(-tt * 2.2)
    noise = rng.standard_normal(n) * np.exp(-tt * 9) * 0.25
    return boom + noise
def blip(f):
    n = int(0.12 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * f * tt) * np.exp(-tt * 40)

add(whoosh(1.8), 0.2, 0.12)            # ใบไม้เข้า
add(impact(), 2.0, 0.42)                 # โลโก้ขึ้น
for t0 in (4.3, 9.3, 14.9, 20.9):        # ก่อนเปลี่ยนฉาก
    add(whoosh(0.8), t0, 0.14, 0.2)
add(impact(), 5.1, 0.3)                  # เลข 8
for i in range(3):                       # การ์ดตัวเลข 3 ใบ
    add(blip(1320 + i * 220), 10.4 + i * 0.35, 0.08)
for i in range(7):                       # การ์ดกิจกรรม 7 ใบ
    add(blip(990 * 2 ** (i / 12 * 2)), 16.3 + i * 0.32 + 0.2, 0.07, -0.3 + i * 0.1)
for i in range(3):                       # โซนนิทรรศการ
    add(blip(880 + i * 330), 22.1 + i * 0.85 + 0.3, 0.08)
add(whoosh(1.6), 24.6, 0.2)              # riser ก่อนฉากปิด
add(impact(), 26.2, 0.5)

# ---- reverb แบบง่าย (convolution กับ noise ที่ลดลงแบบ exponential) ----
def reverb(x, secs=1.6, wet=0.22):
    n = int(secs * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 4)
    ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + n
    y = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[: len(x)]
    return x + y * wet
L, R = reverb(L), reverb(R)

# fade in/out
fi, fo = int(0.05 * SR), int(2.0 * SR)
for ch in (L, R):
    ch[:fi] *= np.linspace(0, 1, fi)
    ch[int(28.5 * SR):int(28.5 * SR) + fo] *= np.linspace(1, 0, fo)[: N - int(28.5 * SR)]
    ch[int(28.5 * SR) + fo:] = 0

st = np.stack([L, R], 1)
st = np.tanh(st * 1.2) / np.tanh(1.2)  # soft limit
st /= np.abs(st).max() / 0.89
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes())
print("ok", st.shape)
