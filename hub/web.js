// Tutorial de Desenvolvimento Web: calculadora de especificidade, conversor de cores com contraste
// e laboratório de páginas (prévia num iframe isolado). Os campos ficam no localStorage (MATHACS.persist).
(() => {
    const M = window.MATHACS;
    const PAGINA = "tutorial-web";

    // ---------- Especificidade ----------
    const ELEMENTOS_ANTIGOS = new Set(["before", "after", "first-line", "first-letter"]);
    const maior = (x, y) => (x[0] !== y[0] ? x[0] > y[0] : x[1] !== y[1] ? x[1] > y[1] : x[2] > y[2]) ? x : y;

    /** Parte um texto nas vírgulas de fora de parênteses, colchetes e aspas. */
    const partes = (texto) => {
        const lista = [];
        let nivel = 0, aspa = "", atual = "";
        for (const ch of texto) {
            if (aspa) { if (ch === aspa) aspa = ""; }
            else if (ch === '"' || ch === "'") aspa = ch;
            else if (ch === "(" || ch === "[") nivel++;
            else if (ch === ")" || ch === "]") nivel--;
            else if (ch === "," && nivel === 0) { lista.push(atual.trim()); atual = ""; continue; }
            atual += ch;
        }
        if (aspa || nivel !== 0) throw new Error("parêntese, colchete ou aspa sem fechar");
        lista.push(atual.trim());
        return lista;
    };

    /**
     * Especificidade (A, B, C) de um seletor simples ou composto, sem vírgulas no nível de fora.
     * Devolve { valor: [A, B, C], contas: { id, classe, atributo, pseudoclasse, tag, pseudoelemento } }.
     */
    const especificidade = (seletor) => {
        const s = seletor.trim();
        if (!s) throw new Error("seletor vazio");
        const contas = { id: 0, classe: 0, atributo: 0, pseudoclasse: 0, tag: 0, pseudoelemento: 0 };
        const extra = [0, 0, 0];
        let i = 0;
        const nome = () => {
            const m = /^(?:\\.|[\w\u00a0-\uffff-])+/u.exec(s.slice(i));
            if (!m) throw new Error(`nome esperado na posição ${i + 1}`);
            i += m[0].length;
            return m[0].toLowerCase();
        };
        const dentro = () => {                       // a partir de "(": devolve o texto até o ")" correspondente
            let nivel = 0, aspa = "";
            const ini = i + 1;
            for (; i < s.length; i++) {
                const ch = s[i];
                if (aspa) { if (ch === aspa) aspa = ""; continue; }
                if (ch === '"' || ch === "'") aspa = ch;
                else if (ch === "(") nivel++;
                else if (ch === ")" && --nivel === 0) { i++; return s.slice(ini, i - 1); }
            }
            throw new Error("parêntese sem fechar");
        };
        while (i < s.length) {
            const ch = s[i];
            if (/\s|[>+~]/.test(ch) || ch === "*" || ch === "|") { i++; continue; }
            if (ch === "#") { i++; nome(); contas.id++; continue; }
            if (ch === ".") { i++; nome(); contas.classe++; continue; }
            if (ch === "[") {
                let aspa = "";
                for (i++; i < s.length; i++) {
                    if (aspa) { if (s[i] === aspa) aspa = ""; } else if (s[i] === '"' || s[i] === "'") aspa = s[i]; else if (s[i] === "]") break;
                }
                if (s[i] !== "]") throw new Error("colchete sem fechar");
                i++;
                contas.atributo++;
                continue;
            }
            if (ch === ":") {
                const duplo = s[i + 1] === ":";
                i += duplo ? 2 : 1;
                const n = nome();
                const args = s[i] === "(" ? dentro() : null;
                if (duplo || ELEMENTOS_ANTIGOS.has(n)) { contas.pseudoelemento++; continue; }
                if (n === "where") continue;        // :where() vale zero
                if (["is", "not", "has", "matches"].includes(n) && args !== null) {
                    const forte = partes(args).map((p) => especificidade(p).valor).reduce(maior, [0, 0, 0]);
                    forte.forEach((v, k) => (extra[k] += v));
                    continue;
                }
                if (/^nth-(last-)?child$/.test(n) && args && /\sof\s/i.test(args)) {
                    const lista = args.slice(args.search(/\sof\s/i) + 4);
                    const forte = partes(lista).map((p) => especificidade(p).valor).reduce(maior, [0, 0, 0]);
                    forte.forEach((v, k) => (extra[k] += v));
                }
                contas.pseudoclasse++;
                continue;
            }
            if (/[\w\u00a0-\uffff-]/u.test(ch) || ch === "\\") { nome(); contas.tag++; continue; }
            throw new Error(`caractere inesperado: ${ch}`);
        }
        return {
            valor: [contas.id + extra[0], contas.classe + contas.atributo + contas.pseudoclasse + extra[1], contas.tag + contas.pseudoelemento + extra[2]],
            contas, extra,
        };
    };

    /** Texto curto do porquê: "1 id, 1 pseudoclasse, 2 tags". */
    const explicar = ({ contas, extra }) => {
        const nomes = [["id", "id", "ids"], ["classe", "classe", "classes"], ["atributo", "atributo", "atributos"],
            ["pseudoclasse", "pseudoclasse", "pseudoclasses"], ["tag", "tag", "tags"], ["pseudoelemento", "pseudoelemento", "pseudoelementos"]];
        const itens = nomes.filter(([k]) => contas[k]).map(([k, um, varios]) => `${contas[k]} ${contas[k] === 1 ? um : varios}`);
        if (extra.some(Boolean)) itens.push(`(${extra.join(", ")}) de dentro de :is, :not ou :has`);
        return itens.length ? itens.join(", ") : "nada que conte: *, :where() ou só combinadores";
    };

    // ---------- Cores ----------
    const NOMES = {
        black: "#000000", white: "#ffffff", gray: "#808080", grey: "#808080", silver: "#c0c0c0", red: "#ff0000", maroon: "#800000",
        lime: "#00ff00", green: "#008000", blue: "#0000ff", navy: "#000080", yellow: "#ffff00", olive: "#808000", aqua: "#00ffff",
        cyan: "#00ffff", teal: "#008080", fuchsia: "#ff00ff", magenta: "#ff00ff", purple: "#800080", orange: "#ffa500",
        tomato: "#ff6347", gold: "#ffd700", pink: "#ffc0cb", brown: "#a52a2a", coral: "#ff7f50", crimson: "#dc143c",
        indigo: "#4b0082", violet: "#ee82ee", salmon: "#fa8072", khaki: "#f0e68c", beige: "#f5f5dc", ivory: "#fffff0",
        chocolate: "#d2691e", orchid: "#da70d6", plum: "#dda0dd", tan: "#d2b48c", turquoise: "#40e0d0", skyblue: "#87ceeb",
        steelblue: "#4682b4", royalblue: "#4169e1", deeppink: "#ff1493", hotpink: "#ff69b4", darkgreen: "#006400",
        darkblue: "#00008b", darkred: "#8b0000", lightgray: "#d3d3d3", lightgrey: "#d3d3d3", darkgray: "#a9a9a9",
        rebeccapurple: "#663399", transparent: "#00000000",
    };
    const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
    const num = (t) => { const n = Number(t); if (!Number.isFinite(n)) throw new Error(`número inválido: ${t}`); return n; };
    const canal = (t) => (t.endsWith("%") ? num(t.slice(0, -1)) * 2.55 : num(t));
    const alfa = (t) => (t === undefined ? 1 : t.endsWith("%") ? num(t.slice(0, -1)) / 100 : num(t));
    const graus = (t) => {
        const m = /^(-?[\d.]+)(deg|turn|rad|grad)?$/.exec(t);
        if (!m) throw new Error(`ângulo inválido: ${t}`);
        const v = num(m[1]);
        return { turn: v * 360, rad: (v * 180) / Math.PI, grad: v * 0.9 }[m[2]] ?? v;
    };

    const hslParaRgb = (h, s, l) => {
        h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
        const k = (n) => (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
        return [f(0) * 255, f(8) * 255, f(4) * 255];
    };
    const rgbParaHsl = (r, g, b) => {
        r /= 255; g /= 255; b /= 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
        const l = (mx + mn) / 2;
        const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
        let h = 0;
        if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
        return [((h * 60) + 360) % 360, s * 100, l * 100];
    };

    /** Lê uma cor CSS (nome, #hex, rgb(), hsl()) e devolve { r, g, b, a } com r, g, b de 0 a 255 e a de 0 a 1. */
    const lerCor = (texto) => {
        let t = String(texto).trim().toLowerCase();
        if (NOMES[t]) t = NOMES[t];
        let m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(t);
        if (m) {
            let h = m[1];
            if (h.length <= 4) h = [...h].map((c) => c + c).join("");
            const v = h.match(/../g).map((x) => parseInt(x, 16));
            return { r: v[0], g: v[1], b: v[2], a: v.length === 4 ? v[3] / 255 : 1 };
        }
        m = /^(rgba?|hsla?)\((.*)\)$/.exec(t);
        if (!m) throw new Error("formato não reconhecido");
        const [corpo, barra] = m[2].includes("/") ? m[2].split("/") : [m[2]];
        let v = corpo.includes(",") ? corpo.split(",").map((x) => x.trim()) : corpo.trim().split(/\s+/);
        let a = barra === undefined ? undefined : barra.trim();
        if (v.length === 4 && a === undefined) { a = v[3]; v = v.slice(0, 3); }
        if (v.length !== 3) throw new Error("são três valores, mais o alfa opcional");
        let rgb;
        if (m[1].startsWith("rgb")) rgb = v.map(canal);
        else {
            const pct = (x) => num(x.replace(/%$/, ""));
            rgb = hslParaRgb(graus(v[0]), limitar(pct(v[1]), 0, 100), limitar(pct(v[2]), 0, 100));
        }
        const [r, g, b] = rgb.map((x) => limitar(x, 0, 255));
        return { r, g, b, a: limitar(alfa(a), 0, 1) };
    };

    const hex2 = (x) => Math.round(x).toString(16).padStart(2, "0");
    const arred = (x, casas = 0) => Number(x.toFixed(casas));
    const paraHex = ({ r, g, b, a = 1 }) => `#${hex2(r)}${hex2(g)}${hex2(b)}${a < 1 ? hex2(a * 255) : ""}`;
    const paraRgb = ({ r, g, b, a = 1 }) => `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)}${a < 1 ? ` / ${arred(a * 100)}%` : ""})`;
    const paraHsl = ({ r, g, b, a = 1 }) => {
        const [h, s, l] = rgbParaHsl(r, g, b);
        return `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%${a < 1 ? ` / ${arred(a * 100)}%` : ""})`;
    };
    /** Mistura uma cor com transparência sobre um fundo opaco. */
    const sobre = (cor, fundo) => ({
        r: cor.r * cor.a + fundo.r * (1 - cor.a), g: cor.g * cor.a + fundo.g * (1 - cor.a), b: cor.b * cor.a + fundo.b * (1 - cor.a), a: 1,
    });
    const luminancia = ({ r, g, b }) => {
        const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    /** Razão de contraste das WCAG entre o texto e o fundo, de 1 a 21. */
    const contraste = (texto, fundo) => {
        const f = sobre(fundo, { r: 255, g: 255, b: 255 });
        const t = sobre(texto, f);
        const [l1, l2] = [luminancia(t), luminancia(f)].sort((x, y) => y - x);
        return (l1 + 0.05) / (l2 + 0.05);
    };
    const harmonias = (cor) => {
        const [h, s, l] = rgbParaHsl(cor.r, cor.g, cor.b);
        const em = (dh, nl = l) => { const [r, g, b] = hslParaRgb(h + dh, s, nl); return { r, g, b, a: 1 }; };
        return [
            ["Complementar", [em(0), em(180)]],
            ["Complementares divididas", [em(0), em(150), em(210)]],
            ["Análogas", [em(-30), em(0), em(30)]],
            ["Tríade", [em(0), em(120), em(240)]],
            ["Monocromática", [20, 35, 50, 65, 80].map((nl) => em(0, nl))],
        ];
    };

    const LAB_INICIAL = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Laboratório</title>
    <style>
        body { font-family: system-ui, sans-serif; margin: 0; padding: 16px; }
        .cartoes { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }
        .cartao { padding: 16px; border-radius: 10px; background: hsl(200 80% 92%); }
        .cartao:hover { background: hsl(200 80% 82%); }
    </style>
</head>
<body>
    <h1>Olá, Web!</h1>
    <div class="cartoes">
        <div class="cartao">HTML</div>
        <div class="cartao">CSS</div>
        <div class="cartao">JavaScript</div>
    </div>
    <p><button id="botao">Clique</button> <span id="saida"></span></p>
    <script>
        let n = 0;
        document.querySelector("#botao").addEventListener("click", () => {
            n++;
            document.querySelector("#saida").textContent = \`Cliques: \${n}\`;
        });
    </script>
</body>
</html>`;

    /** Leva um código para o laboratório e mostra a prévia. */
    const noLaboratorio = async (codigo) => {
        const tela = document.getElementById(`page-${PAGINA}`);
        const longe = tela?.hidden;
        if (longe) location.hash = PAGINA;
        if (!await M.carregar(PAGINA)) return;
        const campo = document.getElementById("web-codigo");
        campo.value = codigo;
        M.store.set("campo:web-codigo", codigo);
        campo.dispatchEvent(new Event("input"));
        setTimeout(() => document.getElementById("web-lab").scrollIntoView({ block: "start" }), longe ? 80 : 0);
    };

    M.web = { especificidade, explicar, partes, lerCor, paraHex, paraRgb, paraHsl, contraste, harmonias, noLaboratorio, LAB_INICIAL };

    M.aoCarregar(PAGINA, () => {
        const $ = (id) => document.getElementById(id);
        const fmt = (n, casas = 2) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

        // Calculadora de especificidade
        const campoSel = $("web-seletores-campo"), linhas = $("web-espec-linhas"), aviso = $("web-espec-aviso");
        M.persist(["web-seletores-campo"]);
        const calcular = () => {
            const itens = [], erros = [];
            campoSel.value.split("\n").map((l) => l.trim()).filter(Boolean).forEach((linha) => {
                let lista;
                try { lista = partes(linha); } catch (e) { erros.push(`${linha}: ${e.message}`); return; }
                lista.forEach((sel) => {
                    try {
                        if (globalThis.CSS?.supports && !CSS.supports(`selector(${sel})`)) throw new Error("o navegador não aceita este seletor");
                        const r = especificidade(sel);
                        itens.push({ sel, r, ordem: itens.length });
                    } catch (e) { erros.push(`${sel}: ${e.message}`); }
                });
            });
            // Mais forte primeiro; no empate, quem vem depois vence.
            itens.sort((x, y) => {
                const [a, b] = [x.r.valor, y.r.valor];
                for (let k = 0; k < 3; k++) if (a[k] !== b[k]) return b[k] - a[k];
                return y.ordem - x.ordem;
            });
            const empate = (i) => i > 0 && itens[i - 1].r.valor.join() === itens[i].r.valor.join();
            linhas.innerHTML = itens.map((it, i) => `<tr><td class="res">${empate(i) ? "=" : `${i + 1}º`}</td><td><code>${M.esc(it.sel)}</code></td><td>(${it.r.valor.join(", ")})</td><td>${M.esc(explicar(it.r))}</td></tr>`).join("");
            const temEmpate = itens.some((_, i) => empate(i));
            aviso.textContent = [
                erros.length ? `Não entendi: ${erros.join("; ")}.` : "",
                temEmpate ? "“=” marca um empate: dos dois, vence o que foi escrito depois (o de cima na tabela)." : "",
            ].filter(Boolean).join(" ");
        };
        campoSel.addEventListener("input", calcular);
        calcular();

        // Conversor de cores
        const ids = { texto: "web-cor-texto", fundo: "web-cor-fundo" };
        M.persist([ids.texto, ids.fundo]);
        const cores = () => {
            const lidas = {}, erros = [];
            for (const [k, id] of Object.entries(ids)) {
                try { lidas[k] = lerCor($(id).value); $(id).removeAttribute("aria-invalid"); } catch (e) {
                    erros.push(`${k === "texto" ? "Cor do texto" : "Cor do fundo"}: ${e.message}`);
                    $(id).setAttribute("aria-invalid", "true");
                }
            }
            if (erros.length) { $("web-cor-contraste").textContent = erros.join(". ") + "."; return; }
            const { texto, fundo } = lidas;
            $(`${ids.texto}-pick`).value = paraHex({ ...texto, a: 1 });
            $(`${ids.fundo}-pick`).value = paraHex({ ...fundo, a: 1 });
            const amostra = $("web-cor-amostra");
            amostra.style.setProperty("color", paraRgb(texto));
            amostra.style.setProperty("background-color", paraRgb(fundo));
            $("web-cor-formatos").innerHTML = [["Hexadecimal", paraHex], ["RGB", paraRgb], ["HSL", paraHsl]]
                .map(([n, f]) => `<tr><td class="res">${n}</td><td><code>${f(texto)}</code></td><td><code>${f(fundo)}</code></td></tr>`).join("");
            const r = contraste(texto, fundo);
            const passa = (min) => (r >= min ? "passa" : "não passa");
            $("web-cor-contraste").innerHTML = `<strong>Contraste ${fmt(r)} : 1.</strong> Texto normal: AA ${passa(4.5)} (mínimo 4,5), AAA ${passa(7)} (7). Texto grande: AA ${passa(3)} (3), AAA ${passa(4.5)} (4,5).`;
            $("web-cor-harmonias").innerHTML = harmonias(fundo).map(([nome, lista]) => `<div class="web-harmonia"><span>${nome}</span>${lista
                .map((c) => `<button type="button" class="web-cor" style="background:${paraHex(c)};color:${contraste({ r: 0, g: 0, b: 0, a: 1 }, c) >= 4.5 ? "#000" : "#fff"}" data-cor="${paraHex(c)}" title="Usar ${paraHex(c)} como fundo">${paraHex(c)}</button>`).join("")}</div>`).join("");
        };
        for (const id of Object.values(ids)) {
            $(id).addEventListener("input", cores);
            $(`${id}-pick`).addEventListener("input", () => {
                $(id).value = $(`${id}-pick`).value;
                $(id).dispatchEvent(new Event("input"));
            });
        }
        $("web-cor-harmonias").addEventListener("click", (ev) => {
            const cor = ev.target.closest?.("[data-cor]")?.dataset.cor;
            if (!cor) return;
            $(ids.fundo).value = cor;
            $(ids.fundo).dispatchEvent(new Event("input"));
        });
        cores();

        // Laboratório de páginas
        const codigo = $("web-codigo"), previa = $("web-previa"), largura = $("web-largura");
        if (!codigo.value && M.store.get("campo:web-codigo") === undefined) codigo.value = LAB_INICIAL;
        M.persist(["web-codigo", "web-largura"]);
        const mostrar = () => { previa.srcdoc = codigo.value; };
        const medir = () => { previa.style.setProperty("width", largura.value ? `${largura.value}px` : "100%"); };
        let espera = null;
        codigo.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(mostrar, 400); });
        codigo.addEventListener("keydown", (ev) => {
            if (ev.key !== "Enter" || !(ev.ctrlKey || ev.metaKey)) return;
            ev.preventDefault();
            mostrar();
        });
        largura.addEventListener("change", medir);
        $("web-atualizar").addEventListener("click", mostrar);
        $("web-exemplo").addEventListener("click", () => { codigo.value = LAB_INICIAL; codigo.dispatchEvent(new Event("input")); mostrar(); });
        $("web-limpar").addEventListener("click", () => { codigo.value = ""; codigo.dispatchEvent(new Event("input")); mostrar(); codigo.focus(); });
        medir();
        mostrar();
    });
})();
