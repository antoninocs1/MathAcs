// Tutorial de Arquitetura de Computadores: portas lógicas interativas e simulador de uma CPU RISC didática.
(() => {
    const REGS = 8, MAX_PASSOS = 10000, MAX_LINHAS = 200;
    class ErroCPU extends Error {}
    const OPS = { LI: "ri", MOV: "rr", LOAD: "rm", STORE: "rm", ADD: "rro", SUB: "rro", MUL: "rro", BEQ: "rrl", BNE: "rrl", BLT: "rrl", JMP: "l", NOP: "", HALT: "" };
    const ARGS = { r: "um registrador (R0 a R7)", i: "um número", o: "um registrador ou número", m: "uma variável", l: "um rótulo" };

    /** Traduz o texto: linhas "NOME = 5" declaram a memória, "rotulo:" marca posições e ";" inicia comentário. */
    const montar = (texto) => {
        const mem = {}, prog = [], rotulos = {};
        const linhas = texto.split("\n");
        if (linhas.length > MAX_LINHAS) throw new ErroCPU(`Use no máximo ${MAX_LINHAS} linhas.`);
        const erro = (n, m) => { throw new ErroCPU(`Linha ${n}: ${m}`); };
        linhas.forEach((bruta, k) => {
            const n = k + 1;
            let l = bruta.replace(/;.*$/, "").trim();
            if (!l) return;
            const dado = l.match(/^([\p{L}_]\w*)\s*=\s*(-?\d+)$/u);
            if (dado) {
                if (/^R\d+$/i.test(dado[1])) erro(n, `${dado[1]} é nome de registrador; use outro para a variável.`);
                mem[dado[1].toUpperCase()] = Number(dado[2]);
                return;
            }
            const rot = l.match(/^([\p{L}_]\w*)\s*:\s*/u);
            if (rot) {
                const r = rot[1].toUpperCase();
                if (r in rotulos) erro(n, `o rótulo ${r} está repetido.`);
                rotulos[r] = prog.length;
                l = l.slice(rot[0].length);
                if (!l) return;
            }
            const [, nome, resto = ""] = l.match(/^(\S+)\s*(.*)$/);
            const op = nome.toUpperCase();
            if (!Object.hasOwn(OPS, op)) erro(n, `não conheço a instrução ${nome}. Use ${Object.keys(OPS).join(", ")}.`);
            const partes = resto ? resto.split(",").map((x) => x.trim()) : [];
            if (partes.length !== OPS[op].length) erro(n, `${op} pede ${OPS[op].length ? [...OPS[op]].map((t) => ARGS[t]).join(", ") : "nenhum operando"}.`);
            const args = partes.map((p, j) => {
                const t = OPS[op][j], reg = p.match(/^R(\d+)$/i), num = p.match(/^#?(-?\d+)$/);
                if ("ro".includes(t) && reg) return Number(reg[1]) < REGS ? { r: Number(reg[1]) } : erro(n, `só existem R0 a R${REGS - 1}.`);
                if ("io".includes(t) && num) return { v: Number(num[1]) };
                if ("ml".includes(t) && !reg && /^[\p{L}_]\w*$/u.test(p)) return { nome: p.toUpperCase() };
                return erro(n, `“${p}” deveria ser ${ARGS[t]}.`);
            });
            prog.push({ op, args, linha: n, texto: l.replace(/\s+/g, " ") });
        });
        if (!prog.length) throw new ErroCPU("Escreva pelo menos uma instrução.");
        prog.forEach(({ op, args, linha }) => args.forEach((a, j) => {
            if (OPS[op][j] === "l" && !Object.hasOwn(rotulos, a.nome)) erro(linha, `o rótulo ${a.nome} não existe.`);
            if (op === "LOAD" && a.nome && !Object.hasOwn(mem, a.nome) && !prog.some((p) => p.op === "STORE" && p.args[1].nome === a.nome)) erro(linha, `a variável ${a.nome} não foi declarada. Escreva ${a.nome} = 0 no início.`);
        }));
        return { mem, prog, rotulos };
    };

    const criar = (texto) => {
        const { mem, prog, rotulos } = montar(texto);
        const cpu = { regs: Array(REGS).fill(0), mem: { ...mem }, prog, pc: 0, passos: 0, acessos: 0, parou: false, ultima: null };
        cpu.passo = () => {
            if (cpu.parou) return false;
            if (cpu.pc >= prog.length) { cpu.parou = true; cpu.ultima = { fim: true }; return false; }
            if (++cpu.passos > MAX_PASSOS) throw new ErroCPU(`O programa passou de ${MAX_PASSOS} instruções. Deve haver um laço sem fim.`);
            const pc = cpu.pc, { op, args: [a, b, c], texto: t } = prog[pc], R = cpu.regs;
            const val = (x) => (x.r === undefined ? x.v : R[x.r]);
            const grava = (r, v) => { if (!Number.isSafeInteger(v)) throw new ErroCPU("O resultado ficou grande demais para o simulador."); R[r] = v; return `R${r} ← ${v}`; };
            let faz;
            cpu.pc++;
            if (op === "LI") faz = grava(a.r, b.v);
            else if (op === "MOV") faz = grava(a.r, R[b.r]);
            else if (op === "LOAD") { cpu.acessos++; faz = `${grava(a.r, cpu.mem[b.nome] ?? 0)}, lido de ${b.nome}`; }
            else if (op === "STORE") { cpu.acessos++; cpu.mem[b.nome] = R[a.r]; faz = `memória ${b.nome} ← ${R[a.r]}`; }
            else if (op === "ADD" || op === "SUB" || op === "MUL") { const x = val(b), y = val(c); faz = `ULA: ${x} ${{ ADD: "+", SUB: "−", MUL: "×" }[op]} ${y}; ${grava(a.r, op === "ADD" ? x + y : op === "SUB" ? x - y : x * y)}`; }
            else if (op === "JMP") { cpu.pc = rotulos[a.nome]; faz = `PC ← ${cpu.pc}`; }
            else if (op === "HALT") { cpu.parou = true; cpu.pc = pc; faz = "fim do programa"; }
            else if (op === "NOP") faz = "nada";
            else {
                const x = R[a.r], y = R[b.r], sim = { BEQ: x === y, BNE: x !== y, BLT: x < y }[op];
                if (sim) cpu.pc = rotulos[c.nome];
                faz = `ULA compara ${x} e ${y}: ${sim ? `desvia, PC ← ${cpu.pc}` : "não desvia"}`;
            }
            cpu.ultima = { pc, texto: t, faz };
            return !cpu.parou;
        };
        return cpu;
    };
    const PORTAS = [["AND", "A · B", (a, b) => a & b], ["OR", "A + B", (a, b) => a | b], ["NOT (A)", "¬A", (a) => 1 - a], ["NAND", "¬(A · B)", (a, b) => 1 - (a & b)], ["NOR", "¬(A + B)", (a, b) => 1 - (a | b)], ["XOR", "A ⊕ B", (a, b) => a ^ b], ["XNOR", "¬(A ⊕ B)", (a, b) => 1 - (a ^ b)]];
    const somador = (a, b, c) => ({ s: a ^ b ^ c, vai: (a & b) | (c & (a ^ b)) });
    const EXEMPLOS = {
        "Soma C = A + B": "A = 7\nB = 5\nC = 0\n\n      LOAD  R1, A\n      LOAD  R2, B\n      ADD   R3, R1, R2\n      STORE R3, C\n      HALT",
        "Se X = Y": "X = 4\nY = 4\nIGUAIS = 0\n\n      LOAD  R1, X\n      LOAD  R2, Y\n      BNE   R1, R2, fim\n      LI    R3, 1\n      STORE R3, IGUAIS\nfim:  HALT",
        "Soma de 1 a N": "N = 10\nTOTAL = 0\n\n      LOAD  R1, N        ; contador\n      LI    R2, 0        ; soma\n      LI    R0, 0\nlaco: BEQ   R1, R0, fim\n      ADD   R2, R2, R1\n      SUB   R1, R1, 1\n      JMP   laco\nfim:  STORE R2, TOTAL\n      HALT",
        "Maior de dois": "A = 12\nB = 30\nMAIOR = 0\n\n      LOAD  R1, A\n      LOAD  R2, B\n      BLT   R1, R2, outro\n      STORE R1, MAIOR\n      HALT\noutro: STORE R2, MAIOR\n      HALT",
        "Fatorial": "N = 5\nFAT = 0\n\n      LOAD  R1, N\n      LI    R2, 1\n      LI    R0, 0\nlaco: BEQ   R1, R0, fim\n      MUL   R2, R2, R1\n      SUB   R1, R1, 1\n      JMP   laco\nfim:  STORE R2, FAT\n      HALT",
    };
    globalThis.MATHACS_CPU = { criar, PORTAS, somador, ErroCPU, EXEMPLOS };
    if (typeof document === "undefined") return;

    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS, UI = globalThis.MATHACS_SQL.ui;

    M.aoCarregar("tutorial-arquitetura", (pagina) => {
        // ---------- Portas ----------
        const entrada = { A: 0, B: 0, C: 0 };
        const luz = (v) => `<span class="ar-luz${v ? " ar-on" : ""}">${v}</span>`;
        const portas = () => {
            const { A, B, C } = entrada, s = somador(A, B, C);
            $("ar-saidas").innerHTML = PORTAS.map(([n, e, f]) => `<div class="ar-porta"><strong>${n}</strong><small>${e}</small>${luz(f(A, B))}</div>`).join("");
            $("ar-somador").innerHTML = `${A} + ${B} + ${C} = <strong>${s.vai}${s.s}</strong> em binário (${A + B + C} em decimal). Soma ${luz(s.s)} Vai-um ${luz(s.vai)}`;
        };
        pagina.querySelectorAll("[data-entrada]").forEach((b) => b.addEventListener("click", () => {
            const k = b.dataset.entrada;
            entrada[k] = 1 - entrada[k];
            b.textContent = `${k === "C" ? "Vem-um" : k} = ${entrada[k]}`;
            b.setAttribute("aria-pressed", String(!!entrada[k]));
            portas();
        }));
        portas();

        // ---------- CPU ----------
        const campo = $("cpu-texto"), out = $("cpu-out");
        let cpu = null, historico = [];
        const mostrar = (erro) => {
            if (!cpu) { out.innerHTML = erro ? `<p class="calc-err">${M.esc(erro)}</p>` : ""; return; }
            const u = cpu.ultima;
            out.innerHTML = `${erro ? `<p class="calc-err">${M.esc(erro)}</p>` : ""}
                <div class="cpu-painel">
                    <div><h4>Programa</h4><ol class="cpu-prog" start="0">${cpu.prog.map((p, k) => `<li${k === cpu.pc && !cpu.parou ? ' class="cpu-atual" aria-current="step"' : ""}><code>${M.esc(p.texto)}</code></li>`).join("")}</ol></div>
                    <div><h4>Registradores</h4><div class="cpu-celulas"><span><b>PC</b>${cpu.pc}</span>${cpu.regs.map((v, k) => `<span><b>R${k}</b>${v}</span>`).join("")}</div>
                        <h4>Memória</h4><div class="cpu-celulas">${Object.entries(cpu.mem).map(([k, v]) => `<span><b>${M.esc(k)}</b>${v}</span>`).join("") || "vazia"}</div></div>
                </div>
                ${u && !u.fim ? `<p><strong>Busca:</strong> instrução ${u.pc}. <strong>Decodificação:</strong> <code>${M.esc(u.texto)}</code>. <strong>Execução:</strong> ${M.esc(u.faz)}.</p>` : ""}
                <p class="calc-note">${M.fmt(Math.min(cpu.passos, MAX_PASSOS))} instruções executadas, ${M.fmt(cpu.acessos)} acessos a dados na memória${cpu.parou ? ". <strong>O programa terminou.</strong>" : "."}</p>
                ${historico.length > 1 ? `<details><summary>Histórico (últimas ${historico.length})</summary><ol class="cpu-hist">${historico.map((h) => `<li><code>${M.esc(h.texto)}</code>: ${M.esc(h.faz)}</li>`).join("")}</ol></details>` : ""}`;
        };
        const tentar = (f) => {
            try {
                if (!cpu) { cpu = criar(campo.value); historico = []; }
                f();
                mostrar();
            } catch (e) {
                if (!(e instanceof ErroCPU)) throw e;
                if (cpu) cpu.parou = true;
                mostrar(e.message);
            }
        };
        const andar = () => {
            const segue = cpu.passo();
            if (cpu.ultima && !cpu.ultima.fim) { historico.push(cpu.ultima); if (historico.length > 100) historico.shift(); }
            return segue;
        };
        const zerar = () => { cpu = null; historico = []; };
        M.persist(["cpu-texto"]); if (!campo.value.trim()) campo.value = Object.values(EXEMPLOS)[0];
        campo.addEventListener("input", () => { zerar(); out.innerHTML = ""; });
        $("cpu-passo").addEventListener("click", () => { if (cpu?.parou) zerar(); tentar(andar); });
        $("cpu-rodar").addEventListener("click", () => { if (cpu?.parou) zerar(); tentar(() => { while (andar()); }); });
        $("cpu-reiniciar").addEventListener("click", () => { zerar(); tentar(() => {}); });
        $("cpu-exemplos").append(...Object.entries(EXEMPLOS).map(([n, t]) => UI.botao(n, "btn-ghost", () => { campo.value = t; M.store.set("campo:cpu-texto", t); zerar(); tentar(() => {}); })));
    });
})();
