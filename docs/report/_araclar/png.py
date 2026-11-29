"""Paketsiz PNG okuma/kırpma (8 bit RGB/RGBA, taramasız). Rapor şekillerini kırpmak için.

Kullanım:  python png.py kaynak.png hedef.png x y genişlik yükseklik   (piksel; genişlik/yükseklik 0 = sona kadar)
"""
import struct
import sys
import zlib


def read_png(path):
    data = open(path, "rb").read()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", "PNG değil"
    pos, idat, hdr = 8, b"", None
    while pos < len(data):
        (length,) = struct.unpack(">I", data[pos : pos + 4])
        ctype = data[pos + 4 : pos + 8]
        chunk = data[pos + 8 : pos + 8 + length]
        if ctype == b"IHDR":
            hdr = struct.unpack(">IIBBBBB", chunk)
        elif ctype == b"IDAT":
            idat += chunk
        pos += 12 + length
    w, h, depth, ctype_, _, _, interlace = hdr
    assert depth == 8 and interlace == 0 and ctype_ in (2, 6), f"desteklenmeyen PNG: {hdr}"
    bpp = 4 if ctype_ == 6 else 3
    raw = zlib.decompress(idat)
    stride = w * bpp
    rows, prev, i = [], bytearray(stride), 0
    for _ in range(h):
        f = raw[i]
        line = bytearray(raw[i + 1 : i + 1 + stride])
        i += 1 + stride
        if f == 1:
            for x in range(bpp, stride):
                line[x] = (line[x] + line[x - bpp]) & 255
        elif f == 2:
            for x in range(stride):
                line[x] = (line[x] + prev[x]) & 255
        elif f == 3:
            for x in range(stride):
                a = line[x - bpp] if x >= bpp else 0
                line[x] = (line[x] + ((a + prev[x]) >> 1)) & 255
        elif f == 4:
            for x in range(stride):
                a = line[x - bpp] if x >= bpp else 0
                b = prev[x]
                c = prev[x - bpp] if x >= bpp else 0
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if pa <= pb and pa <= pc else (b if pb <= pc else c)
                line[x] = (line[x] + pr) & 255
        rows.append(line)
        prev = line
    return w, h, bpp, rows


def write_png(path, w, h, bpp, rows):
    raw = b"".join(b"\x00" + bytes(r) for r in rows)
    ctype = 6 if bpp == 4 else 2

    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)

    out = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, ctype, 0, 0, 0))
    out += chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    open(path, "wb").write(out)


def crop(src, dst, x, y, cw, ch):
    w, h, bpp, rows = read_png(src)
    cw = cw or (w - x)
    ch = ch or (h - y)
    cw, ch = min(cw, w - x), min(ch, h - y)
    out = [r[x * bpp : (x + cw) * bpp] for r in rows[y : y + ch]]
    write_png(dst, cw, ch, bpp, out)
    print(f"{dst}: {cw}x{ch}")


if __name__ == "__main__":
    s, d, *n = sys.argv[1:]
    crop(s, d, *map(int, n))
