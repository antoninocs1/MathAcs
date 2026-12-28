// Estatística descritiva: dados brutos (rol, medidas, distribuição de frequências pela regra de Sturges,
// histograma, assimetria, curtose, regra empírica, intervalo de confiança e capacidade do processo),
// tabela de frequências já pronta (classes ou valores) e comparação da dispersão pelo coeficiente de variação.
// Também exporta funções estatísticas comuns (M.est) usadas pela correlação e pela probabilidade.
(() => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    const { Frac } = M;

    // ==================== Funções estatísticas (M.est) ====================

    const soma = (a) => a.reduce((s, v) => s + v, 0);

    /** Lê uma lista de números separados por espaço, ponto e vírgula, tabulação ou quebra de linha. */
    const lerLista = (txt) => {
        const partes = String(txt ?? "").trim().split(/[\s;]+/).filter(Boolean);
        const vals = [], ruins = [];
        let dec = 0;
        partes.forEach((p) => {
            const f = Frac.parse(p);
            if (!f) { ruins.push(p); return; }
            vals.push(f.toNumber());
            const m = /[.,](\d+)$/.exec(p);
            if (m && !p.includes("/")) dec = Math.max(dec, m[1].length);
        });
        return { vals, ruins, dec };
    };

    /** Quantil de ordem p: posição (n − 1)·p no rol (contando do 0), interpolando entre os vizinhos. */
    const quantil = (ord, p) => {
        const pos = (ord.length - 1) * p;
        const lo = Math.floor(pos);
        const hi = Math.min(lo + 1, ord.length - 1);
        return ord[lo] + (ord[hi] - ord[lo]) * (pos - lo);
    };

    const descritiva = (xs) => {
        const n = xs.length;
        const ord = [...xs].sort((a, b) => a - b);
        const total = soma(xs);
        const media = total / n;
        const sq = soma(xs.map((x) => (x - media) ** 2));
        const varA = n > 1 ? sq / (n - 1) : NaN;
        const varP = sq / n;
        const s = Math.sqrt(varA), sigma = Math.sqrt(varP);
        const freq = new Map();
        xs.forEach((x) => freq.set(x, (freq.get(x) || 0) + 1));
        const maxF = Math.max(...freq.values());
        const modas = maxF > 1 ? [...freq].filter(([, f]) => f === maxF).map(([x]) => x).sort((a, b) => a - b) : [];
        const pos = xs.every((x) => x > 0);
        const m3 = soma(xs.map((x) => ((x - media) / s) ** 3));
        const m4 = soma(xs.map((x) => ((x - media) / s) ** 4));
        const mediana = quantil(ord, 0.5);
        const Q1 = quantil(ord, 0.25), Q3 = quantil(ord, 0.75);
        const P10 = quantil(ord, 0.1), P90 = quantil(ord, 0.9);
        return {
            n, ord, total, media, mediana, modas, maxF,
            min: ord[0], max: ord[n - 1], at: ord[n - 1] - ord[0],
            geo: pos ? Math.exp(soma(xs.map(Math.log)) / n) : NaN,
            harm: pos ? n / soma(xs.map((x) => 1 / x)) : NaN,
            varA, varP, s, sigma,
            dam: soma(xs.map((x) => Math.abs(x - media))) / n,
            cv: (s / media) * 100,
            ep: s / Math.sqrt(n),
            Q1, Q3, P10, P90,
            pearson: (3 * (media - mediana)) / s,
            skew: n > 2 ? (n / ((n - 1) * (n - 2))) * m3 : NaN,
            kurt: n > 3 ? ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * m4 - (3 * (n - 1) ** 2) / ((n - 2) * (n - 3)) : NaN,
            kPerc: P90 !== P10 ? (Q3 - Q1) / (2 * (P90 - P10)) : NaN,
        };
    };

    // ----- Distribuição normal -----
    const LN_RAIZ_2PI = 0.91893853320467274178;
    const normPdf = (z) => Math.exp(-0.5 * z * z - LN_RAIZ_2PI);
    /** Cauda superior 1 − Φ(x) para x ≥ 0 (série de Marsaglia perto do centro, fração contínua na cauda). */
    const caudaSup = (x) => {
        if (x > 38) return 0;
        if (x < 3) {
            let s = x, t = 0, b = x, i = 1;
            const q = x * x;
            while (s !== t) s = (t = s) + (b *= q / (i += 2));
            return 0.5 - s * Math.exp(-0.5 * q - LN_RAIZ_2PI);
        }
        let t = x;
        for (let k = 120; k >= 1; k--) t = x + k / t;
        return normPdf(x) / t;
    };
    const normCdf = (z) => (Number.isNaN(z) ? NaN : z >= 0 ? 1 - caudaSup(z) : caudaSup(-z));

    /** Inversa da normal padrão (algoritmo de Acklam com um passo de Halley). */
    const normInv = (p) => {
        if (!(p > 0 && p < 1)) return p === 0 ? -Infinity : p === 1 ? Infinity : NaN;
        const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
        const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
        const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
        const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
        const pl = 0.02425;
        let x;
        if (p < pl) {
            const q = Math.sqrt(-2 * Math.log(p));
            x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
        } else if (p <= 1 - pl) {
            const q = p - 0.5, r = q * q;
            x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
        } else {
            const q = Math.sqrt(-2 * Math.log(1 - p));
            x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
        }
        const e = normCdf(x) - p;
        const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
        return x - u / (1 + (x * u) / 2);
    };

    // ----- t de Student (função beta incompleta) -----
    const lgamma = (z) => {
        const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
        let x = z, y = z, tmp = x + 5.5;
        tmp -= (x + 0.5) * Math.log(tmp);
        let ser = 1.000000000190015;
        g.forEach((v) => (ser += v / ++y));
        return -tmp + Math.log((2.5066282746310005 * ser) / x);
    };
    const betacf = (a, b, x) => {
        const FPMIN = 1e-300;
        let c = 1, d = 1 - ((a + b) * x) / (a + 1);
        if (Math.abs(d) < FPMIN) d = FPMIN;
        d = 1 / d;
        let h = d;
        for (let m = 1; m <= 300; m++) {
            const m2 = 2 * m;
            let aa = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
            d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
            c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
            d = 1 / d; h *= d * c;
            aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
            d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
            c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
            d = 1 / d;
            const del = d * c;
            h *= del;
            if (Math.abs(del - 1) < 1e-15) break;
        }
        return h;
    };
    const betai = (a, b, x) => {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
        return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
    };
    const tCdf = (t, df) => {
        const p = 0.5 * betai(df / 2, 0.5, df / (df + t * t));
        return t > 0 ? 1 - p : p;
    };
    const tInv = (p, df) => {
        let lo = -1e4, hi = 1e4;
        for (let i = 0; i < 200; i++) {
            const mid = (lo + hi) / 2;
            if (tCdf(mid, df) < p) lo = mid; else hi = mid;
        }
        return (lo + hi) / 2;
    };

    // ----- Classificações -----
    const classeCV = (cv) => (!Number.isFinite(cv) ? "—" : Math.abs(cv) <= 15 ? "baixa dispersão (dados homogêneos)" : Math.abs(cv) <= 30 ? "média dispersão" : "alta dispersão (dados heterogêneos)");
    const classeAssim = (as) => {
        if (!Number.isFinite(as)) return "—";
        const a = Math.abs(as);
        if (a < 0.15) return "simétrica";
        return `assimétrica ${as > 0 ? "positiva (cauda à direita)" : "negativa (cauda à esquerda)"}, ${a < 1 ? "moderada" : "forte"}`;
    };
    const classeCurtPerc = (k) => (!Number.isFinite(k) ? "—" : Math.abs(k - 0.263) < 0.005 ? "mesocúrtica (como a normal)" : k > 0.263 ? "platicúrtica (achatada)" : "leptocúrtica (alongada)");

    // ----- Gráfico de barras (histograma) com polígono de frequências -----
    const niceStep = (range, alvo = 6) => {
        const raw = range / alvo;
        const p = 10 ** Math.floor(Math.log10(raw || 1));
        const m = raw / p;
        return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
    };
    const tickTxt = (v) => M.fmtTxt(Number(v.toPrecision(8)), 6);

    /**
     * barras({ itens: [{ a, b, v, rot }], poligono, rotY, w, h })
     * Cada barra vai de a até b (no eixo x) com altura v. "rot" é o rótulo do eixo x no centro (dados discretos);
     * sem rot, os limites a e b viram as marcas do eixo (classes).
     */
    const barras = ({ itens, poligono = false, rotY = "fi", w = 640, h = 320, destaque = null }) => {
        if (!itens.length) return "";
        const larg = itens[0].b - itens[0].a;
        let xmin = itens[0].a, xmax = itens[itens.length - 1].b;
        if (poligono) { xmin -= larg; xmax += larg; }
        const vmax = Math.max(...itens.map((i) => i.v)) || 1;
        const stY = niceStep(vmax, 5);
        const ymax = Math.ceil((vmax * 1.08) / stY) * stY;
        const L = 46, R = 12, T = 26, B = 34;
        const sx = (x) => L + ((x - xmin) / (xmax - xmin)) * (w - L - R);
        const sy = (y) => T + ((ymax - y) / ymax) * (h - T - B);
        let g = "";
        for (let y = 0; y <= ymax + 1e-9; y += stY) {
            g += `<line class="pl-grid" x1="${L}" x2="${w - R}" y1="${sy(y)}" y2="${sy(y)}"/><text class="pl-tick" x="${L - 6}" y="${sy(y) + 4}" text-anchor="end">${tickTxt(y)}</text>`;
        }
        const pulo = Math.ceil(itens.length / 12);
        itens.forEach((it, i) => {
            const x0 = sx(it.a), x1 = sx(it.b);
            const cls = destaque && destaque(it, i) ? "pl-bar hl" : "pl-bar";
            g += `<rect class="${cls}" x="${x0 + (it.rot === undefined ? 0 : 0)}" y="${sy(it.v)}" width="${Math.max(1, x1 - x0)}" height="${sy(0) - sy(it.v)}"><title>${M.esc(it.tit || "")}</title></rect>`;
            if (it.v > 0) g += `<text class="pl-tick pl-bar-v" x="${(x0 + x1) / 2}" y="${sy(it.v) - 4}" text-anchor="middle">${tickTxt(it.v)}</text>`;
            if (it.rot !== undefined) {
                if (i % pulo === 0) g += `<text class="pl-tick" x="${(x0 + x1) / 2}" y="${h - B + 16}" text-anchor="middle">${M.esc(it.rot)}</text>`;
            } else {
                if (i % pulo === 0) g += `<text class="pl-tick" x="${x0}" y="${h - B + 16}" text-anchor="middle">${tickTxt(it.a)}</text>`;
                if (i === itens.length - 1) g += `<text class="pl-tick" x="${x1}" y="${h - B + 16}" text-anchor="middle">${tickTxt(it.b)}</text>`;
            }
        });
        if (poligono) {
            const pts = [[xmin + larg / 2, 0], ...itens.map((it) => [(it.a + it.b) / 2, it.v]), [xmax - larg / 2, 0]];
            g += `<polyline class="pl-poly" points="${pts.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ")}"/>`;
            pts.forEach(([x, y]) => (g += `<circle class="pl-poly-pt" cx="${sx(x)}" cy="${sy(y)}" r="3"/>`));
        }
        g += `<line class="pl-axis" x1="${L}" x2="${w - R}" y1="${sy(0)}" y2="${sy(0)}"/>`;
        g += `<text class="pl-tick" x="${L}" y="${T - 12}" text-anchor="start">${M.esc(rotY)}</text>`;
        return `<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="Histograma">${g}</svg>`;
    };

    // ----- Dados agrupados -----
    /**
     * linhas: classes [{ li, Li, f }] ou valores [{ x, f }] (discreto = true).
     * Calcula como numa tabela: ponto médio xi, xi·fi, log, fi/xi, desvios, Fac, separatrizes e modas.
     */
    const agrupada = (linhas, discreto) => {
        const L = linhas.map((r) => ({ ...r, xi: discreto ? r.x : (r.li + r.Li) / 2, h: discreto ? 0 : r.Li - r.li }));
        const N = soma(L.map((r) => r.f));
        let fac = 0;
        L.forEach((r) => { r.fant = fac; fac += r.f; r.fac = fac; r.fr = r.f / N; r.frac = fac / N; });
        const media = soma(L.map((r) => r.xi * r.f)) / N;
        L.forEach((r) => {
            r.xf = r.xi * r.f;
            r.logf = r.xi > 0 ? Math.log10(r.xi) * r.f : NaN;
            r.fx = r.xi !== 0 ? r.f / r.xi : NaN;
            r.d2 = (r.xi - media) ** 2 * r.f;
            r.d1 = Math.abs(r.xi - media) * r.f;
        });
        const usados = L.filter((r) => r.f > 0);
        const pos = usados.every((r) => r.xi > 0);
        const sd2 = soma(L.map((r) => r.d2));
        const varP = sd2 / N, varA = N > 1 ? sd2 / (N - 1) : NaN;
        // k-ésimo elemento (1 = menor) da série agrupada por valores
        const elem = (k) => (L.find((r) => r.fac >= k) || L[L.length - 1]).xi;
        // separatriz de ordem p (0–1)
        const sep = (p) => {
            if (discreto) {
                const pos2 = (N - 1) * p;
                const lo = Math.floor(pos2);
                return elem(lo + 1) + (elem(Math.min(lo + 2, N)) - elem(lo + 1)) * (pos2 - lo);
            }
            const alvo = p * N;
            const r = L.find((c) => c.fac >= alvo && c.f > 0) || L[L.length - 1];
            return r.li + ((alvo - r.fant) / r.f) * r.h;
        };
        const mediana = discreto ? (N % 2 ? elem((N + 1) / 2) : (elem(N / 2) + elem(N / 2 + 1)) / 2) : sep(0.5);
        const maxF = Math.max(...L.map((r) => r.f));
        const iModal = L.findIndex((r) => r.f === maxF);
        const modais = L.filter((r) => r.f === maxF);
        let czuber = NaN;
        if (!discreto) {
            const r = L[iModal];
            const d1 = r.f - (L[iModal - 1]?.f ?? 0), d2 = r.f - (L[iModal + 1]?.f ?? 0);
            czuber = d1 + d2 > 0 ? r.li + (d1 / (d1 + d2)) * r.h : r.xi;
        }
        const s = Math.sqrt(varA);
        return {
            L, N, discreto, media, mediana, iModal, modais, czuber,
            modaBruta: L[iModal].xi,
            geo: pos ? 10 ** (soma(usados.map((r) => r.logf)) / N) : NaN,
            harm: pos ? N / soma(usados.map((r) => r.fx)) : NaN,
            varP, varA, sigma: Math.sqrt(varP), s,
            dam: soma(L.map((r) => r.d1)) / N,
            cv: (s / media) * 100,
            Q1: sep(0.25), Q3: sep(0.75), P10: sep(0.1), P90: sep(0.9),
            sep,
            somas: { xf: soma(L.map((r) => r.xf)), logf: soma(usados.map((r) => r.logf)), fx: soma(usados.map((r) => r.fx)), d2: sd2, d1: soma(L.map((r) => r.d1)) },
        };
    };

    M.est = { soma, lerLista, quantil, descritiva, normPdf, normCdf, normInv, tCdf, tInv, lgamma, betai, barras, niceStep, agrupada, classeCV, classeAssim };

    // ==================== Página Estatística ====================
    M.aoCarregar("estatistica", () => {
        const card = M.card;
        const casas = () => Number($(aba === "tabela" ? "et-casas" : "es-casas").value);
        const fx = (x, c = casas()) => (Number.isFinite(x) ? M.fmt(x, c) : "—");

        const EXEMPLOS = {
            ex1: "11,5 5,7 3,6 5,2 12,1 5,4 3,4 5,5 9,9 5,2 20,6 5,1 9,3 5,1 25,5 5 7,8 4,9 13,8 5,2 6,2 10,7 12,6 4,8 6,6 15,2 13,1 4,1 7 8,5 8,9 3,8 13,4 4,2 8,2 3,7 17,1 4 10,7 3,6 5,6 13,8 7,6 3,6 9,3 3,9 14,2 3,6",
            ex2: "2 1 2 4 0 1 3 2 0 5 3 3 1 3 2 4 7 0 2 3 0 4 2 1 3 1 1 3 4 1 2 3 2 2 8 4 5 1 3 1 5 0 2 3 2 1 0 6 4 2 1 6 0 3 3 3 6 1 2 3",
            ex3: "14 12 13 11 12 13 16 14 14 15 17 14 11 13 14 15 13 12 14 13 14 13 15 16 12 12",
            tracao: "64 78 66 82 74 103 78 86 103 87 73 95 82 89 73 92 85 80 81 90 78 86 78 101 85 98 75 73 90 86 86 84 86 76 76 83 103 86 84 85 76 80 92 102 73 87 70 85 79 93 82 90 83 81 85 72 81 96 81 85 68 96 86 70 72 74 84 99 81 89 71 73 63 105 74 98 78 78 83 96 95 94 88 62 91 83 98 93 83 76 94 75 76 95 108 98 71 92 72 73",
            ex6: "26 17 12 22 16 14 10 5 32 15 13 22 19 57 15 21 43 29 26 2 18 46 11 14 12 8 39 27 20 13",
            energia: "126 146 130 121 184 178 219 184 156 181 187 143",
            prova: "122,2 127,5 130,4 131,8 132,7 133,2 134 134,7 135,2 135,7 135,9 136,6 137,8 138,4 139,1 140,9 143,6 124,2 127,9 130,8 132,3 132,9 133,3 134 134,7 135,2 135,8 136 136,8 137,8 138,4 139,5 140,9 143,8 124,3 128,6 131,3 132,4 133 133,3 134 134,7 135,3 135,8 136 136,9 137,8 138,4 139,6 141,2 143,8 125,6 128,8 131,4 132,4 133,1 133,5 134,1 134,8 135,3 135,8 136,1 136,9 137,9 138,5 139,8 141,4 143,9 126,3 129 131,4 132,5 133,1 133,5 134,2 134,8 135,4 135,8 136,2 137 137,9 138,5 139,8 141,5 144,1 126,5 129,2 131,5 132,5 133,1 133,5 134,3 134,8 135,5 135,8 136,2 137,1 138,2 138,6 140 141,6 144,5 126,5 129,4 131,6 132,5 133,1 133,8 134,4 134,9 133,5 135,9 136,3 137,2 138,2 138,7 140 142,9 144,5 127,2 129,6 131,6 132,5 133,2 133,9 134,4 134,9 135,6 135,9 136,4 137,6 138,3 138,7 140,7 143,4 147,7 127,3 130,2 131,8 132,6 133,2 134 134 134,6 135,2 135,6 135,9 136,4 137,6 138,3 139 140,7 147,7",
        };
        const EX_TABELA = {
            lotes: { tipo: "classes", linhas: [[300, 400, 14], [400, 500, 46], [500, 600, 58], [600, 700, 78], [700, 800, 68], [800, 900, 62], [900, 1000, 46], [1000, 1100, 22], [1100, 1200, 6]].map((r) => r.map(String)) },
            valores: { tipo: "valores", linhas: [[0, 7], [1, 12], [2, 13], [3, 14], [4, 6], [5, 3], [6, 3], [7, 1], [8, 1]].map((r) => r.map(String)) },
            salarios: { tipo: "classes", linhas: [[500, 1000, 8], [1000, 1500, 20], [1500, 2000, 35], [2000, 2500, 22], [2500, 3000, 10], [3000, 3500, 5]].map((r) => r.map(String)) },
        };

        // ----- Abas -----
        const ABAS = ["brutos", "tabela", "cv"];
        let aba = "brutos";
        const mostrarAba = M.abas("es", ABAS, "brutos", (nome) => {
            aba = nome;
            render();
        });

        // ----- Montagem da distribuição de frequências a partir dos dados brutos -----
        const decimaisDe = (x) => {
            const m = /\.(\d+)$/.exec(String(Number(x.toPrecision(12))));
            return m ? m[1].length : 0;
        };

        const distribuir = (D, dec) => {
            const tipoSel = $("es-tipo").value;
            const fecha = $("es-fecha").value; // "esq" = l |-- L ; "dir" = l --| L
            const inteiros = D.ord.every(Number.isInteger);
            const tipo = tipoSel === "auto" ? (inteiros && D.at < 15 ? "valores" : "classes") : tipoSel;
            const passos = [];
            if (tipo === "valores") {
                const mapa = new Map();
                D.ord.forEach((x) => mapa.set(x, (mapa.get(x) || 0) + 1));
                passos.push(`Distribuição <strong>por valores</strong> (cada valor diferente é uma linha)${tipoSel === "auto" ? ": os dados são inteiros e a amplitude total (" + fx(D.at) + ") é menor que 15, então não se agrupa em classes" : ""}.`);
                return { tipo, linhas: [...mapa].map(([x, f]) => ({ x, f })), passos };
            }
            const kSt = 1 + 3.32 * Math.log10(D.n);
            const kTxt = $("es-k").value.trim();
            const hTxt = $("es-h").value.trim();
            const iniTxt = $("es-ini").value.trim();
            let k = kTxt ? Math.round(M.num(kTxt)) : Math.round(kSt);
            if (!(k >= 1)) k = Math.round(kSt);
            passos.push(`N = ${D.n}; amplitude total AT = x<sub>máx</sub> − x<sub>mín</sub> = ${fx(D.max)} − ${fx(D.min)} = <strong>${fx(D.at)}</strong>.`);
            passos.push(kTxt ? `Número de classes informado: k = <strong>${k}</strong> (Sturges daria 1 + 3,32·log ${D.n} = ${fx(kSt, 2)}).`
                : `Regra de Sturges: k = 1 + 3,32·log N = 1 + 3,32·log ${D.n} = ${fx(kSt, 4)} ≈ <strong>${k}</strong> classes.`);
            const u = 10 ** -dec;
            let h = M.num(hTxt);
            if (hTxt && h > 0) {
                passos.push(`Amplitude das classes informada: h = <strong>${fx(h)}</strong>.`);
            } else {
                const hRaw = D.at / k;
                h = hRaw >= 1 ? Math.round(hRaw) : Math.max(u, Math.round(hRaw / u) * u);
                if (h <= 0) h = 1;
                passos.push(`Amplitude das classes: h = AT ÷ k = ${fx(D.at)} ÷ ${k} = ${fx(hRaw, 4)} ≈ <strong>${fx(h)}</strong> (arredondado${hRaw >= 1 ? " para inteiro" : ` para ${dec} casa(s), a precisão dos dados`}).`);
            }
            let ini = M.num(iniTxt);
            if (!(iniTxt && Number.isFinite(ini))) {
                ini = Number.isInteger(h) ? Math.floor(D.min) : Math.floor(D.min / u + 1e-9) * u;
                passos.push(`Início da 1ª classe: <strong>${fx(ini)}</strong> (o mínimo arredondado para baixo).`);
            } else passos.push(`Início da 1ª classe informado: <strong>${fx(ini)}</strong>.`);
            if (ini > D.min + 1e-12) return { erro: `O início da 1ª classe (${fx(ini)}) é maior que o menor valor (${fx(D.min)}).` };
            // Trabalha com inteiros escalados para evitar erro de ponto flutuante nas fronteiras.
            const S = 10 ** Math.max(dec, decimaisDe(h), decimaisDe(ini));
            const I = (x) => Math.round(x * S);
            const hi = I(h), i0 = I(ini), mx = I(D.max);
            let m = fecha === "esq" ? Math.floor((mx - i0) / hi) + 1 : Math.max(1, Math.ceil((mx - i0) / hi));
            if (m > 200) return { erro: `Seriam ${m} classes: aumente a amplitude h.` };
            if (m !== k) passos.push(`Para cobrir de ${fx(ini)} até o máximo ${fx(D.max)} com h = ${fx(h)} ${m > k ? "são necessárias" : "bastam"} <strong>${m} classes</strong>${m > k ? " (classes acrescentadas)" : ""}.`);
            const linhas = Array.from({ length: m }, (_, j) => ({ li: (i0 + j * hi) / S, Li: (i0 + (j + 1) * hi) / S, f: 0 }));
            D.ord.forEach((x) => {
                const v = I(x) - i0;
                let j = fecha === "esq" ? Math.floor(v / hi) : Math.ceil(v / hi) - 1;
                j = Math.min(m - 1, Math.max(0, j));
                linhas[j].f++;
            });
            return { tipo, linhas, passos, k: m, h, ini };
        };

        // ----- Tabela de frequências (comum às duas abas) -----
        const simbolo = (fecha) => (fecha === "esq" ? "|—" : "—|");
        const tabelaHtml = (G, fecha, c) => {
            const n = (x) => (Number.isFinite(x) ? M.fmt(x, c) : "—");
            const pct = (x) => M.fmt(x * 100, 2) + "%";
            const cab = G.discreto
                ? "<th>xi</th><th>fi</th><th>fr</th><th>Fac</th><th>Fr acum.</th>"
                : "<th>Classe</th><th>fi</th><th>fr</th><th>Fac</th><th>Fr acum.</th><th>xi (ponto médio)</th>";
            const linhas = G.L.map((r, i) => `<tr${i === G.iModal ? ' class="modal-row"' : ""}><td>${i + 1}</td>${
                G.discreto ? `<td>${n(r.xi)}</td>` : `<td class="nowrap">${n(r.li)} ${simbolo(fecha)} ${n(r.Li)}</td>`}
                <td class="res">${r.f}</td><td>${pct(r.fr)}</td><td>${r.fac}</td><td>${pct(r.frac)}</td>${G.discreto ? "" : `<td>${n(r.xi)}</td>`}
                <td>${n(r.xf)}</td><td>${n(r.logf)}</td><td>${n(r.fx)}</td><td>${n(r.d2)}</td><td>${n(r.d1)}</td></tr>`).join("");
            const S = G.somas;
            return `<div class="mat-wrap"><table class="prob-table freq-table"><thead><tr><th>i</th>${cab}<th>xi·fi</th><th>log xi·fi</th><th>fi / xi</th><th>(xi − x̄)²·fi</th><th>|xi − x̄|·fi</th></tr></thead>
                <tbody>${linhas}<tr class="tot"><td></td><td><strong>Total</strong></td><td class="res">${G.N}</td><td>100%</td><td></td><td></td>${G.discreto ? "" : "<td></td>"}
                <td class="res">${n(S.xf)}</td><td class="res">${n(S.logf)}</td><td class="res">${n(S.fx)}</td><td class="res">${n(S.d2)}</td><td class="res">${n(S.d1)}</td></tr></tbody></table></div>
                <p class="calc-note">fr = fi ÷ N (frequência relativa) · Fac = frequência acumulada · ${G.discreto ? "" : `xi = (limite inferior + limite superior) ÷ 2 · Classe ${simbolo(fecha)}: ${fecha === "esq" ? "inclui o limite inferior e exclui o superior" : "exclui o limite inferior e inclui o superior"} · `}a linha destacada é a ${G.discreto ? "moda" : "classe modal"}.</p>`;
        };

        const medidasAgrupadas = (G, c) => {
            const n = (x) => fx(x, c);
            const S = G.somas;
            const modaTxt = G.discreto
                ? (G.modais.length === G.L.length ? "amodal" : G.modais.map((r) => n(r.xi)).join("; "))
                : n(G.modaBruta);
            return `<div class="res-cards">
                ${card("Média x̄ = Σxi·fi ÷ N", n(G.media), `${n(S.xf)} ÷ ${G.N}`)}
                ${card("Mediana Md", n(G.mediana), G.discreto ? "valor central" : "l + (N/2 − Fant)·h ÷ fmd")}
                ${card(G.discreto ? "Moda Mo" : "Moda bruta (xi da classe modal)", modaTxt)}
                ${G.discreto ? "" : card("Moda de Czuber", n(G.czuber), "l + Δ₁·h ÷ (Δ₁ + Δ₂)")}
                ${card("Média geométrica = 10^(Σ log xi·fi ÷ N)", n(G.geo), Number.isFinite(G.geo) ? "" : "exige xi > 0")}
                ${card("Média harmônica = N ÷ Σ(fi/xi)", n(G.harm), Number.isFinite(G.harm) ? "" : "exige xi > 0")}
                ${card("Variância σ² = Σ(xi − x̄)²fi ÷ N", n(G.varP), "populacional")}
                ${card("Desvio padrão σ", n(G.sigma), "populacional")}
                ${card("Variância s² (÷ N − 1)", n(G.varA), "amostral")}
                ${card("Desvio padrão s", n(G.s), "amostral")}
                ${card("Desvio absoluto médio (DAM)", n(G.dam), "Σ|xi − x̄|·fi ÷ N")}
                ${card("Coeficiente de variação CV = s ÷ x̄", fx(G.cv, 2) + "%", classeCV(G.cv))}
                ${card("1º quartil Q1", n(G.Q1))}
                ${card("3º quartil Q3", n(G.Q3))}
                ${card("Assimetria de Pearson 3(x̄ − Md) ÷ s", fx((3 * (G.media - G.mediana)) / G.s, 4), classeAssim((3 * (G.media - G.mediana)) / G.s))}
                ${card("Curtose K = (Q3 − Q1) ÷ 2(P90 − P10)", fx((G.Q3 - G.Q1) / (2 * (G.P90 - G.P10)), 4), classeCurtPerc((G.Q3 - G.Q1) / (2 * (G.P90 - G.P10))))}
            </div>`;
        };

        const graficoHist = (G) => {
            if (G.discreto) {
                const xs = G.L.map((r) => r.xi);
                const gap = xs.length > 1 ? Math.min(...xs.slice(1).map((x, i) => x - xs[i])) : 1;
                return barras({ itens: G.L.map((r) => ({ a: r.xi - gap * 0.35, b: r.xi + gap * 0.35, v: r.f, rot: M.fmtTxt(r.xi, 4), tit: `${M.fmtTxt(r.xi)}: ${r.f}` })) });
            }
            return barras({ itens: G.L.map((r) => ({ a: r.li, b: r.Li, v: r.f, tit: `${M.fmtTxt(r.li)} a ${M.fmtTxt(r.Li)}: ${r.f}` })), poligono: true });
        };


        // ----- Legendas: como cada índice é calculado -----
        const LEG_BRUTOS = [
            "Medidas de posição (dados brutos)",
            ["Total de amostras N", "N = quantidade de valores", "tamanho da amostra"],
            ["Soma", "Σx = x₁ + x₂ + … + x<sub>N</sub>", ""],
            ["Mínimo e máximo", "menor e maior valor do rol", "rol = dados em ordem crescente"],
            ["Média aritmética", "x̄ = Σx ÷ N", "centro de gravidade dos dados"],
            ["Mediana", "N ímpar: termo de ordem (N + 1)/2 do rol · N par: média dos termos N/2 e N/2 + 1", "metade dos dados abaixo, metade acima"],
            ["Moda", "valor que mais se repete", "amodal se nenhum se repete; multimodal se há empate"],
            ["Média geométrica", "G = ⁿ√(x₁·x₂·…·x<sub>N</sub>) = 10<sup>Σ log x ÷ N</sup>", "só para valores positivos; média de taxas de crescimento"],
            ["Média harmônica", "H = N ÷ Σ(1/x)", "só para valores positivos; H ≤ G ≤ x̄"],
            ["Percentil P<sub>k</sub>", "posição (N − 1)·k/100 + 1 no rol; se cair entre dois termos, interpola: x<sub>i</sub> + fração·(x<sub>i+1</sub> − x<sub>i</sub>)", "k% dos dados ficam abaixo"],
            ["Quartis", "Q1 = P<sub>25</sub> · Q2 = P<sub>50</sub> = mediana · Q3 = P<sub>75</sub>", "dividem o rol em 4 partes"],
            ["Intervalo interquartil", "IQ = Q3 − Q1", "faixa dos 50% centrais"],
            "Medidas de dispersão",
            ["Amplitude total", "AT = x<sub>máx</sub> − x<sub>mín</sub>", ""],
            ["Variância amostral", "s² = Σ(x − x̄)² ÷ (N − 1)", "para amostras (corrige a subestimação)"],
            ["Desvio padrão amostral", "s = √s²", "na mesma unidade dos dados"],
            ["Variância populacional", "σ² = Σ(x − x̄)² ÷ N", "quando os dados são a população inteira"],
            ["Desvio padrão populacional", "σ = √σ²", ""],
            ["Desvio absoluto médio", "DAM = Σ|x − x̄| ÷ N", "distância média até a média"],
            ["Coeficiente de variação", "CV = s ÷ x̄ × 100%", "até 15%: baixa dispersão · 15% a 30%: média · acima de 30%: alta"],
            ["Erro padrão da média", "EP = s ÷ √N", "quanto a média varia de uma amostra para outra"],
            "Forma da distribuição",
            ["Assimetria de Pearson", "As = 3(x̄ − Md) ÷ s", "|As| &lt; 0,15 simétrica · 0,15 a 1 moderada · &gt; 1 forte · sinal + cauda à direita"],
            ["Coeficiente de assimetria (3º momento)", "g = N ÷ [(N − 1)(N − 2)] · Σ[(x − x̄) ÷ s]³", "0 na distribuição simétrica"],
            ["Curtose percentílica", "K = (Q3 − Q1) ÷ [2(P<sub>90</sub> − P<sub>10</sub>)]", "0,263 mesocúrtica · maior: platicúrtica · menor: leptocúrtica"],
            ["Excesso de curtose (4º momento)", "N(N + 1) ÷ [(N − 1)(N − 2)(N − 3)] · Σ[(x − x̄) ÷ s]⁴ − 3(N − 1)² ÷ [(N − 2)(N − 3)]", "0 na normal · &gt; 0 leptocúrtica · &lt; 0 platicúrtica"],
            "Intervalos e capacidade",
            ["Regra empírica", "x̄ ± 1s, x̄ ± 2s, x̄ ± 3s", "na normal contêm 68,27%, 95,45% e 99,73% dos dados"],
            ["Intervalo de 95% de confiança", "x̄ ± t·s ÷ √N, com t da distribuição t de Student (N − 1 graus de liberdade, 97,5%)", "faixa provável da média da população"],
            ["Capacidade potencial", "Cp = (LSE − LIE) ÷ 6s", "LIE e LSE = limites de especificação"],
            ["Capacidade real", "Cpk = mín(LSE − x̄; x̄ − LIE) ÷ 3s", "≥ 1,33 capaz · 1 a 1,33 no limite · &lt; 1 não capaz"],
        ];
        const LEG_DIST = [
            "Distribuição de frequências",
            ["Número de classes (Sturges)", "k = 1 + 3,32·log N (arredondado)", ""],
            ["Amplitude da classe", "h = AT ÷ k (arredondado; acrescenta classes se não alcançar o máximo)", ""],
            ["Ponto médio", "xi = (l + L) ÷ 2", "l = limite inferior, L = limite superior; representa a classe"],
            ["Frequência absoluta", "fi = quantidade de valores na classe (ou iguais ao valor)", ""],
            ["Frequência relativa", "fr = fi ÷ N", "em %"],
            ["Frequência acumulada", "Fac = f₁ + f₂ + … + fi", "quantos valores até a classe"],
            ["Frequência relativa acumulada", "Fr acum. = Fac ÷ N", ""],
            "Medidas com dados agrupados",
            ["Média", "x̄ = Σ(xi·fi) ÷ N", ""],
            ["Mediana (classes)", "Md = l + [(N/2 − Fant) ÷ fmd]·h", "l, fmd = limite inferior e frequência da classe da mediana; Fant = Fac da classe anterior"],
            ["Moda bruta", "Mo = xi da classe de maior fi (classe modal)", ""],
            ["Moda de Czuber", "Mo = l + [Δ₁ ÷ (Δ₁ + Δ₂)]·h", "Δ₁ = fi modal − fi anterior · Δ₂ = fi modal − fi seguinte"],
            ["Média geométrica", "G = 10<sup>Σ(fi·log xi) ÷ N</sup>", ""],
            ["Média harmônica", "H = N ÷ Σ(fi ÷ xi)", ""],
            ["Variância", "σ² = Σ(xi − x̄)²·fi ÷ N · s² = Σ(xi − x̄)²·fi ÷ (N − 1)", "populacional e amostral"],
            ["Desvio padrão", "σ = √σ² · s = √s²", ""],
            ["Desvio absoluto médio", "DAM = Σ|xi − x̄|·fi ÷ N", ""],
            ["Coeficiente de variação", "CV = s ÷ x̄ × 100%", ""],
            ["Quartis e percentis (classes)", "P<sub>k</sub> = l + [(k·N/100 − Fant) ÷ f]·h · Q1 = P<sub>25</sub>, Q3 = P<sub>75</sub>", "l, f = da classe onde a Fac atinge k·N/100"],
            ["Assimetria de Pearson", "As = 3(x̄ − Md) ÷ s", ""],
            ["Curtose percentílica", "K = (Q3 − Q1) ÷ [2(P<sub>90</sub> − P<sub>10</sub>)]", "referência 0,263"],
        ];
        const LEG_CONSULTA = [
            "Consulta",
            ["Quantidade abaixo de x (ogiva)", "Fant + fi·(x − l) ÷ h, na classe que contém x", "supõe os valores espalhados por igual dentro da classe"],
            ["Percentil de x", "P = (quantidade abaixo de x) ÷ N × 100", ""],
        ];
        const LEG_CV = [
            ["Coeficiente de variação", "CV = s ÷ x̄ × 100%", "dispersão relativa à média, sem unidade"],
            ["Classificação", "CV ≤ 15%: baixa · 15% &lt; CV ≤ 30%: média · CV &gt; 30%: alta", ""],
            ["Comparação", "maior CV = maior dispersão relativa · menor CV = grupo mais homogêneo", "serve mesmo com médias ou unidades diferentes"],
        ];

        // ----- Aba: dados brutos -----
        const renderBrutos = () => {
            const out = $("es-out");
            const { vals, ruins, dec } = lerLista($("es-dados").value);
            $("es-dados").classList.toggle("bad", ruins.length > 0);
            if (ruins.length) { out.innerHTML = `<p class="calc-err">Não são números: ${ruins.slice(0, 8).map(M.esc).join(", ")}${ruins.length > 8 ? "…" : ""}</p>`; return; }
            if (vals.length < 2) { out.innerHTML = `<p class="calc-note">Digite ou cole pelo menos 2 valores.</p>`; return; }
            const c = casas();
            const D = descritiva(vals);
            const dist = distribuir(D, dec);
            const modaTxt = D.modas.length ? D.modas.map((x) => fx(x)).join("; ") + (D.modas.length > 1 ? " (multimodal)" : "") : "amodal";
            const lie = M.num($("es-lie").value), lse = M.num($("es-lse").value);

            let h = `<div class="res-banner ok"><strong>${D.n} valores · média ${fx(D.media)} · desvio padrão ${fx(D.s)}</strong>
                <span>CV = ${fx(D.cv, 2)}% — ${classeCV(D.cv)}. Distribuição ${classeAssim(D.pearson)}.</span></div>`;

            h += `<h4>Medidas de posição</h4><div class="res-cards">
                ${card("Total de amostras N", D.n)}
                ${card("Soma Σx", fx(D.total))}
                ${card("Mínimo", fx(D.min))}
                ${card("Máximo", fx(D.max))}
                ${card("Média aritmética x̄", fx(D.media), "Σx ÷ N")}
                ${card("Mediana Md", fx(D.mediana), "valor central do rol")}
                ${card("Moda Mo", modaTxt, D.modas.length ? `aparece ${D.maxF} vezes` : "nenhum valor se repete")}
                ${card("Média geométrica", fx(D.geo), Number.isFinite(D.geo) ? "ⁿ√(x₁·x₂·…·xₙ)" : "exige valores > 0")}
                ${card("Média harmônica", fx(D.harm), Number.isFinite(D.harm) ? "N ÷ Σ(1/x)" : "exige valores > 0")}
                ${card("1º quartil Q1", fx(D.Q1), "25% dos dados abaixo dele")}
                ${card("3º quartil Q3", fx(D.Q3), "75% dos dados abaixo")}
                ${card("Intervalo interquartil", fx(D.Q3 - D.Q1), "Q3 − Q1")}
            </div>`;

            h += `<h4>Medidas de dispersão</h4><div class="res-cards">
                ${card("Amplitude total AT", fx(D.at), "máx − mín")}
                ${card("Variância amostral s²", fx(D.varA), "Σ(x − x̄)² ÷ (N − 1)")}
                ${card("Desvio padrão amostral s", fx(D.s), "√[Σ(x − x̄)² ÷ (N − 1)]")}
                ${card("Variância populacional σ²", fx(D.varP), "Σ(x − x̄)² ÷ N")}
                ${card("Desvio padrão populacional σ", fx(D.sigma), "√[Σ(x − x̄)² ÷ N]")}
                ${card("Desvio absoluto médio (DAM)", fx(D.dam), "Σ|x − x̄| ÷ N")}
                ${card("Coeficiente de variação CV", fx(D.cv, 2) + "%", classeCV(D.cv))}
                ${card("Erro padrão da média", fx(D.ep), "s ÷ √N")}
            </div>`;

            h += `<h4>Forma da distribuição</h4><div class="res-cards">
                ${card("Assimetria de Pearson 3(x̄ − Md) ÷ s", fx(D.pearson, 4), classeAssim(D.pearson))}
                ${card("Coeficiente de assimetria (3º momento)", fx(D.skew, 4), Number.isFinite(D.skew) ? (D.skew > 0 ? "positivo: cauda à direita" : D.skew < 0 ? "negativo: cauda à esquerda" : "simétrica") : "")}
                ${card("Curtose percentílica K", fx(D.kPerc, 4), classeCurtPerc(D.kPerc) + " · referência 0,263")}
                ${card("Excesso de curtose (4º momento)", fx(D.kurt, 4), Number.isFinite(D.kurt) ? (D.kurt > 0 ? "> 0: leptocúrtica" : "< 0: platicúrtica") : "")}
            </div>`;

            // Intervalos: regra empírica e confiança
            if (D.n > 1) {
                const linhasEmp = [1, 2, 3].map((k) => {
                    const a = D.media - k * D.s, b = D.media + k * D.s;
                    const dentro = D.ord.filter((x) => x >= a && x <= b).length;
                    return `<tr><td>x̄ ± ${k}s</td><td class="nowrap">${fx(a)} a ${fx(b)}</td><td class="res">${fx((dentro / D.n) * 100, 1)}% (${dentro})</td><td>${["68,27%", "95,45%", "99,73%"][k - 1]}</td></tr>`;
                }).join("");
                const t = tInv(0.975, D.n - 1);
                const marg = t * D.ep;
                h += `<h4>Intervalos</h4>
                    <table class="prob-table"><thead><tr><th>Faixa</th><th>Intervalo</th><th>Dados dentro</th><th>Se fosse normal</th></tr></thead><tbody>${linhasEmp}</tbody></table>
                    <div class="res-cards">
                        ${card("Intervalo de 95% de confiança para a média", `${fx(D.media - marg)} a ${fx(D.media + marg)}`, `x̄ ± t·s/√N, t(${D.n - 1}) = ${fx(t, 4)}`)}
                        ${card("Margem (nível de confiança 95%)", fx(marg), "t·s ÷ √N")}
                    </div>`;
                if (Number.isFinite(lie) || Number.isFinite(lse)) {
                    const cps = [];
                    if (Number.isFinite(lie) && Number.isFinite(lse)) cps.push(card("Cp = (LSE − LIE) ÷ 6s", fx((lse - lie) / (6 * D.s), 4)));
                    const cpk = Math.min(Number.isFinite(lse) ? (lse - D.media) / (3 * D.s) : Infinity, Number.isFinite(lie) ? (D.media - lie) / (3 * D.s) : Infinity);
                    const fora = D.ord.filter((x) => (Number.isFinite(lie) && x < lie) || (Number.isFinite(lse) && x > lse)).length;
                    cps.push(card("Cpk = menor distância à especificação ÷ 3s", fx(cpk, 4), cpk >= 1.33 ? "processo capaz" : cpk >= 1 ? "capaz, mas no limite" : "processo não capaz"));
                    cps.push(card("Valores fora da especificação", `${fora} (${fx((fora / D.n) * 100, 2)}%)`));
                    h += `<h4>Capacidade do processo</h4><div class="res-cards">${cps.join("")}</div>`;
                }
            }

            if (dist.erro) {
                h += `<h4>Distribuição de frequências</h4><p class="calc-err">${M.esc(dist.erro)}</p>`;
            } else {
                const G = agrupada(dist.linhas, dist.tipo === "valores");
                h += `<h4>Distribuição de frequências</h4>
                    <details class="passos" open><summary>Como a tabela foi montada</summary><ol>${dist.passos.map((p) => `<li>${p}</li>`).join("")}</ol></details>
                    ${tabelaHtml(G, $("es-fecha").value, c)}
                    <div class="plot-box">${graficoHist(G)}</div>
                    <h4>Medidas calculadas pela tabela (dados agrupados)</h4>
                    <p class="calc-note">Na tabela cada valor é representado pelo ponto médio da sua classe, por isso os resultados podem diferir um pouco dos calculados com os dados brutos.</p>
                    ${medidasAgrupadas(G, c)}`;
            }

            h += `<details class="passos"><summary>Rol (dados em ordem crescente)</summary><p class="rol">${D.ord.map((x) => fx(x)).join(" · ")}</p></details>`;
            h += M.legenda([...LEG_BRUTOS, ...LEG_DIST]);
            out.innerHTML = h;
        };

        // ----- Aba: tabela de frequências pronta -----
        let tab = M.store.get("es:tab", null);
        if (!tab || !Array.isArray(tab.linhas)) tab = { tipo: "classes", linhas: EX_TABELA.lotes.linhas.map((r) => r.slice()) };
        const tgrid = $("et-grid");

        const montarTab = () => {
            $("et-tipo").value = tab.tipo;
            $("et-n").value = String(tab.linhas.length);
            const cl = tab.tipo === "classes";
            tgrid.innerHTML = `<thead><tr><th>i</th>${cl ? "<th>Limite inferior</th><th>Limite superior</th>" : "<th>Valor xi</th>"}<th>fi</th></tr></thead><tbody>${
                tab.linhas.map((r, i) => `<tr><th>${i + 1}</th>${(cl ? [0, 1, 2] : [0, 1]).map((c) => `<td><input type="text" inputmode="decimal" data-i="${i}" data-c="${c}" value="${M.esc(r[c] ?? "")}"></td>`).join("")}</tr>`).join("")}</tbody>`;
        };
        const salvarTab = () => {
            tgrid.querySelectorAll("input").forEach((inp) => (tab.linhas[inp.dataset.i][inp.dataset.c] = inp.value));
            M.store.set("es:tab", tab);
        };

        const renderTabela = () => {
            salvarTab();
            const out = $("et-out");
            const cl = tab.tipo === "classes";
            const c = casas();
            const erros = [];
            const linhas = [];
            tgrid.querySelectorAll("input").forEach((inp) => inp.classList.remove("bad"));
            tab.linhas.forEach((r, i) => {
                const nums = (cl ? [0, 1, 2] : [0, 1]).map((k) => M.num(r[k]));
                if ((cl ? [0, 1, 2] : [0, 1]).every((k) => !String(r[k] ?? "").trim())) return; // linha vazia
                if (nums.some((v) => !Number.isFinite(v))) { erros.push(`Linha ${i + 1}: preencha todos os campos com números.`); return; }
                const f = nums[nums.length - 1];
                if (f < 0 || !Number.isInteger(f)) erros.push(`Linha ${i + 1}: a frequência fi deve ser um inteiro ≥ 0.`);
                if (cl && nums[1] <= nums[0]) erros.push(`Linha ${i + 1}: o limite superior deve ser maior que o inferior.`);
                linhas.push(cl ? { li: nums[0], Li: nums[1], f } : { x: nums[0], f });
            });
            if (!erros.length && linhas.length < 1) erros.push("Preencha pelo menos uma linha.");
            if (!erros.length && cl) linhas.sort((a, b) => a.li - b.li);
            if (!erros.length && !cl) linhas.sort((a, b) => a.x - b.x);
            if (!erros.length && linhas.reduce((s, r) => s + r.f, 0) < 1) erros.push("A soma das frequências deve ser maior que zero.");
            if (erros.length) { out.innerHTML = `<p class="calc-err">${erros.map(M.esc).join("<br>")}</p>`; return; }

            const G = agrupada(linhas, !cl);
            let h = `<div class="res-banner ok"><strong>N = ${G.N} · média ${fx(G.media)} · desvio padrão s = ${fx(G.s)}</strong>
                <span>CV = ${fx(G.cv, 2)}% — ${classeCV(G.cv)}.</span></div>`;
            h += `<h4>Tabela completa</h4>${tabelaHtml(G, $("et-fecha").value, c)}<div class="plot-box">${graficoHist(G)}</div>`;
            h += `<h4>Medidas</h4>${medidasAgrupadas(G, c)}`;

            // Consulta pela ogiva
            const xq = M.num($("et-x").value);
            if (Number.isFinite(xq)) {
                let abaixo;
                if (cl) {
                    abaixo = 0;
                    G.L.forEach((r) => { if (xq >= r.Li) abaixo += r.f; else if (xq > r.li) abaixo += (r.f * (xq - r.li)) / r.h; });
                } else abaixo = G.L.filter((r) => r.xi < xq).reduce((s, r) => s + r.f, 0);
                h += `<h4>Consulta: valor ${fx(xq)}</h4><div class="res-cards">
                    ${card(cl ? `Abaixo de ${fx(xq)} (estimado pela ogiva)` : `Menores que ${fx(xq)}`, `${fx(abaixo, 2)} (${fx((abaixo / G.N) * 100, 2)}%)`)}
                    ${card(`A partir de ${fx(xq)}`, `${fx(G.N - abaixo, 2)} (${fx(((G.N - abaixo) / G.N) * 100, 2)}%)`)}
                    ${card("Percentil correspondente", "P" + fx((abaixo / G.N) * 100, 1))}
                </div>`;
            }
            const pq = M.num($("et-p").value);
            if (Number.isFinite(pq) && pq > 0 && pq < 100) {
                h += `<div class="res-cards">${card(`Percentil P${fx(pq, 2)}`, fx(G.sep(pq / 100)), `${fx(pq, 2)}% dos dados abaixo deste valor`)}</div>`;
            }
            h += M.legenda([...LEG_DIST, ...LEG_CONSULTA]);
            out.innerHTML = h;
        };

        // ----- Aba: comparar dispersão pelo CV -----
        let grupos = M.store.get("es:cv", null);
        if (!Array.isArray(grupos) || grupos.length < 2) grupos = [["A", "150", "40"], ["B", "200", "50"], ["C", "300", "60"]];
        const cgrid = $("ec-grid");
        const montarCV = () => {
            $("ec-n").value = String(grupos.length);
            cgrid.innerHTML = `<thead><tr><th>#</th><th>Nome</th><th>Média x̄</th><th>Desvio padrão s</th></tr></thead><tbody>${
                grupos.map((g, i) => `<tr><th>${i + 1}</th>${[0, 1, 2].map((c) => `<td><input type="text" ${c ? 'inputmode="decimal"' : ""} data-i="${i}" data-c="${c}" value="${M.esc(g[c] ?? "")}"></td>`).join("")}</tr>`).join("")}</tbody>`;
        };
        const renderCV = () => {
            cgrid.querySelectorAll("input").forEach((inp) => (grupos[inp.dataset.i][inp.dataset.c] = inp.value));
            M.store.set("es:cv", grupos);
            const out = $("ec-out");
            const itens = grupos.map((g, i) => ({ nome: g[0] || `Grupo ${i + 1}`, m: M.num(g[1]), s: M.num(g[2]) }))
                .filter((g) => Number.isFinite(g.m) && Number.isFinite(g.s));
            if (itens.length < 2) { out.innerHTML = `<p class="calc-note">Preencha a média e o desvio padrão de pelo menos 2 grupos.</p>`; return; }
            if (itens.some((g) => g.m === 0)) { out.innerHTML = `<p class="calc-err">A média não pode ser zero (o CV divide pela média).</p>`; return; }
            itens.forEach((g) => (g.cv = (g.s / Math.abs(g.m)) * 100));
            const ord = [...itens].sort((a, b) => b.cv - a.cv);
            const maior = ord[0], menor = ord[ord.length - 1];
            out.innerHTML = `<div class="res-banner ok"><strong>Maior dispersão relativa: ${M.esc(maior.nome)} (CV = ${fx(maior.cv, 2)}%)</strong>
                <span>Mais homogêneo: ${M.esc(menor.nome)} (CV = ${fx(menor.cv, 2)}%). O desvio padrão sozinho não serve para comparar grupos com médias diferentes; o CV mede a dispersão em relação à média.</span></div>
                <table class="prob-table"><thead><tr><th>Posição</th><th>Grupo</th><th>Média</th><th>Desvio</th><th>CV = s ÷ x̄ × 100</th><th>Classificação</th></tr></thead><tbody>${
                ord.map((g, i) => `<tr><td>${i + 1}º</td><td>${M.esc(g.nome)}</td><td>${fx(g.m)}</td><td>${fx(g.s)}</td><td class="res">${fx(g.s)} ÷ ${fx(g.m)} = ${fx(g.cv, 2)}%</td><td>${classeCV(g.cv)}</td></tr>`).join("")}</tbody></table>
                <div class="plot-box">${barras({ itens: itens.map((g, i) => ({ a: i + 0.15, b: i + 0.85, v: Number(g.cv.toFixed(2)), rot: g.nome, tit: `${g.nome}: ${M.fmtTxt(g.cv, 2)}%` })), rotY: "CV %" })}</div>${M.legenda(LEG_CV)}`;
        };

        const render = () => {
            if (aba === "brutos") renderBrutos();
            else if (aba === "tabela") renderTabela();
            else renderCV();
        };

        // ----- Eventos -----
        M.persist(["es-dados", "es-tipo", "es-k", "es-h", "es-ini", "es-fecha", "es-casas", "es-lie", "es-lse", "et-fecha", "et-x", "et-p", "et-casas"]);
        ["es-dados", "es-k", "es-h", "es-ini", "es-lie", "es-lse", "et-x", "et-p"].forEach((id) => $(id).addEventListener("input", render));
        ["es-tipo", "es-fecha", "es-casas", "et-fecha"].forEach((id) => $(id).addEventListener("change", render));
        $("et-casas")?.addEventListener("change", render);

        $("es-exemplo").addEventListener("change", () => {
            const v = $("es-exemplo").value;
            $("es-exemplo").value = "";
            if (!EXEMPLOS[v]) return;
            ["es-k", "es-h", "es-ini", "es-lie", "es-lse"].forEach((id) => { $(id).value = ""; $(id).dispatchEvent(new Event("input")); });
            $("es-tipo").value = "auto";
            $("es-fecha").value = v === "ex1" || v === "tracao" || v === "prova" ? "dir" : "esq";
            if (v === "prova") { $("es-lie").value = "125"; $("es-lse").value = "145"; $("es-lie").dispatchEvent(new Event("input")); }
            ["es-tipo", "es-fecha"].forEach((id) => $(id).dispatchEvent(new Event("change")));
            $("es-dados").value = EXEMPLOS[v];
            $("es-dados").dispatchEvent(new Event("input"));
        });
        $("es-limpar").addEventListener("click", () => {
            $("es-dados").value = "";
            $("es-dados").dispatchEvent(new Event("input"));
            $("es-dados").focus();
        });

        tgrid.addEventListener("input", render);
        tgrid.addEventListener("focusin", (e) => e.target.select?.());
        $("et-tipo").addEventListener("change", () => {
            salvarTab();
            tab.tipo = $("et-tipo").value;
            montarTab();
            render();
        });
        $("et-n").addEventListener("change", () => {
            salvarTab();
            const k = Number($("et-n").value);
            tab.linhas = Array.from({ length: k }, (_, i) => tab.linhas[i] || ["", "", ""]);
            montarTab();
            render();
        });
        $("et-exemplo").addEventListener("change", () => {
            const ex = EX_TABELA[$("et-exemplo").value];
            $("et-exemplo").value = "";
            if (!ex) return;
            tab = { tipo: ex.tipo, linhas: ex.linhas.map((r) => r.slice()) };
            montarTab();
            render();
        });

        cgrid.addEventListener("input", render);
        cgrid.addEventListener("focusin", (e) => e.target.select?.());
        $("ec-n").addEventListener("change", () => {
            const k = Number($("ec-n").value);
            grupos = Array.from({ length: k }, (_, i) => grupos[i] || [String.fromCharCode(65 + i), "", ""]);
            montarCV();
            render();
        });

        $("et-n").innerHTML = Array.from({ length: 29 }, (_, i) => `<option>${i + 2}</option>`).join("");
        $("ec-n").innerHTML = Array.from({ length: 9 }, (_, i) => `<option>${i + 2}</option>`).join("");
        if (!$("es-dados").value.trim()) $("es-dados").value = EXEMPLOS.ex1;
        montarTab();
        montarCV();
        mostrarAba();
    });
})();
