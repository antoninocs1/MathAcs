// Peças comuns dos tutoriais: cores do SQL, do Kotlin e do YAML e botão de copiar código.
(() => {
    const M = window.MATHACS, UI = globalThis.MATHACS_SQL.ui;
    document.querySelectorAll("#page-tutorial-transacoes pre.sql-code, #page-tutorial-modelagem pre.sql-code").forEach((pre) => (pre.innerHTML = UI.colorir(pre.textContent)));

    const KOTLIN = new Set("package import class interface data fun val var return throw if else is in null true false private override this".split(" "));
    const colorir = (texto) => texto.replace(/(\/\/[^\n]*|(?<=^|\s)#[^\n]*)|("""[\s\S]*?"""|"(?:[^"\\\n]|\\.)*")|(@[\w:]+)|([\p{L}_][\p{L}\p{N}_]*)|([\s\S])/gu, (t, com, txt, nota, id) =>
        (com ? `<i class="sql-com">${M.esc(t)}</i>` : txt ? `<span class="sql-str">${M.esc(t)}</span>` : nota ? `<span class="sql-num">${M.esc(t)}</span>`
            : id && KOTLIN.has(t) ? `<b class="sql-pal">${t}</b>` : M.esc(t)));
    document.querySelectorAll("#page-tutorial-api pre.sql-code").forEach((pre) => {
        const texto = pre.textContent;
        pre.innerHTML = /^CREATE /.test(texto) ? UI.colorir(texto) : colorir(texto);
        if (!pre.hasAttribute("data-copiar")) return;
        const barra = document.createElement("div");
        barra.className = "sql-barra";
        barra.append(UI.botao("⧉ Copiar", "btn-ghost", (b) => M.copiar(texto, b)));
        pre.after(barra);
    });
})();
