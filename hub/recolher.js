// Recolher e buscar:
//  - os grupos do menu lateral e os grupos de cartões da tela inicial abrem e fecham no título (▶); a escolha fica no localStorage;
//  - cada tutorial ganha um campo "Buscar neste tutorial", que marca as ocorrências e pula de uma para outra.
//   MATHACS.posicoes(texto, termo)  onde o termo aparece no texto, sem diferenciar acentos nem maiúsculas
(() => {
    const M = window.MATHACS;
    const CHAVE = "mathacs-recolhidos";
    const SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 8 4.5z"/></svg>';

    /** Cada letra vira a sua forma sem acento e minúscula, sem mudar o tamanho do texto: assim as posições valem no original. */
    const simples = (texto) => [...texto].map((c) => {
        const s = c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
        return (s[0] ?? " ").padEnd(c.length, " ");
    }).join("");
    M.posicoes = (texto, termo) => {
        const alvo = simples(termo.trim());
        if (!alvo) return [];
        const base = simples(texto), achados = [];
        for (let i = base.indexOf(alvo); i >= 0; i = base.indexOf(alvo, i + alvo.length)) achados.push(i);
        return achados;
    };

    // ---------- Grupos que abrem e fecham
    const lerRecolhidos = () => {
        try { return new Set(JSON.parse(localStorage.getItem(CHAVE)) ?? []); } catch { return new Set(); }
    };
    const recolhidos = lerRecolhidos();
    const guardar = () => {
        try { localStorage.setItem(CHAVE, JSON.stringify([...recolhidos])); } catch { /* sem localStorage: vale só nesta visita */ }
    };

    let n = 0;
    /** Põe um botão dentro do título; o bloco logo depois dele é o que abre e fecha. */
    const tornarRecolhivel = (titulo, bloco, chave) => {
        bloco.id ||= `grupo-${++n}`;
        const nome = titulo.textContent.trim();
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "grupo-botao";
        botao.setAttribute("aria-controls", bloco.id);
        botao.innerHTML = `<span class="grupo-seta">${SETA}</span><span></span>`;
        botao.lastChild.textContent = nome;
        titulo.textContent = "";
        titulo.append(botao);
        const aplicar = (fechado) => {
            bloco.classList.toggle("recolhida", fechado);
            titulo.classList.toggle("recolhido", fechado);
            botao.setAttribute("aria-expanded", String(!fechado));
            botao.title = `${fechado ? "Mostrar" : "Ocultar"} ${nome}`;
        };
        aplicar(recolhidos.has(chave));
        botao.addEventListener("click", () => {
            const fechado = !bloco.classList.contains("recolhida");
            aplicar(fechado);
            if (fechado) recolhidos.add(chave); else recolhidos.delete(chave);
            guardar();
        });
        return aplicar;
    };

    const abrirMenu = new Map();
    document.querySelectorAll(".sidebar .sidebar-label").forEach((titulo) => {
        const nav = titulo.nextElementSibling;
        if (nav?.matches("nav.game-list")) abrirMenu.set(nav, tornarRecolhivel(titulo, nav, `menu:${titulo.textContent.trim()}`));
    });
    const home = document.getElementById("home");
    home?.querySelectorAll(".home-grupo").forEach((titulo) => {
        const bloco = titulo.nextElementSibling;
        if (bloco?.matches(".cards, .home-extras")) tornarRecolhivel(titulo, bloco, `inicio:${titulo.textContent.trim()}`);
    });

    // A página aberta fica à vista no menu, mesmo num grupo recolhido (sem mudar a escolha guardada).
    const mostrarAtiva = () => setTimeout(() => {
        const nav = document.querySelector(".sidebar .game-link.active")?.closest("nav.game-list");
        if (nav?.classList.contains("recolhida")) abrirMenu.get(nav)?.(false);
    });
    ["hashchange", "popstate", "DOMContentLoaded"].forEach((ev) => window.addEventListener(ev, mostrarAtiva));

    // Enquanto se busca na tela inicial, os grupos recolhidos também mostram o que foi achado.
    const busca = document.getElementById("busca");
    const buscando = () => home.classList.toggle("buscando", busca.value.trim() !== "");
    busca?.addEventListener("input", buscando);
    busca?.addEventListener("keyup", buscando);

    // ---------- Busca dentro de cada tutorial
    const FORA = "script, style, svg, textarea, input, select, button, [contenteditable], .tut-busca, .tut-toc, [hidden]";

    const limpar = (raiz) => {
        raiz.querySelectorAll("mark.tut-achado").forEach((m) => {
            const pai = m.parentNode;
            m.replaceWith(...m.childNodes);
            pai.normalize();
        });
    };

    const marcar = (raiz, termo) => {
        const nos = [];
        const andar = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
            acceptNode: (no) => (no.parentElement.closest(FORA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
        });
        while (andar.nextNode()) nos.push(andar.currentNode);
        const marcas = [], tam = termo.trim().length;
        for (const no of nos) {
            const onde = M.posicoes(no.data, termo);
            // Do fim para o começo, para as posições que faltam continuarem certas.
            const daqui = [];
            for (let k = onde.length - 1; k >= 0; k--) {
                const resto = no.splitText(onde[k]);
                resto.splitText(tam);
                const m = document.createElement("mark");
                m.className = "tut-achado";
                resto.replaceWith(m);
                m.append(resto);
                daqui.unshift(m);
            }
            marcas.push(...daqui);
            if (marcas.length >= 1000) break;
        }
        return marcas;
    };

    const montarBusca = (pagina) => {
        const raiz = pagina.querySelector(".page-inner");
        if (!raiz || raiz.querySelector(".tut-busca")) return;
        const caixa = document.createElement("div");
        caixa.className = "tut-busca";
        caixa.setAttribute("role", "search");
        const id = `${pagina.id}-busca`;
        caixa.innerHTML = `<label for="${id}">Buscar neste tutorial</label>
            <div class="tut-busca-linha">
                <input type="search" id="${id}" placeholder="Palavra + Enter" autocomplete="off" spellcheck="false" enterkeyhint="search">
                <button type="button" class="btn-ghost" data-passo="-1" title="Anterior (Shift+Enter)" aria-label="Ocorrência anterior">↑</button>
                <button type="button" class="btn-ghost" data-passo="1" title="Próxima (Enter)" aria-label="Próxima ocorrência">↓</button>
            </div>
            <p role="status" aria-live="polite"></p>`;
        const lugar = raiz.querySelector(".tut-toc") ?? raiz.querySelector(".lead")?.nextSibling ?? raiz.firstChild;
        raiz.insertBefore(caixa, lugar);
        const campo = caixa.querySelector("input"), aviso = caixa.querySelector("p");
        let marcas = [], atual = -1, espera;

        const ir = (passo) => {
            marcas = marcas.filter((m) => m.isConnected); // uma parte interativa pode ter redesenhado o seu texto
            if (!marcas.length) return;
            marcas[atual]?.classList.remove("atual");
            atual = (atual + passo + marcas.length) % marcas.length;
            const m = marcas[atual];
            m.classList.add("atual");
            for (let d = m.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
            m.scrollIntoView({ block: "center", behavior: "smooth" });
            aviso.textContent = `${atual + 1} de ${marcas.length}${marcas.length >= 1000 ? "+" : ""}`;
        };
        const procurar = () => {
            limpar(raiz);
            marcas = []; atual = -1;
            const termo = campo.value;
            if (termo.trim().length < 2) { aviso.textContent = termo.trim() ? "Digite pelo menos 2 letras." : ""; return; }
            marcas = marcar(raiz, termo);
            if (!marcas.length) { aviso.textContent = "Nada encontrado neste tutorial."; return; }
            ir(1);
        };

        campo.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(procurar, 250); });
        campo.addEventListener("keydown", (ev) => {
            if (ev.key === "Escape") { campo.value = ""; clearTimeout(espera); procurar(); return; }
            if (ev.key !== "Enter") return;
            ev.preventDefault();
            clearTimeout(espera);
            if (!marcas.length || atual < 0) procurar(); else ir(ev.shiftKey ? -1 : 1);
        });
        caixa.querySelectorAll("[data-passo]").forEach((b) => b.addEventListener("click", () => {
            if (!marcas.length) procurar(); else ir(Number(b.dataset.passo));
        }));
    };

    document.querySelectorAll("section.page[data-arquivo^=\"tutoriais/\"]").forEach((secao) => {
        M.aoCarregar(secao.id.replace(/^page-/, ""), montarBusca);
    });
})();
