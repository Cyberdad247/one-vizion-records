// Rhythm Booth — geometric path builders (Path2D). Only called in the browser.

export interface Pt {
    x: number;
    y: number;
}

function tracePolygon(p: Path2D, cx: number, cy: number, r: number, sides: number, rot: number): void {
    const n = Math.max(3, Math.round(sides));
    for (let i = 0; i < n; i++) {
        const a = rot + (i * Math.PI * 2) / n - Math.PI / 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
    }
    p.closePath();
}

function traceStarPolygon(p: Path2D, cx: number, cy: number, r: number, sides: number, rot: number): void {
    const n = Math.max(5, Math.round(sides));
    // 5 -> pentagram, 6 -> hexagram (two triangles), 7+ -> {n/3} star polygons.
    const useStep = n <= 6 ? 2 : 3;
    for (let i = 0; i <= n; i++) {
        const idx = (i * useStep) % n;
        const a = rot + (idx * Math.PI * 2) / n - Math.PI / 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
    }
    p.closePath();
}

function tracePointedStar(
    p: Path2D,
    cx: number,
    cy: number,
    r: number,
    points: number,
    rot: number,
    innerRatio = 0.45,
): void {
    const n = Math.max(3, Math.round(points));
    for (let i = 0; i < n * 2; i++) {
        const a = rot + (i * Math.PI) / n - Math.PI / 2;
        const rr = i % 2 === 0 ? r : r * innerRatio;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
    }
    p.closePath();
}

function traceFlower(p: Path2D, cx: number, cy: number, r: number, petals: number, rot: number): void {
    const k = Math.max(3, Math.round(petals));
    const steps = Math.max(96, k * 24);
    for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const rad = r * (0.46 + 0.54 * Math.abs(Math.cos((k * t) / 2)));
        const x = cx + Math.cos(t + rot) * rad;
        const y = cy + Math.sin(t + rot) * rad;
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
    }
    p.closePath();
}

function tracePetal(p: Path2D, cx: number, cy: number, r: number, rot: number): void {
    // A clean leaf / petal shape pointing up, rotated by rot.
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const pt = (x: number, y: number): Pt => ({ x: cx + x * cos - y * sin, y: cy + x * sin + y * cos });
    const top = pt(0, -r);
    const bottom = pt(0, r);
    const c1 = pt(0.82 * r, -0.48 * r);
    const c2 = pt(0.82 * r, 0.52 * r);
    const c3 = pt(-0.82 * r, 0.52 * r);
    const c4 = pt(-0.82 * r, -0.48 * r);
    p.moveTo(top.x, top.y);
    p.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, bottom.x, bottom.y);
    p.bezierCurveTo(c3.x, c3.y, c4.x, c4.y, top.x, top.y);
    p.closePath();
}

/** Tunnel gate outline. `theme` is a section theme, `sides` comes from the live phase. */
export function gatePath(
    theme: number,
    sides: number,
    cx: number,
    cy: number,
    r: number,
    rot: number,
    starGate: boolean,
): Path2D {
    const p = new Path2D();
    switch (theme) {
        case 0: // Crystal — polygon tunnel with star gates
            if (starGate) traceStarPolygon(p, cx, cy, r, sides, rot);
            else tracePolygon(p, cx, cy, r, sides, rot);
            break;
        case 1: // Orbit — circles
            p.arc(cx, cy, r, 0, Math.PI * 2);
            break;
        case 2: // Star — star-polygon gates
            traceStarPolygon(p, cx, cy, r, Math.max(5, sides), rot);
            break;
        case 3: // Bloom — flower-curve gates
            traceFlower(p, cx, cy, r, Math.max(4, sides + 1), rot);
            break;
        case 4: { // Cubic — square with a diamond drawn inside
            tracePolygon(p, cx, cy, r, 4, rot);
            tracePolygon(p, cx, cy, r * 0.6, 4, rot + Math.PI / 4);
            break;
        }
        default: { // Mandala — hexagon, circle and spokes
            tracePolygon(p, cx, cy, r, 6, rot);
            p.moveTo(cx + r * 0.68, cy);
            p.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
            for (let i = 0; i < 6; i++) {
                const a = rot + (i * Math.PI) / 3 - Math.PI / 2;
                p.moveTo(cx + Math.cos(a) * r * 0.68, cy + Math.sin(a) * r * 0.68);
                p.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
            }
            break;
        }
    }
    return p;
}

/** Bright corner points for polygon-based gates. */
export function gateGlowPoints(
    theme: number,
    sides: number,
    cx: number,
    cy: number,
    r: number,
    rot: number,
): Pt[] {
    const pts: Pt[] = [];
    let n: number;
    if (theme === 0) n = Math.max(3, Math.round(sides));
    else if (theme === 2) n = Math.max(5, Math.round(sides));
    else if (theme === 4) n = 4;
    else if (theme === 5) n = 6;
    else return pts;
    for (let i = 0; i < n; i++) {
        const a = rot + (i * Math.PI * 2) / n - Math.PI / 2;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return pts;
}

/** Lane note / hit-ring shape for a section theme. */
export function notePath(theme: number, lane: number, cx: number, cy: number, r: number, rot: number): Path2D {
    const p = new Path2D();
    switch (theme) {
        case 0: { // Crystal — original lane shapes
            switch (lane) {
                case 0: tracePolygon(p, cx, cy, r, 3, rot); break;
                case 1: tracePolygon(p, cx, cy, r, 4, rot + Math.PI / 4); break;
                case 2: tracePolygon(p, cx, cy, r, 5, rot); break;
                case 3: tracePolygon(p, cx, cy, r, 6, rot); break;
                default: tracePointedStar(p, cx, cy, r, 8, rot, 0.5); break;
            }
            break;
        }
        case 1: // Orbit — round notes
            p.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
            break;
        case 2: // Star — a different point count in each lane
            tracePointedStar(p, cx, cy, r, 5 + lane, rot, 0.47);
            break;
        case 3: // Bloom — petal notes
            tracePetal(p, cx, cy, r * 1.05, rot + Math.PI / 2);
            break;
        case 4: // Cubic — squares
            tracePolygon(p, cx, cy, r * 0.95, 4, rot + Math.PI / 4);
            break;
        default: // Mandala — hexagon notes
            tracePolygon(p, cx, cy, r, 6, rot);
            break;
    }
    return p;
}
