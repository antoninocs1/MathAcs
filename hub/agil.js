// Tutorial de Metodologia Ágil: planejador da Sprint (previsão, capacidade e duração dos eventos)
// e gerador de histórias de usuário. Os campos ficam no localStorage (MATHACS.persist).
window.MATHACS.aoCarregar("tutorial-agil", () => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;

    // ---------- Planejador da Sprint ----------
    const CAMPOS = ["ag-backlog", "ag-vel", "ag-semanas", "ag-inicio", "ag-pessoas", "ag-ausencias", "ag-horas"];
    M.persist(CAMPOS);

    const MAX_SPRINTS = 200;
    const horas = (h) => {
        const min = Math.round(h * 60);
        const m = min % 60;
        return [min >= 60 ? `${Math.floor(min / 60)} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ") || "0 h";
    };
    const plural = (n, um, varios) => `${M.fmt(n)} ${n === 1 ? um : varios}`;
    const erro = (msg) => `<p class="calc-err">${msg}</p>`;

    // Fim da Sprint = véspera do início da seguinte. Data local, sem hora, para não mudar de dia com o fuso.
    const fimDepoisDe = (inicio, sprints, semanas) => {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(inicio);
        if (!m) return "";
        const d = new Date(+m[1], +m[2] - 1, +m[3] + sprints * semanas * 7 - 1);
        return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("pt-BR");
    };

    const previsao = (semanas) => {
        const backlog = M.num($("ag-backlog").value);
        // Separadas por ; ou espaço: a vírgula é o decimal.
        const vel = $("ag-vel").value.split(/[;\s]+/).filter(Boolean).map(M.num);
        if (!(backlog > 0)) return { html: erro("Digite o total de pontos do backlog (maior que zero).") };
        if (!vel.length || vel.some((v) => !(v >= 0))) return { html: erro("Digite as velocidades das últimas Sprints separadas por ponto e vírgula (ex.: 21; 18; 24).") };
        const media = vel.reduce((s, v) => s + v, 0) / vel.length;
        if (!(media > 0)) return { html: erro("Pelo menos uma Sprint precisa ter pontos entregues.") };

        const inicio = $("ag-inicio").value;
        const linha = (nome, v) => {
            const n = v > 0 ? Math.ceil(backlog / v - 1e-9) : Infinity;
            const prazo = Number.isFinite(n) ? `${plural(n, "Sprint", "Sprints")}` : "não termina";
            return `<tr><td>${nome}</td><td>${M.fmt(v, 1)}</td><td class="res">${prazo}</td><td>${Number.isFinite(n) ? plural(n * semanas, "semana", "semanas") : "—"}</td><td>${(Number.isFinite(n) && fimDepoisDe(inicio, n, semanas)) || "—"}</td></tr>`;
        };
        const n = Math.ceil(backlog / media - 1e-9);
        let html = `<h4>Previsão de término</h4>
            <div class="mat-wrap"><table class="prob-table">
                <thead><tr><th>Cenário</th><th>Velocidade</th><th>Sprints</th><th>Tempo</th><th>Até</th></tr></thead>
                <tbody>${linha("Otimista (a maior)", Math.max(...vel))}${linha("Provável (a média)", media)}${linha("Pessimista (a menor)", Math.min(...vel))}</tbody>
            </table></div>
            <p>Velocidade média = (${vel.map((v) => M.fmt(v)).join(" + ")}) ÷ ${vel.length} = <strong>${M.fmt(media, 2)}</strong> pontos por Sprint.
            Sprints = ${M.fmt(backlog)} ÷ ${M.fmt(media, 2)} = ${M.fmt(backlog / media, 2)}, arredondado para cima: <strong>${M.fmt(n)}</strong>.</p>`;
        if (vel.length < 3) html += `<p class="calc-note">Com menos de 3 Sprints medidas, a previsão é pouco confiável.</p>`;

        if (n <= MAX_SPRINTS) {
            const linhas = Array.from({ length: n }, (_, i) => {
                const resta = Math.max(0, backlog - media * (i + 1));
                return `<tr><td>${i + 1}</td><td>${M.fmt(resta, 1)}</td><td>${M.fmt((1 - resta / backlog) * 100, 0)}%</td><td>${fimDepoisDe(inicio, i + 1, semanas) || "—"}</td></tr>`;
            }).join("");
            html += `<details class="passos"><summary>Pontos restantes ao fim de cada Sprint (burndown previsto)</summary>
                <div class="mat-wrap"><table class="prob-table"><thead><tr><th>Sprint</th><th>Pontos restantes</th><th>Concluído</th><th>Fim</th></tr></thead><tbody>${linhas}</tbody></table></div></details>`;
        }
        return { html, media };
    };

    const capacidade = (semanas, media) => {
        const pessoas = M.num($("ag-pessoas").value);
        const ausencias = $("ag-ausencias").value.trim() ? M.num($("ag-ausencias").value) : 0;
        const foco = M.num($("ag-horas").value);
        const total = pessoas * semanas * 5;
        let html = "<h4>Capacidade da próxima Sprint</h4>";
        if (!(pessoas > 0) || !Number.isInteger(pessoas)) return html + erro("Digite quantas pessoas desenvolvem (número inteiro).");
        if (!(foco > 0 && foco <= 24)) return html + erro("Digite as horas de foco por dia (ex.: 6).");
        if (!(ausencias >= 0 && ausencias <= total)) return html + erro(`As ausências devem ficar entre 0 e ${M.fmt(total)} dias de trabalho.`);
        const dias = total - ausencias;
        html += `<p>${M.fmt(pessoas)} × ${M.fmt(semanas * 5)} dias úteis − ${M.fmt(ausencias)} de ausência = <strong>${plural(dias, "dia de trabalho", "dias de trabalho")}</strong>;
            com ${M.fmt(foco)} h de foco por dia, <strong>${M.fmt(dias * foco)} horas</strong>.</p>`;
        if (media) html += `<p>Velocidade média ajustada às ausências: ${M.fmt(media, 2)} × ${M.fmt(dias)} ÷ ${M.fmt(total)} = <strong>${M.fmt((media * dias) / total, 1)} pontos</strong>. Use como referência na Sprint Planning.</p>`;
        return html;
    };

    // Limites do Guia do Scrum para 1 mês (4 semanas), em proporção.
    const eventos = (semanas) => {
        const p = semanas / 4;
        const lista = [["Sprint Planning", 8 * p, "8 h"], [`Daily Scrum (${semanas * 5} × 15 min)`, semanas * 5 * 0.25, "15 min por dia"], ["Sprint Review", 4 * p, "4 h"], ["Sprint Retrospective", 3 * p, "3 h"]];
        return `<h4>Duração máxima dos eventos</h4>
            <div class="mat-wrap"><table class="prob-table">
                <thead><tr><th>Evento</th><th>Sprint de ${plural(semanas, "semana", "semanas")}</th><th>Sprint de 1 mês</th></tr></thead>
                <tbody>${lista.map(([nome, h, ref]) => `<tr><td>${nome}</td><td class="res">${horas(h)}</td><td>${ref}</td></tr>`).join("")}
                <tr class="tot"><td>Total por pessoa</td><td class="res">${horas(lista.reduce((s, l) => s + l[1], 0))}</td><td></td></tr></tbody>
            </table></div>`;
    };

    const calcular = () => {
        const semanas = Number($("ag-semanas").value) || 2;
        const prev = previsao(semanas);
        $("ag-out").innerHTML = prev.html + capacidade(semanas, prev.media) + eventos(semanas);
    };
    CAMPOS.forEach((id) => {
        $(id).addEventListener("input", calcular);
        $(id).addEventListener("change", calcular);
    });
    calcular();

    // ---------- Gerador de histórias ----------
    const HIST = ["ah-como", "ah-quero", "ah-para", "ah-criterios", "ah-pontos", "ah-moscow"];
    const EXEMPLO = {
        "ah-como": "cliente da loja virtual",
        "ah-quero": "salvar meus produtos favoritos",
        "ah-para": "eu possa comprá-los depois facilmente",
        "ah-criterios": "O cliente adiciona e remove produtos da lista de favoritos.\nA lista continua salva entre as sessões.\nO cliente acessa a lista pelo menu principal.",
        "ah-pontos": "5",
        "ah-moscow": "Should have (importante)",
    };
    M.persist(HIST);
    const valor = (id) => $(id).value.trim();
    const criterios = () => valor("ah-criterios").split("\n").map((l) => l.replace(/^[\s*•-]+/, "").trim()).filter(Boolean);

    const revisar = () => {
        const avisos = [];
        const crit = criterios();
        const quero = valor("ah-quero");
        if (!valor("ah-como")) avisos.push("Diga <strong>quem</strong> usa: um tipo de usuário, não “o sistema”.");
        if (!quero) avisos.push("Diga <strong>o que</strong> a pessoa quer fazer.");
        if (!valor("ah-para")) avisos.push("<strong>Valiosa?</strong> Falta o benefício (“para que”).");
        if (crit.length < 2) avisos.push("<strong>Testável?</strong> Escreva pelo menos dois critérios de aceitação.");
        if (crit.length > 8) avisos.push("<strong>Pequena?</strong> Muitos critérios: talvez sejam duas histórias.");
        if (!valor("ah-pontos")) avisos.push("<strong>Estimável?</strong> Falta a estimativa do time.");
        if (["13", "21"].includes(valor("ah-pontos"))) avisos.push("<strong>Pequena?</strong> Estimativa alta: tente dividir a história.");
        if (/\b(api|banco de dados|endpoint|tabela|sql|json|back-?end|front-?end)\b/i.test(quero)) avisos.push("Há termo técnico no “eu quero”: prefira a linguagem do usuário.");
        return avisos;
    };

    const textoHistoria = () => [
        `Como ${valor("ah-como") || "…"}`,
        `Eu quero ${valor("ah-quero") || "…"}`,
        `Para que ${valor("ah-para") || "…"}`,
        criterios().length ? `\nCritérios de aceitação:\n${criterios().map((c) => `- ${c}`).join("\n")}` : "",
        valor("ah-pontos") || valor("ah-moscow") ? `\n${[valor("ah-pontos") && `Estimativa: ${valor("ah-pontos")} pontos`, valor("ah-moscow") && `Prioridade: ${valor("ah-moscow")}`].filter(Boolean).join(" · ")}` : "",
    ].filter(Boolean).join("\n");

    const desenhar = () => {
        const crit = criterios();
        const campo = (id) => M.esc(valor(id) || "…");
        const etiquetas = [valor("ah-pontos") && `${valor("ah-pontos")} ${valor("ah-pontos") === "1" ? "ponto" : "pontos"}`, valor("ah-moscow")].filter(Boolean);
        $("ah-cartao").innerHTML = `<p><strong>Como</strong> ${campo("ah-como")}<br><strong>Eu quero</strong> ${campo("ah-quero")}<br><strong>Para que</strong> ${campo("ah-para")}</p>
            ${crit.length ? `<ul>${crit.map((c) => `<li>${M.esc(c)}</li>`).join("")}</ul>` : ""}
            ${etiquetas.length ? `<p class="agil-etiquetas">${etiquetas.map((e) => `<span>${M.esc(e)}</span>`).join("")}</p>` : ""}`;
        const avisos = revisar();
        $("ah-revisao").innerHTML = avisos.length
            ? `<ul>${avisos.map((a) => `<li>${a}</li>`).join("")}</ul>`
            : "<p>✔ Tem usuário, ação, valor, critérios e estimativa. Confira com o time se ela é independente e negociável.</p>";
    };
    const preencher = (valores) => {
        HIST.forEach((id) => {
            $(id).value = valores[id] || "";
            M.store.set(`campo:${id}`, $(id).value);
        });
        desenhar();
    };
    HIST.forEach((id) => {
        $(id).addEventListener("input", desenhar);
        $(id).addEventListener("change", desenhar);
    });
    const podeTrocar = () => !HIST.some((id) => valor(id) && valor(id) !== EXEMPLO[id]) || confirm("Substituir a história que está nos campos?");
    $("ah-exemplo").addEventListener("click", () => podeTrocar() && preencher(EXEMPLO));
    $("ah-limpar").addEventListener("click", () => podeTrocar() && preencher({}));
    $("ah-copiar").addEventListener("click", (ev) => M.copiar(textoHistoria(), ev.currentTarget));
    desenhar();
});
