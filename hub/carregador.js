// Carregador dos tutoriais: o texto de cada um fica em tutoriais/*.html e só é baixado quando a página é aberta.
// A seção no index.html fica vazia e aponta o arquivo em data-arquivo.
//   MATHACS.aoCarregar(pagina, fn)  registra o que rodar quando o texto da página estiver na tela
//   MATHACS.carregar(pagina)        busca o texto uma vez só; devolve uma promessa com true (pronto) ou false (falhou)
(() => {
    const M = window.MATHACS;
    // O mesmo ?v= deste script vai nos tutoriais, para o navegador não usar um arquivo antigo.
    const VERSAO = new URL(document.currentScript.src).search;
    const ESPERA_MS = 10000;
    const acoes = {};
    const pedidos = new Map();

    /** Aberto como arquivo (file:) o fetch é bloqueado: o tutorial abre num iframe escondido e manda o próprio texto. */
    const lerNoIframe = (arquivo) => new Promise((resolve, reject) => {
        const frame = document.createElement("iframe");
        const fim = (acao, valor) => {
            clearTimeout(relogio);
            window.removeEventListener("message", receber);
            frame.remove();
            acao(valor);
        };
        const receber = (ev) => ev.source === frame.contentWindow && typeof ev.data === "string" && fim(resolve, ev.data);
        const relogio = setTimeout(() => fim(reject, new Error("tempo esgotado")), ESPERA_MS);
        window.addEventListener("message", receber);
        frame.hidden = true;
        frame.src = arquivo;
        document.body.append(frame);
    });

    const ler = async (arquivo) => {
        if (location.protocol === "file:") return lerNoIframe(arquivo);
        const res = await fetch(arquivo + VERSAO);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
    };

    const buscar = async (pagina, el) => {
        el.innerHTML = '<div class="page-inner wide"><p class="lead" role="status">Carregando o tutorial…</p></div>';
        try {
            const doc = new DOMParser().parseFromString(await ler(el.dataset.arquivo), "text/html");
            doc.querySelectorAll("script").forEach((s) => s.remove());
            el.innerHTML = doc.body.innerHTML;
        } catch (err) {
            console.warn(`[MathAcs] Falha ao carregar ${el.dataset.arquivo}:`, err.message);
            pedidos.delete(pagina); // permite tentar de novo
            el.innerHTML = `<div class="page-inner wide"><p class="calc-err">Não foi possível carregar o tutorial. Verifique a conexão.</p>
                <button type="button" class="btn-primary">Tentar de novo</button></div>`;
            el.querySelector("button").addEventListener("click", () => M.carregar(pagina));
            return false;
        }
        // Um erro numa parte interativa não impede as outras.
        (acoes[pagina] || []).forEach((fn) => {
            try { fn(el); } catch (err) { console.error(err); }
        });
        return true;
    };

    M.aoCarregar = (pagina, fn) => (acoes[pagina] ??= []).push(fn);
    M.carregar = (pagina) => {
        const el = document.getElementById(`page-${pagina}`);
        if (!el?.dataset.arquivo) return Promise.resolve(true);
        if (!pedidos.has(pagina)) pedidos.set(pagina, buscar(pagina, el));
        return pedidos.get(pagina);
    };
})();
