"""Procedural product 'photography' for the sign art: a small numba SDF ray marcher.
Run:  python3 render_products.py [burger|stone|phones|fabric|all] [scale]
Writes RGBA PNGs next to this file; make_signs.swift composites them with type."""
import sys, os, subprocess, math, time, numpy as np
from numba import njit, prange
HERE = os.path.dirname(os.path.abspath(__file__))
K = dict(fastmath=True, cache=True)

def save(name, a):
    h, w = a.shape[:2]; a = (np.clip(a, 0, 1)*255+.5).astype(np.uint8); fmt = 'rgba' if a.shape[2] == 4 else 'rgb24'
    subprocess.run(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt',fmt,'-s',f'{w}x{h}','-i','-',os.path.join(HERE, name)], input=a.tobytes(), check=True); print(name, w, h)

@njit(**K)
def h3(i, j, k):
    n = (i*374761393 + j*668265263 + k*2147483647*31) & 0xffffffff
    n = ((n ^ (n >> 13))*1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff)/65535.0
@njit(**K)
def vn(x, y, z):
    i = math.floor(x); j = math.floor(y); k = math.floor(z); x -= i; y -= j; z -= k
    i = int(i); j = int(j); k = int(k)
    x = x*x*(3-2*x); y = y*y*(3-2*y); z = z*z*(3-2*z); r = 0.0
    for c in range(2):
        wz = z if c else 1-z
        for b in range(2):
            wy = y if b else 1-y
            r += wz*wy*(h3(i, j+b, k+c)*(1-x) + h3(i+1, j+b, k+c)*x)
    return r
@njit(**K)
def fbm(x, y, z, o):
    s = 0.0; a = .5
    for _ in range(o):
        s += a*vn(x, y, z); x = x*2.03+17.1; y = y*2.01+3.7; z = z*2.05+9.2; a *= .5
    return s
@njit(**K)
def rcyl(x, y, z, r, h, rd):            # rounded cylinder, axis y, half height h
    a = math.hypot(x, z)-r+rd; b = abs(y)-h+rd
    return min(max(a, b), 0.0)+math.hypot(max(a, 0.0), max(b, 0.0))-rd

# ------------------------------------------------------------------ burger
LAY = np.array([[-.06, 0.0], [.185, 1.0], [.43, 2.0]])      # patty centre heights
CH = np.array([[.058, 43.0], [.303, 38.0], [.548, 51.0]])    # cheese heights, rotation
PK = np.array([[.62, .70], [-.55, .74], [.05, .86], [-.93, .30], [.95, .22]])
@njit(**K)
def seeds(n):
    """per seed: position on the crown(3), normal(3), tangent(3), bitangent(3), cos, sin, scale"""
    o = np.zeros((n, 15)); g = 2.399963
    for i in range(n):
        t = (i+.5)/n; ph = i*g + h3(i, 3, 1)*1.1; th = math.acos(1-t*.94)+(h3(i, 5, 2)-.5)*.10
        st = math.sin(th); nx = st*math.cos(ph); nz = st*math.sin(ph); ny = math.cos(th)
        k = ((nx*nx+nz*nz)/1.12**2)**1.18 + (max(ny, .02)/.60)**2.36; k = k**(-1/2.36); o[i, 0] = nx*k; o[i, 1] = .64+ny*k; o[i, 2] = nz*k
        gx = nx/1.25; gy = ny/.36; gz = nz/1.25; q = math.sqrt(gx*gx+gy*gy+gz*gz); gx /= q; gy /= q; gz /= q
        tx = -math.sin(ph); tz = math.cos(ph); a = h3(i, 7, 7)*math.pi
        o[i, 3] = gx; o[i, 4] = gy; o[i, 5] = gz; o[i, 6] = tx; o[i, 8] = tz; o[i, 9] = gy*tz; o[i, 10] = gz*tx-gx*tz; o[i, 11] = -gy*tx
        o[i, 12] = math.cos(a); o[i, 13] = math.sin(a); o[i, 14] = .8+.45*h3(i, 9, 4)
    return o
@njit(**K)
def dome(x, y, z):                       # top bun: squashed super-ellipsoid with tucked-in base
    yy = y-.64; wob = .018*math.sin(3*math.atan2(z, x)+1)
    if yy > 0: r = ((x*x+z*z)/(1.12+wob)**2)**1.18 + (yy/.60)**2.36; return (r**(1/2.36)-1)*.60
    q = math.hypot(x, z)-(1.09+wob) ; return max(-yy-.045, math.hypot(max(q+.05, 0), yy)-.06 if q > -.05 else -yy-.045)
@njit(**K)
def burger(x, y, z, S):
    """returns distance, material: 1 bun 2 seed 3 patty 4 cheese 5 pickle 6 crumb 7 onion"""
    R = math.hypot(x, z); d = 9.0; m = 0
    q = max(R-1.5, abs(y-.38)-.95)
    if q > .12: return q, 0
    # bottom bun
    q = rcyl(x, y+.305, z, 1.10+.015*math.sin(2*math.atan2(z, x)), .145, .12)
    if q < .1: q += .006*fbm(x*9, y*9, z*9, 2)
    if q < d: d = q; m = 1 if y < -.205 else 6
    if R < 1.55:
        for i in range(3):
            yc = LAY[i, 0]
            if abs(y-yc) < .30:
                a = math.atan2(z, x); rr = 1.075+.045*math.sin(a*3+i*2.1)+.03*math.sin(a*7+i)
                q = rcyl(x, y-yc-.012*math.sin(a*4+i), z, rr, .098, .075)
                if q < .12:
                    n = fbm(x*7.5+i*9, y*9, z*7.5, 3); n2 = abs(vn(x*19+i*5, y*21, z*19)-.5)*2
                    q = q - .058*(n-.42) + .020*(1-n2)**3
                if q < d: d = q; m = 3
        for i in range(3):
            an = CH[i, 1]*math.pi/180; c = math.cos(an); s = math.sin(an); u = c*x+s*z; v = -s*x+c*z
            e = max(R-1.00-.02*math.sin(5*math.atan2(z, x)+i), 0.0)
            yc = CH[i, 0]-.95*e-1.0*e*e + .010*math.sin(6*u+i)*math.cos(5*v)
            if abs(y-yc) < .45:
                hs = .915; rx = abs(u)-hs+.10; rz = abs(v)-hs+.10
                dd = min(max(rx, rz), 0.0)+math.hypot(max(rx, 0.0), max(rz, 0.0))-.10
                sl = 1/math.sqrt(1+(.95+2.0*e)**2 if e > 0 else 1.0)
                b = (abs(y-yc)*sl-.020); q = (min(max(dd+.016, b+.0), 0.0)+math.hypot(max(dd+.016, 0.0), max(b, 0.0)))-.016
                if q < d: d = q; m = 4
        for i in range(5):
            q = rcyl(x-PK[i, 0]*1.08, y-.600-.05*(x-PK[i,0])*PK[i,0], z+PK[i, 1]*1.08, .30, .026, .02)
            if q < .05: q += .010*math.sin(26*math.atan2(z+PK[i, 1]*1.08, x-PK[i, 0]*1.08))*min(1.0, math.hypot(x-PK[i, 0]*1.08, z+PK[i, 1]*1.08)/.3)
            if q < d: d = q; m = 5
    q = dome(x, y, z)
    if q < .1: q += .010*(fbm(x*5, y*5, z*5, 3)-.45)
    if q < d: d = q; m = 1 if y > .655 else 6
    if abs(q) < .09:
        for i in range(S.shape[0]):
            px = x-S[i, 0]; py = y-S[i, 1]; pz = z-S[i, 2]
            if px*px+py*py+pz*pz < .009:
                w = px*S[i, 3]+py*S[i, 4]+pz*S[i, 5]; u = px*S[i, 6]+pz*S[i, 8]; v = px*S[i, 9]+py*S[i, 10]+pz*S[i, 11]
                a = S[i, 12]*u+S[i, 13]*v; b = -S[i, 13]*u+S[i, 12]*v; sc = S[i, 14]; wd = .021*(1-.45*a/(.048*sc)) if abs(a) < .048*sc else .02
                q = (math.sqrt((a/(.048*sc))**2+(b/(max(wd, .006)*sc))**2+(w/(.016*sc))**2)-1)*.013*sc
                if q < d: d = q; m = 2
    return d, m
@njit(**K)
def bmarch(ox, oy, oz, dx, dy, dz, S, tmax):
    t = 0.0
    for _ in range(170):
        d, m = burger(ox+dx*t, oy+dy*t, oz+dz*t, S)
        if d < .0012: return t, m
        t += d*.55
        if t > tmax: break
    return -1.0, 0
@njit(**K)
def bshade(x, y, z, m, vx, vy, vz, S):
    e = .0022 if m != 1 else .004
    d0 = burger(x, y, z, S)[0]
    nx = burger(x+e, y, z, S)[0]-d0; ny = burger(x, y+e, z, S)[0]-d0; nz = burger(x, y, z+e, S)[0]-d0
    l = math.sqrt(nx*nx+ny*ny+nz*nz)+1e-9; nx /= l; ny /= l; nz /= l
    R = math.hypot(x, z); f1 = fbm(x*4, y*4, z*4, 4); f2 = fbm(x*22, y*22, z*22, 3)
    ao = 1.0; sc = 1.0
    for i in range(1, 6):
        h = .022*i*i*.55; ao -= sc*(h-burger(x+nx*h, y+ny*h, z+nz*h, S)[0])*2.1; sc *= .72
    ao = max(0.05, min(1.0, ao))
    if m == 1:
        t = min(max((y-.66)/.50, 0.0), 1.0) if y > .5 else .35+.5*min(max((-.22-y)/.2, 0.0), 1.0)
        t = min(1.0, t*.95+ (f1-.45)*.75+.10)
        t = max(0.0, t)
        a0, a1, a2 = .90, .50, .13; b0, b1, b2 = .62, .19, .022; g0, g1, g2 = .26, .050, .006
        if t < .6: k = t/.6; r, g, b = a0+(b0+.14-a0)*k, a1+(b1+.09-a1)*k, a2+(b2+.02-a2)*k
        else: k = (t-.6)/.4; r, g, b = b0+.14+(g0+.17-b0-.14)*k, b1+.09+(g1+.05-b1-.09)*k, b2+.02+(g2+.005-b2-.02)*k
        s0, pw, wrap, sss = .40, 38.0, .25, .05
    elif m == 2: r, g, b = .97, .86, .60; r *= .9+.15*f2; s0, pw, wrap, sss = .25, 25.0, .4, .12
    elif m == 3:
        k = min(1.0, max(0.0, f2*2.6-.85)); r, g, b = .12+.24*k, .046+.105*k, .022+.045*k; s0, pw, wrap, sss = .55, 40.0, .15, .0
    elif m == 4: r, g, b = 1.0, .40+.05*f1, .012; s0, pw, wrap, sss = .42, 45.0, .55, .20
    elif m == 5: r, g, b = .24+.2*f1, .30, .03; s0, pw, wrap, sss = .7, 60.0, .4, .10
    else: r, g, b = .98, .80, .48; r *= .85+.3*f2; g *= .8+.35*f2; b *= .75+.4*f2; s0, pw, wrap, sss = .05, 10.0, .4, .08
    cr = r*sss*1.2; cg = g*sss*1.2; cb = b*sss*1.2; sr = 0.0
    L = ((-.55, .72, -.60, 1.75, 1.0, .95, .86), (.80, .35, -.35, .62, .80, .9, 1.0), (.55, .55, .75, 1.3, 1.0, .9, .75), (-.9, .2, .45, .75, 1.0, .85, .7))
    for i in range(4):
        lx, ly, lz, I, c0, c1, c2 = L[i]; n = math.sqrt(lx*lx+ly*ly+lz*lz); lx /= n; ly /= n; lz /= n
        nl = nx*lx+ny*ly+nz*lz; df = max((nl+wrap)/(1+wrap), 0.0)
        sh = 1.0
        if i < 2 and df > 0:
            t = .03
            for _ in range(26):
                d = burger(x+nx*.01+lx*t, y+ny*.01+ly*t, z+nz*.01+lz*t, S)[0]
                sh = min(sh, 9*d/t if d > 0 else 0.0); t += max(d*.8, .018)
                if sh < .02 or t > 1.6: break
            sh = max(sh, .0); sh = max(sh, wrap*.35)
        hx, hy, hz = lx-vx, ly-vy, lz-vz; n = math.sqrt(hx*hx+hy*hy+hz*hz); hd = max((nx*hx+ny*hy+nz*hz)/n, 0.0)
        sp = s0*hd**pw*I*1.5*sh*(1 if nl > 0 else 0)
        if m == 3: sp *= .25+1.6*max(0.0, f2-.38)*2
        df *= I*sh; cr += r*df*c0+sp*c0; cg += g*df*c1+sp*c1; cb += b*df*c2+sp*c2
    am = .42*ao*(.65+.35*ny); cr += r*am; cg += g*am; cb += b*am
    fr = (1-max(0.0, -(vx*nx+vy*ny+vz*nz)))**4*.30*ao*(1 if m in (1, 4, 3) else .3); cr += fr*(.8+.2*r); cg += fr*(.75+.2*g); cb += fr*(.65+.2*b)
    k = .25+.75*ao
    return cr*k, cg*k, cb*k
@njit(parallel=True, fastmath=True, cache=True)
def render_burger(w, h, aa, S):
    out = np.zeros((h, w, 4)); pit = 9*math.pi/180; cp = math.cos(pit); sp = math.sin(pit); sc = 2.86/w
    for j in prange(h):
        for i in range(w):
            r = g = b = a = 0.0
            for q in range(aa*aa):
                px = (i+(q % aa+.5)/aa-w/2)*sc; py = -(j+(q//aa+.5)/aa-h*.5)*sc+.385
                # perspective-ish camera in front (-z), looking +z and slightly down
                ox = px*.80; oy0 = py*.80; dx = px*.052; dyy = py*.052; dz = 1.0
                n = math.sqrt(dx*dx+dyy*dyy+1); dx /= n; dyy /= n; dz /= n
                dy = dyy*cp-dz*sp; dz2 = dyy*sp+dz*cp
                oy = oy0*cp+3.4*sp+.37*(1-cp); oz = oy0*sp-3.4*cp
                t, m = bmarch(ox, oy, oz, dx, dy, dz2, S, 6.5)
                if t > 0:
                    cr, cg, cb = bshade(ox+dx*t, oy+dy*t, oz+dz2*t, m, dx, dy, dz2, S); a += 1
                    cr *= .50; cg *= .48; cb *= .46
                    r += (cr*(2.51*cr+.03)/(cr*(2.43*cr+.59)+.14))**.4545; g += (cg*(2.51*cg+.03)/(cg*(2.43*cg+.59)+.14))**.4545; b += (cb*(2.51*cb+.03)/(cb*(2.43*cb+.59)+.14))**.4545
            if a > 0: out[j, i, 0] = r/a; out[j, i, 1] = g/a; out[j, i, 2] = b/a; out[j, i, 3] = a/(aa*aa)
    return out

# ------------------------------------------------------------------ generic studio objects (greyscale + tint)
@njit(**K)
def obj(x, y, z, kind):
    if kind == 0:    # folded black stone / draped hood
        n = fbm(x*1.3+4, y*1.3, z*1.3, 2)-.45; y2 = y+.25*x
        r = math.sqrt((x/.98)**2+(y2/.80)**2+(z/.75)**2); d = (r-1)*.72
        if d < .35:
            s = fbm(x*2.1+n*2, y*2.1, z*2.1+n, 4); rd = 1-abs(2*vn(x*2.4+n*3, y*3.1+1.5*x, z*2.0)-1)
            d += -.34*(s-.42) + .13*rd*rd - .05*math.sin(9*(x*.6+y+n*2.2))
        return d*.55
    # headphones
    ax = abs(x); e = math.hypot(x/.86, (y-.10)/.98); hb = 9.0
    if y > -.15:
        r = math.hypot(x, y-.02)-.92; hb = math.hypot(r*1.9, z*.72)-.085; hb = hb*.6 if y > .02 else max(hb*.6, .02-y)
        hp = math.hypot(math.hypot(x, y-.02)-.845, z*.8)-.075
        if y > .42: hb = min(hb, hp*.8-.015*abs(math.sin(math.atan2(y, x)*26))*.4)
    yk = max(math.hypot(ax-.95, z)-.035, abs(y+.10)-.22)
    c, s = math.cos(.14), math.sin(.14); u = c*(ax-.90)+s*(y+.42); v = -s*(ax-.90)+c*(y+.42)
    rr = math.hypot(v*.86, z); a = rr-.40+.06; b = abs(u-.075)-.115+.06; cup = min(max(a, b), 0.0)+math.hypot(max(a, 0.0), max(b, 0.0))-.06
    if abs(u-.15) < .03 and rr > .27 and rr < .30: cup += .012
    pad = math.hypot(math.hypot(v*.86, z)-.29, (u+.10)*.9)-.115; pad -= .006*math.sin(math.atan2(z, v)*40)
    return min(hb, yk, cup, pad*.85)
@njit(parallel=True, fastmath=True, cache=True)
def render_obj(w, h, aa, kind, yaw, pitch, sc0, cy):
    out = np.zeros((h, w, 4)); ca, sa = math.cos(yaw), math.sin(yaw); cp, sp = math.cos(pitch), math.sin(pitch); sc = sc0/w
    for j in prange(h):
        for i in range(w):
            L = 0.0; A = 0.0; M = 0.0
            for q in range(aa*aa):
                px = (i+(q % aa+.5)/aa-w/2)*sc; py = -(j+(q//aa+.5)/aa-h/2)*sc+cy
                def_x, def_y, def_z = px, py*cp+3*sp, py*sp-3*cp; dx0, dy0, dz0 = 0.0, -sp, cp
                ox = ca*def_x+sa*def_z; oz = -sa*def_x+ca*def_z; oy = def_y; dx = sa*dz0; dz = ca*dz0; dy = dy0
                t = 0.0; hit = False
                for _ in range(220):
                    d = obj(ox+dx*t, oy+dy*t, oz+dz*t, kind)
                    if d < .0012: hit = True; break
                    t += d*.7
                    if t > 6: break
                if not hit: continue
                x, y, z = ox+dx*t, oy+dy*t, oz+dz*t; e = .003; d0 = obj(x, y, z, kind)
                nx = obj(x+e, y, z, kind)-d0; ny = obj(x, y+e, z, kind)-d0; nz = obj(x, y, z+e, kind)-d0; n = math.sqrt(nx*nx+ny*ny+nz*nz)+1e-9; nx /= n; ny /= n; nz /= n
                ao = 1.0; k = 1.0
                for s in range(1, 6): ao -= k*(.03*s-obj(x+nx*.03*s, y+ny*.03*s, z+nz*.03*s, kind))*1.6; k *= .75
                ao = max(.08, min(1.0, ao)); A += 1; c = .05*ao
                for lx, ly, lz, I, pw in ((-.6, .8, -.5, .9, 30.0), (.9, .25, -.1, .55, 14.0), (.1, -.5, -.6, .12, 8.0), (-.8, .1, .5, .8, 24.0)):
                    l = math.sqrt(lx*lx+ly*ly+lz*lz); lx /= l; ly /= l; lz /= l; nl = max(nx*lx+ny*ly+nz*lz, 0.0)
                    hx, hy, hz = lx-dx, ly-dy, lz-dz; l = math.sqrt(hx*hx+hy*hy+hz*hz); hd = max((nx*hx+ny*hy+nz*hz)/l, 0.0)
                    c += I*(.16*nl+.55*hd**pw*(1 if nl > 0 else 0))*ao
                L += c*(.9+.2*fbm(x*30, y*30, z*30, 2)); M += ny*.5+.5
            if A > 0: out[j, i, 0] = L/A; out[j, i, 1] = M/A; out[j, i, 3] = A/(aa*aa)
    return out

def fabric(w, h, seed=3):
    """Hanging denim folds, blue, with a standing-figure silhouette of darker cloth."""
    from scipy import ndimage as ni
    r = np.random.default_rng(seed); Y, X = np.mgrid[0:h, 0:w].astype(np.float32); X /= w; Y /= w
    def nz(sx, sy): a = ni.gaussian_filter(r.standard_normal((h//4, w//4)).astype(np.float32), (sy*w/4, sx*w/4), mode='wrap'); a /= a.std(); return ni.zoom(a, 4, order=1)[:h, :w]
    wx = X+.030*nz(.06, .22)+.012*nz(.02, .08)
    H = 2.6*np.sin(wx*19+.5*nz(.1, .3))+1.0*np.sin(wx*47+1.3)+1.5*nz(.030, .30)+.55*nz(.016, .07)+.14*nz(.008, .012)
    gx = ni.gaussian_filter(H, 2, order=(0, 1))*w/300; gy = ni.gaussian_filter(H, 2, order=(1, 0))*w/300
    n = np.sqrt(gx*gx+gy*gy+1); L = np.clip((.75*gx-.25*gy+.75)/n, 0, 2); L = .18+.62*L**1.5
    leg = np.exp(-((X-.50-.015*np.sin(Y*9))/.14)**4); gap = np.exp(-((X-.5)/.018)**2)*np.clip((Y-.8)*4, 0, 1); L *= 1-.52*leg*(1-.8*gap)
    tw = .93+.10*(np.sin((X+Y)*w*1.1)*np.sin((X-Y)*w*.35)); L *= tw
    c0, c1 = np.array([.012, .05, .30]), np.array([.12, .42, .98]); k = np.clip(L, 0, 1.25)[..., None]
    c = c0*(1-np.minimum(k, 1))+c1*np.minimum(k, 1)+np.maximum(k-.85, 0)*np.array([.45, .5, .45]); return np.clip(c, 0, 1)**(1/1.5)

if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'; k = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0; t = time.time()
    if what in ('burger', 'all'): save('burger.png', render_burger(int(2000*k), int(1400*k), 2, seeds(150)))
    if what in ('stone', 'all'): save('stone.png', np.clip(render_obj(int(1500*k), int(1500*k), 2, 0, .5, .25, 3.0, 0.), 0, 1)**np.array([1/2.2, 1, 1, 1]))
    if what in ('phones', 'all'): save('phones.png', np.clip(render_obj(int(1500*k), int(1500*k), 2, 1, .55, .22, 2.9, .05), 0, 1)**np.array([1/2.2, 1, 1, 1]))
    if what in ('fabric', 'all'): save('fabric.png', fabric(int(2048*k)//4*4, int(3456*k)//4*4))
    print(f'{time.time()-t:.1f}s')
