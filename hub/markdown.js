// Botão "Salvar em Markdown" dos tutoriais: baixa o texto da página num arquivo .md, ao lado do "Salvar em PDF" (hub/pdf.js).
//   MATHACS.paraMarkdown(pagina)  devolve o Markdown (GFM) do tutorial aberto, com o mesmo conteúdo do PDF
(() => {
    const M = window.MATHACS;
    const SITE = "https://antoninocs1.github.io/MathAcs/";
    // O que só serve na tela. As classes são as mesmas que hub/impressao.css esconde no papel.
    const FORA = ".so-tela, .tut-seguir, .red-acoes, .red-grupos, div.red-esquema, .sql-barra, .sql-saida, .ar-portas, .badge, button, script";
    const BLOCOS = new Set("address article blockquote details div dl figure footer form h1 h2 h3 h4 h5 h6 header label nav ol p pre section summary table ul".split(" "));

    const nome = (no) => (no.nodeType === 1 ? no.tagName.toLowerCase() : "");
    const fora = (no) => no.hidden || no.matches(FORA);
    const limpar = (t) => t.replace(/[ \t\r\n]+/g, " ");
    const arrumar = (t) => limpar(t).trim();
    const recuar = (t, espaco) => t.replace(/\n(?=[^\n])/g, `\n${espaco}`);

    // ---------- Texto corrido ----------

    const escapar = (t) => limpar(t)
        .replace(/[\\`*[\]<~]/g, "\\$&")
        .replace(/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, "\\_")
        .replace(/&(?=#?\w+;)/g, "&amp;");
    /** No começo da linha, "1.", "-", "+", "#" e ">" virariam lista, título ou citação. */
    const inicio = (t) => t.replace(/^(\d+)([.)])(?=\s|$)/, "$1\\$2").replace(/^([-+>]|#{1,6}(?=\s))/, "\\$1");
    /** Barra em cima (negação na álgebra de Boole): o Markdown não tem, então vai um traço combinante em cada letra. */
    const comBarra = (t) => [...t].map((c) => (/\s/.test(c) ? c : `${c}\u0305`)).join("");

    const codigo = (t) => {
        const crase = "`".repeat(Math.max(0, ...(t.match(/`+/g) || []).map((s) => s.length)) + 1);
        const folga = /^`|`$/.test(t) ? " " : "";
        return `${crase}${folga}${t}${folga}${crase}`;
    };

    /** Negrito e itálico: os espaços ficam fora das marcas; onde o Markdown não as reconheceria, usa a tag HTML. */
    const marcar = (marca, tag, texto, antes, depois) => {
        const [, a, meio, d] = /^(\s*)([\s\S]*?)(\s*)$/.exec(texto);
        if (!meio) return texto;
        const letra = /[\p{L}\p{N}]/u, sinal = /[^\s\p{L}\p{N}]/u;
        const ultima = a ? " " : antes.slice(-1), proxima = d ? " " : depois.slice(0, 1);
        const falha = (letra.test(ultima) && sinal.test(meio[0])) || (letra.test(proxima) && sinal.test(meio.slice(-1)))
            || ultima === "*" || proxima === "*" || /^\*|\*$/.test(meio);
        return a + (falha ? `<${tag}>${meio}</${tag}>` : `${marca}${meio}${marca}`) + d;
    };

    const enderecar = (a, ctx) => {
        const href = a.getAttribute("href") || "";
        if (!href.startsWith("#")) return href;
        // Capítulo deste mesmo arquivo: vai direto ao título. O resto abre no site.
        return ctx.capitulos.has(a.dataset.ir) ? `#${ctx.capitulos.get(a.dataset.ir)}` : SITE + href;
    };

    const elemento = (no, ctx, antes, depois) => {
        const tag = nome(no), dentro = () => corrido(no.childNodes, ctx);
        switch (tag) {
            case "strong": case "b": return ctx.negrito ? dentro() : marcar("**", "strong", corrido(no.childNodes, { ...ctx, negrito: true }), antes, depois);
            case "em": case "i": return marcar("*", "em", dentro(), antes, depois);
            case "code": return no.children.length ? `<code>${dentro()}</code>` : codigo(ctx.tabela ? no.textContent.replace(/\|/g, "\\|") : no.textContent);
            case "sup": case "sub": case "u": case "kbd": return `<${tag}>${dentro()}</${tag}>`;
            case "br": return ctx.tabela ? "<br>" : "\\\n";
            case "a": return `[${dentro()}](${enderecar(no, ctx)})`;
            case "svg": return ""; // as figuras viram a sua descrição, em bloco()
            case "input": case "select": case "textarea": {
                const valor = tag === "select" ? no.selectedOptions[0]?.textContent : no.value;
                return escapar(valor || "—");
            }
            case "mark": {
                // Na redação comentada, a cor diz o papel do trecho; sem cor, ele vai escrito.
                const papel = { "m-agente": "agente", "m-acao": "ação", "m-meio": "meio/modo", "m-det": "detalhamento", "m-fim": "finalidade" }[no.className];
                return papel && papel !== no.textContent ? `${dentro()} \\[${papel}\\]` : dentro();
            }
            default:
                if (no.classList.contains("lg-bar")) return comBarra(dentro());
                if (no.classList.contains("red-parte")) return `**${dentro().trim()}:** `;
                return dentro();
        }
    };

    const corrido = (nos, ctx) => {
        const lista = [...nos].filter((no) => no.nodeType === 3 || (no.nodeType === 1 && !fora(no)));
        return lista.reduce((texto, no, i) => {
            if (no.nodeType === 3) return texto + (ctx.tabela ? escapar(no.textContent).replace(/\|/g, "\\|") : escapar(no.textContent));
            return texto + elemento(no, ctx, texto, lista[i + 1]?.textContent ?? "");
        }, "");
    };
    const paragrafo = (nos, ctx) => corrido(nos, ctx).trim().split("\n").map((l) => inicio(l.trim())).join("\n");

    // ---------- Blocos ----------

    const linguagem = (pre, texto, ctx) => {
        if (pre.dataset.ling) return pre.dataset.ling;
        if (pre.classList.contains("pgl-tela")) return "text";
        if (ctx.pagina === "tutorial-algoritmos") return "portugol";
        if (/^\s*(--|\/\*|(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|GRANT|REVOKE|BEGIN|START|SET|WITH|CALL|DELIMITER|EXPLAIN)\b)/.test(texto)) return "sql";
        if (ctx.pagina !== "tutorial-api") return "";
        if (/^(docker |curl |\.\/|git )/.test(texto)) return "bash";
        return /^[\w-]+:\s*$/m.test(texto) ? "yaml" : "kotlin";
    };

    const cercado = (pre, ctx) => {
        const texto = pre.textContent.replace(/^\n+|\s+$/g, "");
        const cerca = "`".repeat(Math.max(2, ...(texto.match(/`+/g) || []).map((s) => s.length)) + 1);
        return `${cerca}${linguagem(pre, texto, ctx)}\n${texto}\n${cerca}`;
    };

    const tabela = (el, ctx) => {
        const celula = (c) => corrido(c.childNodes, { ...ctx, tabela: true, negrito: nome(c) === "th" }).replace(/\s+/g, " ").trim();
        const linhas = [...el.querySelectorAll("tr")].map((tr) => [...tr.children].map(celula));
        if (!linhas.length) return "";
        const temTitulo = Boolean(el.querySelector("thead tr"));
        const n = Math.max(...linhas.map((l) => l.length));
        const linha = (l) => `| ${Array.from({ length: n }, (_, i) => l[i] ?? "").join(" | ")} |`;
        const titulo = temTitulo ? linhas.shift() : [];
        return [linha(titulo), linha(Array(n).fill("---")), ...linhas.map(linha)].join("\n");
    };

    const listar = (el, ctx) => {
        const numerada = nome(el) === "ol", primeiro = Number(el.getAttribute("start")) || 1;
        return [...el.children].filter((li) => !fora(li)).map((li, i) => {
            const marca = numerada ? `${primeiro + i}. ` : "- ";
            // Fluxo em etapas: título, explicação e resultado, que na tela ficam um embaixo do outro.
            const itens = el.classList.contains("agil-fluxo")
                ? [[...li.children].map((parte) => corrido([parte], ctx).trim()).join(" — ")]
                : blocos(li, ctx);
            const texto = itens.reduce((t, b) => `${t}${t ? (/^(- |\d+\. )/.test(b) ? "\n" : "\n\n") : ""}${b}`, "");
            return marca + recuar(texto, " ".repeat(marca.length));
        }).join("\n");
    };

    const figura = (rotulo) => `**Figura:** ${escapar(rotulo)}`;

    /** Um elemento de bloco vira uma lista de blocos de Markdown. */
    const bloco = (el, ctx) => {
        const tag = nome(el);
        if (el.getAttribute("role") === "img") return [figura(el.getAttribute("aria-label") || "")];
        if (/^h[1-6]$/.test(tag)) return [`${"#".repeat(Math.max(1, Number(tag[1]) - 1))} ${corrido(el.childNodes, { ...ctx, negrito: true }).trim()}`];
        if (tag === "pre") return [el.dataset.rotulo && `**${escapar(el.dataset.rotulo)}**`, cercado(el, ctx)].filter(Boolean);
        if (el.classList.contains("cod-caixa")) return bloco(el.querySelector("pre"), ctx); // o rótulo da caixa já vem no pre
        if (tag === "table") return [tabela(el, ctx)];
        if (tag === "ul" || tag === "ol") return [listar(el, ctx)];
        if (tag === "label") {
            const campo = el.querySelector("input, select, textarea");
            if (campo) return [`**${corrido([...el.childNodes].filter((no) => no !== campo), ctx).trim()}:** ${elemento(campo, ctx)}`];
        }
        if (tag === "summary") return [marcar("**", "strong", corrido(el.childNodes, { ...ctx, negrito: true }).trim(), "", "")];
        if (el.classList.contains("tut-toc")) {
            const links = [...el.querySelectorAll("a")].filter((a) => !fora(a));
            return ["## Índice", links.map((a) => `- [${escapar(a.textContent).trim()}](${enderecar(a, ctx)})`).join("\n")];
        }
        if (el.classList.contains("tut-formula") || el.classList.contains("red-texto")) {
            return [`> ${blocos(el, ctx).join("\n\n").replace(/\n/g, "\n> ").replace(/> $/gm, ">")}`];
        }
        return blocos(el, ctx);
    };

    const blocos = (el, ctx) => {
        const saida = [];
        let solto = [];
        const fechar = () => {
            const texto = paragrafo(solto, ctx);
            if (texto) saida.push(texto);
            solto = [];
        };
        [...el.childNodes].forEach((no) => {
            if (no.nodeType === 1 && fora(no)) return;
            if (no.nodeType === 1 && (BLOCOS.has(nome(no)) || no.getAttribute("role") === "img")) {
                fechar();
                saida.push(...bloco(no, ctx));
            } else if (no.nodeType === 1 || no.nodeType === 3) solto.push(no);
        });
        fechar();
        return saida.filter(Boolean);
    };

    /** Âncora que o GitHub e o VS Code dão ao título. */
    const ancora = (titulo) => arrumar(titulo).toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "").replace(/\s/g, "-");

    M.paraMarkdown = (pagina) => {
        const capitulos = new Map(), usadas = new Map();
        // Títulos iguais recebem -1, -2… na ordem em que aparecem.
        pagina.querySelectorAll("h2, h3, h4").forEach((h) => {
            if (h.closest(FORA)) return;
            const base = ancora(h.textContent), vezes = usadas.get(base) ?? 0;
            usadas.set(base, vezes + 1);
            const capitulo = h.closest(".tut");
            if (capitulo?.id && !capitulos.has(capitulo.id)) capitulos.set(capitulo.id, vezes ? `${base}-${vezes}` : base);
        });
        const id = pagina.id.replace("page-", "");
        const corpo = blocos(pagina.querySelector(".page-inner"), { pagina: id, capitulos });
        // Título cujo conteúdo era só de tela (campos, botões) não fica sozinho.
        const nivel = (b) => /^#+(?= )/.exec(b ?? "")?.[0].length ?? 9;
        const texto = corpo.filter((b, i) => nivel(b) === 9 || nivel(corpo[i + 1]) > nivel(b));
        return `${[...texto, "---", `Fonte: [MathAcs](${SITE}#${id})`].join("\n\n")}\n`;
    };

    // ---------- Botão ----------

    const baixar = (arquivo, texto) => {
        const url = URL.createObjectURL(new Blob([texto], { type: "text/markdown;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = arquivo;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    };

    [...document.querySelectorAll(".page.tutorial")].forEach((el) => M.aoCarregar(el.id.replace("page-", ""), (pagina) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "btn-ghost btn-baixar btn-md";
        botao.title = "Baixa o tutorial num arquivo .md, para usar no GitHub, no Obsidian, no VS Code e em outros editores";
        botao.innerHTML = `<span aria-hidden="true">${window.MATHACS_ICONS.markdown}</span>Salvar em Markdown`;
        botao.addEventListener("click", () => {
            const titulo = pagina.querySelector("h2").textContent;
            const arquivo = ancora(titulo.normalize("NFD").replace(/\p{M}/gu, ""));
            baixar(`${arquivo}.md`, M.paraMarkdown(pagina));
        });
        pagina.querySelector(".btn-pdf").after(botao); // hub/pdf.js cria a barra
    }));
})();
