// Peças comuns dos tutoriais: cores do SQL, do Kotlin e do YAML, botão de copiar código e links para o tutorial anterior e o próximo.
(() => {
    const M = window.MATHACS, UI = globalThis.MATHACS_SQL.ui;
    ["tutorial-transacoes", "tutorial-modelagem"].forEach((id) => M.aoCarregar(id, (pagina) =>
        pagina.querySelectorAll("pre.sql-code").forEach((pre) => (pre.innerHTML = UI.colorir(pre.textContent)))));

    const KOTLIN = new Set("package import class interface data fun val var return throw if else is in null true false private override this".split(" "));
    const colorir = (texto) => texto.replace(/(\/\/[^\n]*|(?<=^|\s)#[^\n]*)|("""[\s\S]*?"""|"(?:[^"\\\n]|\\.)*")|(@[\w:]+)|([\p{L}_][\p{L}\p{N}_]*)|([\s\S])/gu, (t, com, txt, nota, id) =>
        (com ? `<i class="sql-com">${M.esc(t)}</i>` : txt ? `<span class="sql-str">${M.esc(t)}</span>` : nota ? `<span class="sql-num">${M.esc(t)}</span>`
            : id && KOTLIN.has(t) ? `<b class="sql-pal">${t}</b>` : M.esc(t)));
    M.aoCarregar("tutorial-api", (pagina) => pagina.querySelectorAll("pre.sql-code").forEach((pre) => {
        const texto = pre.textContent;
        pre.innerHTML = /^CREATE /.test(texto) ? UI.colorir(texto) : colorir(texto);
        if (!pre.hasAttribute("data-copiar")) return;
        const barra = document.createElement("div");
        barra.className = "sql-barra";
        barra.append(UI.botao("⧉ Copiar", "btn-ghost", (b) => M.copiar(texto, b)));
        pre.after(barra);
    }));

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
