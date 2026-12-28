// Tutorial de Banco de Dados e SQL: exemplos executáveis, laboratório e exercícios com correção.
// O SQL é interpretado por hub/sqlmini.js, no próprio navegador.
(() => {
    // Exercícios: a resposta é conferida comparando o resultado, então qualquer consulta equivalente vale.
    // Cada item: tema, enunciado, gabarito e, quando a ordem importa, as colunas (0, 1…) que devem vir ordenadas.
    const DESAFIOS = [
        ["SELECT e WHERE", "Mostre nome e salário dos empregados que ganham mais de 3000.", "SELECT nome, salario\nFROM empregado\nWHERE salario > 3000;"],
        ["SELECT e WHERE", "Mostre o nome dos departamentos sem gerente.", "SELECT nome\nFROM departamento\nWHERE matgerente IS NULL;"],
        ["SELECT e WHERE", "Mostre o nome dos empregados admitidos antes de 01/10/1998.", "SELECT nome\nFROM empregado\nWHERE dataadm < '1998-10-01';"],
        ["SELECT e WHERE", "Mostre todas as colunas dos projetos que têm “Engenharia” no nome.", "SELECT *\nFROM projeto\nWHERE nome LIKE '%Engenharia%';"],
        ["Agregação", "Mostre a situação e a quantidade de projetos em cada situação.", "SELECT situacao, COUNT(*) AS quantidade\nFROM projeto\nGROUP BY situacao;"],
        ["Junções", "Mostre o nome do departamento e o nome de cada empregado, em ordem de departamento e de empregado.", "SELECT d.nome AS departamento, e.nome AS empregado\nFROM departamento d\nJOIN empregado e ON e.coddepart = d.cod\nORDER BY d.nome, e.nome;", [0, 1]],
        ["Junções", "Mostre nome e salário de quem trabalha no projeto “Gestão do Conhecimento”.", "SELECT e.nome, e.salario\nFROM empregado e\nJOIN trabalhaem t ON t.matricula = e.matricula\nJOIN projeto p ON p.cod = t.codproj\nWHERE p.nome = 'Gestão do Conhecimento';"],
        ["Junções", "Mostre o nome do departamento, o nome do gerente e o salário dele, do maior para o menor salário.", "SELECT d.nome AS departamento, g.nome AS gerente, g.salario\nFROM departamento d\nJOIN empregado g ON g.matricula = d.matgerente\nORDER BY g.salario DESC;", [2]],
        ["Junções", "Mostre nome, horas e situação dos projetos em que “Ana Santos” trabalha.", "SELECT p.nome, t.horas, p.situacao\nFROM empregado e\nJOIN trabalhaem t ON t.matricula = e.matricula\nJOIN projeto p ON p.cod = t.codproj\nWHERE e.nome = 'Ana Santos';"],
        ["Junções", "Mostre o nome do empregado, o do dependente e o sexo do dependente, só de quem tem dependentes, em ordem de sexo do dependente.", "SELECT e.nome AS empregado, d.nome AS dependente, d.sexo\nFROM empregado e\nJOIN dependente d ON d.matricula = e.matricula\nORDER BY d.sexo;", [2]],
        ["Junções", "Mostre todos os empregados e o nome dos projetos em que atuam, incluindo quem não atua em nenhum.", "SELECT e.nome AS empregado, p.nome AS projeto\nFROM empregado e\nLEFT JOIN trabalhaem t ON t.matricula = e.matricula\nLEFT JOIN projeto p ON p.cod = t.codproj;"],
        ["Junções", "Mostre matrícula e nome de quem ganha mais que o gerente do seu departamento, somando salário e comissão.", "SELECT e.matricula, e.nome\nFROM empregado e\nJOIN departamento d ON d.cod = e.coddepart\nJOIN empregado g ON g.matricula = d.matgerente\nWHERE e.salario + COALESCE(e.comissao, 0)\n    > g.salario + COALESCE(g.comissao, 0);"],
        ["Junções e grupos", "Mostre o nome de cada departamento e o total de salários, em ordem crescente do total. Departamento sem empregados aparece com 0.", "SELECT d.nome, COALESCE(SUM(e.salario), 0) AS total\nFROM departamento d\nLEFT JOIN empregado e ON e.coddepart = d.cod\nGROUP BY d.cod, d.nome\nORDER BY total;", [1]],
        ["Junções e grupos", "Mostre nome e quantidade de dependentes dos empregados com mais de 1 dependente.", "SELECT e.nome, COUNT(*) AS dependentes\nFROM empregado e\nJOIN dependente d ON d.matricula = e.matricula\nGROUP BY e.matricula, e.nome\nHAVING COUNT(*) > 1;"],
        ["Junções e grupos", "Quantos empregados têm dependentes? (um único número)", "SELECT COUNT(DISTINCT matricula) AS com_dependentes\nFROM dependente;"],
        ["Junções e grupos", "Mostre nome e quantidade de empregados dos departamentos com mais de 3 empregados.", "SELECT d.nome, COUNT(*) AS empregados\nFROM departamento d\nJOIN empregado e ON e.coddepart = d.cod\nGROUP BY d.cod, d.nome\nHAVING COUNT(*) > 3;"],
        ["Junções e grupos", "Mostre nome e média salarial dos departamentos com média acima de 2000.", "SELECT d.nome, AVG(e.salario) AS media\nFROM departamento d\nJOIN empregado e ON e.coddepart = d.cod\nGROUP BY d.cod, d.nome\nHAVING AVG(e.salario) > 2000;"],
        ["Subconsultas", "Mostre nome e salário de quem ganha mais que a média do departamento 1.", "SELECT nome, salario\nFROM empregado\nWHERE salario > (SELECT AVG(salario)\n                 FROM empregado\n                 WHERE coddepart = 1);"],
        ["Subconsultas", "Mostre o nome dos empregados que não têm dependentes.", "SELECT e.nome\nFROM empregado e\nWHERE NOT EXISTS (SELECT 1\n                  FROM dependente d\n                  WHERE d.matricula = e.matricula);"],
        ["Subconsultas", "Mostre o nome de quem mora no mesmo bairro de “Luis Inácio” (sem incluir o próprio).", "SELECT nome\nFROM empregado\nWHERE bairro = (SELECT bairro FROM empregado\n                WHERE nome = 'Luis Inácio')\n  AND nome <> 'Luis Inácio';"],
        ["Subconsultas", "Mostre o nome de quem ganha mais que o salário médio de todos os empregados.", "SELECT nome\nFROM empregado\nWHERE salario > (SELECT AVG(salario) FROM empregado);"],
        ["Subconsultas", "Mostre o nome de quem tem comissão maior que todas as comissões do departamento “Administração”.", "SELECT nome\nFROM empregado\nWHERE comissao > (SELECT MAX(e.comissao)\n                  FROM empregado e\n                  JOIN departamento d ON d.cod = e.coddepart\n                  WHERE d.nome = 'Administração');"],
        ["Subconsultas", "Mostre nome e função de quem participou de projetos concluídos, sem repetir.", "SELECT nome, funcao\nFROM empregado\nWHERE matricula IN (SELECT t.matricula\n                    FROM trabalhaem t\n                    JOIN projeto p ON p.cod = t.codproj\n                    WHERE p.situacao = 'Concluído');"],
        ["Subconsultas", "Mostre o nome dos dependentes com o mesmo parentesco de “Antonio Carlos” (sem incluir o próprio).", "SELECT nome\nFROM dependente\nWHERE parentesco = (SELECT parentesco FROM dependente\n                    WHERE nome = 'Antonio Carlos')\n  AND nome <> 'Antonio Carlos';"],
        ["Subconsultas", "Mostre, sem repetir, o nome dos outros empregados que têm dependente com algum parentesco igual ao dos dependentes de “Ana Maria”.", "SELECT DISTINCT e.nome\nFROM empregado e\nJOIN dependente d ON d.matricula = e.matricula\nWHERE e.nome <> 'Ana Maria'\n  AND d.parentesco IN (SELECT d2.parentesco\n                       FROM dependente d2\n                       JOIN empregado a ON a.matricula = d2.matricula\n                       WHERE a.nome = 'Ana Maria');"],
        ["Subconsultas", "Mostre o nome dos departamentos sem empregados. Cuidado: há um empregado sem departamento.", "SELECT d.nome\nFROM departamento d\nWHERE NOT EXISTS (SELECT 1\n                  FROM empregado e\n                  WHERE e.coddepart = d.cod);"],
        ["Subconsultas", "Mostre o nome dos empregados que não estão em nenhum projeto.", "SELECT nome\nFROM empregado\nWHERE matricula NOT IN (SELECT matricula FROM trabalhaem);"],
        ["Subconsultas", "Mostre o nome de quem ganha menos que todos os empregados com função “Auxiliar”.", "SELECT nome\nFROM empregado\nWHERE salario < ALL (SELECT salario\n                     FROM empregado\n                     WHERE funcao = 'Auxiliar');"],
        ["Desafios", "Mostre departamento, função, quantidade de empregados e total de salários por departamento e função, só quando o total for maior que a média geral dos salários. Ordene por departamento e função.", "SELECT d.nome, e.funcao, COUNT(*) AS empregados,\n       SUM(e.salario) AS total\nFROM departamento d\nJOIN empregado e ON e.coddepart = d.cod\nGROUP BY d.cod, d.nome, e.funcao\nHAVING SUM(e.salario) > (SELECT AVG(salario) FROM empregado)\nORDER BY d.nome, e.funcao;", [0, 1]],
        ["Desafios", "Mostre, sem repetir, o nome dos empregados da “Informática” com papel de “Coordenação” por mais de 40 horas em algum projeto.", "SELECT DISTINCT e.nome\nFROM empregado e\nJOIN departamento d ON d.cod = e.coddepart\nJOIN trabalhaem t ON t.matricula = e.matricula\nWHERE d.nome = 'Informática'\n  AND t.papel = 'Coordenação'\n  AND t.horas > 40;"],
        ["Desafios", "Mostre o nome dos projetos sem nenhum empregado alocado.", "SELECT p.nome\nFROM projeto p\nLEFT JOIN trabalhaem t ON t.codproj = p.cod\nWHERE t.codproj IS NULL;"],
    ].map(([tema, pergunta, sql, ordem]) => ({ tema, pergunta, sql, ordem }));

    const SQL = globalThis.MATHACS_SQL;

    /** Compara a resposta com o gabarito, num banco novo. Devolve { ok, msg, saida }. */
    const corrigir = (d, resposta) => {
        const saida = SQL.criar(d.esquema).rodar(resposta);
        const r = saida[saida.length - 1];
        if (r.erro) return { ok: false, msg: "A consulta tem um erro.", saida };
        if (saida.length > 1 || !r.cols) return { ok: false, msg: "Responda com uma única consulta SELECT.", saida };
        const [g] = SQL.criar(d.esquema).rodar(d.sql);
        const linhas = (x) => x.linhas.map((l) => JSON.stringify(l.map((v) => (typeof v === "number" ? Number(v.toFixed(6)) : v))));
        const a = linhas(r), b = linhas(g);
        const ruim = (msg) => ({ ok: false, msg, saida });
        if (r.cols.length !== g.cols.length) return ruim(`Esperava ${g.cols.length} coluna(s), mas vieram ${r.cols.length}.`);
        if (a.length !== b.length) return ruim(`Esperava ${b.length} linha(s), mas vieram ${a.length}.`);
        if ([...a].sort().join("\n") !== [...b].sort().join("\n")) return ruim("A quantidade está certa, mas os valores ou a ordem das colunas são diferentes.");
        // Só cobra a ordem quando o enunciado pede; empates podem vir em qualquer ordem.
        const chaves = (x) => x.linhas.map((l) => JSON.stringify(d.ordem.map((k) => l[k]))).join("\n");
        if (d.ordem && chaves(r) !== chaves(g)) return ruim("Os dados estão certos, mas fora da ordem pedida.");
        return { ok: true, msg: "Resposta certa!", saida };
    };
    SQL.DESAFIOS = DESAFIOS;
    SQL.corrigir = corrigir;

    if (typeof document === "undefined") return;
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;

    // ---------- Exibição ----------
    const PALAVRAS = new Set([...SQL.RESERVADAS, ...("table database use domain alter add column constraint primary foreign key references unique check default cascade restrict no action modify truncate grant revoke to public option trigger before after instead of for each row procedure function replace call execute declare returns begin end commit rollback transaction savepoint if int integer smallint tinyint decimal numeric float double precision char varchar date time timestamp boolean bit varying number count sum avg min max coalesce auto_increment identity generated always show start set").split(" ")]);
    const colorir = (texto) => texto.replace(/(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^']|'')*')|([\p{L}_][\p{L}\p{N}_]*)|(\d+(?:\.\d+)?)|([\s\S])/gu, (t, com, txt, id, num) =>
        (com ? `<i class="sql-com">${M.esc(t)}</i>` : txt ? `<span class="sql-str">${M.esc(t)}</span>` : num ? `<span class="sql-num">${t}</span>`
            : id && PALAVRAS.has(t.toLowerCase()) ? `<b class="sql-pal">${t}</b>` : M.esc(t)));

    const celula = (v) => (v === null ? '<td class="sql-nulo">NULL</td>' : `<td>${typeof v === "number" ? M.fmt(v, 2) : typeof v === "boolean" ? String(v).toUpperCase() : M.esc(v)}</td>`);
    const MAX_VISIVEIS = 200;
    const mostrar = (saida) => saida.map((r) => {
        if (r.erro) return `<p class="calc-err">${M.esc(r.erro)}</p>`;
        if (r.msg) return `<p class="sql-msg">✔ ${M.esc(r.msg)}${r.aviso ? `<br><strong>${M.esc(r.aviso)}</strong>` : ""}</p>`;
        const n = r.linhas.length;
        return `<div class="mat-wrap"><table class="prob-table sql-tab"><thead><tr>${r.cols.map((c) => `<th>${M.esc(c)}</th>`).join("")}</tr></thead>
            <tbody>${r.linhas.slice(0, MAX_VISIVEIS).map((l) => `<tr>${l.map(celula).join("")}</tr>`).join("")}</tbody></table></div>
            <p class="calc-note">${n === 0 ? "Nenhuma linha." : `${M.fmt(n)} ${n === 1 ? "linha" : "linhas"}${n > MAX_VISIVEIS ? ` (as primeiras ${MAX_VISIVEIS})` : ""}.`}</p>`;
    }).join("");

    const botao = (texto, classe, acao) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = classe;
        b.textContent = texto;
        b.addEventListener("click", () => acao(b));
        return b;
    };

    // ---------- Peças reaproveitadas pelos outros tutoriais de banco de dados ----------
    /** Laboratório nos campos #p-texto, #p-rodar, #p-restaurar, #p-tabelas e #p-out. */
    const laboratorio = (p, esquema, destino) => {
        const campo = $(`${p}-texto`), out = $(`${p}-out`);
        let esq = esquema, banco = SQL.criar(esq);
        M.persist([`${p}-texto`]);
        const escrever = (texto) => { campo.value = texto; M.store.set(`campo:${p}-texto`, texto); };
        const executar = () => (out.innerHTML = mostrar(banco.rodar(campo.value)));
        const tabelas = () => $(`${p}-tabelas`).replaceChildren(...Object.keys(esq).map((t) => botao(t, "btn-ghost", () => { escrever(`SELECT * FROM ${t};`); executar(); })));
        $(`${p}-rodar`).addEventListener("click", executar);
        campo.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); executar(); }
        });
        $(`${p}-restaurar`).addEventListener("click", () => {
            banco.restaurar();
            out.innerHTML = '<p class="sql-msg">✔ Banco de exemplo restaurado.</p>';
        });
        tabelas();
        return {
            trocar(novo) { esq = novo; banco = SQL.criar(esq); out.innerHTML = ""; tabelas(); },
            abrir(texto) {
                escrever(texto);
                executar();
                $(destino).scrollIntoView({ behavior: "smooth", block: "start" });
            },
        };
    };

    /** Colore os <pre class="sql-code"> e põe os botões nos que têm data-rodar.
        Cada exemplo roda num banco novo: não depende do que foi alterado no laboratório. */
    const exemplos = (raiz, esquemaDe, abrirNoLab) => raiz.querySelectorAll("pre.sql-code").forEach((pre) => {
        const texto = pre.textContent.trim();
        pre.innerHTML = colorir(texto);
        if (!pre.hasAttribute("data-rodar")) return;
        const saida = document.createElement("div");
        saida.className = "sql-saida";
        saida.setAttribute("aria-live", "polite");
        saida.hidden = true;
        const barra = document.createElement("div");
        barra.className = "sql-barra";
        barra.append(
            botao("▶ Executar", "btn-ghost", (b) => {
                saida.hidden = !saida.hidden;
                if (!saida.hidden) saida.innerHTML = mostrar(SQL.criar(esquemaDe(pre)).rodar(texto));
                b.textContent = saida.hidden ? "▶ Executar" : "Fechar resultado";
            }),
            botao("✎ Abrir no laboratório", "btn-ghost", () => abrirNoLab(texto, pre)),
        );
        pre.after(barra, saida);
    });

    /** Exercícios nos campos #p-desafio, #p-enunciado, #p-resposta, #p-conferir, #p-solucao, #p-anterior, #p-proximo, #p-correcao e #p-progresso.
        conferir(d, texto) devolve { ok, msg, html }; solucao(d) devolve o HTML da solução. */
    const exercicios = (p, lista, conferir, solucao) => {
        const el = (n) => $(`${p}-${n}`);
        const feitos = new Set(M.store.get(`${p}-feitos`, []));
        const sel = el("desafio"), resposta = el("resposta"), rout = el("correcao");
        const temas = [...new Set(lista.map((d) => d.tema))];
        sel.innerHTML = temas.map((t) => `<optgroup label="${M.esc(t)}">${lista.map((d, i) => (d.tema === t ? `<option value="${i}"></option>` : "")).join("")}</optgroup>`).join("");
        const chaveResp = (i) => `${p}-resp:${lista[i].pergunta.slice(0, 40)}`;
        const atual = () => Number(sel.value) || 0;
        const progresso = () => {
            const n = lista.filter((d) => feitos.has(d.pergunta)).length;
            el("progresso").textContent = `${n} de ${lista.length} resolvidos`;
            [...sel.querySelectorAll("option")].forEach((o) => {
                const d = lista[o.value];
                o.textContent = `${feitos.has(d.pergunta) ? "✔ " : ""}${Number(o.value) + 1}. ${d.pergunta.length > 60 ? `${d.pergunta.slice(0, 57)}…` : d.pergunta}`;
            });
        };
        const abrir = (i) => {
            sel.value = String(i);
            M.store.set(`${p}-atual`, i);
            el("enunciado").innerHTML = `<strong>${i + 1}.</strong> ${M.esc(lista[i].pergunta)}`;
            resposta.value = M.store.get(chaveResp(i), "");
            rout.innerHTML = "";
            el("anterior").disabled = i === 0;
            el("proximo").disabled = i === lista.length - 1;
        };
        const verificar = () => {
            const d = lista[atual()];
            if (!resposta.value.trim()) { rout.innerHTML = '<p class="calc-err">Escreva a sua resposta antes de conferir.</p>'; return; }
            const r = conferir(d, resposta.value);
            if (r.ok) { feitos.add(d.pergunta); M.store.set(`${p}-feitos`, [...feitos]); progresso(); }
            rout.innerHTML = `<p class="${r.ok ? "sql-certo" : "sql-errado"}">${r.ok ? "✔" : "✗"} ${M.esc(r.msg)}</p>${r.html}`;
        };
        sel.addEventListener("change", () => abrir(atual()));
        resposta.addEventListener("input", () => M.store.set(chaveResp(atual()), resposta.value));
        resposta.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); verificar(); }
        });
        el("conferir").addEventListener("click", verificar);
        el("anterior").addEventListener("click", () => abrir(atual() - 1));
        el("proximo").addEventListener("click", () => abrir(atual() + 1));
        el("solucao").addEventListener("click", () => (rout.innerHTML = `<p>Uma solução possível:</p>${solucao(lista[atual()])}`));
        progresso();
        abrir(Math.min(Number(M.store.get(`${p}-atual`, 0)) || 0, lista.length - 1));
    };
    const exerciciosSQL = (p, lista) => exercicios(p, lista,
        (d, texto) => { const r = corrigir(d, texto); return { ...r, html: mostrar(r.saida) }; },
        (d) => `<pre class="sql-code">${colorir(d.sql)}</pre>${mostrar(SQL.criar(d.esquema).rodar(d.sql))}`);

    SQL.ui = { colorir, mostrar, botao, laboratorio, exemplos, exercicios, exerciciosSQL };

    // ---------- Página do tutorial ----------
    M.aoCarregar("tutorial-banco", (pagina) => {
        const lab = laboratorio("sql", SQL.ESQUEMA, "tb-lab");
        exemplos(pagina, () => SQL.ESQUEMA, lab.abrir);
        exerciciosSQL("sql", DESAFIOS);
    });
})();
