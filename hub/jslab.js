// Laboratório de JavaScript: roda o código da pessoa num Web Worker, longe da página, e mostra o console.
// Também abre os exemplos de HTML numa área isolada (iframe com sandbox).
(() => {
    const M = window.MATHACS;
    const PAGINA = "tutorial-javascript", CAMPO = "jsc-codigo";
    const PARADO_MS = 3000;     // sem sinal de vida por este tempo: laço infinito
    const TOTAL_MS = 30000;     // depois disto, encerra os temporizadores que sobraram

    /** Escreve um valor como o console do Node.js: textos soltos sem aspas, dentro de listas com aspas. */
    const mostrar = (valor, nivel = 0, vistos = []) => {
        const v = valor;
        if (typeof v === "string") {
            if (!nivel) return v;
            const aspa = !v.includes("'") ? "'" : !v.includes('"') ? '"' : "`";
            return aspa + v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n") + aspa;
        }
        if (typeof v === "bigint") return `${v}n`;
        if (typeof v === "function") {
            const mae = /^class\b/.test(Function.prototype.toString.call(v)) && Object.getPrototypeOf(v).name;
            return typeof mae === "string" ? `[class ${v.name || "(anonymous)"}${mae ? ` extends ${mae}` : ""}]` : `[Function${v.name ? `: ${v.name}` : " (anonymous)"}]`;
        }
        if (Object.is(v, -0)) return "-0";
        if (typeof v !== "object" || v === null) return String(v);
        if (v instanceof Error) return `${v.name}: ${v.message}`;
        if (v instanceof Date) return Number.isNaN(v.getTime()) ? "Invalid Date" : v.toISOString();
        if (v instanceof RegExp) return String(v);
        if (vistos.includes(v)) return "[Circular]";
        const proto = Object.getPrototypeOf(v);
        const nome = proto ? proto.constructor?.name || "Object" : "[Object: null prototype]";
        if (nivel > 2) return Array.isArray(v) ? "[Array]" : `[${nome}]`;
        const dentro = (x) => mostrar(x, nivel + 1, [...vistos, v]);
        const chave = (k) => (typeof k === "symbol" ? `[${String(k)}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`);
        const campos = (nomes) => nomes.map((k) => {
            const d = Object.getOwnPropertyDescriptor(v, k);
            return `${chave(k)}: ${d.get ? (d.set ? "[Getter/Setter]" : "[Getter]") : dentro(d.value)}`;
        });
        let partes, antes = "", abre = "{", fecha = "}";
        if (Array.isArray(v)) {
            [abre, fecha] = "[]";
            partes = [...Array.from(v.slice(0, 100), dentro), ...(v.length > 100 ? [`... ${v.length - 100} more items`] : [])];
        } else if (v instanceof Map) {
            antes = `Map(${v.size}) `;
            partes = [...v].map(([k, x]) => `${dentro(k)} => ${dentro(x)}`);
        } else if (v instanceof Set) {
            antes = `Set(${v.size}) `;
            partes = [...v].map(dentro);
        } else if (v instanceof Promise) {
            return "Promise";
        } else {
            antes = nome === "Object" ? "" : `${nome} `;
            partes = campos(Object.keys(v));
        }
        if (!partes.length) return antes + abre + fecha;
        const curto = partes.join(", ");
        const recuo = "  ".repeat(nivel + 1);
        return curto.length + partes.length > 74 || curto.includes("\n")
            ? `${antes}${abre}\n${partes.map((p) => recuo + p).join(",\n")}\n${recuo.slice(2)}${fecha}`
            : `${antes}${abre} ${curto} ${fecha}`;
    };

    /** O que roda dentro do Worker. */
    const trabalhador = (mostrar) => {
        const MAX_LINHAS = 1000;
        const avisar = self.postMessage.bind(self);
        let linhas = 0;
        const escrever = (...coisas) => {
            if (++linhas > MAX_LINHAS) return linhas === MAX_LINHAS + 1 && avisar({ erro: `Só mostro as primeiras ${MAX_LINHAS} linhas.` });
            avisar({ linha: coisas.map((c) => mostrar(c)).join(" ") });
        };
        const falhar = (e) => avisar({ erro: e instanceof Error ? `${e.name}: ${e.message}` : `Erro: ${mostrar(e)}` });
        ["log", "info", "warn", "error", "debug", "table", "dir"].forEach((k) => (console[k] = escrever));
        self.addEventListener("error", (ev) => { ev.preventDefault(); falhar(ev.error ?? ev.message); });
        self.addEventListener("unhandledrejection", (ev) => { ev.preventDefault(); falhar(ev.reason); });
        self.onmessage = async ({ data }) => {
            self.onmessage = null;
            setInterval(() => avisar({ vivo: true }), 500);
            try {
                const Funcao = (async () => {}).constructor; // assim o await funciona fora de funções
                await new Funcao(`"use strict";\n${data}`)();
            } catch (e) { falhar(e); }
            avisar({ fim: linhas });
        };
    };

    let atual = null;
    const rodar = (codigo, saida) => {
        atual?.();
        saida.textContent = "";
        const url = URL.createObjectURL(new Blob([`const mostrar = ${mostrar};\n(${trabalhador})(mostrar);`], { type: "text/javascript" }));
        const w = new Worker(url);
        let sinal, vazio = true;
        const parar = () => { clearTimeout(sinal); clearTimeout(limite); w.terminate(); URL.revokeObjectURL(url); atual = null; };
        const linha = (texto, erro) => {
            if (vazio) saida.textContent = ""; // tira o aviso de "não escreveu nada", se a saída veio depois
            const el = document.createElement("span");
            if (erro) el.className = "js-erro";
            el.textContent = `${erro ? "✖ " : ""}${texto}\n`;
            saida.append(el);
            vazio = false;
        };
        const esperar = () => {
            clearTimeout(sinal);
            sinal = setTimeout(() => { linha("Parei o programa: ele não respondia. Há um laço sem fim?", true); parar(); }, PARADO_MS);
        };
        const limite = setTimeout(parar, TOTAL_MS);
        w.onmessage = ({ data }) => {
            esperar();
            if ("linha" in data) linha(data.linha);
            else if (data.erro) linha(data.erro, true);
            else if ("fim" in data && !data.fim && vazio) saida.textContent = "(nada escrito até agora; para mostrar algo, use console.log)";
        };
        w.onerror = (ev) => { linha(ev.message || "Não consegui rodar aqui.", true); parar(); };
        atual = parar;
        esperar();
        w.postMessage(codigo);
    };

    /** Leva um exemplo, de qualquer tutorial, para o laboratório e roda. */
    const noLaboratorio = async (codigo) => {
        const tela = document.getElementById(`page-${PAGINA}`);
        const longe = tela?.hidden;
        if (longe) location.hash = PAGINA;
        if (!await M.carregar(PAGINA)) return;
        const campo = document.getElementById(CAMPO);
        campo.value = codigo;
        M.store.set(`campo:${CAMPO}`, codigo);
        rodar(codigo, document.getElementById("jsc-console"));
        setTimeout(() => document.getElementById("jsc-lab").scrollIntoView({ block: "start" }), longe ? 80 : 0);
    };

    /** Abre e fecha a página do exemplo, sem acesso ao resto do app. */
    const verPagina = (html, botao) => {
        const barra = botao.parentElement;
        const aberta = barra.nextElementSibling;
        if (aberta?.classList.contains("js-pagina")) {
            aberta.remove();
            botao.textContent = "▶ Ver a página";
            return;
        }
        const quadro = document.createElement("iframe");
        quadro.className = "js-pagina so-tela";
        quadro.title = "Página do exemplo";
        quadro.setAttribute("sandbox", "allow-scripts allow-forms allow-modals");
        quadro.srcdoc = html;
        barra.after(quadro);
        botao.textContent = "✕ Fechar a página";
    };

    M.aoCarregar(PAGINA, () => {
        const $ = (id) => document.getElementById(id);
        const campo = $(CAMPO), saida = $("jsc-console");
        M.persist([CAMPO]);
        const executar = () => rodar(campo.value, saida);
        $("jsc-rodar-codigo").addEventListener("click", executar);
        $("jsc-limpar").addEventListener("click", () => {
            atual?.();
            campo.value = "";
            M.store.set(`campo:${CAMPO}`, "");
            saida.textContent = "";
            campo.focus();
        });
        campo.addEventListener("keydown", (ev) => {
            if (ev.key !== "Enter" || !(ev.ctrlKey || ev.metaKey)) return;
            ev.preventDefault();
            executar();
        });
    });

    M.jslab = { mostrar, noLaboratorio, verPagina };
})();
