(() => {
    const icons = window.MATHACS_ICONS || {};

    const $ = (id) => document.getElementById(id);
    const root = document.documentElement;
    const app = document.querySelector(".app");
    const backdrop = $("backdrop");
    const title = $("topbar-title");
    const menuToggle = $("menu-toggle");
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    // Ferramentas do menu e dos cartões da tela inicial.
    // "Nome (complemento)" vira o nome com o complemento embaixo, em letra menor, no menu.
    const TOOLS = [
        { id: "calculadora", title: "Calculadora (científica)", icon: "calc", color: "#3b82f6",
            desc: "Expressões com parênteses, potências, raízes, logaritmos, trigonometria, fatorial, memória e histórico." },
        { id: "operacoes", title: "Operações (a e b)", icon: "ops", color: "#14b8a6",
            desc: "Todas as contas com dois números de uma vez: potência, raiz, % de, div, mod, MDC, MMC, log e médias." },
        { id: "regra3", title: "Proporção (razão, regra de três e divisão)", page: "Razão, proporção e regra de três", icon: "balanca", color: "#d946ef",
            desc: "Razões, proporções (quarta, terceira e média proporcional), regra de três simples e composta e divisão proporcional, com o passo a passo em frações exatas." },
        { id: "equacao", title: "Equação do 2º grau", icon: "parabola", color: "#f59e0b",
            desc: "Bhaskara pelos coeficientes ou pelas raízes, raízes complexas, vértice, forma fatorada, biquadrada e gráfico." },
        { id: "sistemas", title: "Sistemas lineares", icon: "sistema", color: "#8b5cf6",
            desc: "De 2 a 8 incógnitas com frações exatas: método prático, Gauss, Gauss-Jordan e Cramer, com verificação." },
        { id: "interpolacao", title: "Interpolação (Newton)", icon: "interp", color: "#ec4899",
            desc: "Diferenças divididas, polinômio interpolador de Newton e expandido, vários valores de x e gráfico." },
        { id: "estatistica", title: "Estatística (descritiva)", icon: "barras", color: "#06b6d4",
            desc: "Distribuição de frequências (Sturges), histograma, médias, mediana, moda, quartis, desvio padrão, CV, assimetria e curtose." },
        { id: "correlacao", title: "Correlação (e regressão)", icon: "dispersao", color: "#6366f1",
            desc: "Coeficiente de Pearson r, r², reta de regressão por mínimos quadrados, previsões e gráfico de dispersão." },
        { id: "probabilidade", title: "Probabilidade", icon: "dado", color: "#f97316",
            desc: "Distribuição normal com a área no gráfico, garantia e lucro esperado, binomial, Poisson e análise combinatória." },
        { id: "financeira", title: "Matemática (financeira)", page: "Matemática financeira", icon: "moedas", color: "#eab308",
            desc: "Juros simples e compostos, taxas equivalentes e reais, descontos, prestações, Price e SAC, VPL e TIR." },
        { id: "eletricidade", title: "Eletricidade (básica)", page: "Eletricidade básica", icon: "raio", color: "#84cc16",
            desc: "Lei de Ohm e potência, associação de resistores e capacitores, código de cores, consumo em kWh e custo na conta de luz." },
        { id: "bases", title: "Bases numéricas", icon: "binario", color: "#22c55e",
            desc: "Decimal, hexadecimal, octal, binário e bases 2 a 36, com frações, complemento de 2, operações bit a bit e ponto flutuante." },
        { id: "logica", title: "Lógica (proposicional)", page: "Lógica proposicional", icon: "logica", color: "#0ea5e9",
            desc: "Tabela-verdade, valor lógico passo a passo, equivalências, argumentos, circuitos e portas lógicas e quantificadores." },
        { id: "algoritmos", title: "Algoritmos (Portugol)", page: "Algoritmos em Portugol", icon: "codigo", color: "#2563eb",
            desc: "Laboratório de Portugol no estilo VisuAlg: executa tudo ou passo a passo, mostra as variáveis e monta o teste de mesa." },
        { id: "sql", title: "SQL (laboratório)", page: "Laboratório SQL", icon: "banco", color: "#a855f7",
            desc: "Oito bancos de exemplo para praticar consultas, junções e alterações, com a estrutura das tabelas e script para o MySQL." },
        { id: "conversoes", title: "Conversões (de unidades)", icon: "regua", color: "#ef4444",
            desc: "Temperatura (°C, °F, K, °Ra, °Ré), comprimento, área, volume, massa, tempo, velocidade, pressão, energia e mais." },
    ];

    const PAGES = {
        home: { el: $("home"), title: "Início" },
        tutorial: { el: $("page-tutorial"), title: "Tutorial de Matemática" },
        "tutorial-estatistica": { el: $("page-tutorial-estatistica"), title: "Tutorial de Estatística e Probabilidade" },
        "tutorial-financeira": { el: $("page-tutorial-financeira"), title: "Tutorial de Matemática Financeira" },
        "tutorial-eletricidade": { el: $("page-tutorial-eletricidade"), title: "Tutorial de Eletricidade Básica" },
        "tutorial-regra3": { el: $("page-tutorial-regra3"), title: "Tutorial de Razão, Proporção e Regra de Três" },
        "tutorial-logica": { el: $("page-tutorial-logica"), title: "Tutorial de Lógica" },
        "tutorial-redacao": { el: $("page-tutorial-redacao"), title: "Tutorial de Redação" },
        "tutorial-agil": { el: $("page-tutorial-agil"), title: "Tutorial de Metodologia Ágil" },
        "tutorial-analise": { el: $("page-tutorial-analise"), title: "Tutorial de Análise e Projeto de Sistemas" },
        "tutorial-banco": { el: $("page-tutorial-banco"), title: "Tutorial de Banco de Dados e SQL" },
        "tutorial-modelagem": { el: $("page-tutorial-modelagem"), title: "Tutorial de Modelagem de Dados e Normalização" },
        "tutorial-algebra": { el: $("page-tutorial-algebra"), title: "Tutorial de Álgebra Relacional e Processamento de Consultas" },
        "tutorial-transacoes": { el: $("page-tutorial-transacoes"), title: "Tutorial de Transações e Controle de Concorrência" },
        "tutorial-casos": { el: $("page-tutorial-casos"), title: "Estudos de Caso em SQL" },
        "tutorial-algoritmos": { el: $("page-tutorial-algoritmos"), title: "Tutorial de Algoritmos e Lógica de Programação" },
        "tutorial-poo": { el: $("page-tutorial-poo"), title: "Tutorial de Programação Orientada a Objetos" },
        "tutorial-java": { el: $("page-tutorial-java"), title: "Tutorial de Java" },
        "tutorial-web": { el: $("page-tutorial-web"), title: "Tutorial de Desenvolvimento Web: HTML, CSS e JavaScript" },
        "tutorial-javascript": { el: $("page-tutorial-javascript"), title: "Tutorial de JavaScript" },
        "tutorial-python": { el: $("page-tutorial-python"), title: "Tutorial de Python" },
        "tutorial-arquitetura": { el: $("page-tutorial-arquitetura"), title: "Tutorial de Arquitetura de Computadores" },
        "tutorial-api": { el: $("page-tutorial-api"), title: "Tutorial de API REST com Kotlin e Spring Boot" },
        sobre: { el: $("page-sobre"), title: "Sobre" },
        apoie: { el: $("page-apoie"), title: "Nos apoie" },
    };
    TOOLS.forEach((t) => (PAGES[t.id] = { el: $(`page-${t.id}`), title: t.page || t.title.replace(/\s*\(.+\)$/, ""), tool: t }));

    // Versão do app (mostrada no rodapé do menu). Para publicar uma nova versão rode
    // "npm run versao": ele atualiza este número, o cache do sw.js e os ?v= dos arquivos.
    const APP_VERSION = "1.019";
    $("app-version").innerHTML = `<span class="app-version-label">Versão </span>${APP_VERSION}`;

    const COLLAPSED_KEY = "mathacs-sidebar-collapsed";
    const THEME_KEY = "mathacs-theme";
    const GLOW_KEY = "mathacs-glow";
    const PIX_KEY = "71988177989";
    const mobileQuery = window.matchMedia("(max-width: 860px)");

    const storage = {
        get(key) {
            try { return localStorage.getItem(key); } catch { return null; }
        },
        set(key, value) {
            try { localStorage.setItem(key, value); } catch { /* indisponível */ }
        },
    };

    const escapeHtml = (text) =>
        String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    // ---------- Ícones ----------

    const renderIcons = (scope = document) => {
        scope.querySelectorAll("[data-icon]").forEach((el) => {
            const icon = icons[el.dataset.icon];
            if (icon && !el.firstElementChild) el.innerHTML = icon;
        });
        scope.querySelectorAll("[data-logo]").forEach((el) => {
            if (!el.firstElementChild) el.innerHTML = window.MATHACS_LOGO || "";
        });
    };

    // ---------- Menu e cartões ----------

    const menuTitle = (text) => {
        const m = /^(.+?)\s*\((.+)\)$/.exec(text);
        return m ? `${escapeHtml(m[1])}<small>${escapeHtml(m[2])}</small>` : escapeHtml(text);
    };

    const renderMenu = () => {
        $("tool-list").innerHTML = TOOLS.map((t) => `
            <a class="game-link" href="#${t.id}" data-page="${t.id}" style="--accent:${t.color}" title="${escapeHtml(t.title)}">
                <span class="game-link-icon game-icon" aria-hidden="true">${icons[t.icon] || ""}</span>
                <span class="game-link-title">${menuTitle(t.title)}</span>
            </a>`).join("");

        $("cards").innerHTML = TOOLS.map((t) => `
            <a class="card" href="#${t.id}" style="--accent:${t.color}">
                <span class="card-icon game-icon" aria-hidden="true">${icons[t.icon] || ""}</span>
                <span class="card-title">${escapeHtml(t.page || t.title.replace(/\s*\(.+\)$/, ""))}</span>
                <span class="card-desc">${escapeHtml(t.desc)}</span>
                <span class="card-play">Abrir ▶</span>
            </a>`).join("");

        $("stat-tools").textContent = String(TOOLS.length);
    };

    // ---------- Navegação ----------

    const openPage = (name) => {
        const page = PAGES[name];
        Object.entries(PAGES).forEach(([key, p]) => (p.el.hidden = key !== name));
        title.textContent = page.title;
        document.title = name === "home" ? "MathAcs" : `${page.title} · MathAcs`;
        page.el.scrollTop = 0;
        // Cada página tem a cor da sua ferramenta no destaque (--accent).
        if (page.tool) page.el.style.setProperty("--accent", page.tool.color);
        // Botão da casinha no topo: só fora da tela inicial.
        $("btn-inicio").hidden = name === "home";
        // Na primeira vez o texto vem de ferramentas/*.html ou tutoriais/*.html; o aviso só sai com a página pronta e ainda aberta.
        window.MATHACS.carregar(name).then((pronta) => {
            if (pronta && !page.el.hidden) document.dispatchEvent(new CustomEvent("mathacs-pagina", { detail: name }));
        });
    };

    const updateActiveLinks = (activeKey) => {
        document.querySelectorAll(".sidebar .game-link").forEach((link) => {
            const active = link.dataset.page === activeKey;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
        });
    };

    /** "#sistemas" → "sistemas". Endereço malformado ("#%E0") → "" (abre o Início). */
    const pageFromHash = (hash) => {
        try { return decodeURIComponent(hash.slice(1)); } catch { return ""; }
    };

    const route = () => {
        const id = pageFromHash(location.hash);
        const page = Object.hasOwn(PAGES, id) ? id : "home";
        openPage(page);
        updateActiveLinks(page);
        closeMobileMenu();
    };

    // Índices (data-ir): rolam até a seção sem trocar o endereço.
    document.addEventListener("click", (event) => {
        const link = event.target.closest("[data-ir]");
        if (!link) return;
        event.preventDefault();
        const alvo = $(link.dataset.ir);
        const href = link.getAttribute("href");
        // Alvo em outra página (escondida ou ainda não carregada): abre a página e depois rola até a seção.
        if ((!alvo || alvo.closest("[hidden]")) && href?.startsWith("#")) {
            location.hash = href;
            window.MATHACS.carregar(pageFromHash(href)).then(() =>
                setTimeout(() => $(link.dataset.ir)?.scrollIntoView({ block: "start" }), 80));
            return;
        }
        alvo?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // ---------- Menu lateral ----------

    const setCollapsed = (collapsed) => {
        app.classList.toggle("collapsed", collapsed);
        storage.set(COLLAPSED_KEY, collapsed ? "1" : "0");
    };

    const openMobileMenu = () => {
        app.classList.add("menu-open");
        backdrop.hidden = false;
        menuToggle.setAttribute("aria-expanded", "true");
    };

    const closeMobileMenu = () => {
        app.classList.remove("menu-open");
        backdrop.hidden = true;
        menuToggle.setAttribute("aria-expanded", "false");
    };

    $("sidebar-collapse").addEventListener("click", () => setCollapsed(!app.classList.contains("collapsed")));
    menuToggle.addEventListener("click", () => {
        if (mobileQuery.matches) {
            app.classList.contains("menu-open") ? closeMobileMenu() : openMobileMenu();
        } else {
            setCollapsed(!app.classList.contains("collapsed"));
        }
    });
    backdrop.addEventListener("click", closeMobileMenu);
    mobileQuery.addEventListener("change", closeMobileMenu);

    document.querySelectorAll("[data-home]").forEach((link) =>
        link.addEventListener("click", (event) => {
            event.preventDefault();
            history.pushState(null, "", location.pathname);
            route();
        })
    );

    // ---------- Tema claro/escuro ----------

    const applyTheme = (theme) => {
        root.setAttribute("data-theme", theme);
        themeMeta?.setAttribute("content", theme === "light" ? "#f4f6fb" : "#0f1117");
        const btn = $("btn-theme");
        const label = theme === "light" ? "Mudar para tema escuro" : "Mudar para tema claro";
        btn.title = label;
        btn.setAttribute("aria-label", label);
    };

    $("btn-theme").addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        storage.set(THEME_KEY, next);
        applyTheme(next);
    });

    window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", (event) => {
        if (!storage.get(THEME_KEY)) applyTheme(event.matches ? "light" : "dark");
    });

    // ---------- Efeito lanterna ----------

    const glowBtn = $("btn-glow");

    const getLight = () => {
        let light = $("mathacs-luz");
        if (!light) {
            light = document.createElement("div");
            light.id = "mathacs-luz";
            light.className = "mathacs-luz";
            light.setAttribute("aria-hidden", "true");
            document.body.appendChild(light);
        }
        return light;
    };

    const onGlowMove = (event) => {
        const light = getLight();
        light.style.setProperty("--glow-x", `${event.clientX}px`);
        light.style.setProperty("--glow-y", `${event.clientY}px`);
        light.style.opacity = "1";
    };

    const hideGlow = () => {
        const light = $("mathacs-luz");
        if (light) light.style.opacity = "0";
    };

    const setGlow = (enabled) => {
        glowBtn.setAttribute("aria-pressed", String(enabled));
        glowBtn.title = enabled ? "Desativar efeito lanterna" : "Ativar efeito lanterna";
        storage.set(GLOW_KEY, enabled ? "1" : "0");
        if (enabled) {
            document.addEventListener("mousemove", onGlowMove, { passive: true });
            root.addEventListener("mouseleave", hideGlow);
        } else {
            document.removeEventListener("mousemove", onGlowMove);
            root.removeEventListener("mouseleave", hideGlow);
            $("mathacs-luz")?.remove();
        }
    };

    glowBtn.addEventListener("click", () => setGlow(glowBtn.getAttribute("aria-pressed") !== "true"));

    // ---------- Nos apoie ----------

    $("support-copy-pix").addEventListener("click", async () => {
        const feedback = $("support-copy-feedback");
        try {
            await navigator.clipboard.writeText(PIX_KEY);
            feedback.textContent = "Chave PIX copiada. Obrigado pelo seu apoio!";
        } catch {
            feedback.textContent = `Chave PIX: ${PIX_KEY}`;
        }
        feedback.classList.add("show");
    });

    // ---------- Limpar o cache e carregar a versão atual ----------
    // Só o que é do MathAcs: PCF, DinoGames, MathAcs, SSena e EvangLar ficam no mesmo endereço e dividem caches e cookies.
    const clearCacheAndReload = async () => {
        if (!confirm("Limpar o cache do MathAcs e recarregar a versão atual?\n(Os campos preenchidos continuam salvos.)")) return;
        try {
            if (window.caches) {
                const keys = await caches.keys();
                await Promise.all(keys.filter((key) => key.startsWith("mathacs-")).map((key) => caches.delete(key)));
            }
            if ("serviceWorker" in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                const escopo = new URL("./", location.href).href;
                await Promise.all(regs.filter((reg) => reg.scope === escopo).map((reg) => reg.unregister()));
            }
        } catch (err) {
            console.warn("[MathAcs] Falha ao limpar o cache:", err);
        } finally {
            const url = new URL(window.location.href);
            url.searchParams.set("refresh", Date.now().toString());
            window.location.replace(url.toString());
        }
    };
    $("btn-refresh-cache").addEventListener("click", clearCacheAndReload);

    if (new URLSearchParams(location.search).has("refresh")) {
        const url = new URL(location.href);
        url.searchParams.delete("refresh");
        history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    }

    // ---------- Aviso de nova versão ----------
    const updateToast = $("update-toast");
    $("btn-update").addEventListener("click", () => window.location.reload());

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
        const hadController = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
            if (hadController) updateToast.hidden = false;
        });
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("sw.js").then((reg) => {
                document.addEventListener("visibilitychange", () => {
                    if (!document.hidden) reg.update().catch(() => {});
                });
            }).catch(() => { /* sem modo offline */ });
        });
    }

    // ---------- Instalar como app ----------
    const installBtns = [$("btn-install"), $("home-install")];
    const installBox = $("install-box");
    const installModal = $("install-modal");
    let installPrompt = null;

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isAndroid = /android/i.test(navigator.userAgent);
    const appUrl = location.origin + location.pathname;
    const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

    const syncInstall = () => {
        // Aberto como arquivo (file:) o navegador não instala: o botão não aparece.
        const hide = isStandalone() || location.protocol === "file:";
        installBtns.forEach((btn) => (btn.hidden = hide));
        installBox.hidden = hide;
    };

    const showInstallSteps = () => {
        $("install-steps").innerHTML = isIos
            ? `<li>Toque no botão <strong>Compartilhar</strong> <span aria-hidden="true">⎋</span> do Safari.</li>
               <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li>
               <li>Confirme em <strong>Adicionar</strong>.</li>`
            : isAndroid
            ? `<li>Toque em <strong>Abrir no Chrome</strong>, aqui embaixo.</li>
               <li>No Chrome, toque de novo em <strong>Instalar</strong> (a setinha no topo) ou no menu <strong>⋮</strong> → <strong>Adicionar à tela inicial</strong>.</li>
               <li>Confirme em <strong>Instalar</strong>.</li>`
            : `<li>Abra o menu do navegador (<strong>⋮</strong> ou <strong>…</strong>).</li>
               <li>Escolha <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
               <li>Confirme a instalação.</li>`;
        $("install-note").textContent = isIos ? "" : isAndroid
            ? "Se há um ✕ no canto de cima, o MathAcs está aberto dentro de outro app (WhatsApp, por exemplo), e ali o Android não deixa instalar. Se o botão não funcionar, copie o link e cole no Chrome."
            : "Se a opção não aparecer, use o Chrome, Edge ou Samsung Internet com o site aberto em HTTPS.";
        // Android: abre este mesmo endereço no Chrome, saindo da janela de dentro de outro app.
        const chrome = $("install-chrome");
        chrome.hidden = $("install-copy").hidden = !isAndroid;
        $("install-copy").textContent = "Copiar o link";
        $("install-ok").className = isAndroid ? "btn-ghost" : "btn-primary";
        if (isAndroid) chrome.href = `intent://${appUrl.replace(/^https?:\/\//, "")}#Intent;scheme=${location.protocol.slice(0, -1)};package=com.android.chrome;end`;
        installModal.hidden = false;
        (isAndroid ? chrome : $("install-ok")).focus();
    };
    $("install-copy").addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(appUrl);
            $("install-copy").textContent = "Link copiado";
        } catch {
            // Alguns apps bloqueiam a cópia: mostra o endereço para copiar à mão.
            $("install-note").textContent = `Não foi possível copiar. O endereço é: ${appUrl}`;
        }
    });
    const closeInstallSteps = () => (installModal.hidden = true);
    $("install-ok").addEventListener("click", closeInstallSteps);
    installModal.addEventListener("click", (event) => event.target === installModal && closeInstallSteps());
    document.addEventListener("keydown", (event) => event.key === "Escape" && !installModal.hidden && closeInstallSteps());

    const install = async () => {
        if (!installPrompt) {
            showInstallSteps();
            return;
        }
        const prompt = installPrompt;
        installPrompt = null;
        prompt.prompt();
        await prompt.userChoice.catch(() => null);
        syncInstall();
    };

    window.addEventListener("beforeinstallprompt", (event) => {
        event.preventDefault();
        installPrompt = event;
        syncInstall();
    });
    window.addEventListener("appinstalled", () => {
        installPrompt = null;
        syncInstall();
    });
    installBtns.forEach((btn) => btn.addEventListener("click", install));
    window.matchMedia("(display-mode: standalone)").addEventListener?.("change", syncInstall);
    syncInstall();

    // ---------- Contador de acessos (Abacus, sem cadastro) ----------
    // Só no site publicado: abrir no computador não conta visita.
    const isPublished = location.protocol !== "file:" && !["localhost", "127.0.0.1"].includes(location.hostname);
    const countVisit = async () => {
        if (!isPublished) return;
        try {
            const res = await fetch("https://abacus.jasoncameron.dev/hit/mathacs-app/visits", { cache: "no-store" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const count = Number((await res.json()).value) || 1;
            $("visit-count-label").textContent = count === 1 ? "1 acesso registrado" : `${count.toLocaleString("pt-BR")} acessos registrados`;
            $("visit-counter").hidden = false;
            $("visitas").hidden = false;
        } catch (err) {
            console.warn("[MathAcs] Contador de acessos indisponível:", err.message);
        }
    };

    // ---------- Flag Counter (visitantes por país) ----------
    // Servidor e código do contador do MathAcs, criado em flagcounter.com. Estão no endereço
    // que o site fornece: https://s05.flagcounter.com/count2/Y09x/... -> "s05/Y09x".
    // Não repita o do EvangLar (s05/2GiF): os visitantes dos dois sites se misturariam.
    // Vazio, o quadro não aparece.
    const FLAG_COUNTER = "s05/Y09x";
    const flagCounter = () => {
        if (!FLAG_COUNTER || !isPublished) return;
        const [server, code] = FLAG_COUNTER.split("/");
        const base = `https://${server}.flagcounter.com`;
        const box = $("flag-counter");
        const img = box.querySelector("img");
        box.querySelectorAll("a").forEach((a) => (a.href = `https://info.flagcounter.com/${code}`));
        // Só aparece quando a imagem chega (sem internet, continua oculto).
        img.addEventListener("load", () => {
            box.hidden = false;
            $("visitas").hidden = false;
        }, { once: true });
        img.src = `${base}/count2/${code}/bg_FFFFFF/txt_000000/border_CCCCCC/columns_2/maxflags_10/viewers_0/labels_1/pageviews_1/flags_0/percent_0/`;
    };

    // ---------- Letreiro (lembrança do n7 em Delphi) ----------
    $("ticker-text").textContent = `Programa MathAcs · Versão ${APP_VERSION} · Salvador-BA · Bons cálculos! ·`;

    // ---------- Inicialização ----------

    renderMenu();
    renderIcons();
    applyTheme(root.getAttribute("data-theme") || "dark");
    setGlow(storage.get(GLOW_KEY) === "1");
    setCollapsed(storage.get(COLLAPSED_KEY) === "1");
    window.addEventListener("hashchange", route);
    window.addEventListener("popstate", route);
    // As ferramentas carregam depois deste arquivo: abre a página quando todas estiverem prontas.
    window.addEventListener("DOMContentLoaded", route);
    countVisit();
    flagCounter();
})();
