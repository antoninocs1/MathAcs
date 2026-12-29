// Busca da tela inicial: filtra os cartões de tutoriais e ferramentas enquanto a pessoa digita.
// Procura no título, na descrição e nas palavras-chave do cartão (data-busca), sem diferenciar acentos nem maiúsculas.
(() => {
    const $ = (id) => document.getElementById(id);
    const campo = $("busca"), aviso = $("busca-aviso");
    const LIGACOES = new Set("a o e as os de da do das dos em no na com para por um uma sobre tutorial tutoriais".split(" "));
    const palavras = (texto) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
    const titulo = (cartao) => palavras(cartao.querySelector(".card-title").textContent);
    /** Todos os termos precisam aparecer, no começo de alguma palavra: "prog" acha Programação. */
    const combina = (termos, texto) => termos.every((t) => texto.some((p) => p.startsWith(t)));

    let achados = [];
    const filtrar = () => {
        const digitado = palavras(campo.value);
        const termos = digitado.filter((p) => !LIGACOES.has(p));
        const buscando = digitado.length > 0;
        achados = [];
        let grupo = null;
        [...$("home").children].forEach((el) => {
            if (el.classList.contains("home-grupo")) grupo = el;
            else if (el.classList.contains("cards")) {
                const visiveis = [...el.querySelectorAll(".card")].filter((cartao) => {
                    const texto = [...titulo(cartao), ...palavras(`${cartao.querySelector(".card-desc").textContent} ${cartao.dataset.busca ?? ""}`)];
                    const serve = combina(termos, texto);
                    cartao.hidden = !serve;
                    return serve;
                });
                el.hidden = grupo.hidden = !visiveis.length;
                achados.push(...visiveis);
            } else if (el.classList.contains("home-extras")) el.hidden = grupo.hidden = buscando; // "Outros apps" não entra na busca
        });
        // O Enter abre primeiro quem tem a palavra no título: "java" leva ao Java, e não a quem só o cita.
        const nota = (cartao) => (termos.every((t) => titulo(cartao).includes(t)) ? 0 : combina(termos, titulo(cartao)) ? 1 : 2);
        achados.sort((a, b) => nota(a) - nota(b));
        const n = achados.length;
        aviso.textContent = !buscando ? "" : n ? `${n} ${n === 1 ? "resultado" : "resultados"}. Enter abre: ${achados[0].querySelector(".card-title").textContent}.` : "Nada encontrado. Tente outra palavra, como “vetor”, “juros” ou “SQL”.";
    };

    campo.addEventListener("input", filtrar);
    campo.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") { campo.value = ""; filtrar(); }
        if (ev.key !== "Enter" || !campo.value.trim()) return;
        ev.preventDefault();
        achados[0]?.click();
    });
})();
