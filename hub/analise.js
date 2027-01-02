// Tutorial de Análise e Projeto de Sistemas: exercício de classificar requisitos (RF, RNF ou RN)
// e gerador de documento de caso de uso. Os campos do gerador ficam no localStorage (MATHACS.persist).
window.MATHACS.aoCarregar("tutorial-analise", () => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;

    // ---------- Classifique os requisitos ----------
    const TIPOS = { RF: "Funcional", RNF: "Não funcional", RN: "Regra de negócio" };
    const FRASES = [
        ["O sistema deve permitir que o cliente cadastre um endereço de entrega.", "RF", "É uma função que o sistema oferece ao usuário."],
        ["A busca de produtos deve responder em até 2 segundos com 500 usuários ao mesmo tempo.", "RNF", "Fala de quão bem o sistema funciona: desempenho."],
        ["Cada leitor pode ter no máximo três livros emprestados ao mesmo tempo.", "RN", "É uma política da biblioteca, que valeria até com fichas de papel."],
        ["O sistema deve emitir o boleto do pedido.", "RF", "É um serviço do sistema: emitir o boleto."],
        ["As senhas devem ser guardadas com hash, nunca em texto puro.", "RNF", "É uma restrição de segurança, não uma função nova."],
        ["Pedidos acima de R$ 500,00 têm frete grátis.", "RN", "É uma regra comercial da loja. O sistema vai aplicá-la, mas quem a define é o negócio."],
        ["O sistema deve funcionar nas versões atuais do Chrome, Firefox, Edge e Safari.", "RNF", "É uma restrição de plataforma: portabilidade e compatibilidade."],
        ["O professor deve poder lançar as notas de uma turma.", "RF", "É uma ação do usuário que o sistema atende."],
        ["O aluno com média maior ou igual a 7 está aprovado.", "RN", "É uma regra da escola, um critério de aprovação."],
        ["Os dados pessoais devem ser tratados conforme a LGPD.", "RNF", "É um requisito externo, legal: restringe como o sistema trata os dados."],
        ["O sistema deve gerar o relatório de vendas do mês.", "RF", "É uma função: gerar um relatório."],
        ["Um usuário novo deve conseguir fazer a primeira compra em até 5 minutos, sem treino.", "RNF", "É um requisito de usabilidade, e verificável, porque tem número."],
        ["O desconto de funcionário não se acumula com outras promoções.", "RN", "É uma política de preços da empresa."],
        ["O sistema deve ficar disponível 99,5% do tempo em cada mês.", "RNF", "É um requisito de confiabilidade (disponibilidade)."],
        ["Apenas alunos com pendências financeiras quitadas podem se matricular.", "RN", "É a RN01 do Sistema de Matrícula: uma política da instituição."],
        ["O backup dos dados deve ser feito diariamente.", "RNF", "É o RNF07 do Sistema de Matrícula: uma restrição de operação e confiabilidade, não uma função para o usuário."],
        ["O sistema deve emitir o comprovante de matrícula.", "RF", "É o RF05 do Sistema de Matrícula: um serviço que o sistema oferece."],
        ["O sistema não pode cobrar multa de professores em tempo integral.", "RN", "Começa com “o sistema”, mas é uma política da biblioteca: quem paga multa."],
        ["O sistema deve atender às normas do padrão IEEE.", "RNF", "É um requisito da categoria padrões: restringe como o sistema é feito."],
        ["O sistema deve achar qual usuário está com um determinado livro.", "RF", "É uma consulta que o sistema oferece ao bibliotecário."],
    ];
    const respostas = new Array(FRASES.length).fill(null);

    const placar = () => {
        const feitas = respostas.filter((r) => r !== null);
        const acertos = respostas.filter((r, i) => r === FRASES[i][1]).length;
        $("an-placar").textContent = feitas.length === 0
            ? `${FRASES.length} frases para classificar.`
            : `${acertos} de ${feitas.length} certas${feitas.length === FRASES.length ? ` (${Math.round((100 * acertos) / FRASES.length)}%). Fim!` : `. Faltam ${FRASES.length - feitas.length}.`}`;
    };

    const desenharQuiz = () => {
        $("an-quiz").innerHTML = FRASES.map(([frase, tipo, porque], i) => {
            const r = respostas[i];
            const botoes = Object.entries(TIPOS).map(([k, nome]) =>
                `<button type="button" class="${r === k ? "btn-primary" : "btn-ghost"}" data-frase="${i}" data-tipo="${k}"${r ? " disabled" : ""}>${nome}</button>`).join("");
            const retorno = r === null ? ""
                : r === tipo ? `<p class="ok">✔ Certo: ${TIPOS[tipo].toLowerCase()}. ${M.esc(porque)}</p>`
                    : `<p class="calc-err">✘ É ${TIPOS[tipo].toLowerCase()}. ${M.esc(porque)}</p>`;
            return `<div class="agil-cartao"><p><strong>${i + 1}.</strong> ${M.esc(frase)}</p><div class="red-acoes">${botoes}</div>${retorno}</div>`;
        }).join("");
        placar();
    };
    $("an-quiz").addEventListener("click", (ev) => {
        const b = ev.target.closest && ev.target.closest("button[data-frase]");
        if (!b || respostas[b.dataset.frase] !== null) return;
        respostas[b.dataset.frase] = b.dataset.tipo;
        desenharQuiz();
    });
    $("an-recomecar").addEventListener("click", () => {
        respostas.fill(null);
        desenharQuiz();
    });
    desenharQuiz();

    // ---------- Gerador de caso de uso ----------
    const CAMPOS = ["uc-cod", "uc-nome", "uc-ator", "uc-sec", "uc-desc", "uc-pre", "uc-fluxo", "uc-alt", "uc-exc", "uc-pos", "uc-regras"];
    const EXEMPLO = {
        "uc-cod": "UC001",
        "uc-nome": "Fazer pedido",
        "uc-ator": "Cliente",
        "uc-sec": "Operadora de cartão",
        "uc-desc": "O cliente escolhe produtos e fecha a compra.",
        "uc-pre": "O cliente está identificado (UC002 – Fazer login).",
        "uc-fluxo": "O cliente adiciona produtos ao carrinho.\nO sistema mostra os itens, o subtotal e o frete.\nO cliente confirma o endereço de entrega.\nO cliente escolhe a forma de pagamento.\nO sistema pede a autorização à operadora de cartão.\nA operadora autoriza o pagamento.\nO sistema registra o pedido e mostra o número dele.",
        "uc-alt": "3a. O cliente cadastra um endereço novo e volta ao passo 3.\n4a. O cliente tem um cupom: executa UC005 – Aplicar cupom.",
        "uc-exc": "6a. A operadora recusa o pagamento: o sistema avisa e volta ao passo 4.",
        "uc-pos": "O pedido fica registrado com a situação “pago”.",
        "uc-regras": "RN001 – pedidos acima de R$ 500,00 têm frete grátis.",
    };
    M.persist(CAMPOS);
    const valor = (id) => $(id).value.trim();
    const linhas = (id) => valor(id).split("\n").map((l) => l.replace(/^[\s*•-]+/, "").trim()).filter(Boolean);
    // Passos do fluxo principal: a numeração que a pessoa digitou ("1.", "2)") sai, e o gerador numera de novo.
    const passos = () => linhas("uc-fluxo").map((l) => l.replace(/^\d+\s*[.)-]?\s*/, ""));
    const titulo = () => [valor("uc-cod"), valor("uc-nome")].filter(Boolean).join(" – ") || "Caso de uso sem nome";

    const revisar = () => {
        const avisos = [];
        const nome = valor("uc-nome");
        const fluxo = passos();
        const primeira = nome.split(/\s+/)[0] || "";
        if (!nome) avisos.push("Dê um <strong>nome</strong> ao caso de uso: verbo no infinitivo + objeto, como “Fazer pedido”.");
        else if (!/(ar|er|ir|or|ôr)$/i.test(primeira)) avisos.push(`O nome deve começar com um <strong>verbo no infinitivo</strong> (“Emitir boleto”, não “${M.esc(primeira)}…”).`);
        if (!valor("uc-ator")) avisos.push("Falta o <strong>ator principal</strong>: quem inicia o caso de uso.");
        if (!valor("uc-desc")) avisos.push("Escreva uma <strong>descrição</strong> curta com o objetivo.");
        if (fluxo.length < 3) avisos.push("O <strong>fluxo principal</strong> tem menos de 3 passos: falta detalhar o caminho feliz.");
        if (fluxo.length > 12) avisos.push("Fluxo principal com mais de 12 passos: talvez sejam <strong>dois casos de uso</strong>.");
        if (fluxo.length && !fluxo.some((p) => /\bsistema\b/i.test(p))) avisos.push("Nenhum passo diz o que <strong>o sistema</strong> faz. Alterne as ações do ator e as respostas do sistema.");
        const interface_ = [...fluxo, ...linhas("uc-alt"), ...linhas("uc-exc")].find((p) => /\b(clica|clicar|clique|botão|botões|aperta|pressiona|menu|mouse)\b/i.test(p));
        if (interface_) avisos.push(`“${M.esc(interface_)}” fala da interface. Prefira a <strong>intenção</strong>, como “O cliente confirma…”.`);
        const semPasso = [...linhas("uc-alt"), ...linhas("uc-exc")].filter((l) => !/^\d+[a-z]?\b/i.test(l));
        if (semPasso.length) avisos.push(`Diga <strong>de que passo</strong> parte cada fluxo alternativo ou de exceção (como “3a.”): ${semPasso.map((l) => `“${M.esc(l)}”`).join(", ")}.`);
        const fora = [...linhas("uc-alt"), ...linhas("uc-exc")].map((l) => parseInt(l, 10)).filter((n) => n > fluxo.length || n < 1);
        if (fluxo.length && fora.length) avisos.push(`O fluxo principal não tem o passo ${fora.join(", ")}.`);
        if (!linhas("uc-exc").length && fluxo.length >= 3) avisos.push("Pense nos <strong>erros</strong>: o que acontece se algo der errado? (fluxo de exceção)");
        return avisos;
    };

    const secoes = () => [
        ["Ator principal", valor("uc-ator") ? [valor("uc-ator")] : []],
        ["Atores secundários", valor("uc-sec") ? [valor("uc-sec")] : []],
        ["Descrição", valor("uc-desc") ? [valor("uc-desc")] : []],
        ["Pré-condições", linhas("uc-pre")],
        ["Fluxo principal", passos().map((p, i) => `${i + 1}. ${p}`)],
        ["Fluxos alternativos", linhas("uc-alt")],
        ["Fluxos de exceção", linhas("uc-exc")],
        ["Pós-condições", linhas("uc-pos")],
        ["Regras de negócio", linhas("uc-regras")],
    ].filter(([, itens]) => itens.length);

    const texto = () => [titulo(), ...secoes().map(([nome, itens]) =>
        itens.length === 1 && !/^Fluxo/.test(nome) ? `${nome}: ${itens[0]}` : `\n${nome}\n${itens.map((i) => ` ${i}`).join("\n")}`)].join("\n");

    const desenhar = () => {
        const partes = secoes().map(([nome, itens]) => nome === "Fluxo principal"
            ? `<p><strong>${nome}</strong></p><ol>${passos().map((p) => `<li>${M.esc(p)}</li>`).join("")}</ol>`
            : itens.length === 1 && !/^Fluxo/.test(nome)
                ? `<p><strong>${nome}:</strong> ${M.esc(itens[0])}</p>`
                : `<p><strong>${nome}</strong></p><ul>${itens.map((i) => `<li>${M.esc(i)}</li>`).join("")}</ul>`);
        $("uc-doc").innerHTML = `<p><strong>${M.esc(titulo())}</strong></p>${partes.join("")}`;
        const avisos = revisar();
        $("uc-revisao").innerHTML = avisos.length
            ? `<ul>${avisos.map((a) => `<li>${a}</li>`).join("")}</ul>`
            : "<p class=\"ok\">✔ Tem nome, ator, descrição, fluxo principal com o sistema respondendo e fluxos que dizem de onde partem. Confira com o cliente se é isso mesmo.</p>";
    };
    const preencher = (valores) => {
        CAMPOS.forEach((id) => {
            $(id).value = valores[id] || "";
            M.store.set(`campo:${id}`, $(id).value);
        });
        desenhar();
    };
    CAMPOS.forEach((id) => $(id).addEventListener("input", desenhar));
    const podeTrocar = () => !CAMPOS.some((id) => valor(id) && valor(id) !== EXEMPLO[id]) || confirm("Substituir o caso de uso que está nos campos?");
    $("uc-exemplo").addEventListener("click", () => podeTrocar() && preencher(EXEMPLO));
    $("uc-limpar").addEventListener("click", () => podeTrocar() && preencher({}));
    $("uc-copiar").addEventListener("click", (ev) => M.copiar(texto(), ev.currentTarget));
    desenhar();
});
