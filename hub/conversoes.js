// Conversões de unidades. Temperatura com as 5 escalas do n7 (Celsius, Fahrenheit, Kelvin, Rankine, Réaumur)
// e mais grandezas. Cada unidade tem o fator para a unidade-base (SI); temperatura usa fórmulas afins.
window.MATHACS.aoCarregar("conversoes", () => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;

    const CATS = {
        temperatura: {
            nome: "🌡️ Temperatura", base: "°C",
            unidades: [
                // [símbolo, nome, paraCelsius, deCelsius, fórmula a partir de °C]
                ["°C", "grau Celsius", (v) => v, (c) => c, "C"],
                ["°F", "grau Fahrenheit", (v) => (v - 32) / 1.8, (c) => c * 1.8 + 32, "F = C × 1,8 + 32"],
                ["K", "kelvin", (v) => v - 273.15, (c) => c + 273.15, "K = C + 273,15"],
                ["°Ra", "grau Rankine", (v) => (v - 491.67) / 1.8, (c) => (c + 273.15) * 1.8, "Ra = (C + 273,15) × 1,8"],
                ["°Ré", "grau Réaumur", (v) => v * 1.25, (c) => c * 0.8, "Ré = C × 0,8"],
            ],
        },
        comprimento: {
            nome: "📏 Comprimento", base: "m",
            unidades: [["km", "quilômetro", 1e3], ["hm", "hectômetro", 100], ["dam", "decâmetro", 10], ["m", "metro", 1], ["dm", "decímetro", 0.1],
                ["cm", "centímetro", 0.01], ["mm", "milímetro", 1e-3], ["µm", "micrômetro", 1e-6], ["nm", "nanômetro", 1e-9],
                ["mi", "milha", 1609.344], ["NM", "milha náutica", 1852], ["yd", "jarda", 0.9144], ["ft", "pé", 0.3048], ["in", "polegada", 0.0254],
                ["légua", "légua (6 km)", 6000], ["ano-luz", "ano-luz", 9.4607304725808e15]],
        },
        area: {
            nome: "⬛ Área", base: "m²",
            unidades: [["km²", "quilômetro quadrado", 1e6], ["ha", "hectare", 1e4], ["a", "are", 100], ["m²", "metro quadrado", 1],
                ["dm²", "decímetro quadrado", 0.01], ["cm²", "centímetro quadrado", 1e-4], ["mm²", "milímetro quadrado", 1e-6],
                ["alq. paulista", "alqueire paulista", 24200], ["alq. mineiro", "alqueire mineiro/goiano", 48400], ["alq. baiano", "alqueire baiano", 96800],
                ["ac", "acre", 4046.8564224], ["ft²", "pé quadrado", 0.09290304], ["in²", "polegada quadrada", 0.00064516]],
        },
        volume: {
            nome: "🧪 Volume", base: "m³",
            unidades: [["m³", "metro cúbico", 1], ["dm³", "decímetro cúbico", 1e-3], ["L", "litro", 1e-3], ["dL", "decilitro", 1e-4], ["cL", "centilitro", 1e-5],
                ["mL", "mililitro", 1e-6], ["cm³", "centímetro cúbico", 1e-6], ["gal (EUA)", "galão americano", 0.003785411784], ["gal (UK)", "galão imperial", 0.00454609],
                ["bbl", "barril de petróleo", 0.158987294928], ["ft³", "pé cúbico", 0.028316846592], ["xícara", "xícara (240 mL)", 2.4e-4], ["colher", "colher de sopa (15 mL)", 1.5e-5]],
        },
        massa: {
            nome: "⚖️ Massa", base: "kg",
            unidades: [["t", "tonelada", 1000], ["@", "arroba", 15], ["kg", "quilograma", 1], ["hg", "hectograma", 0.1], ["g", "grama", 1e-3],
                ["mg", "miligrama", 1e-6], ["µg", "micrograma", 1e-9], ["lb", "libra", 0.45359237], ["oz", "onça", 0.028349523125], ["ct", "quilate", 2e-4]],
        },
        tempo: {
            nome: "⏱️ Tempo", base: "s",
            unidades: [["ms", "milissegundo", 1e-3], ["s", "segundo", 1], ["min", "minuto", 60], ["h", "hora", 3600], ["dia", "dia", 86400],
                ["semana", "semana", 604800], ["mês", "mês médio (30,44 dias)", 2629746], ["ano", "ano médio (365,2425 dias)", 31556952], ["século", "século", 3155695200]],
        },
        velocidade: {
            nome: "🚀 Velocidade", base: "m/s",
            unidades: [["m/s", "metro por segundo", 1], ["km/h", "quilômetro por hora", 1 / 3.6], ["mph", "milha por hora", 0.44704],
                ["nó", "nó (milha náutica/h)", 1852 / 3600], ["ft/s", "pé por segundo", 0.3048], ["Mach", "Mach (som a 20 °C, 343 m/s)", 343], ["c", "velocidade da luz", 299792458]],
        },
        pressao: {
            nome: "🎈 Pressão", base: "Pa",
            unidades: [["Pa", "pascal", 1], ["kPa", "quilopascal", 1e3], ["MPa", "megapascal", 1e6], ["bar", "bar", 1e5], ["atm", "atmosfera", 101325],
                ["mmHg", "milímetro de mercúrio", 133.322387415], ["psi", "libra por polegada²", 6894.757293168], ["kgf/cm²", "quilograma-força por cm²", 98066.5],
                ["mca", "metro de coluna d'água", 9806.65]],
        },
        energia: {
            nome: "⚡ Energia", base: "J",
            unidades: [["J", "joule", 1], ["kJ", "quilojoule", 1e3], ["cal", "caloria", 4.184], ["kcal", "quilocaloria", 4184], ["Wh", "watt-hora", 3600],
                ["kWh", "quilowatt-hora", 3.6e6], ["BTU", "BTU", 1055.05585262], ["eV", "elétron-volt", 1.602176634e-19]],
        },
        potencia: {
            nome: "🔌 Potência", base: "W",
            unidades: [["W", "watt", 1], ["kW", "quilowatt", 1e3], ["MW", "megawatt", 1e6], ["cv", "cavalo-vapor", 735.49875], ["hp", "horsepower", 745.69987158227],
                ["BTU/h", "BTU por hora", 0.29307107017], ["kcal/h", "quilocaloria por hora", 1.163]],
        },
        angulo: {
            nome: "📐 Ângulo", base: "rad",
            unidades: [["°", "grau", Math.PI / 180], ["′", "minuto de arco", Math.PI / 10800], ["″", "segundo de arco", Math.PI / 648000],
                ["rad", "radiano", 1], ["grad", "grado", Math.PI / 200], ["volta", "volta completa", 2 * Math.PI]],
        },
        dados: {
            nome: "💾 Dados", base: "B",
            unidades: [["bit", "bit", 1 / 8], ["B", "byte", 1], ["KB", "kilobyte (10³)", 1e3], ["MB", "megabyte (10⁶)", 1e6], ["GB", "gigabyte (10⁹)", 1e9],
                ["TB", "terabyte (10¹²)", 1e12], ["KiB", "kibibyte (2¹⁰)", 1024], ["MiB", "mebibyte (2²⁰)", 1048576], ["GiB", "gibibyte (2³⁰)", 1073741824], ["TiB", "tebibyte (2⁴⁰)", 1099511627776]],
        },
    };

    const cat = $("cv-cat"), unid = $("cv-unid"), out = $("cv-out");
    cat.innerHTML = Object.entries(CATS).map(([k, c]) => `<option value="${k}">${c.nome}</option>`).join("");
    const encherUnidades = () => {
        const c = CATS[cat.value];
        unid.innerHTML = c.unidades.map((u, i) => `<option value="${i}">${u[0]} — ${u[1]}</option>`).join("");
    };

    // Restaura escolhas salvas (a lista de unidades depende da grandeza).
    cat.value = M.store.get("cv:cat", "temperatura");
    if (!CATS[cat.value]) cat.value = "temperatura";
    encherUnidades();
    unid.value = M.store.get(`cv:unid:${cat.value}`, "0");
    M.persist(["cv-valor", "cv-casas"]);

    const render = () => {
        const c = CATS[cat.value];
        const casas = Number($("cv-casas").value);
        const v = M.num($("cv-valor").value);
        const ui = Number(unid.value) || 0;
        const u = c.unidades[ui];
        if (Number.isNaN(v)) { out.innerHTML = `<p class="calc-err">Digite um valor numérico (ex.: 36,5).</p>`; return; }
        const temp = cat.value === "temperatura";
        const baseVal = temp ? u[2](v) : v * u[2];
        let aviso = "";
        if (temp && baseVal < -273.15 - 1e-9) aviso = `<p class="calc-err">Abaixo do zero absoluto (−273,15 °C = 0 K): essa temperatura não existe.</p>`;
        const cards = c.unidades.map((x, i) => {
            const r = temp ? x[3](baseVal) : baseVal / x[2];
            const formula = temp
                ? (i === 0 ? "C" : x[4])
                : `1 ${u[0]} = ${M.fmt(u[2] / x[2], 10)} ${x[0]}`;
            return `<button type="button" class="conv-card ${i === ui ? "src" : ""}" data-i="${i}" title="Usar ${M.esc(x[1])} como origem">
                <span class="conv-nome">${M.esc(x[1])}</span>
                <strong>${M.fmt(r, casas)} <em>${M.esc(x[0])}</em></strong>
                <small>${formula}</small></button>`;
        }).join("");
        out.innerHTML = `${aviso}<p class="eq-show">${M.fmt(v, casas)} ${M.esc(u[0])} <span class="calc-note">(${M.esc(u[1])})</span> =</p>
            <div class="conv-grid">${cards}</div>
            <p class="calc-note">Toque numa unidade para convertê-la a partir dela. ${temp ? "Temperaturas usam fórmulas (as escalas têm zeros diferentes): C/5 = (F − 32)/9 = (K − 273,15)/5 = Ré/4." : `Cálculo: valor × fator até ${c.base} e de ${c.base} para cada unidade.`}</p>`;
    };

    cat.addEventListener("change", () => {
        M.store.set("cv:cat", cat.value);
        encherUnidades();
        unid.value = M.store.get(`cv:unid:${cat.value}`, "0");
        render();
    });
    unid.addEventListener("change", () => { M.store.set(`cv:unid:${cat.value}`, unid.value); render(); });
    ["cv-valor"].forEach((id) => $(id).addEventListener("input", render));
    $("cv-casas").addEventListener("change", render);
    out.addEventListener("click", (event) => {
        const card = event.target.closest(".conv-card");
        if (!card || card.classList.contains("src")) return;
        // Leva o valor convertido para o campo e passa a converter a partir dessa unidade.
        const c = CATS[cat.value];
        const v = M.num($("cv-valor").value);
        const u = c.unidades[Number(unid.value)], x = c.unidades[Number(card.dataset.i)];
        const temp = cat.value === "temperatura";
        const r = temp ? x[3](u[2](v)) : (v * u[2]) / x[2];
        $("cv-valor").value = M.fmtTxt(r, 10).replace(/\./g, "").replace(/(\d),(\d)/, "$1,$2");
        unid.value = card.dataset.i;
        M.store.set(`cv:unid:${cat.value}`, unid.value);
        $("cv-valor").dispatchEvent(new Event("input"));
    });
    render();
});
