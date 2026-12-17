// Lógica proposicional: tabela-verdade de qualquer expressão (com as colunas intermediárias), classificação
// (tautologia, contradição ou contingência), negação pelas leis de De Morgan, equivalência entre duas
// proposições e validade de argumentos (premissas ⊢ conclusão). Analisador próprio, sem eval.
(() => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    if (!$("lg-modo")) return;

    const MAX_VARS = 7; // 128 linhas

    // ---------- Analisador ----------
    // Precedência (da mais forte para a mais fraca): ¬, ∧, ∨ e ⊻, →, ↔. A condicional associa à direita.
    const SIMB = { not: "¬", and: "∧", or: "∨", xor: "⊻", imp: "→", bic: "↔" };
    const PALAVRAS = { e: "and", ou: "or", v: "or", xor: "xor", nao: "not", "não": "not" };

    const tokenizar = (s) => {
        const toks = [];
        let i = 0;
        const ops = [
            ["<->", "bic"], ["<=>", "bic"], ["↔", "bic"], ["⇔", "bic"], ["≡", "bic"],
            ["->", "imp"], ["=>", "imp"], ["→", "imp"], ["⇒", "imp"],
            ["&&", "and"], ["&", "and"], ["^", "and"], ["∧", "and"], ["·", "and"], ["*", "and"],
            ["||", "or"], ["|", "or"], ["∨", "or"], ["+", "or"],
            ["⊻", "xor"], ["⊕", "xor"],
            ["~", "not"], ["¬", "not"], ["!", "not"], ["-", "not"], ["'", "postnot"],
        ];
        while (i < s.length) {
            const c = s[i];
            if (/\s/.test(c)) { i++; continue; }
            if ("([{".includes(c)) { toks.push({ t: "(" }); i++; continue; }
            if (")]}".includes(c)) { toks.push({ t: ")" }); i++; continue; }
            const op = ops.find(([o]) => s.startsWith(o, i));
            if (op) { toks.push({ t: op[1] }); i += op[0].length; continue; }
            if (c === "0" || c === "1") { toks.push({ t: "const", v: c === "1" }); i++; continue; }
            const m = /^[A-Za-zÀ-ÿ]+/.exec(s.slice(i));
            if (m) {
                const w = m[0];
                const low = w.toLowerCase();
                if (PALAVRAS[w] || (low !== "v" && PALAVRAS[low])) toks.push({ t: PALAVRAS[w] || PALAVRAS[low] });
                else if (w === "V") toks.push({ t: "const", v: true });
                else if (w === "F") toks.push({ t: "const", v: false });
                else if (w.length === 1) toks.push({ t: "var", n: w });
                else throw new Error(`“${w}”: use uma letra para cada proposição (p, q, r…) e os conectivos entre elas`);
                i += w.length;
                continue;
            }
            throw new Error(`símbolo não reconhecido: “${c}”`);
        }
        return toks;
    };

    const analisar = (texto) => {
        const toks = tokenizar(texto);
        if (!toks.length) throw new Error("expressão vazia");
        let p = 0;
        const ver = () => toks[p]?.t;
        const bic = () => {
            let a = imp();
            while (ver() === "bic") { p++; a = { t: "bic", a, b: imp() }; }
            return a;
        };
        const imp = () => {
            const a = disj();
            if (ver() === "imp") { p++; return { t: "imp", a, b: imp() }; }
            return a;
        };
        const disj = () => {
            let a = conj();
            while (ver() === "or" || ver() === "xor") { const t = toks[p++].t; a = { t, a, b: conj() }; }
            return a;
        };
        const conj = () => {
            let a = un();
            while (ver() === "and") { p++; a = { t: "and", a, b: un() }; }
            return a;
        };
        const un = () => {
            if (ver() === "not") { p++; return { t: "not", a: un() }; }
            let a = atomo();
            while (ver() === "postnot") { p++; a = { t: "not", a }; }
            return a;
        };
        const atomo = () => {
            const k = toks[p];
            if (!k) throw new Error("expressão incompleta: falta uma proposição no fim");
            if (k.t === "var") { p++; return { t: "var", n: k.n }; }
            if (k.t === "const") { p++; return { t: "const", v: k.v }; }
            if (k.t === "(") {
                p++;
                const e = bic();
                if (ver() !== ")") throw new Error("falta fechar um parêntese");
                p++;
                return e;
            }
            if (k.t === ")") throw new Error("parêntese fechado sem ter sido aberto (ou vazio)");
            throw new Error(`falta uma proposição antes de “${SIMB[k.t] || k.t}”`);
        };
        const e = bic();
        if (p < toks.length) {
            const k = toks[p];
            throw new Error(k.t === ")" ? "parêntese fechado sem ter sido aberto" : "falta um conectivo entre duas proposições");
        }
        return e;
    };

    const binario = (n) => n.t !== "var" && n.t !== "const" && n.t !== "not";
    const str = (n) => {
        if (n.t === "var") return n.n;
        if (n.t === "const") return n.v ? "V" : "F";
        const w = (c) => (binario(c) ? `(${str(c)})` : str(c));
        if (n.t === "not") return `¬${w(n.a)}`;
        return `${w(n.a)} ${SIMB[n.t]} ${w(n.b)}`;
    };
    const avaliar = (n, env) => {
        switch (n.t) {
            case "var": return env[n.n];
            case "const": return n.v;
            case "not": return !avaliar(n.a, env);
            case "and": return avaliar(n.a, env) && avaliar(n.b, env);
            case "or": return avaliar(n.a, env) || avaliar(n.b, env);
            case "xor": return avaliar(n.a, env) !== avaliar(n.b, env);
            case "imp": return !avaliar(n.a, env) || avaliar(n.b, env);
            case "bic": return avaliar(n.a, env) === avaliar(n.b, env);
        }
        return false;
    };
    const variaveis = (nodes) => {
        const s = new Set();
        const walk = (n) => { if (n.t === "var") s.add(n.n); if (n.a) walk(n.a); if (n.b) walk(n.b); };
        nodes.forEach(walk);
        return [...s].sort((x, y) => x.toLowerCase().localeCompare(y.toLowerCase()) || x.localeCompare(y));
    };
    /** Subexpressões em pós-ordem (as colunas intermediárias da tabela), sem repetir. */
    const subexpr = (n, lista = [], vistos = new Set()) => {
        if (n.a) subexpr(n.a, lista, vistos);
        if (n.b) subexpr(n.b, lista, vistos);
        if (n.t !== "var" && n.t !== "const") {
            const k = str(n);
            if (!vistos.has(k)) { vistos.add(k); lista.push(n); }
        }
        return lista;
    };
    /** Todas as valorações, começando com tudo verdadeiro (ordem usada nos livros e nas provas). */
    const linhas = (vars) => Array.from({ length: 2 ** vars.length }, (_, i) =>
        Object.fromEntries(vars.map((v, j) => [v, !((i >> (vars.length - 1 - j)) & 1)])));

    // Negação "empurrada" pelas leis de De Morgan (só até onde precisa).
    const neg = (n) => {
        switch (n.t) {
            case "var": return { t: "not", a: n };
            case "const": return { t: "const", v: !n.v };
            case "not": return n.a;
            case "and": return { t: "or", a: neg(n.a), b: neg(n.b) };
            case "or": return { t: "and", a: neg(n.a), b: neg(n.b) };
            case "imp": return { t: "and", a: n.a, b: neg(n.b) };
            case "bic": return { t: "xor", a: n.a, b: n.b };
            case "xor": return { t: "bic", a: n.a, b: n.b };
        }
        return { t: "not", a: n };
    };

    const VF = (b) => `<td class="${b ? "lg-v" : "lg-f"}">${b ? "V" : "F"}</td>`;
    const erro = (out, msg) => { $(out).innerHTML = `<p class="calc-err">${M.esc(msg)}</p>`; };
    const card = (rot, val, nota = "") => `<div class="res-card"><span>${rot}</span><strong>${val}${nota ? `<span class="calc-note">${nota}</span>` : ""}</strong></div>`;
    const limiteVars = (vars) => {
        if (vars.length > MAX_VARS) throw new Error(`até ${MAX_VARS} proposições diferentes (${2 ** MAX_VARS} linhas); esta tem ${vars.length}`);
    };
    const classifica = (vals) => (vals.every(Boolean) ? ["tautologia", "ok", "verdadeira em todas as linhas"]
        : vals.some(Boolean) ? ["contingência", "warn", "às vezes V, às vezes F"]
            : ["contradição", "bad", "falsa em todas as linhas"]);

    // ---------- Abas ----------
    const ABAS = ["tabela", "equiv", "arg"];
    let aba = M.store.get("lg:aba", "tabela");
    const mostrarAba = (n) => {
        aba = ABAS.includes(n) ? n : "tabela";
        M.store.set("lg:aba", aba);
        ABAS.forEach((a) => ($(`lg-${a}`).hidden = a !== aba));
        $("lg-modo").querySelectorAll("button").forEach((b) => {
            b.classList.toggle("active", b.dataset.modo === aba);
            b.setAttribute("aria-selected", String(b.dataset.modo === aba));
        });
        render();
    };
    $("lg-modo").addEventListener("click", (e) => {
        const b = e.target.closest("[data-modo]");
        if (b) mostrarAba(b.dataset.modo);
    });

    // ==================== Tabela-verdade ====================
    const renderTabela = () => {
        let e;
        try { e = analisar($("lg-exp").value); } catch (err) { $("lg-exp").classList.add("bad"); erro("lg-t-out", err.message); return; }
        $("lg-exp").classList.remove("bad");
        const vars = variaveis([e]);
        try { limiteVars(vars); } catch (err) { erro("lg-t-out", err.message); return; }
        const cols = subexpr(e);
        const rows = linhas(vars);
        const res = rows.map((env) => avaliar(e, env));
        const [cls, tom, expl] = classifica(res);
        const nV = res.filter(Boolean).length;

        const corpo = rows.map((env, i) => `<tr>${vars.map((v) => VF(env[v])).join("")}${cols.map((c) => {
            const v = avaliar(c, env);
            return c === cols[cols.length - 1] ? VF(v).replace('class="', 'class="res ') : VF(v);
        }).join("")}${cols.length ? "" : VF(res[i]).replace('class="', 'class="res ')}</tr>`).join("");
        const cab = `<tr>${vars.map((v) => `<th>${v}</th>`).join("")}${cols.length ? cols.map((c) => `<th>${M.esc(str(c))}</th>`).join("") : `<th>${M.esc(str(e))}</th>`}</tr>`;

        // Forma normal disjuntiva (uma parcela por linha verdadeira).
        const lit = (env, v) => (env[v] ? v : `¬${v}`);
        let fnd = "";
        if (vars.length && nV && nV < rows.length && nV <= 16) {
            fnd = rows.filter((_, i) => res[i]).map((env) => `(${vars.map((v) => lit(env, v)).join(" ∧ ")})`).join(" ∨ ");
        }

        // Formas equivalentes úteis em provas.
        const eq = [];
        if (e.t === "imp") {
            eq.push(["Contrapositiva (equivalente)", str({ t: "imp", a: neg(e.b), b: neg(e.a) })]);
            eq.push(["Como disjunção (equivalente)", str({ t: "or", a: neg(e.a), b: e.b })]);
            eq.push(["Recíproca (<em>não</em> é equivalente)", str({ t: "imp", a: e.b, b: e.a })]);
        } else if (e.t === "bic") {
            eq.push(["Duas condicionais (equivalente)", str({ t: "and", a: { t: "imp", a: e.a, b: e.b }, b: { t: "imp", a: e.b, b: e.a } })]);
        } else if (e.t === "or") {
            eq.push(["Como condicional (equivalente)", str({ t: "imp", a: neg(e.a), b: e.b })]);
        }

        $("lg-t-out").innerHTML = `
            <div class="res-banner ${tom}"><strong>${M.esc(str(e))} é uma ${cls}</strong><span>${expl}: V em ${nV} de ${rows.length} linha(s) · ${vars.length} proposição(ões) simples → 2${vars.length ? `<sup>${vars.length}</sup>` : "⁰"} = ${rows.length} linha(s).</span></div>
            <div class="mat-wrap"><table class="prob-table lg-tab"><thead>${cab}</thead><tbody>${corpo}</tbody></table></div>
            <div class="res-cards">
                ${card("Negação (De Morgan)", M.esc(str(neg(e))), "¬(" + M.esc(str(e)) + ") sem o “não” na frente")}
                ${eq.map(([r, v]) => card(r, M.esc(v))).join("")}
                ${fnd ? card("Forma normal disjuntiva", M.esc(fnd), "uma parcela para cada linha V") : ""}
            </div>`;
    };

    // ==================== Equivalência ====================
    const renderEquiv = () => {
        let a, b;
        try { a = analisar($("lg-e1").value); $("lg-e1").classList.remove("bad"); } catch (err) { $("lg-e1").classList.add("bad"); erro("lg-e-out", "1ª proposição: " + err.message); return; }
        try { b = analisar($("lg-e2").value); $("lg-e2").classList.remove("bad"); } catch (err) { $("lg-e2").classList.add("bad"); erro("lg-e-out", "2ª proposição: " + err.message); return; }
        const vars = variaveis([a, b]);
        try { limiteVars(vars); } catch (err) { erro("lg-e-out", err.message); return; }
        const rows = linhas(vars);
        const ra = rows.map((env) => avaliar(a, env)), rb = rows.map((env) => avaliar(b, env));
        const iguais = ra.every((v, i) => v === rb[i]);
        const aImpB = ra.every((v, i) => !v || rb[i]);
        const bImpA = rb.every((v, i) => !v || ra[i]);
        const negacao = ra.every((v, i) => v !== rb[i]);
        const sa = M.esc(str(a)), sb = M.esc(str(b));
        let msg;
        if (iguais) msg = [`${sa} ≡ ${sb}`, "ok", "São equivalentes: têm a mesma tabela-verdade (o bicondicional entre elas é tautologia)."];
        else if (negacao) msg = [`${sb} é a negação de ${sa}`, "warn", "Valores opostos em todas as linhas: uma é a negação da outra."];
        else if (aImpB) msg = [`${sa} ⇒ ${sb}`, "warn", "Não são equivalentes, mas a 1ª implica logicamente a 2ª (sempre que a 1ª é V, a 2ª também é)."];
        else if (bImpA) msg = [`${sb} ⇒ ${sa}`, "warn", "Não são equivalentes, mas a 2ª implica logicamente a 1ª."];
        else msg = ["Não são equivalentes", "bad", "As linhas destacadas mostram onde os valores diferem."];
        const corpo = rows.map((env, i) => `<tr class="${ra[i] !== rb[i] ? "lg-bad" : ""}">${vars.map((v) => VF(env[v])).join("")}${VF(ra[i])}${VF(rb[i])}${VF(ra[i] === rb[i]).replace('class="', 'class="res ')}</tr>`).join("");
        $("lg-e-out").innerHTML = `
            <div class="res-banner ${msg[1]}"><strong>${msg[0]}</strong><span>${msg[2]}</span></div>
            <div class="mat-wrap"><table class="prob-table lg-tab"><thead><tr>${vars.map((v) => `<th>${v}</th>`).join("")}<th>${sa}</th><th>${sb}</th><th>iguais?</th></tr></thead><tbody>${corpo}</tbody></table></div>`;
    };

    // ==================== Argumento ====================
    const renderArg = () => {
        const textos = $("lg-prem").value.split(/\n|;/).map((s) => s.trim()).filter(Boolean);
        if (!textos.length) { erro("lg-a-out", "Escreva ao menos uma premissa (uma por linha)."); return; }
        let prem, conc;
        try {
            prem = textos.map((t, i) => { try { return analisar(t); } catch (err) { throw new Error(`premissa ${i + 1}: ${err.message}`); } });
            $("lg-prem").classList.remove("bad");
        } catch (err) { $("lg-prem").classList.add("bad"); erro("lg-a-out", err.message); return; }
        try { conc = analisar($("lg-conc").value); $("lg-conc").classList.remove("bad"); } catch (err) { $("lg-conc").classList.add("bad"); erro("lg-a-out", "conclusão: " + err.message); return; }
        const vars = variaveis([...prem, conc]);
        try { limiteVars(vars); } catch (err) { erro("lg-a-out", err.message); return; }
        const rows = linhas(vars);
        let criticas = 0;
        const contra = [];
        const corpo = rows.map((env, i) => {
            const pv = prem.map((p) => avaliar(p, env));
            const cv = avaliar(conc, env);
            const todas = pv.every(Boolean);
            if (todas) { criticas++; if (!cv) contra.push(env); }
            const cls = todas ? (cv ? "lg-crit" : "lg-bad") : "";
            return `<tr class="${cls}">${vars.map((v) => VF(env[v])).join("")}${pv.map(VF).join("")}${VF(cv).replace('class="', 'class="res ')}<td class="calc-note">${todas ? (cv ? "premissas V → conclusão V" : "contraexemplo") : ""}</td></tr>`;
        }).join("");
        const valido = !contra.length;
        const sP = prem.map((p) => M.esc(str(p))).join(" ; ");
        const banner = !criticas
            ? `<div class="res-banner warn"><strong>Válido (premissas incompatíveis)</strong><span>As premissas nunca são verdadeiras ao mesmo tempo; por definição, o argumento é válido, mas não prova nada.</span></div>`
            : valido
                ? `<div class="res-banner ok"><strong>Argumento válido: ${sP} ⊢ ${M.esc(str(conc))}</strong><span>Em todas as ${criticas} linha(s) com as premissas verdadeiras, a conclusão também é verdadeira.</span></div>`
                : `<div class="res-banner bad"><strong>Argumento inválido (falácia)</strong><span>Há ${contra.length} linha(s) com todas as premissas V e a conclusão F. Contraexemplo: ${vars.map((v) => `${v} = ${contra[0][v] ? "V" : "F"}`).join(", ")}.</span></div>`;
        $("lg-a-out").innerHTML = `${banner}
            <div class="mat-wrap"><table class="prob-table lg-tab"><thead><tr>${vars.map((v) => `<th>${v}</th>`).join("")}${prem.map((p, i) => `<th title="Premissa ${i + 1}">P${i + 1}: ${M.esc(str(p))}</th>`).join("")}<th>C: ${M.esc(str(conc))}</th><th></th></tr></thead><tbody>${corpo}</tbody></table></div>
            <p class="calc-note">Linhas verdes: premissas todas V (linhas críticas). Linhas vermelhas: contraexemplos. O argumento é válido quando não há nenhuma linha vermelha — ou seja, quando (P1 ∧ P2 ∧ …) → C é uma tautologia.</p>`;
    };

    const render = () => ({ tabela: renderTabela, equiv: renderEquiv, arg: renderArg })[aba]();

    // ----- Teclado de símbolos: insere no último campo usado -----
    let ultimo = $("lg-exp");
    $("page-logica").addEventListener("focusin", (e) => {
        if (e.target.matches("input[type=text], textarea")) ultimo = e.target;
    });
    $("page-logica").querySelectorAll("[data-ins]").forEach((btn) => btn.addEventListener("click", () => {
        const campo = !ultimo.closest("[hidden]") ? ultimo : document.querySelector(`#lg-${aba} input, #lg-${aba} textarea`);
        const s = btn.dataset.ins;
        const ini = campo.selectionStart ?? campo.value.length, fim = campo.selectionEnd ?? ini;
        campo.value = campo.value.slice(0, ini) + s + campo.value.slice(fim);
        campo.focus();
        campo.setSelectionRange(ini + s.length, ini + s.length);
        campo.dispatchEvent(new Event("input"));
    }));

    // Exemplos
    const EXEMPLOS = {
        "lg-ex-t1": { "lg-exp": "(p → q) ↔ (¬q → ¬p)" },
        "lg-ex-t2": { "lg-exp": "p ∧ ¬p" },
        "lg-ex-t3": { "lg-exp": "(p ∧ q) → r" },
        "lg-ex-e1": { "lg-e1": "¬(p ∧ q)", "lg-e2": "¬p ∨ ¬q" },
        "lg-ex-e2": { "lg-e1": "p → q", "lg-e2": "q → p" },
        "lg-ex-e3": { "lg-e1": "¬(p → q)", "lg-e2": "p ∧ ¬q" },
        "lg-ex-a1": { "lg-prem": "p → q\np", "lg-conc": "q" },
        "lg-ex-a2": { "lg-prem": "p → q\nq → r", "lg-conc": "p → r" },
        "lg-ex-a3": { "lg-prem": "p → q\nq", "lg-conc": "p" },
    };
    document.querySelectorAll("#page-logica [data-lg-ex]").forEach((btn) => btn.addEventListener("click", () => {
        Object.entries(EXEMPLOS[btn.dataset.lgEx]).forEach(([id, v]) => {
            $(id).value = v;
            $(id).dispatchEvent(new Event("input"));
        });
    }));

    const ids = ["lg-exp", "lg-e1", "lg-e2", "lg-prem", "lg-conc"];
    M.persist(ids);
    ids.forEach((id) => $(id).addEventListener("input", render));
    mostrarAba(aba);
})();
