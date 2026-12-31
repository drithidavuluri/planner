"""Draws the app icons: seven weekday stripes and a tick. Run: python3 tools/make_icons.py"""
import struct, zlib, math, pathlib
STRIPES = [(255,201,60),(255,143,171),(116,212,134),(255,155,84),(110,198,255),(195,166,255),(255,122,107)]
INK, WHITE = (24,24,27), (255,255,255)
def seg(px, py, a, b):
    dx, dy = b[0]-a[0], b[1]-a[1]
    t = max(0, min(1, ((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(px-a[0]-t*dx, py-a[1]-t*dy)
def mix(a, b, t):
    t = max(0, min(1, t)); return tuple(round(x+(y-x)*t) for x, y in zip(a, b))
def draw(n):
    rows = []
    for y in range(n):
        row = bytearray([0])
        for x in range(n):
            u, v = (x+.5)/n, (y+.5)/n
            col = STRIPES[min(6, int(u*7))]
            col = mix(col, INK, (.31-math.hypot(u-.5, v-.5))*n+.5)
            d = min(seg(u, v, (.375,.51), (.465,.6)), seg(u, v, (.465,.6), (.635,.41)))
            row += bytes(mix(col, WHITE, (.036-d)*n+.5))
        rows.append(bytes(row))
    chunk = lambda t, d: struct.pack('>I', len(d))+t+d+struct.pack('>I', zlib.crc32(t+d))
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0))+chunk(b'IDAT', zlib.compress(b''.join(rows), 9))+chunk(b'IEND', b'')
out = pathlib.Path(__file__).resolve().parent.parent/'icons'
for n in (180, 192, 512): (out/f'icon-{n}.png').write_bytes(draw(n))
