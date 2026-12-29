// Botão "Salvar em PDF" dos tutoriais: usa a impressão do próprio navegador (destino "Salvar como PDF").
// O visual da folha está em hub/impressao.css. Ctrl+P num tutorial aberto dá o mesmo resultado.
(() => {
    const M = window.MATHACS;
    const raiz = document.documentElement;
    const tutoriais = [...document.querySelectorAll(".page.tutorial")];

    const salvar = () => {
        if (typeof window.print === "function") window.print();
        else alert("Este navegador não gera PDF. Abra o MathAcs no Chrome, Edge, Firefox ou Safari.");
    };

    tutoriais.forEach((el) => M.aoCarregar(el.id.replace("page-", ""), (pagina) => {
        // Laboratórios e exercícios com correção só servem na tela: ficam fora do PDF, com os seus links do índice.
        pagina.querySelectorAll(".tut").forEach((capitulo) => {
            if (!capitulo.querySelector(".sql-area")) return;
            capitulo.classList.add("so-tela");
            pagina.querySelectorAll(`.tut-toc [data-ir="${capitulo.id}"]`).forEach((link) => link.classList.add("so-tela"));
        });

        const barra = document.createElement("div");
        barra.className = "red-acoes so-tela";
        barra.innerHTML = `<button type="button" class="btn-ghost btn-baixar btn-pdf" title="Na janela que abrir, escolha o destino “Salvar como PDF”">
            <span aria-hidden="true">${window.MATHACS_ICONS.download}</span>Salvar em PDF</button>`;
        barra.querySelector("button").addEventListener("click", salvar);
        pagina.querySelector(".lead").after(barra);
    }));

    // Na folha: tema claro e todas as respostas e detalhes abertos. Depois volta tudo como estava.
    let desfazer = null;
    window.addEventListener("beforeprint", () => {
        const aberto = tutoriais.find((el) => !el.hidden);
        if (!aberto || desfazer) return;
        const tema = raiz.getAttribute("data-theme");
        const fechados = [...aberto.querySelectorAll("details")].filter((d) => !d.hasAttribute("open"));
        raiz.setAttribute("data-theme", "light");
        fechados.forEach((d) => d.setAttribute("open", ""));
        desfazer = () => {
            raiz.setAttribute("data-theme", tema);
            fechados.forEach((d) => d.removeAttribute("open"));
        };
    });
    window.addEventListener("afterprint", () => {
        desfazer?.();
        desfazer = null;
    });
})();
