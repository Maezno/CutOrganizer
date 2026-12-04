//@target illustrator
/*
  Ordenar en mesas de acrilico.jsx
  --------------------------------
  Acomoda los objetos seleccionados en "mesas" (placas) de acrilico
  de 60 x 30 cm (editable) aprovechando al maximo el espacio, y calcula
  cuantas placas necesitas y el aprovechamiento.

  - Usa la caja contenedora (geometricBounds) de cada objeto seleccionado.
  - Algoritmo MaxRects con varias heuristicas + optimizacion aleatoria.
  - Opcional: rota 90 grados, duplica en lugar de mover, crea una mesa de
    trabajo por cada placa (para exportar cada una a su archivo de corte).
*/

var PT_CM = 72 / 2.54;
var PT_MM = 72 / 25.4;
var EPS = 0.001;

/* ===================== EMPAQUETADO (MaxRects) ===================== */

function newBin(w, h, minSide) {
    return { w: w, h: h, minSide: minSide, free: [{ x: 0, y: 0, w: w, h: h }], placed: [], used: 0 };
}

function containsRect(a, b) {
    return b.x >= a.x - EPS && b.y >= a.y - EPS &&
        b.x + b.w <= a.x + a.w + EPS && b.y + b.h <= a.y + a.h + EPS;
}

function pruneFree(list, minSide) {
    var cand = [], i, j, a, b, contained, out = [];
    for (i = 0; i < list.length; i++) {
        if (list[i].w >= minSide - EPS && list[i].h >= minSide - EPS) cand.push(list[i]);
    }
    for (i = 0; i < cand.length; i++) {
        a = cand[i];
        contained = false;
        for (j = 0; j < cand.length; j++) {
            if (i === j) continue;
            b = cand[j];
            if (containsRect(b, a)) {
                if (containsRect(a, b)) { if (j < i) { contained = true; break; } }
                else { contained = true; break; }
            }
        }
        if (!contained) out.push(a);
    }
    return out;
}

function splitFree(fr, r, out) {
    if (r.x >= fr.x + fr.w - EPS || r.x + r.w <= fr.x + EPS ||
        r.y >= fr.y + fr.h - EPS || r.y + r.h <= fr.y + EPS) {
        out.push(fr);
        return;
    }
    if (r.x > fr.x + EPS) out.push({ x: fr.x, y: fr.y, w: r.x - fr.x, h: fr.h });
    if (r.x + r.w < fr.x + fr.w - EPS) out.push({ x: r.x + r.w, y: fr.y, w: fr.x + fr.w - (r.x + r.w), h: fr.h });
    if (r.y > fr.y + EPS) out.push({ x: fr.x, y: fr.y, w: fr.w, h: r.y - fr.y });
    if (r.y + r.h < fr.y + fr.h - EPS) out.push({ x: fr.x, y: r.y + r.h, w: fr.w, h: fr.y + fr.h - (r.y + r.h) });
}

function consider(best, fr, w, h, rot, method) {
    var lw = fr.w - w, lh = fr.h - h, s1, s2;
    if (method === 0) { s1 = Math.min(lw, lh); s2 = Math.max(lw, lh); }        // best short side
    else if (method === 1) { s1 = Math.max(lw, lh); s2 = Math.min(lw, lh); }   // best long side
    else if (method === 2) { s1 = fr.w * fr.h - w * h; s2 = Math.min(lw, lh); } // best area
    else { s1 = fr.y + h; s2 = fr.x; }                                          // bottom-left
    if (best === null || s1 < best.s1 - 1e-9 || (Math.abs(s1 - best.s1) <= 1e-9 && s2 < best.s2)) {
        return { x: fr.x, y: fr.y, w: w, h: h, rot: rot, s1: s1, s2: s2 };
    }
    return best;
}

function findPosition(bin, w, h, allowRot, method) {
    var best = null, i, fr;
    for (i = 0; i < bin.free.length; i++) {
        fr = bin.free[i];
        if (w <= fr.w + EPS && h <= fr.h + EPS) best = consider(best, fr, w, h, false, method);
        if (allowRot && Math.abs(w - h) > EPS && h <= fr.w + EPS && w <= fr.h + EPS) {
            best = consider(best, fr, h, w, true, method);
        }
    }
    return best;
}

function commitPos(bin, pos, item) {
    var i, out = [];
    for (i = 0; i < bin.free.length; i++) splitFree(bin.free[i], pos, out);
    bin.free = pruneFree(out, bin.minSide);
    bin.placed.push({ id: item.id, x: pos.x, y: pos.y, w: pos.w, h: pos.h, rot: pos.rot });
    bin.used += item.ra;
}

function sortedOrder(items, mode, noise) {
    var arr = [], i, k, it, out = [];
    for (i = 0; i < items.length; i++) {
        it = items[i];
        if (mode === 0) k = it.w * it.h;
        else if (mode === 1) k = Math.max(it.w, it.h);
        else if (mode === 2) k = it.h;
        else if (mode === 3) k = it.w;
        else k = it.w + it.h;
        if (noise > 0) k = k * (1 + noise * (Math.random() * 2 - 1));
        arr.push({ i: i, k: k });
    }
    arr.sort(function (a, b) { return (b.k - a.k) || (a.i - b.i); });
    for (i = 0; i < arr.length; i++) out.push(arr[i].i);
    return out;
}

function runPack(items, binW, binH, minSide, allowRot, method, mode, noise) {
    var order = sortedOrder(items, mode, noise), bins = [], k, i, it, pos, b, placed;
    for (k = 0; k < order.length; k++) {
        it = items[order[k]];
        placed = false;
        for (i = 0; i < bins.length && !placed; i++) {
            pos = findPosition(bins[i], it.w, it.h, allowRot, method);
            if (pos) { commitPos(bins[i], pos, it); placed = true; }
        }
        if (!placed) {
            b = newBin(binW, binH, minSide);
            pos = findPosition(b, it.w, it.h, allowRot, method);
            if (pos) { commitPos(b, pos, it); bins.push(b); }
        }
    }
    return bins;
}

// true si a es mejor que b: menos mesas; a igual cantidad, la ultima mesa mas vacia
function betterPack(a, b) {
    if (b === null) return true;
    if (a.length !== b.length) return a.length < b.length;
    return a[a.length - 1].used < b[b.length - 1].used - 1e-6;
}

function optimizePack(items, binW, binH, allowRot, seconds, cb) {
    var minSide = Infinity, i, totalArea = 0, best = null, bins, s, m, n = 0, tEnd, lower;
    for (i = 0; i < items.length; i++) {
        minSide = Math.min(minSide, items[i].w, items[i].h);
        totalArea += items[i].ra;
    }
    if (minSide < EPS) minSide = EPS;
    for (s = 0; s < 5; s++) {
        for (m = 0; m < 4; m++) {
            bins = runPack(items, binW, binH, minSide, allowRot, m, s, 0);
            n++;
            if (betterPack(bins, best)) best = bins;
            if (cb) cb(n, best.length);
        }
    }
    lower = Math.ceil(totalArea / (binW * binH) - 1e-9);
    tEnd = new Date().getTime() + seconds * 1000;
    while (seconds > 0 && best.length > lower && new Date().getTime() < tEnd) {
        m = Math.floor(Math.random() * 4);
        s = Math.floor(Math.random() * 5);
        bins = runPack(items, binW, binH, minSide, allowRot, m, s, 0.05 + Math.random() * 0.35);
        n++;
        if (betterPack(bins, best)) best = bins;
        if (cb && n % 5 === 0) cb(n, best.length);
    }
    return best;
}

/* ===================== INTERFAZ ===================== */

function num(s, def) {
    var v = parseFloat(String(s).replace(",", "."));
    return isNaN(v) ? def : v;
}

function askOptions() {
    var w = new Window("dialog", "Ordenar en mesas de acrílico (v3)");
    w.orientation = "column";
    w.alignChildren = "fill";

    var p1 = w.add("panel", undefined, "Mesa (placa de acrílico)");
    p1.alignChildren = "left";
    var g1 = p1.add("group");
    g1.add("statictext", undefined, "Ancho (cm):");
    var eW = g1.add("edittext", undefined, "60"); eW.characters = 6;
    g1.add("statictext", undefined, "Alto (cm):");
    var eH = g1.add("edittext", undefined, "30"); eH.characters = 6;

    var p2 = w.add("panel", undefined, "Separaciones");
    p2.alignChildren = "left";
    var g2 = p2.add("group");
    g2.add("statictext", undefined, "Margen del borde (mm):");
    var eM = g2.add("edittext", undefined, "5"); eM.characters = 5;
    var g3 = p2.add("group");
    g3.add("statictext", undefined, "Separación entre piezas (mm):");
    var eS = g3.add("edittext", undefined, "3"); eS.characters = 5;

    var p3 = w.add("panel", undefined, "Opciones");
    p3.alignChildren = "left";
    var cRot = p3.add("checkbox", undefined, "Permitir rotar piezas 90°");
    cRot.value = true;
    var cDup = p3.add("checkbox", undefined, "Duplicar (conservar los objetos originales)");
    cDup.value = true;
    var cAb = p3.add("checkbox", undefined, "Crear una mesa de trabajo por cada mesa");
    cAb.value = true;
    var g4 = p3.add("group");
    g4.add("statictext", undefined, "Optimización extra (segundos):");
    var eT = g4.add("edittext", undefined, "5"); eT.characters = 4;

    var bg = w.add("group");
    bg.alignment = "right";
    bg.add("button", undefined, "Ordenar", { name: "ok" });
    bg.add("button", undefined, "Cancelar", { name: "cancel" });

    if (w.show() !== 1) return null;

    var o = {
        W: num(eW.text, 60) * PT_CM,
        H: num(eH.text, 30) * PT_CM,
        margin: Math.max(0, num(eM.text, 5)) * PT_MM,
        gap: Math.max(0, num(eS.text, 3)) * PT_MM,
        rot: cRot.value,
        dup: cDup.value,
        artboards: cAb.value,
        seconds: Math.max(0, num(eT.text, 5))
    };
    if (o.W <= 0 || o.H <= 0 || o.W - 2 * o.margin <= 0 || o.H - 2 * o.margin <= 0) {
        alert("Las medidas de la mesa y el margen no son válidas.");
        return null;
    }
    return o;
}

function showReport(txt) {
    var w = new Window("dialog", "Resultado");
    var t = w.add("edittext", undefined, txt, { multiline: true, readonly: true });
    t.preferredSize = [460, 300];
    w.add("button", undefined, "Cerrar", { name: "ok" });
    w.show();
}

/* ===================== ILLUSTRATOR ===================== */

function makeColor(doc, r, g, b, c, m, y, k) {
    var col;
    if (doc.documentColorSpace === DocumentColorSpace.CMYK) {
        col = new CMYKColor(); col.cyan = c; col.magenta = m; col.yellow = y; col.black = k;
    } else {
        col = new RGBColor(); col.red = r; col.green = g; col.blue = b;
    }
    return col;
}

function fmt(n, d) {
    var p = Math.pow(10, d);
    return String(Math.round(n * p) / p);
}

var STEP = "";

function processDoc(doc, sel, o) {
    var items = [], tooBig = [], i, b, it, rw, rh, UP;
    var innerW = o.W - 2 * o.margin, innerH = o.H - 2 * o.margin;
    var binW = innerW + o.gap, binH = innerH + o.gap;
    var selRight = -Infinity;

    UP = (doc.artboards[0].artboardRect[1] >= doc.artboards[0].artboardRect[3]) ? 1 : -1;

    for (i = 0; i < sel.length; i++) {
        try {
            b = sel[i].geometricBounds;
        } catch (e) { continue; }
        rw = Math.abs(b[2] - b[0]);
        rh = Math.abs(b[1] - b[3]);
        selRight = Math.max(selRight, Math.max(b[0], b[2]));
        it = { id: items.length, obj: sel[i], rw: rw, rh: rh, w: rw + o.gap, h: rh + o.gap, ra: rw * rh };
        if ((rw <= innerW + EPS && rh <= innerH + EPS) ||
            (o.rot && rh <= innerW + EPS && rw <= innerH + EPS)) {
            items.push(it);
        } else {
            tooBig.push(it.obj);
        }
    }
    if (items.length === 0) {
        alert("Ningún objeto entra en una mesa de esa medida.");
        return;
    }

    // Reasignar ids tras filtrar
    for (i = 0; i < items.length; i++) items[i].id = i;

    var pw = new Window("palette", "Calculando…");
    var st = pw.add("statictext", undefined, "Calculando acomodo…                              ");
    pw.show();
    pw.update();

    var bins = optimizePack(items, binW, binH, o.rot, o.seconds, function (n, nb) {
        st.text = "Intentos: " + n + "  |  mesas: " + nb;
        pw.update();
    });
    pw.close();

    // Origen de las mesas: a la derecha de todo
    var maxRight = selRight, ar;
    for (i = 0; i < doc.artboards.length; i++) {
        ar = doc.artboards[i].artboardRect;
        maxRight = Math.max(maxRight, Math.max(ar[0], ar[2]));
    }
    var startLeft = maxRight + 5 * PT_CM;
    var startTop = doc.artboards[0].artboardRect[1];
    var gapT = 3 * PT_CM, labelSpace = 2 * PT_CM;
    // El lienzo de Illustrator mide ~16383 pt (+-8191 desde el centro): ajustar columnas
    var perRow = Math.floor((8000 - startLeft + gapT) / (o.W + gapT));
    if (perRow < 1) perRow = 1;
    if (perRow > 5) perRow = 5;

    var layGuide = doc.layers.add();
    layGuide.name = "Mesas (guía)";
    var layPieces = doc.layers.add();
    layPieces.name = "Piezas en mesas";
    try { layGuide.printable = false; } catch (e1) { }

    var strokeCol = makeColor(doc, 0, 160, 255, 100, 0, 0, 0);
    var blackCol = makeColor(doc, 0, 0, 0, 0, 0, 0, 100);

    var canAb = o.artboards && (doc.artboards.length + bins.length <= 100);
    var lines = [], bi, pj, bin, p, col, row, tl, tt, rect, tf, src, copy, gb, pct, totalUsed = 0;
    var maxX, maxY, abFail = false;

    for (bi = 0; bi < bins.length; bi++) {
        bin = bins[bi];
        col = bi % perRow;
        row = Math.floor(bi / perRow);
        tl = startLeft + col * (o.W + gapT);
        tt = startTop - UP * row * (o.H + gapT + labelSpace);

        STEP = "crear rectángulo de la mesa " + (bi + 1);
        rect = layGuide.pathItems.rectangle(tt, tl, o.W, o.H);
        rect.filled = false;
        rect.stroked = true;
        rect.strokeWidth = 0.75;
        try { rect.strokeColor = strokeCol; } catch (eC) { }
        rect.name = "Mesa " + (bi + 1);

        pct = bin.used / (o.W * o.H) * 100;
        totalUsed += bin.used;

        STEP = "crear etiqueta de la mesa " + (bi + 1);
        try {
            tf = layGuide.textFrames.add();
            tf.contents = "Mesa " + (bi + 1) + "  -  " + bin.placed.length + " piezas  -  " + fmt(pct, 1) + "%";
            tf.textRange.characterAttributes.size = 18;
            try { tf.textRange.characterAttributes.fillColor = blackCol; } catch (eF) { }
            tf.position = [tl, tt + UP * 30];
        } catch (eT) { }

        STEP = "crear mesa de trabajo " + (bi + 1);
        if (canAb) {
            try {
                var abd = doc.artboards.add([tl, tt, tl + o.W, tt - UP * o.H]);
                abd.name = "Mesa " + (bi + 1);
            } catch (eAb) {
                canAb = false;
                abFail = true;
            }
        }

        maxX = 0; maxY = 0;
        for (pj = 0; pj < bin.placed.length; pj++) {
            p = bin.placed[pj];
            STEP = "mover pieza (mesa " + (bi + 1) + ", pieza " + (pj + 1) + ")";
            src = items[p.id].obj;
            if (o.dup) {
                copy = src.duplicate(layPieces, ElementPlacement.PLACEATEND);
            } else {
                src.move(layPieces, ElementPlacement.PLACEATEND);
                copy = src;
            }
            if (p.rot) copy.rotate(90, true, true, true, true, Transformation.CENTER);
            gb = copy.geometricBounds;
            copy.translate((tl + o.margin + p.x) - gb[0], (tt - UP * (o.margin + p.y)) - gb[1]);
            maxX = Math.max(maxX, p.x + p.w - o.gap);
            maxY = Math.max(maxY, p.y + p.h - o.gap);
        }

        lines.push("Mesa " + (bi + 1) + ": " + bin.placed.length + " piezas, " + fmt(pct, 1) + "% ocupada" +
            (bi === bins.length - 1 ? "  (usa " + fmt((maxX + o.margin) / PT_CM, 1) + " x " + fmt((maxY + o.margin) / PT_CM, 1) + " cm aprox.)" : ""));
    }

    // Selección final
    try { doc.selection = null; } catch (e2) { }
    if (tooBig.length > 0) {
        try { doc.selection = tooBig; } catch (e3) { }
    }
    app.redraw();

    var wcm = o.W / PT_CM, hcm = o.H / PT_CM;
    var plateM2 = bins.length * wcm * hcm / 10000;
    var piecesCm2 = totalUsed / (PT_CM * PT_CM);
    var rep = [];
    rep.push("Mesas de " + fmt(wcm, 1) + " x " + fmt(hcm, 1) + " cm necesarias: " + bins.length);
    rep.push("Acrílico total: " + fmt(plateM2, 3) + " m²");
    rep.push("Piezas ordenadas: " + items.length + (o.dup ? " (duplicadas)" : " (movidas)"));
    rep.push("Área de piezas (cajas contenedoras): " + fmt(piecesCm2, 0) + " cm²");
    rep.push("Aprovechamiento global: " + fmt(totalUsed / (bins.length * o.W * o.H) * 100, 1) + "%");
    rep.push("Margen borde: " + fmt(o.margin / PT_MM, 1) + " mm | Separación: " + fmt(o.gap / PT_MM, 1) + " mm");
    if (tooBig.length > 0) {
        rep.push("");
        rep.push("ATENCIÓN: " + tooBig.length + " objeto(s) no entran en la mesa. Quedaron sin mover y seleccionados.");
    }
    if (o.artboards && !canAb) {
        rep.push("");
        rep.push(abFail ? "Algunas mesas de trabajo no se pudieron crear (las mesas quedaron fuera del lienzo de Illustrator). Mové el arte hacia el centro del lienzo o usá menos mesas por corrida." : "No se crearon mesas de trabajo (superaría el límite de 100).");
    }
    rep.push("");
    rep.push("El aprovechamiento se mide con la caja contenedora de cada pieza, por lo que el uso real de material es algo menor en piezas irregulares.");
    rep.push("");
    var maxLines = Math.min(lines.length, 60);
    for (i = 0; i < maxLines; i++) rep.push(lines[i]);
    if (lines.length > maxLines) rep.push("… y " + (lines.length - maxLines) + " mesas más");

    showReport(rep.join("\r"));
}

function main() {
    if (app.documents.length === 0) {
        alert("Abrí un documento y seleccioná los objetos a ordenar.");
        return;
    }
    var doc = app.activeDocument;
    var sel = doc.selection;
    if (!sel || typeof sel === "string" || sel.length === 0) {
        alert("Seleccioná los objetos de corte que querés ordenar.");
        return;
    }
    var o = askOptions();
    if (!o) return;

    var oldCS = null;
    try {
        oldCS = app.coordinateSystem;
        app.coordinateSystem = CoordinateSystem.DOCUMENTCOORDINATESYSTEM;
    } catch (e) { }

    try {
        processDoc(doc, sel, o);
    } catch (err) {
        alert("Error: " + err + (err.line ? " (línea " + err.line + ")" : "") + "\nPaso: " + STEP);
    }

    if (oldCS !== null) {
        try { app.coordinateSystem = oldCS; } catch (e4) { }
    }
}

if (typeof app !== "undefined" && typeof Window !== "undefined") {
    main();
}
