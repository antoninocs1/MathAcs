// Tutorial de Transações e Concorrência: analisador de escalonamentos (conflitos, grafo de precedência,
// recuperabilidade, anomalias) e simulação do bloqueio em duas fases estrito.
(() => {
    const MAX_OPS = 60;
    class ErroEscala extends Error {}

    /** "R1(X) W2(X) C1 A2" → [{ t, tx, item }] */
    const ler = (texto) => {
        const ops = [], fim = new Set();
        const resto = texto.replace(/([RWLECA])\s*_?(\d{1,2})(?:\s*[([]\s*([\p{L}_][\p{L}\p{N}_]*)\s*[)\]])?/giu, (tudo, letra, n, item) => {
            const t = { L: "R", E: "W" }[letra.toUpperCase()] || letra.toUpperCase(), tx = Number(n);
            if ("RW".includes(t) && !item) throw new ErroEscala(`Falta o item em “${tudo.trim()}”. Exemplo: ${t}${n}(X).`);
            if ("CA".includes(t) && item) throw new ErroEscala(`“${tudo.trim()}”: C e A não levam item. Exemplo: ${t}${n}.`);
            if (fim.has(tx)) throw new ErroEscala(`T${tx} já terminou e não pode ter outra operação (${tudo.trim()}).`);
            if ("CA".includes(t)) fim.add(tx);
            ops.push({ t, tx, item: item ? item.toUpperCase() : null });
            return " ";
        }).replace(/[\s,;.→>-]+/g, "");
        if (resto) throw new ErroEscala(`Não entendi “${resto.slice(0, 20)}”. Use R1(X), W1(X), C1 e A1.`);
        if (!ops.length) throw new ErroEscala("Escreva um escalonamento, como R1(X) R2(X) W1(X) W2(X) C1 C2.");
        if (ops.length > MAX_OPS) throw new ErroEscala(`Use no máximo ${MAX_OPS} operações.`);
        return ops;
    };
    const txt = (o) => `${o.t}${o.tx}${o.item ? `(${o.item})` : ""}`;

    /** Procura um ciclo num grafo { nó: Set(vizinhos) }. Devolve a lista de nós ou null. */
    const ciclo = (nos, adj) => {
        const cor = new Map(), pilha = [];
        const visita = (n) => {
            cor.set(n, 1);
            pilha.push(n);
            for (const v of [...(adj.get(n) || [])].sort((a, b) => a - b)) {
                if (cor.get(v) === 1) return pilha.slice(pilha.indexOf(v));
                if (!cor.has(v)) { const c = visita(v); if (c) return c; }
            }
            cor.set(n, 2);
            pilha.pop();
            return null;
        };
        for (const n of nos) if (!cor.has(n)) { const c = visita(n); if (c) return c; }
        return null;
    };

    const analisar = (texto) => {
        const ops = ler(texto);
        const txs = [...new Set(ops.map((o) => o.tx))].sort((a, b) => a - b);
        // Quem não terminou é confirmado no fim, na ordem da última operação.
        const abertas = txs.filter((t) => !ops.some((o) => o.tx === t && "CA".includes(o.t)));
        const ultima = (t) => ops.reduce((u, o, k) => (o.tx === t ? k : u), -1);
        abertas.sort((a, b) => ultima(a) - ultima(b));
        const s = [...ops, ...abertas.map((tx) => ({ t: "C", tx, item: null, implicito: true }))];
        const fimDe = new Map(s.map((o, k) => [o, k]).filter(([o]) => "CA".includes(o.t)).map(([o, k]) => [o.tx, { k, t: o.t }]));
        const abortou = (tx) => fimDe.get(tx).t === "A";

        // Conflitos e grafo de precedência: só entre transações confirmadas
        const conflitos = [];
        s.forEach((a, i) => s.slice(i + 1).forEach((b) => {
            if (a.item && a.item === b.item && a.tx !== b.tx && (a.t === "W" || b.t === "W") && !abortou(a.tx) && !abortou(b.tx)) conflitos.push([a, b]);
        }));
        const nos = txs.filter((t) => !abortou(t));
        const adj = new Map(nos.map((n) => [n, new Set()]));
        conflitos.forEach(([a, b]) => adj.get(a.tx).add(b.tx));
        const volta = ciclo(nos, adj);
        const ordem = [];
        if (!volta) {
            const falta = new Set(nos);
            while (falta.size) {
                const n = [...falta].find((x) => ![...falta].some((y) => adj.get(y).has(x)));
                ordem.push(n);
                falta.delete(n);
            }
        }

        // Recuperabilidade: de quem cada leitura lê e o que estava sem confirmar
        const ativo = (tx, k) => fimDe.get(tx).k > k;
        const escritor = (item, k) => {
            for (let j = k - 1; j >= 0; j--) {
                const o = s[j];
                if (o.t === "W" && o.item === item && !(abortou(o.tx) && !ativo(o.tx, k))) return o;
            }
            return null;
        };
        const naoRecuperavel = [], cascata = [], naoEstrito = [];
        s.forEach((o, k) => {
            if (!o.item) return;
            const w = escritor(o.item, k);
            if (!w || w.tx === o.tx || !ativo(w.tx, k)) return;
            naoEstrito.push(`${txt(o)} usa ${o.item}, escrito por T${w.tx} ainda sem confirmação`);
            if (o.t !== "R") return;
            cascata.push(`${txt(o)} lê ${o.item} escrito por T${w.tx}, ainda sem confirmação`);
            const eu = fimDe.get(o.tx), ele = fimDe.get(w.tx);
            if (eu.t === "C" && (ele.t === "A" || ele.k > eu.k)) naoRecuperavel.push(`T${o.tx} leu ${o.item} de T${w.tx} e confirmou ${ele.t === "A" ? `, mas T${w.tx} abortou` : `antes de T${w.tx}`}`.replace(" ,", ","));
        });

        // Anomalias
        const anomalias = new Set();
        s.forEach((r, i) => {
            if (r.t !== "R") return;
            const depois = s.slice(i + 1);
            const jw = depois.findIndex((o) => o.t === "W" && o.item === r.item && o.tx !== r.tx);
            if (jw < 0) return;
            const w = depois[jw];
            // Se a própria transação já escreveu ou releu antes, a janela é outra leitura.
            if (depois.slice(0, jw).some((o) => o.tx === r.tx && (o.item === r.item || !o.item))) return;
            const volta2 = depois.slice(jw + 1).find((o) => o.tx === r.tx && (o.item === r.item || !o.item));
            if (volta2?.t === "W" && !abortou(w.tx) && !abortou(r.tx)) anomalias.add(`Atualização perdida em ${r.item}: T${r.tx} leu antes de ${txt(w)} e escreveu por cima.`);
            if (volta2?.t === "R") anomalias.add(`Leitura não repetível em ${r.item}: T${r.tx} lê duas vezes e T${w.tx} escreve no meio.`);
        });
        cascata.forEach((c) => anomalias.add(`Leitura suja: ${c}.`));
        return { s, txs, conflitos, nos, adj, ciclo: volta, ordem, naoRecuperavel, cascata, naoEstrito, anomalias: [...anomalias], implicitos: abertas };
    };

    /** 2PL estrito: S para ler, X para escrever, tudo liberado no fim. No impasse, aborta a mais nova (maior número). */
    const simular = (s) => {
        const locks = new Map(), passos = [], fila = new Map(), bloqueada = new Map(), mortas = new Set();
        const donos = (item) => { if (!locks.has(item)) locks.set(item, new Map()); return locks.get(item); };
        const impede = (o) => [...donos(o.item)].filter(([tx, m]) => tx !== o.tx && (o.t === "W" || m === "X")).map(([tx]) => tx);
        const soltar = (tx) => locks.forEach((d) => d.delete(tx));
        const anotar = (op, acao, tipo = "ok") => passos.push({ op, acao, tipo });
        const executar = (o) => {
            if (!o.item) {
                const tinha = [...locks].filter(([, d]) => d.has(o.tx)).map(([i]) => i);
                soltar(o.tx);
                anotar(txt(o), `T${o.tx} ${o.t === "C" ? "confirma" : "aborta"}${tinha.length ? ` e libera ${tinha.join(", ")}` : ""}`);
                return true;
            }
            const quem = impede(o);
            if (quem.length) {
                if (!bloqueada.has(o.tx)) { bloqueada.set(o.tx, o); anotar(txt(o), `T${o.tx} espera: ${o.item} está com ${quem.map((q) => `T${q} (${donos(o.item).get(q)})`).join(" e ")}`, "espera"); }
                return false;
            }
            const d = donos(o.item), antes = d.get(o.tx), quer = o.t === "W" ? "X" : "S";
            if (antes !== "X" && antes !== quer) { d.set(o.tx, quer); anotar(txt(o), `T${o.tx} ${antes ? "promove o bloqueio de" : "obtém"} ${antes ? `${o.item} de S para X` : `${quer} em ${o.item}`}`); } else anotar(txt(o), `T${o.tx} já tem ${antes} em ${o.item}`);
            return true;
        };
        const andar = (tx) => {
            const f = fila.get(tx) || [];
            while (f.length && executar(f[0])) { f.shift(); bloqueada.delete(tx); }
        };
        const acordar = () => {
            for (let mudou = true; mudou;) {
                mudou = false;
                for (const tx of [...bloqueada.keys()]) {
                    if (!bloqueada.has(tx) || impede(bloqueada.get(tx)).length) continue;
                    bloqueada.delete(tx);
                    andar(tx);
                    mudou = true;
                }
            }
        };
        const impasse = () => {
            const adj = new Map([...bloqueada].map(([tx, o]) => [tx, new Set(impede(o))]));
            const c = ciclo([...adj.keys()], adj);
            if (!c) return false;
            const vitima = Math.max(...c);
            anotar("⚠", `Impasse: ${[...c, c[0]].map((x) => `T${x}`).join(" → ")}. T${vitima}, a mais nova, é abortada e precisa recomeçar`, "impasse");
            mortas.add(vitima);
            bloqueada.delete(vitima);
            fila.set(vitima, []);
            soltar(vitima);
            return true;
        };
        for (const o of s) {
            if (mortas.has(o.tx)) continue;
            if (!fila.has(o.tx)) fila.set(o.tx, []);
            fila.get(o.tx).push(o);
            if (bloqueada.has(o.tx)) continue;
            andar(o.tx);
            if (!o.item) acordar();
            while (impasse()) acordar();
        }
        return { passos, mortas: [...mortas] };
    };

    const rodar = (texto) => {
        try {
            const a = analisar(texto);
            return { ...a, sim: simular(a.s) };
        } catch (e) {
            if (e instanceof ErroEscala) return { erro: e.message };
            throw e;
        }
    };
    globalThis.MATHACS_ESCALA = { rodar, txt };
    if (typeof document === "undefined") return;

    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS, UI = globalThis.MATHACS_SQL.ui;

    const grafo = ({ nos, adj, ciclo: c }) => {
        const L = 300, A = nos.length < 3 ? 120 : 230, raio = nos.length < 2 ? 0 : nos.length < 3 ? 80 : 82;
        const pos = new Map(nos.map((n, k) => {
            const g = (nos.length < 3 ? Math.PI : -Math.PI / 2) + (2 * Math.PI * k) / nos.length;
            return [n, [L / 2 + raio * Math.cos(g), A / 2 + raio * Math.sin(g)]];
        }));
        const noCiclo = (a, b) => c && c.some((x, k) => x === a && c[(k + 1) % c.length] === b);
        const setas = nos.flatMap((a) => [...adj.get(a)].map((b) => {
            const [x1, y1] = pos.get(a), [x2, y2] = pos.get(b), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
            const curva = adj.get(b).has(a) ? 22 : 0;
            const mx = (x1 + x2) / 2 - uy * curva, my = (y1 + y2) / 2 + ux * curva;
            // Sai e chega na borda do círculo, na direção do ponto de controle
            const borda = (x, y) => { const h = Math.hypot(mx - x, my - y); return [x + ((mx - x) / h) * 22, y + ((my - y) / h) * 22]; };
            const [sx, sy] = borda(x1, y1), [ex, ey] = borda(x2, y2);
            return `<path class="gr-seta${noCiclo(a, b) ? " gr-ciclo" : ""}" d="M${sx.toFixed(1)} ${sy.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" marker-end="url(#tx-ponta${noCiclo(a, b) ? "-c" : ""})"/>`;
        }));
        const alt = nos.flatMap((a) => [...adj.get(a)].map((b) => `T${a} para T${b}`)).join(", ") || "sem arestas";
        return `<svg class="tx-grafo" viewBox="0 0 ${L} ${A}" role="img" aria-label="Grafo de precedência: ${alt}"><defs>${["", "-c"].map((x) => `<marker id="tx-ponta${x}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path class="gr-ponta${x ? " gr-ponta-c" : ""}" d="M0 0L8 4L0 8Z"/></marker>`).join("")}</defs>${setas.join("")}${nos.map((n) => `<circle class="gr-no" cx="${pos.get(n)[0].toFixed(1)}" cy="${pos.get(n)[1].toFixed(1)}" r="20"/><text x="${pos.get(n)[0].toFixed(1)}" y="${(pos.get(n)[1] + 5).toFixed(1)}" text-anchor="middle">T${n}</text>`).join("")}</svg>`;
    };
    const veredito = (nome, falhas, sim, nao) => `<tr><td class="res">${nome}</td><td>${falhas.length ? "✘ Não" : "✔ Sim"}</td><td>${falhas.length ? `${M.esc([...new Set(falhas)].slice(0, 3).join("; "))}. ${nao}` : sim}</td></tr>`;

    const mostrar = (r) => {
        if (r.erro) return `<p class="calc-err">${M.esc(r.erro)}</p>`;
        const emT = (v) => v.map((x) => `T${x}`).join(" → ");
        return `<h4>Linha do tempo</h4>
            <div class="mat-wrap"><table class="prob-table tx-grade"><thead><tr><th>Tempo</th>${r.txs.map((t) => `<th>T${t}</th>`).join("")}</tr></thead><tbody>${r.s.map((o, k) => `<tr><td>${k + 1}</td>${r.txs.map((t) => `<td>${t === o.tx ? `<span class="tx-op tx-${o.t}">${txt(o)}</span>` : ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
            ${r.implicitos.length ? `<p class="calc-note">${r.implicitos.map((t) => `T${t}`).join(", ")} sem C nem A: considerei a confirmação no fim.</p>` : ""}
            <h4>Grafo de precedência</h4>${grafo(r)}
            <p class="${r.ciclo ? "sql-errado" : "sql-certo"}">${r.ciclo ? `✘ Não é serializável em conflito: há o ciclo ${emT([...r.ciclo, r.ciclo[0]])}.` : `✔ É serializável em conflito${r.ordem.length ? `, equivalente à ordem serial ${emT(r.ordem)}` : ""}.`}</p>
            <details><summary>Conflitos (${r.conflitos.length})</summary><p>${r.conflitos.length ? r.conflitos.map(([a, b]) => `${txt(a)} → ${txt(b)}`).join("; ") : "Nenhum par de transações confirmadas usa o mesmo item com ao menos uma escrita."}</p></details>
            <h4>Recuperação</h4>
            <div class="mat-wrap"><table class="prob-table"><thead><tr><th>Propriedade</th><th>Vale?</th><th>Por quê</th></tr></thead><tbody>
                ${veredito("Recuperável", r.naoRecuperavel, "Ninguém confirma antes de quem escreveu o que leu.", "Não dá mais para desfazer.")}
                ${veredito("Sem aborto em cascata", r.cascata, "Só se lê o que já foi confirmado.", "Um aborto pode arrastar o outro.")}
                ${veredito("Estrito", r.naoEstrito, "Só se lê ou sobrescreve o que já foi confirmado.", "O UNDO simples não basta.")}
            </tbody></table></div>
            <h4>Problemas encontrados</h4>${r.anomalias.length ? `<ul>${r.anomalias.map((a) => `<li>${M.esc(a)}</li>`).join("")}</ul>` : "<p>Nenhuma atualização perdida, leitura suja ou leitura não repetível.</p>"}
            <h4>Com bloqueio em duas fases estrito</h4>
            <div class="mat-wrap"><table class="prob-table"><thead><tr><th>Operação</th><th>O que acontece</th></tr></thead><tbody>${r.sim.passos.map((p) => `<tr class="tx-${p.tipo}"><td class="res">${p.op}</td><td>${p.acao}.</td></tr>`).join("")}</tbody></table></div>`;
    };
    M.aoCarregar("tutorial-transacoes", (pagina) => {
        const campo = $("tx-texto"), out = $("tx-out");
        const executar = () => (out.innerHTML = mostrar(rodar(campo.value)));
        M.persist(["tx-texto"]);
        $("tx-rodar").addEventListener("click", executar);
        campo.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); executar(); } });
        const abrir = (s) => { campo.value = s; M.store.set("campo:tx-texto", s); executar(); };
        [["Atualização perdida", "R1(X) R2(X) W1(X) W2(X) C1 C2"], ["Leitura suja", "R1(X) W1(X) R2(X) W2(X) C2 A1"], ["Não repetível", "R1(X) R2(X) W2(X) C2 R1(X) C1"], ["Serializável", "R1(X) W1(X) R2(X) W2(X) R1(Y) W1(Y) C1 R2(Y) W2(Y) C2"], ["Impasse", "R1(X) R2(Y) W1(Y) W2(X) C1 C2"], ["Três transações", "R1(X) W2(X) R3(Y) W1(Y) W3(Z) R2(Z) C1 C2 C3"]]
            .forEach(([nome, s]) => $("tx-exemplos").append(UI.botao(nome, "btn-ghost", () => abrir(s))));
        pagina.querySelectorAll("[data-escala]").forEach((el) => {
            const b = UI.botao("▶ Analisar", "btn-ghost", () => { abrir(el.dataset.escala); $("tx-lab").scrollIntoView({ behavior: "smooth", block: "start" }); });
            el.append(" ", b);
        });
    });
})();
