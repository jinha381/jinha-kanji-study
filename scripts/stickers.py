"""화면에 쓰는 픽셀 스티커를 직접 그린다: python scripts/stickers.py  (numpy, Pillow 필요)"""
from pathlib import Path
import numpy as np
from PIL import Image
OUT = Path(__file__).resolve().parents[1]/'assets/px'
OUT.mkdir(parents=True, exist_ok=True)
INK, DARK, MID, LAV, PALE, WHITE = [(116,100,160), (160,142,208), (186,171,224), (226,216,247), (241,236,252), (255,255,255)]
PINK, ROSE, FUR = (249,205,224), (240,164,199), (222,213,243)
BAYER = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16+1/32

def dither(h, w, start=0., end=1., a=DARK, b=LAV):
    t = np.linspace(start, end, h)[:, None]
    on = np.tile(BAYER, (h//4+1, w//4+1))[:h, :w] < t
    return np.where(on[..., None], b, a).astype(np.uint8)

def grow(m, diag=False):
    p = np.pad(m, 1); o = p.copy()
    for dy, dx in [(0,1),(1,0),(0,-1),(-1,0)]+([(1,1),(1,-1),(-1,1),(-1,-1)] if diag else []):
        o |= np.roll(p, (dy, dx), (0, 1))
    return o

def save(name, rgb, mask, halo=2):
    """어두운 그림 둘레에 연보라 테두리를 두른다."""
    h, w = mask.shape; pad = halo
    canvas = np.zeros((h+2*pad, w+2*pad, 4), np.uint8)
    m = mask.copy(); ring = mask.copy()
    for i in range(halo): ring = grow(ring, i % 2 == 0)
    canvas[ring] = (*PALE, 255)
    if halo > 1:
        inner = np.pad(mask, 1)
        inner = grow(mask, True)
        edge = np.pad(ring, 1)
        e = ring & ~(np.roll(edge,1,0)&np.roll(edge,-1,0)&np.roll(edge,1,1)&np.roll(edge,-1,1))[1:-1,1:-1]
        canvas[e] = (*LAV, 255)
    canvas[pad:pad+h, pad:pad+w][m] = np.concatenate([rgb, np.full((h, w, 1), 255, np.uint8)], 2)[m]
    Image.fromarray(canvas).save(OUT/f'{name}.png')

def heart_mask(w, h):
    y, x = np.mgrid[0:h, 0:w]
    X = (x-(w-1)/2)/(w/2)*1.15; Y = 1.24-(y+.5)/h*2.25
    return (X*X+Y*Y-1)**3-X*X*Y**3 <= 0

def heart(name, w, h, halo=2, crack=False, flat=None, tint=(DARK, LAV)):
    m = heart_mask(w, h); m[0, :w//7] = m[0, -(w//7):] = False
    rgb = dither(h, w, -.15, .95, *tint) if flat is None else np.full((h, w, 3), flat, np.uint8)
    if flat is None:                       # 왼쪽 위 반짝임
        k = max(1, w//14); rgb[h//5:h//5+k, w//5:w//5+2*k] = WHITE; rgb[h//5+k:h//5+2*k, w//5:w//5+k] = WHITE
    if crack:
        c = w//2; t = max(1, w//12); step = max(2, h//6)
        for y in range(h):
            z = (y//step) % 2; off = (y % step if z else step-1-y % step) - step//2
            m[y, max(0, c+off-t//2):c+off-t//2+t+1] = False
    save(name, rgb, m, halo)

COLORS = {'r': PINK, 'R': ROSE, 'f': FUR, 'k': INK, '#': INK, 'd': DARK, 'm': MID, 'l': LAV, 'p': PALE, 'w': WHITE}
def art(name, rows, mirror=False, halo=2, fill=None):
    """fill='x' 인 칸은 망점으로 채운다."""
    n = max(map(len, rows)); rows = [r.ljust(n) for r in rows]
    if mirror: rows = [r+r[::-1][1:] for r in rows]
    h, w = len(rows), len(rows[0]); g = dither(h, w, -.1, .9)
    m = np.zeros((h, w), bool)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c == ' ': continue
            m[y, x] = True
            if c != 'x': g[y, x] = COLORS[c]
    save(name, g, m, halo)

heart('heart', 34, 30, tint=(ROSE, PINK));  heart('broken', 34, 30, crack=True);
# 작은 하트는 망점 대신 또렷한 면으로
small = [
 "  ###   ###  ",
 " #ddd# #ddd# ",
 "#dwwdd#ddddd#",
 "#dwddddddddd#",
 "#dddddddddmd#",
 "#dddddddddmd#",
 " #dddddddmd# ",
 "  #dddddmd#  ",
 "   #ddmd#    ",
 "    #dd#     ",
 "     ##      "]
small[8], small[9], small[10] = "   #ddddd#   ", "    #ddd#    ", "     ###     "
art('heart-s', [r.replace('d', 'R').replace('m', 'r') for r in small], halo=1)
art('empty-s', [r.replace('d','w').replace('m','p').replace('#','l') for r in small], halo=1)
crack = [7, 7, 6, 5, 6, 7, 6, 5, 6, 6, 6]
broken = []
for r, c in zip(small, crack):
    r = r.replace('d', 'l').replace('m', 'l')
    broken.append(r[:c]+' '+r[c+1:])
art('broken-s', broken, halo=1)

art('ribbon', [
 "    ######            ",
 "  ##xxxxxx####        ",
 " #xxxxxxxxxxxx###     ",
 "#xxllxxxxxxxxxxxx## ##",
 "#xxxxllxxxxxxxxxxx####",
 "#xxxxxxllllxxxxxx##xxx",
 "#xxxxxxxxxxlllxx#xxxxx",
 "#xxxxxxxxxxxxxll#xxxll",
 "#xxxxxxllllllxxx#xxxxx",
 "#xxxxllxxxxxxxxxx#xxxx",
 " #xxxxxxxxxxxxx######x",
 "  ##xxxxxxx####xxx#x##",
 "    #######  #xxx#xx# ",
 "            #xxxx#x#  ",
 "           #xxlx##x#  ",
 "          #xxlxx# ##  ",
 "         #xxxlx#      ",
 "        #xxxlxx#      ",
 "       #xxxxlx#       ",
 "      #xxxxxxx#       ",
 "     #xxxxxxx#        ",
 "      ##xxxx#         ",
 "        ##x#          ",
 "          #           "], mirror=True)

art('cat', [            # 엎드려 자는 고양이
 "   ##          ##                 ",
 "  #ff#        #ff#                ",
 "  #frf#      #frf#          ###   ",
 " #ffrrf######frrff#        #fff#  ",
 " #ffffffffffffffff#        #ffff# ",
 " #ffffffffffffffff#         ##fff#",
 "#ffffffffffffffffff#######    #ff#",
 "#ffffffffffffffffff#wwwwww###  #ff#",
 "#ffkfffkffffkfffkff#wwwwwwwww# #ff#",
 "#fffkkkffkkffkkkfff#wwwwwwwwww##ff#",
 "#fffffffkkkkfffffff#wwwwwwwwwww#ff#",
 " #rrfffffkkfffffrr#wwwwwwwwwwww#f# ",
 " #fffffffffffffff#wwwwwwwwwwwwww#  ",
 "  ##fffffffffff##wwwwwwwwwwwwwww#  ",
 " #ww###########wwww#wwwwwwwwwwww#  ",
 " #wwrw#wwww#wrwww##wwwwwwwwwwww#   ",
 "  #############################    "])

art('bunny', [          # 리본 단 토끼
 "    ###     ",
 "   #www#    ",
 "  #wwrww#   ",
 "  #wwrrw#   ",
 "  #wwrrw#   ",
 "  #wwrrw#   ",
 "  #wwrrw#   ",
 "   #wrrw#   ",
 "   #wwrww###",
 "  ##wwwwwwww",
 " #wwwwwwwwww",
 "#wwwwwwwwwww",
 "#wwwwwwwwwww",
 "#wwwwkkwwwww",
 "#wwwwkkwwwkk",
 "#wrrwwwwwwwk",
 "#wrrwwwwwkkw",
 " #wwwwwwwwww",
 "  ##wwwwwwww",
 "  #RR##R####",
 "  #RRRRR#RRR",
 "  #RR##R####",
 "   ##wwwwwww",
 "   #wwwwwwww",
 "   #wwwwwwww",
 "    ########"], mirror=True)

art('crown', [
 "        #",
 "       #l",
 "#      #l",
 "l#    #xx",
 "##    #xx",
 "#x#  #xxl",
 "#xx##xxlp",
 "#xxxxxxxl",
 "#xlxxxlxx",
 "#xxxxxxxx",
 " ########",
 " #llpllpl",
 " ########"], mirror=True)

s = ["    m    ","    m    ","    p    ","   mwm   ","mmpwwwpmm","   mwm   ","    p    ","    m    ","    m    "]
art('spark', s, halo=0)

# 머리띠에서 배경으로 번지는 망점, 버튼 망점
BG, BAR = (251,249,255), (214,203,241)
Image.fromarray(dither(24, 4, .02, 1., BAR, BG)).save(OUT/'fade.png')
Image.fromarray(dither(28, 4, -.62, .42, (133,115,184), (160,142,208))).save(OUT/'button.png')
Image.fromarray(dither(4, 4, .16, .16, BG, PALE)).save(OUT/'dots.png')
