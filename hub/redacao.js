// Tutorial de Redação: esquema-resumo interativo.
// 4 parágrafos x 3 frases; em cada frase o conectivo é escolhido numa lista (ou digitado em "Outro")
// e o complemento é livre. Planejamento, conectivos e textos ficam no localStorage.
(() => {
    const $ = (id) => document.getElementById(id);
    const box = $("red-esquema");
    if (!box) return;

    const KEY = "mathacs-redacao";
    const OUTRO = "__outro";
    const PALAVRAS_POR_LINHA = 11;

    // O primeiro conectivo de cada lista é o do esquema da aula.
    const BLOCOS = [
        {
            nome: "Intro", titulo: "Introdução", linhas: 7, meta: "5 a 7 linhas",
            frases: [
                { dica: "o assunto, nota-se a sua posição", ex: "o cenário das Ciências da Saúde no Brasil, nota-se que a contribuição das mulheres ainda é pouco reconhecida",
                    con: ["Ao se observar", "No Brasil contemporâneo,", "Ao discorrer sobre", "Hodiernamente,", "Na contemporaneidade,", "Sob a ótica de"] },
                { dica: "um contraste, um repertório ou o problema", ex: "que a Constituição de 1988 garante a igualdade entre homens e mulheres, princípio que não se concretiza nos laboratórios e hospitais",
                    con: ["Entretanto, é importante analisar", "Tal fato se evidencia diante de", "Nesse contexto, nota-se", "Contudo, observa-se", "Todavia, é necessário analisar"] },
                { dica: "a 1ª tese e a 2ª tese", ex: "a falta de investimentos em pesquisa e a desvalorização histórica dos feitos femininos",
                    con: ["Logo, vale destacar", "Portanto, cabe avaliar profundamente", "Assim, convém discutir", "Dessa forma, merecem destaque", "Diante disso, é preciso analisar"] },
            ],
        },
        {
            nome: "Des", titulo: "Desenvolvimento 1", linhas: 8, meta: "8 linhas",
            frases: [
                { dica: "a 1ª tese e por que é um problema", ex: "que a escassez de investimentos em pesquisa agrava o problema, pois torna a carreira científica instável para quem já enfrenta a dupla jornada",
                    con: ["Inicialmente, é indubitável pontuar", "Nesse cenário, é indubitável que", "Em primeiro lugar,", "Primordialmente,", "Não há dúvidas de que", "Sob esse viés,"] },
                { dica: "o repertório da 1ª tese", ex: "o caso da biomédica Jaqueline Goes de Jesus, que, em 2020, ajudou a sequenciar o genoma do novo coronavírus em cerca de 48 horas, em um país com poucos recursos para a ciência",
                    con: ["Nesse sentido, é válido ponderar", "Prova disso é", "Segundo", "De acordo com", "Um exemplo disso é", "Conforme"] },
                { dica: "a ligação do repertório com a tese", ex: "que, sem fomento adequado, muitos talentos femininos permanecem invisíveis",
                    con: ["Destarte, isso mostra", "Visto isso, percebe-se", "Dessa maneira, fica evidente", "Isso corrobora a ideia de", "O que justifica"] },
            ],
        },
        {
            nome: "Des", titulo: "Desenvolvimento 2", linhas: 8, meta: "8 linhas",
            frases: [
                { dica: "a 2ª tese e as suas causas", ex: "a desvalorização histórica dos feitos femininos, herança de uma sociedade patriarcal que por séculos afastou as mulheres da universidade",
                    con: ["Além disso, é imprescindível considerar", "Faz-se mister ainda salientar", "Ademais, é importante destacar", "Outrossim, convém ressaltar", "Por outro lado, deve-se considerar"] },
                { dica: "o repertório da 2ª tese", ex: "a trajetória da psiquiatra Nise da Silveira, que humanizou o tratamento psiquiátrico com a arte, mas foi marginalizada por muitos colegas de sua época",
                    con: ["Diante disso, insta salientar", "Um exemplo disso é", "Nesse viés, cabe citar", "Sob essa ótica, destaca-se", "Prova disso é"] },
                { dica: "a consequência, ligada ao tema", ex: "é visível: nomes femininos raramente aparecem nos livros didáticos, o que desestimula novas pesquisadoras",
                    con: ["Assim, o resultado", "Desse modo,", "Consequentemente,", "Com isso,", "Por conseguinte,"] },
            ],
        },
        {
            nome: "Concl", titulo: "Conclusão", linhas: 7, meta: "5 a 7 linhas",
            frases: [
                { dica: "o problema retomado", ex: "o modo como o país financia e divulga a ciência feita por mulheres",
                    con: ["Em suma, existe a necessidade de alterações sobre", "Portanto, é evidente a necessidade de mudanças sobre", "Diante do exposto, é urgente rever", "Haja vista o que foi supracitado, é preciso transformar", "Dessarte, urge repensar"] },
                { dica: "a proposta: agente + ação + meio + finalidade + detalhamento", proposta: true,
                    ex: "dever do Ministério da Ciência, em parceria com o Ministério da Educação, ampliar editais e bolsas para pesquisadoras, com apoio às pesquisadoras mães, e incluir cientistas brasileiras nos materiais didáticos, a fim de inspirar novas vocações",
                    con: ["Nessa perspectiva, é", "Para isso, cabe ao", "Nesse sentido, o Governo Federal deve", "Desse modo, compete ao", "Urge, portanto, que o"] },
                { dica: "o tema retomado como resultado", ex: "a forma de garantir o real reconhecimento das mulheres nas Ciências da Saúde",
                    con: ["Por conseguinte, essa será", "Assim,", "Dessa forma,", "Logo,", "Com isso,"] },
            ],
        },
    ];

    const EXEMPLO_PLANO = {
        tema: "O reconhecimento da contribuição das mulheres nas Ciências da Saúde no Brasil",
        pergunta: "As mulheres são devidamente reconhecidas nas Ciências da Saúde no Brasil?",
        posicao: "Não. O reconhecimento ainda é baixo.",
        tese1: "Falta de investimentos em pesquisa",
        rep1: "Jaqueline Goes de Jesus (genoma do coronavírus, 2020)",
        tese2: "Desvalorização histórica dos feitos femininos",
        rep2: "Nise da Silveira; Constituição, art. 5º, I",
        proposta: "MCTI + MEC: editais e bolsas para pesquisadoras e cientistas nos livros didáticos",
    };

    // ---------- Estado ----------

    const novoEstado = () => ({ plano: {}, frases: BLOCOS.map((b) => b.frases.map(() => ({ c: 0, outro: "", txt: "" }))) });

    const carregar = () => {
        try {
            const salvo = JSON.parse(localStorage.getItem(KEY));
            const e = novoEstado();
            if (salvo && typeof salvo === "object") {
                Object.assign(e.plano, salvo.plano || {});
                e.frases.forEach((linha, b) => linha.forEach((f, i) => Object.assign(f, salvo.frases?.[b]?.[i] || {})));
            }
            return e;
        } catch {
            return novoEstado();
        }
    };

    let estado = carregar();
    const salvar = () => {
        try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch { /* indisponível */ }
    };

    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    const conectivo = (b, i) => {
        const f = estado.frases[b][i];
        if (f.c === OUTRO) return f.outro.trim();
        return BLOCOS[b].frases[i].con[f.c] ?? BLOCOS[b].frases[i].con[0];
    };

    // ---------- Esquema ----------

    const desenhar = () => {
        box.innerHTML = BLOCOS.map((bl, b) => `
            <div class="red-bloco">
                <div class="red-bloco-cab">
                    <span class="red-num">${b + 1}º</span>
                    <span class="red-nome">${bl.nome}</span>
                    <span class="red-linhas">${bl.linhas} linhas</span>
                </div>
                <div class="red-frases">
                    ${bl.frases.map((fr, i) => {
                        const f = estado.frases[b][i];
                        const opcoes = fr.con.map((c, k) => `<option value="${k}"${f.c === k ? " selected" : ""}>${esc(c)}</option>`).join("")
                            + `<option value="${OUTRO}"${f.c === OUTRO ? " selected" : ""}>✎ Outro (digitar)…</option>`;
                        return `
                        <div class="red-frase">
                            <span class="red-seta" aria-hidden="true">➜</span>
                            <div class="red-con">
                                <select data-b="${b}" data-i="${i}" aria-label="Conectivo da frase ${i + 1} do parágrafo ${b + 1}">${opcoes}</select>
                                <input type="text" class="red-outro" data-b="${b}" data-i="${i}" data-campo="outro" value="${esc(f.outro)}"
                                    placeholder="Seu conectivo" aria-label="Conectivo digitado"${f.c === OUTRO ? "" : " hidden"}>
                            </div>
                            <textarea class="red-txt" rows="1" data-b="${b}" data-i="${i}" data-campo="txt"
                                placeholder="${esc(fr.dica)}" aria-label="Complemento: ${esc(fr.dica)}">${esc(f.txt)}</textarea>
                            ${fr.proposta ? `<span class="red-proposta">(propor uma solução)</span>` : ""}
                        </div>`;
                    }).join("")}
                </div>
            </div>`).join("");
        box.querySelectorAll(".red-txt").forEach(ajustarAltura);
        rascunho();
    };

    // A caixa do complemento cresce com o texto, para a frase inteira ficar visível.
    const ajustarAltura = (el) => {
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight + 2}px`;
    };

    // ---------- Rascunho ----------

    const frase = (b, i) => {
        const txt = estado.frases[b][i].txt.trim();
        let s = [conectivo(b, i), txt].filter(Boolean).join(" ").trim();
        if (!txt) return "";
        s = s.charAt(0).toUpperCase() + s.slice(1);
        return /[.!?…:]$/.test(s) ? s : `${s}.`;
    };

    const paragrafos = () => BLOCOS.map((bl, b) => bl.frases.map((_, i) => frase(b, i)).filter(Boolean).join(" "));

    const palavras = (t) => (t.match(/\S+/g) || []).length;

    const rascunho = () => {
        const ps = paragrafos();
        let total = 0;
        const html = ps.map((p, b) => {
            const bl = BLOCOS[b];
            const n = palavras(p);
            const linhas = Math.ceil(n / PALAVRAS_POR_LINHA);
            total += linhas;
            const meta = `${bl.titulo} · ${n} palavras · ≈ ${linhas} linha${linhas === 1 ? "" : "s"} (meta: ${bl.meta})`;
            return `<p class="red-rasc-meta">${esc(meta)}</p>`
                + (p ? `<p class="red-rasc-par">${esc(p)}</p>` : `<p class="red-rasc-par red-vazio">Complete as frases do ${b + 1}º parágrafo no esquema acima.</p>`);
        }).join("");
        $("red-rascunho").innerHTML = html + `<p class="red-rasc-total">Total estimado: ≈ ${total} linhas (meta: 26 a 30)</p>`;
    };

    // ---------- Planejamento ----------

    const campos = document.querySelectorAll("[data-plano]");
    const preencherPlano = () => campos.forEach((el) => (el.value = estado.plano[el.dataset.plano] || ""));
    campos.forEach((el) => el.addEventListener("input", () => {
        estado.plano[el.dataset.plano] = el.value;
        salvar();
    }));

    // ---------- Eventos ----------

    box.addEventListener("change", (ev) => {
        const sel = ev.target.closest("select");
        if (!sel) return;
        const f = estado.frases[sel.dataset.b][sel.dataset.i];
        f.c = sel.value === OUTRO ? OUTRO : Number(sel.value);
        const outro = sel.parentElement.querySelector(".red-outro");
        outro.hidden = f.c !== OUTRO;
        if (f.c === OUTRO) {
            if (!f.outro) f.outro = BLOCOS[sel.dataset.b].frases[sel.dataset.i].con[0];
            outro.value = f.outro;
            outro.focus();
            outro.select();
        }
        salvar();
        rascunho();
    });

    box.addEventListener("input", (ev) => {
        const el = ev.target.closest("[data-campo]");
        if (!el) return;
        if (el.tagName === "TEXTAREA") ajustarAltura(el);
        estado.frases[el.dataset.b][el.dataset.i][el.dataset.campo] = el.value;
        salvar();
        rascunho();
    });

    $("red-variar").addEventListener("click", () => {
        estado.frases.forEach((linha, b) => linha.forEach((f, i) => {
            const n = BLOCOS[b].frases[i].con.length;
            const atual = typeof f.c === "number" ? f.c : -1;
            let k;
            do { k = Math.floor(Math.random() * n); } while (k === atual && n > 1);
            f.c = k;
        }));
        salvar();
        desenhar();
    });

    $("red-padrao").addEventListener("click", () => {
        estado.frases.forEach((linha) => linha.forEach((f) => (f.c = 0)));
        salvar();
        desenhar();
    });

    $("red-exemplo").addEventListener("click", () => {
        estado.plano = { ...EXEMPLO_PLANO };
        estado.frases.forEach((linha, b) => linha.forEach((f, i) => {
            f.c = 0;
            f.txt = BLOCOS[b].frases[i].ex;
        }));
        salvar();
        preencherPlano();
        desenhar();
    });

    $("red-limpar").addEventListener("click", () => {
        if (!confirm("Apagar o planejamento e os textos do esquema?")) return;
        estado = novoEstado();
        salvar();
        preencherPlano();
        desenhar();
    });

    const ROTULOS = { tema: "Tema", pergunta: "Pergunta", posicao: "Resposta", tese1: "1ª tese", rep1: "Repertório 1",
        tese2: "2ª tese", rep2: "Repertório 2", proposta: "Proposta" };

    $("red-copiar").addEventListener("click", async () => {
        const plano = Object.entries(ROTULOS)
            .filter(([k]) => (estado.plano[k] || "").trim())
            .map(([k, r]) => `${r}: ${estado.plano[k].trim()}`);
        const texto = [
            plano.length ? `PLANEJAMENTO\n${plano.join("\n")}` : "",
            `RASCUNHO\n${paragrafos().filter(Boolean).join("\n\n")}`,
        ].filter(Boolean).join("\n\n");
        const aviso = $("red-copiado");
        try {
            await navigator.clipboard.writeText(texto);
            aviso.textContent = "Copiado!";
        } catch {
            aviso.textContent = "Não foi possível copiar neste navegador.";
        }
        setTimeout(() => (aviso.textContent = ""), 2500);
    });

    preencherPlano();
    desenhar();

    // A página começa escondida (altura 0): reajusta as caixas ao abrir o tutorial e ao girar a tela.
    const reajustar = () => box.querySelectorAll(".red-txt").forEach(ajustarAltura);
    document.addEventListener("mathacs-pagina", (ev) => ev.detail === "tutorial-redacao" && requestAnimationFrame(reajustar));
    window.addEventListener("resize", reajustar);
})();
