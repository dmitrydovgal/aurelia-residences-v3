"""Photographed sky and surfaces of version 2 -> public/v2-data/tex/*.ktx2 (needs numpy, Pillow and the `ktx` tool of KTX-Software).

    python scripts/assets/build_textures.py <folder with the Poly Haven originals> <path to ktx.exe> [names ...]

`rooms` needs no originals, only the photographs that `await __v2.facade()` of the dev page leaves in node_modules/.v2-shots (pass - as the folder).

Sources, all CC0 from polyhaven.com: belfast_sunset_puresky (HDRI, 4k .hdr) saved as sky.hdr; walnut_veneer_02, oak_veneer_01, rough_linen,
brown_leather, marble_01 (2k jpg: _diff, _nor_gl, _arm).
Surfaces follow the packing of src/v2/engine/texgen.js: map = albedo with the mean colour of the drawn recipe it replaces, so that the baked light
of the residences stays right; nrm = normal xy, roughness around 0.5, occlusion.
"""
import json, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

src, ktx, only = Path(sys.argv[1]), sys.argv[2], set(sys.argv[3:])
out = Path(__file__).resolve().parents[2] / 'public' / 'v2-data' / 'tex'; out.mkdir(parents=True, exist_ok=True)
tmp = Path(tempfile.mkdtemp())
lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 0) ** (1 / 2.4) - .055)

def encode(img, name, fmt, *args):
    png = tmp / f'{name}.png'; Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)).save(png)
    subprocess.run([ktx, 'create', '--format', fmt, *args, str(png), str(out / f'{name}.ktx2')], check=True)
    print(name, (out / f'{name}.ktx2').stat().st_size // 1024, 'KB', flush=True)

def read_hdr(path):
    b = path.read_bytes(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); _, h, _, w = b[i:j].split(); h, w, p = int(h), int(w), j + 1
    raw = np.empty((h, 4, w), np.uint8)
    for y in range(h):
        p += 4
        for c in range(4):
            x, parts = 0, []
            while x < w:
                n = b[p]
                if n > 128: n -= 128; parts.append(b[p + 1:p + 2] * n); p += 2
                else: parts.append(b[p + 1:p + 1 + n]); p += 1 + n
                x += n
            raw[y, c] = np.frombuffer(b''.join(parts), np.uint8)
    f = np.where(raw[:, 3] > 0, np.exp2(raw[:, 3].astype(np.float32) - 136), 0)[:, None]
    return (raw[:, :3] * f).transpose(0, 2, 1).astype(np.float32)

def sky():
    """upper half of the sphere, mirrored left to right, sun in the middle column; stored as sqrt(c / (1 + max c))"""
    a = read_hdr(src / 'sky.hdr'); h, w, _ = a.shape; sun = 222 / 360
    a = np.roll(a, w // 2 - int(sun * w), 1)[:, ::-1][:h // 2]
    a = np.minimum(a, 24); e = np.sqrt(a / (1 + a.max(2, keepdims=True)))
    encode(e, 'sky', 'R8G8B8_UNORM', '--assign-tf', 'linear', '--encode', 'uastc', '--uastc-quality', '2', '--uastc-rdo', '--uastc-rdo-l', '0.4', '--zstd', '19')
    s = np.asarray(Image.fromarray((e * 255 + .5).astype(np.uint8)).resize((2048, 512), Image.LANCZOS)) / 255
    encode(s, 'sky-small', 'R8G8B8_UNORM', '--assign-tf', 'linear', '--encode', 'uastc', '--uastc-quality', '2', '--uastc-rdo', '--uastc-rdo-l', '0.4', '--zstd', '19')

BLOCKS = [(135, 440, 940, 895), (1430, 440, 2040, 895), (640, 930, 1200, 1385), (1225, 930, 1870, 1385), (150, 1415, 625, 2020), (660, 1415, 1140, 2020), (1175, 1415, 1650, 2020), (715, 15, 1310, 415), (1345, 15, 2040, 415)]
def slab(d, n, m, size=1024, count=260, seed=5):
    """one seamless sheet of limestone from the inside of photographed blocks: soft patches, evened out in tone, laid over each other on a torus"""
    r, src9 = np.random.default_rng(seed), np.concatenate([d, n, m], 2); acc, wt = np.zeros((size, size, 9), np.float32), np.zeros((size, size, 1), np.float32); half = src9[: 2048 // 2 * 2, : 2048 // 2 * 2].reshape(1024, 2, 1024, 2, 9).mean((1, 3)); mean = np.mean([half[y0 // 2:y1 // 2, x0 // 2:x1 // 2].mean((0, 1)) for x0, y0, x1, y1 in BLOCKS], 0)
    for _ in range(count):
        x0, y0, x1, y1 = (v // 2 for v in BLOCKS[r.integers(len(BLOCKS))]); w, h = int(r.integers(130, min(230, x1 - x0))), int(r.integers(120, min(200, y1 - y0))); x, y = r.integers(x0, x1 - w + 1), r.integers(y0, y1 - h + 1); p = half[y:y + h, x:x + w].copy(); p += (mean - p.mean((0, 1))) * .75
        if r.random() < .5: p = p[:, ::-1].copy(); p[..., 3] = 1 - p[..., 3]
        u, v = np.abs(np.linspace(-1, 1, w))[None], np.abs(np.linspace(-1, 1, h))[:, None]; k = (np.clip((1 - np.maximum(u, v)) * 3.2, 0, 1) ** 3)[..., None] * (.2 + r.random()) ** 3 + 1e-6; X, Y = (np.arange(w) + r.integers(size)) % size, (np.arange(h) + r.integers(size)) % size
        acc[np.ix_(Y, X)] += p * k; wt[np.ix_(Y, X)] += k
    a = acc / np.maximum(wt, 1e-9); hole = wt[..., 0] < 1e-5; a[hole] = mean; return a[..., :3], a[..., 3:6], a[..., 6:]

def surface(name, file, mean, size=1024, rot=False, quilt=False, contrast=1., bump=1.):
    rd = lambda k: np.asarray(Image.open(src / f'{file}_{k}.jpg').convert('RGB')).astype(np.float32) / 255
    d, n, m = lin(rd('diff')), rd('nor_gl'), rd('arm')
    if quilt: d, n, m = slab(d, n, m)
    if rot: d, n, m = (np.rot90(q).copy() for q in (d, n, m)); n = np.stack([1 - n[..., 1], n[..., 0], n[..., 2]], 2)  # the grain of our recipes runs along v
    fit = lambda q: np.stack([np.asarray(Image.fromarray(q[..., c].astype(np.float32)).resize((size, size), Image.LANCZOS)) for c in range(q.shape[2])], 2)
    d, n, m = fit(d), fit(n), fit(m); mu = d.mean((0, 1)); mean = np.array(mean)
    d = mean * np.maximum(0, 1 + (d / mu - 1) * contrast); xy = (n[..., :2] - n[..., :2].mean((0, 1))) * bump + .5; r = .5 * m[..., 1:2] / m[..., 1].mean()
    encode(srgb(d), f'{name}-map', 'R8G8B8_SRGB', '--assign-tf', 'srgb', '--encode', 'basis-lz', '--clevel', '3', '--qlevel', '200', '--generate-mipmap')
    q = np.concatenate([xy, r, m[..., :1]], 2); q = q.reshape(size // 2, 2, size // 2, 2, 4).mean((1, 3))  # half the size is plenty for relief
    encode(q, f'{name}-nrm', 'R8G8B8A8_UNORM', '--assign-tf', 'linear', '--encode', 'uastc', '--uastc-quality', '1', '--uastc-rdo', '--uastc-rdo-l', '1.5', '--zstd', '19', '--generate-mipmap')

def rooms():
    """interiors behind the windows of the tower, an array of octahedral maps: lamps in rgb, daylight in alpha"""
    shots = Path(__file__).resolve().parents[2] / 'node_modules' / '.v2-shots'; meta = json.loads((shots / 'rooms.json').read_text())
    raw = [np.frombuffer((shots / f'room-{i}.bin').read_bytes(), np.uint8) for i in range(len(meta['box']))]; pics = [a.reshape(int((a.size / 4) ** .5), -1, 4) for a in raw]
    half = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 4).astype(np.float32).mean((1, 3)).round().astype(np.uint8)
    def pack(name, pics):
        files = [tmp / f'{name}-{i}.png' for i in range(len(pics))]
        for f, a in zip(files, pics): Image.fromarray(a).save(f)
        subprocess.run([ktx, 'create', '--format', 'R8G8B8A8_UNORM', '--assign-tf', 'linear', '--layers', str(len(files)), '--encode', 'uastc', '--uastc-quality', '1', '--uastc-rdo', '--uastc-rdo-l', '3', '--zstd', '18', '--generate-mipmap', *map(str, files), str(out / f'{name}.ktx2')], check=True); print(name, len(files), (out / f'{name}.ktx2').stat().st_size // 1024, 'KB', flush=True)
    with ThreadPoolExecutor(2) as ex: list(ex.map(lambda q: pack(*q), [('rooms', pics), ('rooms-small', [half(a) for a in pics])]))
    (out / 'rooms.json').write_text(json.dumps(meta))

JOBS = {
    'sky': sky, 'rooms': rooms,
    'limestone': lambda: surface('limestone', 'marble_01', [.655, .600, .520], quilt=True, contrast=1.25, bump=2.2),
    'walnut': lambda: surface('walnut', 'walnut_veneer_02', [.098, .050, .0265], rot=True, contrast=1.5),
    'oak': lambda: surface('oak', 'oak_veneer_01', [.330, .222, .130], contrast=1.1),
    'linen': lambda: surface('linen', 'rough_linen', [.595, .546, .478], contrast=.8),
    'leather': lambda: surface('leather', 'brown_leather', [.270, .114, .045]),
}
if __name__ == '__main__':
    with ThreadPoolExecutor(4) as ex: list(ex.map(lambda k: JOBS[k](), [k for k in JOBS if (k in only if only else k != 'rooms')]))
