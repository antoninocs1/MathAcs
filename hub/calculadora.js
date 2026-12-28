// Calculadora científica do MathAcs (evolução da calculadora do n7 em Delphi).
// A expressão é lida por um analisador recursivo (sem eval), com estas precedências:
//   soma/subtração < multiplicação/divisão/mod (e multiplicação implícita: 2π, 3(4+1)) < sinal
//   < potência ^ (associativa à direita) < sufixos ! % ² ³
window.MATHACS.aoCarregar("calculadora", () => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    const exprEl = $("sci-expr");

    // ---------- Funções matemáticas ----------
    const G = 7;
    const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
        -176.61503916999185, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    const gamma = (z) => {
        if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
        z -= 1;
        let x = LANCZOS[0];
        for (let i = 1; i < G + 2; i++) x += LANCZOS[i] / (z + i);
        const t = z + G + 0.5;
        return Math.sqrt(2 * Math.PI) * t ** (z + 0.5) * Math.exp(-t) * x;
    };
    const fatorial = (n) => {
        if (Number.isInteger(n)) {
            if (n < 0) throw new Error("fatorial de negativo inteiro não existe");
            if (n > 170) return Infinity;
            let r = 1;
            for (let i = 2; i <= n; i++) r *= i;
            return r;
        }
        return gamma(n + 1); // fatorial generalizado (função gama)
    };
    const inteiro = (x, nome) => {
        if (!Number.isInteger(x)) throw new Error(`${nome} só para inteiros`);
        return Math.abs(x);
    };
    const mdc = (a, b) => { a = inteiro(a, "mdc"); b = inteiro(b, "mdc"); while (b) [a, b] = [b, a % b]; return a; };
    const mmc = (a, b) => (a === 0 || b === 0 ? 0 : Math.abs(a * b) / mdc(a, b));
    // Raiz de índice n (aceita radicando negativo com índice ímpar: ³√−8 = −2).
    const raiz = (n, x) => {
        if (n === 0) throw new Error("índice zero");
        if (x < 0 && Number.isInteger(n) && Math.abs(n) % 2 === 1) return -((-x) ** (1 / n));
        if (x < 0) throw new Error("raiz de índice par de número negativo não é real");
        return x ** (1 / n);
    };

    let graus = M.store.get("sci:graus", true);
    const toRad = (x) => (graus ? (x * Math.PI) / 180 : x);
    const fromRad = (x) => (graus ? (x * 180) / Math.PI : x);
    // sen(180°) dá 1,2e-16 e sen(30°) 0,49999999999999994 em ponto flutuante: arredonda para 15 algarismos.
    const limpa = (x) => (Math.abs(x - Math.round(x)) < 1e-12 ? Math.round(x) : Number(x.toPrecision(15)));

    const FUNCS = {
        sen: (x) => limpa(Math.sin(toRad(x))), sin: (x) => limpa(Math.sin(toRad(x))),
        cos: (x) => limpa(Math.cos(toRad(x))),
        tg: (x) => {
            const c = limpa(Math.cos(toRad(x)));
            if (c === 0) throw new Error("tangente não existe (cos = 0)");
            return limpa(Math.tan(toRad(x)));
        },
        asen: (x) => fromRad(Math.asin(x)), acos: (x) => fromRad(Math.acos(x)), atg: (x) => fromRad(Math.atan(x)),
        senh: Math.sinh, cosh: Math.cosh, tgh: Math.tanh,
        raiz: (a, b) => (b === undefined ? raiz(2, a) : raiz(a, b)),
        sqrt: (x) => raiz(2, x), "√": (x) => raiz(2, x), "∛": (x) => raiz(3, x), cbrt: (x) => raiz(3, x),
        log: (a, b) => (b === undefined ? Math.log10(a) : Math.log(b) / Math.log(a)),
        ln: Math.log, exp: Math.exp, abs: Math.abs,
        fat: fatorial, mdc, mmc,
        int: Math.trunc, arred: (x, n = 0) => Math.round(x * 10 ** n) / 10 ** n,
    };
    const ALIAS = { tan: "tg", asin: "asen", atan: "atg", arcsen: "asen", arccos: "acos", arctg: "atg", sinh: "senh", tanh: "tgh", gcd: "mdc", lcm: "mmc" };
    const ARGS = { raiz: [1, 2], log: [1, 2], mdc: [2, 2], mmc: [2, 2], arred: [1, 2] };

    // ---------- Analisador ----------
    const tokenize = (s) => {
        const out = [];
        let i = 0;
        while (i < s.length) {
            const ch = s[i];
            if (/\s/.test(ch)) { i++; continue; }
            const num = /^(\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i));
            if (num) {
                out.push({ t: "num", v: Number(num[0].replace(",", ".")) });
                i += num[0].length;
                continue;
            }
            const id = /^[a-zA-ZçÇãõáéíóú]+/.exec(s.slice(i));
            if (id) {
                const w = id[0].toLowerCase();
                out.push(w === "mod" ? { t: "op", v: "mod" } : { t: "id", v: w });
                i += id[0].length;
                continue;
            }
            const map = { "−": "-", "–": "-", "×": "*", "·": "*", "÷": "/", ":": "/", "π": "π", "√": "√", "∛": "∛" };
            const c = map[ch] || ch;
            if ("+-*/^!%²³();√∛π".includes(c)) {
                out.push(c === "π" ? { t: "id", v: "pi" } : c === "√" || c === "∛" ? { t: "id", v: c } : { t: "op", v: c });
                i++;
                continue;
            }
            throw new Error(`símbolo “${ch}” não reconhecido`);
        }
        return out;
    };

    const parse = (tokens, ans) => {
        let p = 0;
        const peek = () => tokens[p];
        const isOp = (v) => peek()?.t === "op" && peek().v === v;
        const expect = (v) => {
            if (!isOp(v)) throw new Error(v === ")" ? "falta fechar parêntese" : `esperado “${v}”`);
            p++;
        };
        const startsPrimary = () => {
            const t = peek();
            return t && (t.t === "num" || t.t === "id" || (t.t === "op" && t.v === "("));
        };

        const expr = () => {
            let v = term();
            while (isOp("+") || isOp("-")) {
                const op = tokens[p++].v;
                const r = term();
                v = op === "+" ? v + r : v - r;
            }
            return v;
        };
        const term = () => {
            let v = unary();
            for (;;) {
                if (isOp("*")) { p++; v *= unary(); }
                else if (isOp("/")) {
                    p++;
                    const d = unary();
                    if (d === 0) throw new Error("divisão por zero");
                    v /= d;
                } else if (isOp("mod")) {
                    p++;
                    const d = unary();
                    if (d === 0) throw new Error("mod por zero");
                    v = v - d * Math.floor(v / d);
                } else if (startsPrimary()) v *= power(); // multiplicação implícita: 2π, 3(1+2)
                else break;
            }
            return v;
        };
        const unary = () => {
            if (isOp("-")) { p++; return -unary(); }
            if (isOp("+")) { p++; return unary(); }
            return power();
        };
        const power = () => {
            const base = postfix();
            if (isOp("^")) {
                p++;
                const e = unary();
                if (base < 0 && !Number.isInteger(e)) {
                    // (−8)^(1/3): usa a raiz real quando o expoente é 1/n com n ímpar.
                    const n = 1 / e;
                    if (Number.isInteger(Math.round(n * 1e9) / 1e9) && Math.round(n) % 2 !== 0) return raiz(Math.round(n), base);
                    throw new Error("potência de base negativa com expoente fracionário não é real");
                }
                if (base === 0 && e < 0) throw new Error("divisão por zero (0 elevado a negativo)");
                return base ** e;
            }
            return base;
        };
        const postfix = () => {
            let v = primary();
            for (;;) {
                if (isOp("!")) { p++; v = fatorial(v); }
                else if (isOp("%")) { p++; v /= 100; }
                else if (isOp("²")) { p++; v = v ** 2; }
                else if (isOp("³")) { p++; v = v ** 3; }
                else break;
            }
            return v;
        };
        const primary = () => {
            const t = tokens[p++];
            if (!t) throw new Error("expressão incompleta");
            if (t.t === "num") return t.v;
            if (t.t === "op" && t.v === "(") {
                const v = expr();
                expect(")");
                return v;
            }
            if (t.t === "id") {
                const w = ALIAS[t.v] || t.v;
                if (w === "pi") return Math.PI;
                if (w === "e") return Math.E;
                if (w === "ans") return ans;
                const f = FUNCS[w];
                if (!f) throw new Error(`“${t.v}” não é uma função conhecida`);
                let args;
                if (isOp("(")) {
                    p++;
                    args = [expr()];
                    while (isOp(";")) { p++; args.push(expr()); }
                    expect(")");
                } else {
                    args = [unary()]; // sen 30, √9
                }
                const [min, max] = ARGS[w] || [1, 1];
                if (args.length < min || args.length > max) throw new Error(`${t.v} usa ${min === max ? min : `${min} ou ${max}`} argumento(s) separados por “;”`);
                return f(...args);
            }
            throw new Error(t.v === ")" ? "parêntese fechando sem abrir" : `“${t.v}” fora do lugar`);
        };

        if (!tokens.length) return 0;
        const v = expr();
        if (p < tokens.length) throw new Error(isOp(")") ? "parêntese fechando sem abrir" : `“${tokens[p].v}” fora do lugar`);
        return v;
    };

    const avaliar = (text) => {
        // Fecha parênteses que ficaram abertos (como as calculadoras de celular).
        const toks = tokenize(text);
        let abertos = 0;
        toks.forEach((t) => { if (t.t === "op" && t.v === "(") abertos++; if (t.t === "op" && t.v === ")") abertos--; });
        for (; abertos > 0; abertos--) toks.push({ t: "op", v: ")" });
        const v = parse(toks, ans);
        if (Number.isNaN(v)) throw new Error("resultado indefinido");
        return v;
    };
    window.MATHACS.avaliar = (text) => avaliar(text);

    // ---------- Interface ----------
    const resultEl = $("sci-result");
    const histEl = $("sci-hist");
    let ans = M.store.get("sci:ans", 0);
    let memoria = M.store.get("sci:mem", 0);
    let historico = M.store.get("sci:hist", []);
    let acabouDeCalcular = false;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch) exprEl.setAttribute("inputmode", "none"); // no celular usa o teclado da calculadora

    const txt = (x) => M.fmtTxt(x, 12).replace(/\./g, "").replace(/-/g, "−");

    const KEYS = [
        ["sen", "sen("], ["cos", "cos("], ["tg", "tg("], ["π", "π"], ["e", "e"], ["⌫", "@back", "fn"],
        ["sen⁻¹", "asen("], ["cos⁻¹", "acos("], ["tg⁻¹", "atg("], ["(", "("], [")", ")"], ["C", "@clear", "danger"],
        ["x²", "²"], ["x³", "³"], ["xʸ", "^"], ["√", "√("], ["∛", "∛("], ["ʸ√x", "raiz("],
        ["log", "log("], ["ln", "ln("], ["10ˣ", "10^("], ["eˣ", "e^("], ["n!", "!"], ["1/x", "@recip"],
        ["MC", "@mc", "mem"], ["MR", "@mr", "mem"], ["M+", "@mplus", "mem"], ["M−", "@mminus", "mem"], ["mod", " mod "], ["mdc", "mdc("],
        ["7", "7", "num"], ["8", "8", "num"], ["9", "9", "num"], ["÷", "÷", "op"], ["%", "%"], ["|x|", "abs("],
        ["4", "4", "num"], ["5", "5", "num"], ["6", "6", "num"], ["×", "×", "op"], ["±", "@neg"], ["EE", "E"],
        ["1", "1", "num"], ["2", "2", "num"], ["3", "3", "num"], ["−", "−", "op"], [";", ";"], ["=", "@eval", "eq"],
        ["0", "0", "num wide"], [",", ",", "num"], ["+", "+", "op"], ["Ans", "Ans"],
    ];
    $("sci-keys").innerHTML = KEYS.map(([label, val, cls = ""]) =>
        `<button type="button" class="sci-key ${cls}" data-k="${M.esc(val)}" title="${M.esc(val.startsWith("@") ? label : val.trim())}">${label}</button>`).join("");

    const mostrarFlags = () => {
        $("sci-ang").textContent = graus ? "DEG" : "RAD";
        $("sci-ang").title = graus ? "Ângulos em graus (toque para radianos)" : "Ângulos em radianos (toque para graus)";
        $("sci-mem").hidden = memoria === 0;
        $("sci-mem").title = `Memória: ${txt(memoria)}`;
        $("sci-ans").textContent = `Ans = ${txt(ans)}`;
    };

    const preview = () => {
        const s = exprEl.value.trim();
        resultEl.classList.remove("err", "final");
        if (!s) { resultEl.textContent = "0"; return; }
        try {
            resultEl.innerHTML = `= ${M.fmt(avaliar(s), 12)}`;
        } catch {
            resultEl.textContent = "…";
        }
    };

    const renderHist = () => {
        histEl.innerHTML = historico.length
            ? historico.map((h, i) => `<li><button type="button" data-h="${i}"><span>${M.esc(h.e)}</span><strong>= ${M.esc(h.r)}</strong></button></li>`).join("")
            : `<li class="calc-note">Nenhuma conta ainda.</li>`;
    };

    const calcular = () => {
        const s = exprEl.value.trim();
        if (!s) return;
        try {
            const v = avaliar(s);
            ans = v;
            M.store.set("sci:ans", ans);
            resultEl.innerHTML = `= ${M.fmt(v, 12)}`;
            resultEl.classList.add("final");
            resultEl.classList.remove("err");
            historico.unshift({ e: s, r: txt(v) });
            historico = historico.slice(0, 50);
            M.store.set("sci:hist", historico);
            renderHist();
            acabouDeCalcular = true;
            mostrarFlags();
        } catch (err) {
            resultEl.textContent = `Erro: ${err.message}`;
            resultEl.classList.add("err");
        }
    };

    const inserir = (texto) => {
        if (acabouDeCalcular) {
            // Depois do "=": operador continua a conta com Ans; número ou função começa outra.
            exprEl.value = /^[+−\-×÷*/^²³!%]|^ mod $/.test(texto) ? "Ans" : "";
            exprEl.setSelectionRange(exprEl.value.length, exprEl.value.length);
            acabouDeCalcular = false;
        }
        const a = exprEl.selectionStart ?? exprEl.value.length;
        const b = exprEl.selectionEnd ?? exprEl.value.length;
        exprEl.value = exprEl.value.slice(0, a) + texto + exprEl.value.slice(b);
        const pos = a + texto.length;
        exprEl.setSelectionRange(pos, pos);
        if (!touch) exprEl.focus();
        preview();
    };

    const valorAtual = () => {
        try { return exprEl.value.trim() ? avaliar(exprEl.value) : ans; } catch { return null; }
    };

    const acoes = {
        "@back": () => {
            acabouDeCalcular = false;
            const a = exprEl.selectionStart ?? exprEl.value.length;
            const b = exprEl.selectionEnd ?? a;
            if (a !== b) exprEl.value = exprEl.value.slice(0, a) + exprEl.value.slice(b);
            else if (a > 0) {
                // Apaga funções inteiras ("sen(", " mod ") de uma vez.
                const antes = exprEl.value.slice(0, a);
                const m = /(?:[a-zA-Z]+\(| mod |Ans)$/.exec(antes);
                const n = m ? m[0].length : 1;
                exprEl.value = antes.slice(0, -n) + exprEl.value.slice(a);
                exprEl.setSelectionRange(a - n, a - n);
            }
            preview();
        },
        "@clear": () => { exprEl.value = ""; acabouDeCalcular = false; preview(); },
        "@eval": calcular,
        "@recip": () => { exprEl.value = exprEl.value.trim() ? `1/(${exprEl.value})` : "1/("; acabouDeCalcular = false; preview(); },
        "@neg": () => {
            const s = exprEl.value.trim();
            const m = /^−\((.*)\)$/.exec(s);
            exprEl.value = !s ? "−" : m ? m[1] : `−(${s})`;
            acabouDeCalcular = false;
            preview();
        },
        "@mc": () => { memoria = 0; M.store.set("sci:mem", 0); mostrarFlags(); },
        "@mr": () => inserir(txt(memoria).replace("−", "(−") + (memoria < 0 ? ")" : "")),
        "@mplus": () => { const v = valorAtual(); if (v !== null) { memoria += v; M.store.set("sci:mem", memoria); mostrarFlags(); } },
        "@mminus": () => { const v = valorAtual(); if (v !== null) { memoria -= v; M.store.set("sci:mem", memoria); mostrarFlags(); } },
    };

    $("sci-keys").addEventListener("click", (event) => {
        const btn = event.target.closest(".sci-key");
        if (!btn) return;
        const k = btn.dataset.k;
        if (acoes[k]) acoes[k]();
        else inserir(k);
    });

    exprEl.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === "=") { event.preventDefault(); calcular(); return; }
        if (event.key === "Escape") { event.preventDefault(); acoes["@clear"](); return; }
        if (acabouDeCalcular && event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
            exprEl.value = /[+\-*/^!%]/.test(event.key) ? "Ans" : "";
            acabouDeCalcular = false;
        }
    });
    exprEl.addEventListener("input", () => { acabouDeCalcular = false; preview(); });

    histEl.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-h]");
        if (!btn) return;
        exprEl.value = historico[Number(btn.dataset.h)].e;
        acabouDeCalcular = false;
        preview();
        if (!touch) exprEl.focus();
    });
    $("sci-hist-clear").addEventListener("click", () => { historico = []; M.store.set("sci:hist", []); renderHist(); });

    $("sci-ang").addEventListener("click", () => {
        graus = !graus;
        M.store.set("sci:graus", graus);
        mostrarFlags();
        preview();
    });

    // Atalho de teclado: digitar com a página aberta (fora de outros campos) escreve na expressão.
    document.addEventListener("mathacs-pagina", (e) => {
        if (e.detail === "calculadora" && !touch) setTimeout(() => exprEl.focus(), 50);
    });

    mostrarFlags();
    renderHist();
    preview();
});
