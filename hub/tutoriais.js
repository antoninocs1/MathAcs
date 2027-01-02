// Peças comuns dos tutoriais: cores do SQL, do Kotlin, do Java, do JavaScript, do Python e do YAML, botões de copiar e rodar código e links para o tutorial anterior e o próximo.
(() => {
    const M = window.MATHACS, UI = globalThis.MATHACS_SQL.ui;
    ["tutorial-transacoes", "tutorial-modelagem"].forEach((id) => M.aoCarregar(id, (pagina) =>
        pagina.querySelectorAll("pre.sql-code").forEach((pre) => (pre.innerHTML = UI.colorir(pre.textContent)))));

    const palavras = (t) => new Set(t.split(" "));
    const KOTLIN = palavras("package import class interface data fun val var return throw if else is in null true false private override this open abstract super protected init companion object for when while do get set try catch finally");
    const PALAVRAS = {
        kotlin: KOTLIN,
        java: palavras("package import class interface enum record extends implements new this super public protected private static final abstract void int long short byte char boolean double float var return throw throws try catch finally if else switch case default break continue for while do instanceof synchronized null true false"),
        python: palavras("class def self return raise if elif else for while in is not and or import from None True False super pass global lambda nonlocal yield del assert with as try except finally match case"),
        bash: new Set(),
        text: new Set(),
    };
    const JAVASCRIPT = palavras("const let var function return if else for while do of in switch case default break continue new this class extends super static get set async await try catch finally throw typeof instanceof delete null undefined true false import export from yield");
    /** JavaScript, também dentro de HTML: `crases`, 'aspas simples' e marcações; aqui # não é comentário. */
    const colorirJs = (texto) => texto.replace(/(\/\*[\s\S]*?\*\/|\/\/[^\n]*|<!--[\s\S]*?-->)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(<\/?[a-zA-Z][\w-]*|<!DOCTYPE)|([\p{L}_$][\p{L}\p{N}_$]*)|([\s\S])/gu, (t, com, txt, marca, id) =>
        (com ? `<i class="sql-com">${M.esc(t)}</i>` : txt ? `<span class="sql-str">${M.esc(t)}</span>`
            : marca || (id && JAVASCRIPT.has(t)) ? `<b class="sql-pal">${M.esc(t)}</b>` : M.esc(t)));
    /** CSS e SCSS: comentários, textos, regras com @ e cores em hexadecimal (aqui # não é comentário). */
    const colorirCss = (texto) => texto.replace(/(\/\*[\s\S]*?\*\/|(?<![:\w])\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(@[\w-]+|![a-z]+)|(#[0-9a-fA-F]{3,8}\b)|([\s\S])/gu, (t, com, txt, regra, cor) =>
        (com ? `<i class="sql-com">${M.esc(t)}</i>` : txt ? `<span class="sql-str">${M.esc(t)}</span>`
            : regra ? `<b class="sql-pal">${M.esc(t)}</b>` : cor ? `<span class="sql-num">${M.esc(t)}</span>` : M.esc(t)));
    // Grupos: comentário, texto (ou um caractere entre aspas simples), anotação e palavra.
    const colorir = (texto, lista = KOTLIN) => texto.replace(/(\/\*[\s\S]*?\*\/|\/\/[^\n]*|(?<=^|\s)#[^\n]*)|("""[\s\S]*?"""|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)')|(@[\w:]+)|([\p{L}_][\p{L}\p{N}_]*)|([\s\S])/gu, (t, com, txt, nota, id) =>
        (com ? `<i class="sql-com">${M.esc(t)}</i>` : txt ? `<span class="sql-str">${M.esc(t)}</span>` : nota ? `<span class="sql-num">${M.esc(t)}</span>`
            : id && lista.has(t) ? `<b class="sql-pal">${t}</b>` : M.esc(t)));
    ["tutorial-api", "tutorial-poo", "tutorial-java", "tutorial-javascript", "tutorial-python", "tutorial-web"].forEach((id) => M.aoCarregar(id, (pagina) => pagina.querySelectorAll("pre.sql-code").forEach((pre) => {
        const texto = pre.textContent;
        pre.innerHTML = /^CREATE /.test(texto) ? UI.colorir(texto) : /^(javascript|html)$/.test(pre.dataset.ling) ? colorirJs(texto) : /^(css|scss)$/.test(pre.dataset.ling) || pre.dataset.rotulo === "SCSS" ? colorirCss(texto) : colorir(texto, PALAVRAS[pre.dataset.ling] ?? PALAVRAS.text);
        if (!pre.hasAttribute("data-copiar")) return;
        const barra = document.createElement("div");
        barra.className = "sql-barra";
        barra.append(UI.botao("⧉ Copiar", "btn-ghost", (b) => M.copiar(texto, b)));
        if (pre.hasAttribute("data-rodar")) barra.append(UI.botao("▶ Rodar no laboratório", "btn-ghost", () => M.jslab.noLaboratorio(texto)));
        if (pre.hasAttribute("data-pagina")) barra.append(UI.botao("▶ Ver a página", "btn-ghost", (b) => M.jslab.verPagina(texto, b)));
        if (id === "tutorial-web" && /^(html|css)$/.test(pre.dataset.ling) && M.web) {
            const paraLab = pre.dataset.ling === "css" ? `<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n<meta charset="UTF-8">\n<style>\n${texto}\n</style>\n</head>\n<body>\n    <p>Escreva aqui o HTML que este CSS vai estilizar.</p>\n</body>\n</html>` : texto;
            barra.append(UI.botao("✎ Editar no laboratório", "btn-ghost", () => M.web.noLaboratorio(paraLab)));
        }
        pre.after(barra);
    })));

    // No fim de cada tutorial, o anterior e o próximo do mesmo grupo do menu (nav data-trilha).
    document.querySelectorAll("nav[data-trilha]").forEach((nav) => {
        const links = [...nav.querySelectorAll("a[data-page]")];
        links.forEach((link, i) => {
            const ir = (alvo, rotulo, classe) => (alvo ? `<a class="${classe}" href="#${alvo.dataset.page}"><small>${rotulo}</small>${M.esc(alvo.title)}</a>` : "");
            const box = document.createElement("nav");
            box.className = "tut-seguir";
            box.setAttribute("aria-label", "Outros tutoriais do grupo");
            box.innerHTML = ir(links[i - 1], "← Anterior", "tut-ant") + ir(links[i + 1], "Próximo →", "tut-prox");
            M.aoCarregar(link.dataset.page, (pagina) => pagina.querySelector(".page-inner").append(box));
        });
    });
})();
