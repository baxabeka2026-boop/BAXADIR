// Sign art for the city: type set with CoreText outlines, painted with CoreGraphics. Run: swift make_signs.swift [only,names]
import Foundation; import CoreGraphics; import CoreText; import ImageIO
let here = URL(fileURLWithPath: #filePath).deletingLastPathComponent(), out = here.deletingLastPathComponent()
let only = CommandLine.arguments.count > 1 ? Set(CommandLine.arguments[1].split(separator: ",").map(String.init)) : []
let space = CGColorSpace(name: CGColorSpace.sRGB)!
func C(_ h: UInt32, _ a: CGFloat = 1) -> CGColor { CGColor(colorSpace: space, components: [CGFloat((h>>16)&255)/255, CGFloat((h>>8)&255)/255, CGFloat(h&255)/255, a])! }
struct Rng { var s: UInt64; mutating func f() -> CGFloat { s = s &* 6364136223846793005 &+ 1442695040888963407; return CGFloat((s >> 33) & 0xffffff)/CGFloat(0xffffff) }; mutating func r(_ a: CGFloat, _ b: CGFloat) -> CGFloat { a+(b-a)*f() } }
var R = Rng(s: 42)
func load(_ n: String) -> CGImage { let s = CGImageSourceCreateWithURL(here.appendingPathComponent(n) as CFURL, nil)!; return CGImageSourceCreateImageAtIndex(s, 0, nil)! }
func font(_ name: String, _ s: CGFloat = 1000) -> CTFont { CTFontCreateWithName(name as CFString, s, nil) }
/// outline of a line of text, origin 0,0 baseline; per-glyph paths
func glyphs(_ t: String, _ fn: String, track: CGFloat = 0) -> [CGPath] {
    let f = font(fn), a = NSAttributedString(string: t, attributes: [NSAttributedString.Key(kCTFontAttributeName as String): f, NSAttributedString.Key(kCTKernAttributeName as String): track])
    var o: [CGPath] = []
    for run in CTLineGetGlyphRuns(CTLineCreateWithAttributedString(a)) as! [CTRun] {
        let n = CTRunGetGlyphCount(run); var g = [CGGlyph](repeating: 0, count: n), p = [CGPoint](repeating: .zero, count: n)
        CTRunGetGlyphs(run, CFRange(location: 0, length: 0), &g); CTRunGetPositions(run, CFRange(location: 0, length: 0), &p)
        let rf = (CTRunGetAttributes(run) as NSDictionary)[kCTFontAttributeName as String] as! CTFont
        for i in 0..<n { var m = CGAffineTransform(translationX: p[i].x, y: p[i].y); if let q = CTFontCreatePathForGlyph(rf, g[i], &m) { o.append(q) } }
    }
    return o
}
func join(_ g: [CGPath]) -> CGPath { let p = CGMutablePath(); g.forEach { p.addPath($0) }; return p }
func fitT(_ b: CGRect, _ r: CGRect, keep: Bool = false) -> CGAffineTransform {
    var sx = r.width/b.width, sy = r.height/b.height; if keep { sx = min(sx, sy); sy = sx }
    return CGAffineTransform(a: sx, b: 0, c: 0, d: sy, tx: r.midX-b.midX*sx, ty: r.midY-b.midY*sy)
}
func moved(_ p: CGPath, _ t: CGAffineTransform) -> CGPath { var m = t; return p.copy(using: &m)! }
func text(_ c: CGContext, _ t: String, _ fn: String, _ r: CGRect, _ col: CGColor, keep: Bool = true, track: CGFloat = 0, left: Bool = false) {
    let p = join(glyphs(t, fn, track: track)), b = p.boundingBoxOfPath; var m = fitT(b, r, keep: keep); if left { m.tx += r.minX - b.minX*m.a - m.tx }
    c.addPath(moved(p, m)); c.setFillColor(col); c.fillPath()
}
func canvas(_ name: String, _ w: Int, _ h: Int, alpha: Bool = false, _ draw: (CGContext, CGFloat, CGFloat) -> Void) {
    if !only.isEmpty && !only.contains(name) { return }
    R = Rng(s: UInt64(name.utf8.reduce(7) { $0 &* 31 &+ Int($1) } & 0xffffffff))
    let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: space, bitmapInfo: alpha ? CGImageAlphaInfo.premultipliedLast.rawValue : CGImageAlphaInfo.noneSkipLast.rawValue)!
    c.interpolationQuality = .high; c.setShouldAntialias(true); draw(c, CGFloat(w), CGFloat(h))
    let d = CGImageDestinationCreateWithURL(out.appendingPathComponent(name+".png") as CFURL, "public.png" as CFString, 1, nil)!
    CGImageDestinationAddImage(d, c.makeImage()!, nil); CGImageDestinationFinalize(d); print(name, w, h)
}
func grad(_ c: CGContext, _ cols: [CGColor], _ locs: [CGFloat], _ a: CGPoint, _ b: CGPoint) { c.drawLinearGradient(CGGradient(colorsSpace: space, colors: cols as CFArray, locations: locs)!, start: a, end: b, options: [.drawsBeforeStartLocation, .drawsAfterEndLocation]) }
func glow(_ c: CGContext, _ col: UInt32, _ a: CGFloat, _ p: CGPoint, _ r: CGFloat) { c.drawRadialGradient(CGGradient(colorsSpace: space, colors: [C(col, a), C(col, 0)] as CFArray, locations: [0, 1])!, startCenter: p, startRadius: 0, endCenter: p, endRadius: r, options: []) }
func fill(_ c: CGContext, _ h: UInt32, _ r: CGRect, _ a: CGFloat = 1) { c.setFillColor(C(h, a)); c.fill(r) }
func speckle(_ c: CGContext, _ n: Int, _ w: CGFloat, _ h: CGFloat, _ cols: [UInt32], _ a: CGFloat, _ s: CGFloat) { for _ in 0..<n { let q = R.r(s*0.2, s); c.setFillColor(C(cols[Int(R.f()*CGFloat(cols.count-1)+0.5)], a*R.f())); c.fillEllipse(in: CGRect(x: R.f()*w, y: R.f()*h, width: q, height: q*R.r(0.5, 1.6))) } }
/// printed vinyl ageing: vertical seams of the sheets, rain streaks, sun fade
func vinyl(_ c: CGContext, _ w: CGFloat, _ h: CGFloat, sheet: CGFloat, streak: CGFloat = 0.10) {
    for i in 1..<max(2, Int(w/sheet)+1) { let x = CGFloat(i)*sheet; fill(c, 0x000000, CGRect(x: x-1.5, y: 0, width: 2, height: h), 0.22); fill(c, 0xffffff, CGRect(x: x+0.5, y: 0, width: 2, height: h), 0.16) }
    for _ in 0..<Int(w/9) { let x = R.f()*w, l = R.r(0.05, 0.4)*h, t = R.r(2, 14), y = R.f() < 0.7 ? h : R.f()*h; c.saveGState(); c.clip(to: CGRect(x: x, y: y-l, width: t, height: l)); grad(c, [C(0x1a130c, streak*R.f()), C(0x1a130c, 0)], [0, 1], CGPoint(x: 0, y: y), CGPoint(x: 0, y: y-l)); c.restoreGState() }
    glow(c, 0xffffff, 0.06, CGPoint(x: w*0.3, y: h*0.8), w); glow(c, 0x000000, 0.10, CGPoint(x: w*0.7, y: 0), w*0.8)
}
let SLAB = "SuperClarendon-Black", COND = "DINCondensed-Bold", HEAVY = "HelveticaNeue-CondensedBlack", FUT = "Futura-Bold", WIDE = "AvenirNext-Heavy"
func slabFit(_ t: String, _ r: CGRect, fat: CGFloat) -> CGPath {      // extra-fat slab letters
    let p = join(glyphs(t, SLAB, track: -18)), q = CGMutablePath(); q.addPath(p); q.addPath(p.copy(strokingWithWidth: fat, lineCap: .round, lineJoin: .round, miterLimit: 2)); return moved(q, fitT(q.boundingBoxOfPath, r))
}

// ------------------------------------------------------------ BB1
let G1 = ["GET", "INSPIRED."]
func bb1(_ c: CGContext, _ w: CGFloat, _ h: CGFloat, mask: Bool) {
    if mask { fill(c, 0x000000, CGRect(x: 0, y: 0, width: w, height: h)) } else { fill(c, 0xf7f5f0, CGRect(x: 0, y: 0, width: w, height: h)) }
    var order = 0; let LH = h*0.196, top = h*0.748          // GET baseline .. letters tall and condensed
    for (li, t) in G1.enumerated() {
        let g = glyphs(t, COND, track: 26), all = join(g).boundingBoxOfPath, cap = glyphs("H", COND)[0].boundingBoxOfPath.height
        let sy = LH/cap, full = join(glyphs(G1[1], COND, track: 26)).boundingBoxOfPath, sx = w*0.83/full.width
        let y0 = top - LH - CGFloat(li)*(LH*1.125), m = CGAffineTransform(a: sx, b: 0, c: 0, d: sy, tx: w*0.085-all.minX*sx, ty: y0)
        for (i, q) in g.enumerated() {
            order += 1; let p = moved(q, m), b = p.boundingBoxOfPath
            if mask { let nx = i+1 < g.count ? moved(g[i+1], m).boundingBoxOfPath.minX : b.maxX+w*0.02; let x0 = b.minX-5; c.setFillColor(CGColor(colorSpace: space, components: Array(repeating: CGFloat(order)/16, count: 3) + [1])!); c.fill(CGRect(x: i == 0 ? x0-w*0.03 : x0, y: y0-LH*0.06, width: nx-5-x0+(i == 0 ? w*0.03 : 0), height: LH*1.14)); continue }
            let s: CGPath = p.union(p.copy(strokingWithWidth: w*0.006, lineCap: .butt, lineJoin: .miter, miterLimit: 4))
            c.saveGState(); c.addPath(s); c.clip(); grad(c, [C(0x1b0a10), C(0x3a0f1c), C(0x3b1440), C(0x4a35c8), C(0x3d46f0)], [0, 0.30, 0.46, 0.62, 1], CGPoint(x: w*0.06, y: top), CGPoint(x: w*0.93, y: top-LH*1.2)); c.restoreGState()
        }
    }
    if !mask { text(c, "ideas move the city", "AvenirNext-Medium", CGRect(x: w*0.09, y: h*0.215, width: w*0.42, height: h*0.016), C(0x3b1440), left: true); text(c, "inspired.example", "AvenirNext-DemiBold", CGRect(x: w*0.09, y: h*0.055, width: w*0.30, height: h*0.013), C(0x8a8790), left: true) }
}
canvas("bb1_art", 2400, 4096) { bb1($0, $1, $2, mask: false) }
canvas("bb1_mask", 1200, 2048) { c, w, h in c.setShouldAntialias(false); bb1(c, w, h, mask: true) }
canvas("bb1_side", 512, 4096) { c, w, h in
    grad(c, [C(0x0a4fd0), C(0x1b86f2), C(0x0b3fb4)], [0, 0.5, 1], CGPoint(x: 0, y: h), CGPoint(x: w, y: 0)); for i in 0..<7 { glow(c, 0x59c8ff, 0.35, CGPoint(x: R.f()*w, y: (CGFloat(i)+R.f())/7*h), 420) }
    for i in 0..<3 { c.saveGState(); c.translateBy(x: w/2, y: h*(CGFloat(i)+0.5)/3); c.rotate(by: .pi/2); text(c, "SUPERDRIP", FUT, CGRect(x: -h*0.14, y: -w*0.2, width: h*0.28, height: w*0.4), C(0xffffff, 0.95), keep: false); c.restoreGState() }
}
// ------------------------------------------------------------ BB2: 13.7 x 23.7 m screen
func photo(_ c: CGContext, _ n: String, _ r: CGRect, shade: UInt32, light: UInt32) { // luminance in R -> duotone
    let im = load(n), w = im.width, h = im.height; var px = [UInt8](repeating: 0, count: w*h*4)
    let b = CGContext(data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w*4, space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!; b.draw(im, in: CGRect(x: 0, y: 0, width: w, height: h))
    let s = [CGFloat((shade>>16)&255), CGFloat((shade>>8)&255), CGFloat(shade&255)], l = [CGFloat((light>>16)&255), CGFloat((light>>8)&255), CGFloat(light&255)]
    for i in 0..<(w*h) { let a = CGFloat(px[i*4+3])/255; if a <= 0 { continue }; let k = pow(min(1, CGFloat(px[i*4])/255/a), 1.9)*1.15; for j in 0..<3 { px[i*4+j] = UInt8(min(255, max(0, (s[j]+(l[j]-s[j])*k)*a))) } }
    c.draw(b.makeImage()!, in: r)
}
let BW = 1536, BH = 2656
canvas("bb2_a", BW, BH) { c, w, h in
    grad(c, [C(0xf4f4f1), C(0xd9dad6)], [0, 1], CGPoint(x: w*0.3, y: h), CGPoint(x: w*0.6, y: 0)); fill(c, 0xffffff, CGRect(x: 0, y: h*0.93, width: w, height: h*0.07), 0.9)
    glow(c, 0x55585c, 0.38, CGPoint(x: w*0.62, y: h*0.475), w*0.34); photo(c, "stone.png", CGRect(x: w*0.30, y: h*0.425, width: w*0.66, height: w*0.66), shade: 0x070708, light: 0xe9ebee)
    fill(c, 0x0b0b0c, CGRect(x: 0, y: h*0.455, width: w*0.335, height: h*0.175)); fill(c, 0x0b0b0c, CGRect(x: w*0.865, y: h*0.845, width: w*0.135, height: h*0.155)); fill(c, 0xc9cac6, CGRect(x: w*0.865, y: h*0.42, width: w*0.135, height: h*0.425), 0.75)
    for (i, t) in ["FORM 07", "BASALT SERIES", "CAST / WORN / KEPT"].enumerated() { text(c, t, "HelveticaNeue-Bold", CGRect(x: w*0.035, y: h*(0.600-CGFloat(i)*0.022), width: w*0.27, height: h*0.011), C(0xf2f2f2, i == 0 ? 1 : 0.65), left: true) }
    fill(c, 0x2c2f33, CGRect(x: w*0.555, y: h*0.42, width: 3, height: h*0.58), 0.35); fill(c, 0x2c2f33, CGRect(x: 0, y: h*0.845, width: w, height: 3), 0.35)
    text(c, "07", HEAVY, CGRect(x: w*0.03, y: h*0.865, width: w*0.24, height: h*0.05), C(0x111113), left: true); text(c, "PERMANENT COLLECTION", "HelveticaNeue-Medium", CGRect(x: w*0.60, y: h*0.885, width: w*0.23, height: h*0.012), C(0x333333), left: true)
    fill(c, 0x0c0d0e, CGRect(x: 0, y: 0, width: w, height: h*0.22)); fill(c, 0xe4e5e1, CGRect(x: 0, y: h*0.22, width: w*0.22, height: h*0.10)); fill(c, 0xf7f7f5, CGRect(x: w*0.80, y: h*0.335, width: w*0.2, height: h*0.05))
}
canvas("bb2_b", BW, BH) { c, w, h in
    grad(c, [C(0xff7a2a), C(0xff4a1c), C(0xb01808)], [0, 0.55, 1], CGPoint(x: w*0.2, y: h), CGPoint(x: w*0.8, y: h*0.2)); glow(c, 0xffd9a0, 0.75, CGPoint(x: w*0.42, y: h*0.78), w*0.75)
    glow(c, 0x3a0500, 0.55, CGPoint(x: w*0.52, y: h*0.47), w*0.42); photo(c, "phones.png", CGRect(x: w*0.02, y: h*0.415, width: w*0.98, height: w*0.98), shade: 0x100b0c, light: 0xfff4e8)
    text(c, "HEAR", HEAVY, CGRect(x: w*0.05, y: h*0.885, width: w*0.40, height: h*0.085), C(0x1a0604), left: true); text(c, "LESS CITY", "HelveticaNeue-Bold", CGRect(x: w*0.52, y: h*0.935, width: w*0.42, height: h*0.024), C(0x1a0604), left: true); text(c, "OVERTONE ONE  /  ADAPTIVE QUIET", "HelveticaNeue-Medium", CGRect(x: w*0.52, y: h*0.905, width: w*0.42, height: h*0.013), C(0x1a0604), left: true)
    fill(c, 0x0c0d0e, CGRect(x: 0, y: 0, width: w, height: h*0.22))
}
canvas("bb2_superdrip", BW, BH) { c, w, h in
    c.draw(load("fabric.png"), in: CGRect(x: 0, y: 0, width: w, height: h)); grad(c, [C(0x0a3cc8, 0.25), C(0x1558e8, 0.18), C(0x03104a, 0.35)], [0, 0.6, 1], CGPoint(x: 0, y: h), CGPoint(x: 0, y: 0))
    text(c, "SUPERDRIP", FUT, CGRect(x: w*0.045, y: h*0.43, width: w*0.91, height: h*0.062), C(0xffffff), keep: false); text(c, "WASHED TWICE. WORN FOREVER.", "AvenirNext-DemiBold", CGRect(x: w*0.16, y: h*0.395, width: w*0.68, height: h*0.014), C(0xdfeaff))
    text(c, "AW27", FUT, CGRect(x: w*0.045, y: h*0.955, width: w*0.13, height: h*0.018), C(0xffffff, 0.9), left: true)
}
func strap(_ c: CGContext, _ w: CGFloat, _ h: CGFloat, mask: Bool) {
    var n = 0
    if !mask { fill(c, 0x0a1f14, CGRect(x: 0, y: h*0.47, width: w*0.86, height: h*0.53)); fill(c, 0x0b0b0c, CGRect(x: w*0.20, y: 0, width: w*0.80, height: h*0.47)) }
    for (t, r, col) in [("GENERAL", CGRect(x: w*0.02, y: h*0.52, width: w*0.80, height: h*0.42), UInt32(0x2cf08a)), ("AVAILABILITY", CGRect(x: w*0.235, y: h*0.05, width: w*0.74, height: h*0.37), UInt32(0xffffff))] {
        let g = glyphs(t, HEAVY, track: 8), m = fitT(join(g).boundingBoxOfPath, r)
        for q in g { n += 1; let p = moved(q, m), b = p.boundingBoxOfPath
            if mask { c.setFillColor(CGColor(colorSpace: space, components: Array(repeating: CGFloat(n)/24, count: 3)+[1])!); c.fill(b.insetBy(dx: -3, dy: -8)) } else { c.addPath(p); c.setFillColor(C(col)); c.fillPath() } }
    }
}
canvas("bb2_strap", 1536, 480, alpha: true) { strap($0, $1, $2, mask: false) }
canvas("bb2_strap_mask", 1536, 480) { c, w, h in c.setShouldAntialias(false); fill(c, 0, CGRect(x: 0, y: 0, width: w, height: h)); strap(c, w, h, mask: true) }
canvas("bb2_header", 2048, 540) { c, w, h in
    fill(c, 0x0b1a26, CGRect(x: 0, y: 0, width: w, height: h)); grad(c, [C(0x12303f, 0.9), C(0x0b1a26, 0)], [0, 1], CGPoint(x: 0, y: h), CGPoint(x: w*0.5, y: 0))
    c.saveGState(); c.move(to: CGPoint(x: w*0.50, y: 0)); c.addLine(to: CGPoint(x: w*0.70, y: h)); c.addLine(to: CGPoint(x: w, y: h)); c.addLine(to: CGPoint(x: w, y: 0)); c.clip(); grad(c, [C(0x0c57c9), C(0x2aa2ff), C(0x0a3f9d)], [0, 0.55, 1], CGPoint(x: w*0.5, y: 0), CGPoint(x: w, y: h))
    for i in 0..<16 { let x = w*(0.50+CGFloat(i)*0.036); c.move(to: CGPoint(x: x, y: 0)); c.addLine(to: CGPoint(x: x+w*0.2, y: h)); c.setStrokeColor(C(0xffffff, 0.10+0.12*R.f())); c.setLineWidth(R.r(2, 16)); c.strokePath() }
    for i in 0..<26 { let x = w*(0.72+0.011*CGFloat(i)); fill(c, 0x04265f, CGRect(x: x, y: 0, width: w*0.007, height: h*(0.12+0.38*R.f())), 0.55) }; c.restoreGState()
    text(c, "FINANCE", "AvenirNext-Heavy", CGRect(x: w*0.035, y: h*0.40, width: w*0.33, height: h*0.22), C(0x3fa7e8), keep: false); text(c, "SAFE", "AvenirNext-Heavy", CGRect(x: w*0.378, y: h*0.40, width: w*0.18, height: h*0.22), C(0xffffff), keep: false)
    text(c, "your money, asleep and sound", "AvenirNext-Medium", CGRect(x: w*0.037, y: h*0.22, width: w*0.40, height: h*0.10), C(0x9cc4dd), left: true); text(c, "4.10% SAVER", "AvenirNext-Bold", CGRect(x: w*0.74, y: h*0.62, width: w*0.22, height: h*0.16), C(0xffffff))
}
canvas("ticker", 8192, 192) { c, w, h in
    fill(c, 0x080406, CGRect(x: 0, y: 0, width: w, height: h)); let items = ["DOWNTOWN LOOP REOPENS MONDAY", "SUPERDRIP AW27 DROPS AT NOON", "GENERAL AVAILABILITY TODAY", "RAIN CLEARS BY FOUR", "NORTHBOUND FERRY ON TIME", "ADRIAN AMMEL LIVE AT THE NOCTURNE", "BAGEL INDEX UP 3 PTS"]
    let ps = items.map { join(glyphs($0, HEAVY, track: 18)) }; let s = h*0.60/glyphs("H", HEAVY)[0].boundingBoxOfPath.height, gap = w*0.0143; let tot = ps.reduce(0) { $0+$1.boundingBoxOfPath.width*s }+gap*2*CGFloat(ps.count), sx = s*(w-gap*2*CGFloat(ps.count))/(tot-gap*2*CGFloat(ps.count)); var x: CGFloat = 0
    for (i, p) in ps.enumerated() { let b = p.boundingBoxOfPath, bw = b.width*sx+gap*2; if i%2 == 1 { fill(c, 0xd0142a, CGRect(x: x, y: h*0.06, width: bw, height: h*0.88)) }
        c.addPath(moved(p, CGAffineTransform(a: sx, b: 0, c: 0, d: s, tx: x+gap-b.minX*sx, ty: h*0.20))); c.setFillColor(C(0xfff6ee)); c.fillPath(); x += bw }
}
// ------------------------------------------------------------ TRIPLE CHEESE wrap
let RED: UInt32 = 0xc9101d, CREAM: UInt32 = 0xf6e6cf
func burgerAd(_ c: CGContext, _ w: CGFloat, _ h: CGFloat, word: String, bg: UInt32, fg: UInt32, burger: Bool, flip: Bool = false) {
    fill(c, bg, CGRect(x: 0, y: 0, width: w, height: h)); glow(c, bg == RED ? 0xff3b36 : 0xffffff, 0.35, CGPoint(x: w*0.45, y: h*0.60), w*0.9); glow(c, 0x5a0008, bg == RED ? 0.35 : 0.08, CGPoint(x: w*0.5, y: 0), w*0.9)
    let n = 7, pit = h*0.1395, lh = pit*0.885
    for i in 0..<n { let t = i == 0 ? word : "CHEESE", y = h*0.988 - CGFloat(i+1)*pit + (pit-lh)/2
        let p = slabFit(t, CGRect(x: w*0.045, y: y, width: w*0.91, height: lh), fat: 34); c.saveGState(); c.setShadow(offset: CGSize(width: w*0.004, height: -w*0.005), blur: 2, color: C(bg == RED ? 0x7c0710 : 0xd9a58e, 0.9)); c.addPath(p); c.setFillColor(C(fg)); c.fillPath(); c.restoreGState() }
    if burger {
        let im = load("burger.png"), bw = w*1.00, bh = bw*CGFloat(im.height)/CGFloat(im.width), r = CGRect(x: -w*0.005, y: h*0.455-bh/2, width: bw, height: bh)
        c.saveGState(); if flip { c.translateBy(x: w, y: 0); c.scaleBy(x: -1, y: 1) }
        c.setShadow(offset: CGSize(width: 0, height: -w*0.018), blur: w*0.045, color: C(0x3a0004, 0.75)); c.draw(im, in: r); c.setShadow(offset: .zero, blur: 0, color: nil); c.draw(im, in: r); c.restoreGState()
    }
    let s = CGRect(x: w*0.78, y: h*0.012, width: w*0.19, height: w*0.19); _ = s
}
canvas("triple_ad", 2048, 4036) { c, w, h in burgerAd(c, w, h, word: "TRIPLE", bg: RED, fg: CREAM, burger: true); vinyl(c, w, h, sheet: w/5) }
canvas("double_ad", 2048, 4036) { c, w, h in burgerAd(c, w, h, word: "DOUBLE", bg: 0xf2c9b6, fg: RED, burger: true, flip: true); vinyl(c, w, h, sheet: w/5) }
canvas("wrap_ad", 2048, 2760) { c, w, h in
    fill(c, 0xf6d9c6, CGRect(x: 0, y: 0, width: w, height: h)); let rows = [("ONE", RED), ("MORE", RED), ("SLICE", RED)]
    for (i, r) in rows.enumerated() { c.addPath(slabFit(r.0, CGRect(x: w*0.06, y: h*(0.715-CGFloat(i)*0.255), width: w*0.88, height: h*0.225), fat: 30)); c.setFillColor(C(r.1)); c.fillPath() }
    fill(c, RED, CGRect(x: 0, y: 0, width: w, height: h*0.17)); text(c, "TRIPLE CHEESE  ·  OPEN LATE", "SuperClarendon-Bold", CGRect(x: w*0.06, y: h*0.055, width: w*0.88, height: h*0.06), C(CREAM)); vinyl(c, w, h, sheet: w/7)
}
// ------------------------------------------------------------ street level signs
canvas("vr", 1400, 980) { c, w, h in
    fill(c, 0x07090a, CGRect(x: 0, y: 0, width: w, height: h)); glow(c, 0x1d6a4c, 0.8, CGPoint(x: w*0.5, y: h*0.78), w*0.42); glow(c, 0x3a1466, 0.6, CGPoint(x: w*0.85, y: h*0.1), w*0.4)
    let a = glyphs("V", WIDE)[0], b = glyphs("R", WIDE)[0]; for (g, x) in [(a, 0.235), (b, 0.50)] { c.addPath(moved(g, fitT(g.boundingBoxOfPath, CGRect(x: w*x, y: h*0.30, width: w*0.28, height: h*0.36)))); c.setFillColor(C(0xffffff)); c.fillPath() }
    text(c, "STEP THROUGH", "AvenirNext-Bold", CGRect(x: w*0.2, y: h*0.76, width: w*0.6, height: h*0.065), C(0x5dffb0)); text(c, "HALL OF OTHER ROOMS  \u{2014}  FLOOR 2", "AvenirNext-Medium", CGRect(x: w*0.18, y: h*0.13, width: w*0.64, height: h*0.045), C(0xc9d4d0))
}
canvas("red_sign", 1400, 980) { c, w, h in
    grad(c, [C(0xd0163a), C(0x8f0a26)], [0, 1], CGPoint(x: 0, y: h), CGPoint(x: w, y: 0)); for i in 0..<9 { c.setStrokeColor(C(0xff7a90, 0.22)); c.setLineWidth(5); c.strokeEllipse(in: CGRect(x: w*0.62-CGFloat(i)*46, y: h*0.42-CGFloat(i)*46, width: CGFloat(i)*92+50, height: CGFloat(i)*92+50)) }
    text(c, "KK", "AvenirNext-HeavyItalic", CGRect(x: w*0.07, y: h*0.58, width: w*0.34, height: h*0.28), C(0xffffff), left: true); text(c, "KARAOKE KITCHEN", "AvenirNext-Bold", CGRect(x: w*0.07, y: h*0.42, width: w*0.5, height: h*0.07), C(0xffffff), left: true)
    text(c, "TUNES", "AvenirNext-Heavy", CGRect(x: w*0.60, y: h*0.13, width: w*0.33, height: h*0.13), C(0xffe0e6)); text(c, "till 4 am", "AvenirNext-MediumItalic", CGRect(x: w*0.07, y: h*0.12, width: w*0.22, height: h*0.09), C(0xffc3ce), left: true)
}
canvas("finance_blue", 2048, 720) { c, w, h in fill(c, 0x060910, CGRect(x: 0, y: 0, width: w, height: h)); glow(c, 0x0e2f9a, 0.6, CGPoint(x: w*0.5, y: h*0.5), w*0.5); text(c, "FINANCE", WIDE, CGRect(x: w*0.05, y: h*0.28, width: w*0.90, height: h*0.46), C(0x2f67ff), keep: false); text(c, "SAFE BRANCH 19  ·  WALK IN", "AvenirNext-DemiBold", CGRect(x: w*0.05, y: h*0.09, width: w*0.5, height: h*0.09), C(0x8fb0ff), left: true) }
canvas("blade", 512, 6828) { c, w, h in
    grad(c, [C(0x0d4cc4), C(0x1a6df0), C(0x0a3aa0)], [0, 0.45, 1], CGPoint(x: 0, y: h), CGPoint(x: w, y: 0)); c.setStrokeColor(C(0xffffff, 0.9)); c.setLineWidth(14); c.stroke(CGRect(x: 26, y: 26, width: w-52, height: h-52))
    let t = Array("SUPERDRIP"); for (i, ch) in t.enumerated() { let g = glyphs(String(ch), FUT)[0], b = g.boundingBoxOfPath, H = h*0.077, W = min(w*0.62, b.width*H/b.height*1.05); c.addPath(moved(g, fitT(b, CGRect(x: (w-W)/2, y: h*(0.90-CGFloat(i)*0.1035), width: W, height: H)))); c.setFillColor(C(0xffffff)); c.fillPath() }
}
canvas("superdrip_fascia", 3072, 640) { c, w, h in let f = load("fabric.png"); for i in 0..<3 { c.draw(f, in: CGRect(x: w*CGFloat(i)/3, y: -h*0.85, width: w/3+1, height: w/3*1.6875)) }; fill(c, 0x0a3fb0, CGRect(x: 0, y: 0, width: w, height: h), 0.55); vinyl(c, w, h, sheet: w/6, streak: 0.22) }
canvas("marquee", 2048, 400) { c, w, h in
    fill(c, 0x0a0b2a, CGRect(x: 0, y: 0, width: w, height: h)); fill(c, 0xf1ede2, CGRect(x: w*0.02, y: h*0.10, width: w*0.60, height: h*0.80)); for i in 0..<4 { fill(c, 0x9a9486, CGRect(x: w*0.02, y: h*(0.10+0.2*CGFloat(i+1)), width: w*0.60, height: 4), 0.5) }
    text(c, "ADRIAN AMMEL  LIVE  FRI SAT", "HelveticaNeue-CondensedBlack", CGRect(x: w*0.04, y: h*0.54, width: w*0.56, height: h*0.28), C(0x141414), keep: false); text(c, "THE LONG WAY DOWNTOWN  7 & 9:40", "HelveticaNeue-CondensedBlack", CGRect(x: w*0.04, y: h*0.17, width: w*0.56, height: h*0.26), C(0xb5121f), keep: false)
    text(c, "NOCTURNE", "AvenirNext-Heavy", CGRect(x: w*0.65, y: h*0.28, width: w*0.32, height: h*0.40), C(0xff3550))
}
// shop fascias atlas: 8 rows x 2048x256
let SH: [(String, String, UInt32, UInt32)] = [("NOON BAGELS", "SuperClarendon-Black", 0xf0c231, 0x3a1406), ("CORNER OPTICS", "AvenirNext-Bold", 0xf2f2ee, 0x0f2a4a), ("VAULT RECORDS", "HelveticaNeue-CondensedBlack", 0x14140f, 0xffe14a), ("LITTLE PALERMO PIZZA", "Rockwell-Bold", 0x0f5a34, 0xfdf6e0), ("CITY KEY & SHOE REPAIR", "HelveticaNeue-Bold", 0xb5121f, 0xffffff), ("GLASSHOUSE FLOWERS", "Didot-Bold", 0x214a3c, 0xf3e7d4), ("24 HR DELI  GROCERY  COFFEE", "HelveticaNeue-CondensedBlack", 0x123a9c, 0xfff200), ("HARBOUR NOODLE BAR", "AvenirNext-Heavy", 0xe25822, 0xfff5e6)]
canvas("shops", 2048, 2048) { c, w, h in let q = h/8; for (i, s) in SH.enumerated() { let y = h-CGFloat(i+1)*q; fill(c, s.2, CGRect(x: 0, y: y, width: w, height: q)); text(c, s.0, s.1, CGRect(x: w*0.06, y: y+q*0.24, width: w*0.88, height: q*0.52), C(s.3)); fill(c, s.3, CGRect(x: 0, y: y+q*0.05, width: w, height: 6), 0.6); fill(c, 0, CGRect(x: 0, y: y, width: w, height: 8), 0.5) } }
// screens inside the kiosk and shop windows
canvas("kiosk_screen", 1024, 1024) { c, w, h in grad(c, [C(0x0a2a3a), C(0x38d6d0), C(0xd8fff4)], [0, 0.6, 1], CGPoint(x: 0, y: 0), CGPoint(x: w*0.5, y: h)); for i in 0..<40 { c.setStrokeColor(C(0xffffff, 0.15*R.f())); c.setLineWidth(R.r(2, 22)); c.move(to: CGPoint(x: -50, y: CGFloat(i)*34)); c.addCurve(to: CGPoint(x: w+50, y: CGFloat(i)*34+200*R.f()), control1: CGPoint(x: w*0.3, y: CGFloat(i)*34+240), control2: CGPoint(x: w*0.6, y: CGFloat(i)*34-240)); c.strokePath() } }
// ------------------------------------------------------------ letter outlines for real channel letters
func outline(_ p: CGPath) -> [[[Double]]] {
    var o: [[[Double]]] = [], cur: [[Double]] = [], last = CGPoint.zero
    func add(_ q: CGPoint) { cur.append([Double(q.x)/1000, Double(q.y)/1000]); last = q }
    p.applyWithBlock { e in let q = e.pointee.points
        switch e.pointee.type {
        case .moveToPoint: if cur.count > 2 { o.append(cur) }; cur = []; add(q[0])
        case .addLineToPoint: add(q[0])
        case .addQuadCurveToPoint: let a = last; for k in 1...6 { let t = CGFloat(k)/6, u = 1-t; add(CGPoint(x: u*u*a.x+2*u*t*q[0].x+t*t*q[1].x, y: u*u*a.y+2*u*t*q[0].y+t*t*q[1].y)) }
        case .addCurveToPoint: let a = last; for k in 1...8 { let t = CGFloat(k)/8, u = 1-t; add(CGPoint(x: u*u*u*a.x+3*u*u*t*q[0].x+3*u*t*t*q[1].x+t*t*t*q[2].x, y: u*u*u*a.y+3*u*u*t*q[0].y+3*u*t*t*q[1].y+t*t*t*q[2].y)) }
        case .closeSubpath: if cur.count > 2 { if cur.first! == cur.last! { cur.removeLast() }; o.append(cur) }; cur = []
        @unknown default: break } }
    if cur.count > 2 { o.append(cur) }; return o
}
let words: [(String, String, String, CGFloat)] = [("superdrip", "SUPERDRIP", FUT, 90), ("kiosk", "MARLOWE HALL", "Futura-Medium", 160), ("plaza", "PLAZA CONCOURSE", "HelveticaNeue-Bold", 60)]
var dict: [String: Any] = [:]; for (k, t, f, tr) in words { dict[k] = glyphs(t, f, track: tr).map(outline) }
try! JSONSerialization.data(withJSONObject: dict).write(to: out.appendingPathComponent("letters.json"))
