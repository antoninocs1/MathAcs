// Operações com dois números (a e b): as do n7 em Delphi (+, −, ×, ÷, elevado a, % de, raiz, 1/x elevado a,
// div e mod) e mais MDC, MMC (com o algoritmo de Euclides passo a passo), logaritmo, porcentagens e médias.
window.MATHACS.aoCarregar("operacoes", () => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;

    M.persist(["op-a", "op-b"]);

    const out = $("op-out");
    const f = (x) => M.fmt(x, 12);

    const euclides = (a, b) => {
        a = Math.abs(a); b = Math.abs(b);
        const passos = [];
        while (b) {
            passos.push(`${M.fmt(a)} = ${M.fmt(b)} × ${M.fmt(Math.floor(a / b))} + <strong>${M.fmt(a % b)}</strong>`);
            [a, b] = [b, a % b];
        }
        return { mdc: a, passos };
    };

    const render = () => {
        const a = M.num($("op-a").value);
        const b = M.num($("op-b").value);
        if (Number.isNaN(a) || Number.isNaN(b)) {
            out.innerHTML = `<p class="calc-err">Digite dois números (ex.: 12, −3,5 ou 1/4).</p>`;
            return;
        }
        const linhas = [];
        const add = (nome, expr, valor, obs = "") => linhas.push({ nome, expr, valor, obs });
        const tenta = (fn) => {
            try {
                const v = fn();
                return Number.isFinite(v) ? f(v) : `<span class="calc-err">${Number.isNaN(v) ? "não definido" : "infinito"}</span>`;
            } catch (e) { return `<span class="calc-err">${M.esc(e.message)}</span>`; }
        };
        const exige = (cond, msg, fn) => () => { if (!cond) throw new Error(msg); return fn(); };

        add("Soma", "a + b", tenta(() => a + b));
        add("Subtração", "a − b", tenta(() => a - b));
        add("Multiplicação", "a × b", tenta(() => a * b));
        add("Divisão", "a ÷ b", tenta(exige(b !== 0, "divisão por zero", () => a / b)));
        add("Potência", "aᵇ", tenta(exige(!(a < 0 && !Number.isInteger(b)), "base negativa com expoente fracionário", () => a ** b)), "n7: “elevado à”");
        add("Inverso da potência", "1 / aᵇ", tenta(exige(a !== 0, "a = 0", () => 1 / a ** b)), "n7: “1/x elevado à”");
        add("Porcentagem", "a% de b = a·b/100", tenta(() => (a * b) / 100), "n7: “% de”");
        add("a é quantos % de b", "a/b × 100", tenta(exige(b !== 0, "b = 0", () => (a / b) * 100)));
        add("Variação de a para b", "(b − a)/a × 100", tenta(exige(a !== 0, "a = 0", () => ((b - a) / a) * 100)), "em %");
        add("Raiz de índice a", "ᵃ√b", tenta(exige(a !== 0, "índice zero", () => {
            if (b < 0 && Number.isInteger(a) && Math.abs(a) % 2 === 1) return -((-b) ** (1 / a));
            if (b < 0) throw new Error("índice par de negativo");
            return b ** (1 / a);
        })), "n7: “Raiz” (a = índice, b = radicando)");
        add("Logaritmo", "logₐ b", tenta(exige(a > 0 && a !== 1 && b > 0, "precisa a > 0, a ≠ 1 e b > 0", () => Math.log(b) / Math.log(a))));
        add("Divisão inteira", "a div b", tenta(exige(Math.trunc(b) !== 0, "divisão por zero", () => Math.trunc(Math.trunc(a) / Math.trunc(b)))), "n7: “div” (trunca a e b)");
        add("Resto", "a mod b", tenta(exige(Math.trunc(b) !== 0, "divisão por zero", () => Math.trunc(a) % Math.trunc(b))), "n7: “mod” (sinal de a, como no Delphi)");
        add("Hipotenusa", "√(a² + b²)", tenta(() => Math.hypot(a, b)));
        add("Média aritmética", "(a + b)/2", tenta(() => (a + b) / 2));
        add("Média geométrica", "√(a·b)", tenta(exige(a * b >= 0, "a·b negativo", () => Math.sqrt(a * b))));
        add("Média harmônica", "2ab/(a + b)", tenta(exige(a + b !== 0 && a !== 0 && b !== 0, "a + b = 0", () => (2 * a * b) / (a + b))));

        let mdcHtml = "";
        if (Number.isInteger(a) && Number.isInteger(b) && Math.abs(a) < 1e15 && Math.abs(b) < 1e15) {
            const e = euclides(a, b);
            const mmc = a === 0 || b === 0 ? 0 : Math.abs(a * b) / e.mdc;
            add("MDC", "mdc(a, b)", f(e.mdc), "algoritmo de Euclides");
            add("MMC", "mmc(a, b) = |a·b|/mdc", f(mmc));
            mdcHtml = e.passos.length
                ? `<details class="passos"><summary>Algoritmo de Euclides para mdc(${M.fmt(a)}, ${M.fmt(b)})</summary><ol>${e.passos.map((p) => `<li>${p}</li>`).join("")}</ol>
                   <p>O último resto diferente de zero é o MDC: <strong>${M.fmt(e.mdc)}</strong>. MMC = |${M.fmt(a)} × ${M.fmt(b)}| ÷ ${M.fmt(e.mdc)} = <strong>${M.fmt(mmc)}</strong>.</p></details>`
                : "";
        } else {
            add("MDC e MMC", "mdc, mmc", `<span class="calc-note">só para inteiros</span>`);
        }

        out.innerHTML = `
            <table class="prob-table op-table">
                <thead><tr><th>Operação</th><th>Fórmula</th><th>Resultado</th><th>Obs.</th></tr></thead>
                <tbody>${linhas.map((l) => `<tr><td>${l.nome}</td><td class="mono">${l.expr}</td><td class="res">${l.valor}</td><td class="calc-note">${l.obs}</td></tr>`).join("")}</tbody>
            </table>${mdcHtml}`;
    };

    ["op-a", "op-b"].forEach((id) => $(id).addEventListener("input", render));
    $("op-troca").addEventListener("click", () => {
        [$("op-a").value, $("op-b").value] = [$("op-b").value, $("op-a").value];
        $("op-a").dispatchEvent(new Event("input"));
        $("op-b").dispatchEvent(new Event("input"));
    });
    render();
});
