// Funções numéricas comuns do MathAcs:
//  - Frac: frações exatas com BigInt (sistemas lineares, interpolação e bases numéricas sem erro de arredondamento)
//  - leitura de números no formato brasileiro (vírgula decimal) e formatação pt-BR
//  - gráfico SVG simples (parábola e polinômio interpolador)
//  - campos que ficam salvos no navegador
(() => {
    const babs = (a) => (a < 0n ? -a : a);
    const gcd = (a, b) => {
        a = babs(a); b = babs(b);
        while (b) [a, b] = [b, a % b];
        return a;
    };
    const pow10 = (n) => 10n ** BigInt(n);

    class Frac {
        constructor(n, d = 1n) {
            n = BigInt(n); d = BigInt(d);
            if (d === 0n) throw new RangeError("divisão por zero");
            if (d < 0n) { n = -n; d = -d; }
            const g = gcd(n, d) || 1n;
            this.n = n / g;
            this.d = d / g;
        }
        static of(x) {
            if (x instanceof Frac) return x;
            if (typeof x === "bigint") return new Frac(x);
            if (typeof x === "number") return Frac.fromNumber(x);
            return Frac.parse(x);
        }
        /** Converte um número de ponto flutuante usando a sua representação decimal mais curta. */
        static fromNumber(x) {
            if (!Number.isFinite(x)) throw new RangeError("número inválido");
            return Frac.parse(String(x));
        }
        /**
         * Lê "12", "-1,5", "2.75", "3/4", "1,2e-3", "-1 1/2" (número misto). Vazio → null. Inválido → undefined.
         */
        static parse(text) {
            let s = String(text ?? "").trim().replace(/\s+/g, " ").replace(/−/g, "-");
            if (!s) return null;
            const mixed = /^([+-]?)(\d+) (\d+)\/(\d+)$/.exec(s);
            if (mixed) {
                const f = new Frac(BigInt(mixed[2]) * BigInt(mixed[4]) + BigInt(mixed[3]), BigInt(mixed[4]));
                return mixed[1] === "-" ? f.neg() : f;
            }
            s = s.replace(/ /g, "");
            const slash = s.indexOf("/");
            if (slash > 0) {
                const a = Frac.parse(s.slice(0, slash));
                const b = Frac.parse(s.slice(slash + 1));
                if (!a || !b || b.isZero()) return undefined;
                return a.div(b);
            }
            // Separador de milhar só com vírgula decimal junto ("1.234.567,89"); "2.125" continua sendo 2,125.
            if (/^[+-]?\d{1,3}(\.\d{3})+,\d*$/.test(s)) s = s.replace(/\./g, "");
            s = s.replace(",", ".");
            const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(s);
            if (!m || (!m[2] && !m[3])) return undefined;
            const frac = m[3] || "";
            let n = BigInt((m[2] || "0") + frac);
            let d = pow10(frac.length);
            const e = Number(m[4] || 0);
            if (Math.abs(e) > 4000) return undefined;
            if (e > 0) n *= pow10(e); else if (e < 0) d *= pow10(-e);
            if (m[1] === "-") n = -n;
            return new Frac(n, d);
        }
        add(o) { o = Frac.of(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
        sub(o) { o = Frac.of(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
        mul(o) { o = Frac.of(o); return new Frac(this.n * o.n, this.d * o.d); }
        div(o) { o = Frac.of(o); return new Frac(this.n * o.d, this.d * o.n); }
        neg() { return new Frac(-this.n, this.d); }
        abs() { return new Frac(babs(this.n), this.d); }
        isZero() { return this.n === 0n; }
        isInt() { return this.d === 1n; }
        sign() { return this.n > 0n ? 1 : this.n < 0n ? -1 : 0; }
        cmp(o) { o = Frac.of(o); const a = this.n * o.d, b = o.n * this.d; return a < b ? -1 : a > b ? 1 : 0; }
        eq(o) { return this.cmp(o) === 0; }
        /** Parte inteira truncada (em direção a zero). */
        trunc() { return this.n / this.d; }
        floor() { const q = this.n / this.d; return this.n < 0n && q * this.d !== this.n ? q - 1n : q; }
        toNumber() {
            let n = this.n, d = this.d;
            const shift = Math.max(n.toString().length, d.toString().length) - 300;
            if (shift > 0) { n /= pow10(shift); d /= pow10(shift); if (d === 0n) return n < 0n ? -Infinity : Infinity; }
            return Number(n) / Number(d);
        }
        /** "a/b" (ou só "a" se for inteiro), com o sinal de menos tipográfico. */
        toFracString() {
            const s = this.isInt() ? fmtBig(this.n) : `${fmtBig(this.n)}/${fmtBig(this.d)}`;
            return s;
        }
        /** Decimal exato com até "casas" casas (arredonda a última); tira zeros à direita. */
        toDecimal(casas = 10) {
            const neg = this.n < 0n;
            const scale = pow10(casas);
            let q = (babs(this.n) * scale * 2n + this.d) / (this.d * 2n); // arredondamento meio para cima
            const ip = q / scale;
            let fp = (q % scale).toString().padStart(casas, "0").replace(/0+$/, "");
            const txt = `${fmtBig(ip)}${fp ? "," + fp : ""}`;
            return (neg && (ip > 0n || fp) ? "−" : "") + txt;
        }
        /** Diz se a expansão decimal termina (denominador só com fatores 2 e 5). */
        isTerminating() {
            let d = this.d;
            while (d % 2n === 0n) d /= 2n;
            while (d % 5n === 0n) d /= 5n;
            return d === 1n;
        }
    }

    const fmtBig = (b) => {
        const neg = b < 0n;
        const s = babs(b).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        return (neg ? "−" : "") + s;
    };

    /** Formata um número de ponto flutuante no padrão brasileiro. */
    const fmt = (x, casas = 10) => {
        if (typeof x === "bigint") return fmtBig(x);
        if (x instanceof Frac) return x.toDecimal(casas);
        if (Number.isNaN(x)) return "indefinido";
        if (!Number.isFinite(x)) return x > 0 ? "∞" : "−∞";
        if (x === 0) return "0";
        const ax = Math.abs(x);
        if (ax >= 1e15 || ax < 1e-6) {
            const [m, e] = x.toExponential(Math.min(casas, 12)).split("e");
            const mant = String(Number(m)).replace(".", ",").replace("-", "−");
            return `${mant} × 10<sup>${String(Number(e)).replace("-", "−")}</sup>`;
        }
        // Corrige ruído do ponto flutuante (0,1 + 0,2 = 0,30000000000000004).
        const limpo = Number(x.toPrecision(15));
        return limpo.toLocaleString("pt-BR", { maximumFractionDigits: casas }).replace("-", "−");
    };

    /** Mesmo que fmt, mas sem HTML (para copiar ou para o campo de texto). */
    const fmtTxt = (x, casas = 10) => fmt(x, casas).replace(/ × 10<sup>(.+?)<\/sup>/, "E$1").replace(/−/g, "-");

    /** Lê um número digitado ("1,5", "2.75", "1/3", "1e3"). Retorna NaN se inválido ou vazio. */
    const num = (text) => {
        const f = Frac.parse(text);
        return f ? f.toNumber() : NaN;
    };

    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    // ---------- Gráfico SVG ----------
    // plot({ fns: [{ f, color }], points: [{ x, y, color, label }], xmin, xmax, ymin?, ymax? })
    const niceStep = (range) => {
        const raw = range / 8;
        const p = 10 ** Math.floor(Math.log10(raw));
        const m = raw / p;
        return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
    };
    const tick = (v) => String(Number(v.toPrecision(6))).replace(".", ",").replace("-", "−");

    const plot = ({ fns = [], points = [], xmin, xmax, ymin, ymax, w = 640, h = 360 }) => {
        if (!(xmax > xmin)) { xmin -= 1; xmax += 1; }
        const N = 400;
        const amostras = fns.map(({ f }) => Array.from({ length: N + 1 }, (_, i) => {
            const x = xmin + ((xmax - xmin) * i) / N;
            return [x, f(x)];
        }));
        if (ymin === undefined || ymax === undefined) {
            const ys = [...amostras.flat().map(([, y]) => y), ...points.map((p) => p.y)].filter(Number.isFinite);
            let lo = Math.min(...ys), hi = Math.max(...ys);
            if (!ys.length) { lo = -1; hi = 1; }
            if (hi - lo < 1e-12) { lo -= 1; hi += 1; }
            const pad = (hi - lo) * 0.08;
            ymin = ymin ?? lo - pad;
            ymax = ymax ?? hi + pad;
        }
        const L = 52, R = 14, T = 14, B = 30;
        const sx = (x) => L + ((x - xmin) / (xmax - xmin)) * (w - L - R);
        const sy = (y) => T + ((ymax - y) / (ymax - ymin)) * (h - T - B);
        let g = "";
        const stx = niceStep(xmax - xmin), sty = niceStep(ymax - ymin);
        for (let x = Math.ceil(xmin / stx) * stx; x <= xmax + 1e-12; x += stx) {
            g += `<line class="pl-grid" x1="${sx(x)}" x2="${sx(x)}" y1="${T}" y2="${h - B}"/><text class="pl-tick" x="${sx(x)}" y="${h - B + 16}" text-anchor="middle">${tick(x)}</text>`;
        }
        for (let y = Math.ceil(ymin / sty) * sty; y <= ymax + 1e-12; y += sty) {
            g += `<line class="pl-grid" x1="${L}" x2="${w - R}" y1="${sy(y)}" y2="${sy(y)}"/><text class="pl-tick" x="${L - 6}" y="${sy(y) + 4}" text-anchor="end">${tick(y)}</text>`;
        }
        if (xmin <= 0 && xmax >= 0) g += `<line class="pl-axis" x1="${sx(0)}" x2="${sx(0)}" y1="${T}" y2="${h - B}"/>`;
        if (ymin <= 0 && ymax >= 0) g += `<line class="pl-axis" x1="${L}" x2="${w - R}" y1="${sy(0)}" y2="${sy(0)}"/>`;
        amostras.forEach((pts, k) => {
            let d = "", pen = false;
            pts.forEach(([x, y]) => {
                if (!Number.isFinite(y) || y < ymin - (ymax - ymin) * 5 || y > ymax + (ymax - ymin) * 5) { pen = false; return; }
                d += `${pen ? "L" : "M"}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`;
                pen = true;
            });
            g += `<path class="pl-curve" d="${d}"${fns[k].color ? ` style="stroke:${fns[k].color}"` : ""}/>`;
        });
        points.forEach((p) => {
            if (!Number.isFinite(p.y)) return;
            g += `<circle class="pl-point" cx="${sx(p.x)}" cy="${sy(p.y)}" r="${p.r || 4.5}" style="fill:${p.color || "var(--brand)"}"><title>${esc(p.label || `(${tick(p.x)}; ${tick(p.y)})`)}</title></circle>`;
            if (p.label) g += `<text class="pl-label" x="${sx(p.x) + 7}" y="${sy(p.y) - 7}">${esc(p.label)}</text>`;
        });
        return `<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico"><rect class="pl-bg" x="${L}" y="${T}" width="${w - L - R}" height="${h - T - B}"/>${g}</svg>`;
    };

    // ---------- Campos salvos no navegador ----------
    const STORE = "mathacs-campos";
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORE) || "{}") || {}; } catch { saved = {}; }
    const store = {
        get: (k, def) => (k in saved ? saved[k] : def),
        set(k, v) {
            saved[k] = v;
            try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch { /* indisponível */ }
        },
    };
    /** Restaura e passa a salvar os campos (input/select/checkbox) com esses ids. */
    const persist = (ids) => ids.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const key = `campo:${id}`;
        const v = store.get(key);
        if (v !== undefined) {
            if (el.type === "checkbox" || el.type === "radio") el.checked = v;
            else el.value = v;
        }
        el.addEventListener(el.tagName === "SELECT" || el.type === "checkbox" || el.type === "radio" ? "change" : "input",
            () => store.set(key, el.type === "checkbox" || el.type === "radio" ? el.checked : el.value));
    });

    const copiar = async (texto, btn) => {
        try {
            await navigator.clipboard.writeText(texto);
            if (btn) {
                const old = btn.textContent;
                btn.textContent = "✔ Copiado";
                setTimeout(() => (btn.textContent = old), 1200);
            }
        } catch { prompt("Copie o texto:", texto); }
    };

    /**
     * Legenda das fórmulas: linhas [[índice, fórmula, o que significa], …] ou ["Título de grupo"].
     * As fórmulas são HTML (podem ter <sub> e <sup>).
     */
    const legenda = (linhas, titulo = "Legenda: como cada índice é calculado") =>
        `<details class="passos legenda" open><summary>${titulo}</summary><div class="mat-wrap"><table class="prob-table legenda-tab">
            <thead><tr><th>Índice</th><th>Fórmula</th><th>O que significa</th></tr></thead><tbody>${
            linhas.map((l) => (typeof l === "string"
                ? `<tr class="leg-grupo"><td colspan="3">${l}</td></tr>`
                : `<tr><td>${l[0]}</td><td class="leg-f">${l[1]}</td><td>${l[2] || ""}</td></tr>`)).join("")}</tbody></table></div></details>`;

    /** Cartão de resultado: rótulo, valor e uma nota opcional (HTML). */
    const card = (rot, val, nota = "") => `<div class="res-card"><span>${rot}</span><strong>${val}${nota ? `<span class="calc-note">${nota}</span>` : ""}</strong></div>`;

    /**
     * Abas de uma ferramenta: botões [data-modo] em #p-modo e painéis #p-nome. A última aberta fica salva.
     * Devolve mostrar(nome); sem nome, abre a que estava salva. aoTrocar(nome) roda a cada troca.
     */
    const abas = (p, nomes, padrao, aoTrocar) => {
        const barra = document.getElementById(`${p}-modo`);
        const mostrar = (pedida = store.get(`${p}:aba`, padrao)) => {
            const aba = nomes.includes(pedida) ? pedida : padrao;
            store.set(`${p}:aba`, aba);
            nomes.forEach((a) => (document.getElementById(`${p}-${a}`).hidden = a !== aba));
            barra.querySelectorAll("button").forEach((b) => {
                b.classList.toggle("active", b.dataset.modo === aba);
                b.setAttribute("aria-selected", String(b.dataset.modo === aba));
            });
            aoTrocar(aba);
        };
        barra.addEventListener("click", (e) => {
            const b = e.target.closest("[data-modo]");
            if (b) mostrar(b.dataset.modo);
        });
        return mostrar;
    };

    window.MATHACS = { Frac, gcd, fmt, fmtTxt, fmtBig, num, esc, plot, store, persist, copiar, legenda, card, abas };
})();
