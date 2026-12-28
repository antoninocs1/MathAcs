// Listas de exercícios do curso (sequência, decisão, repetição, vetor e matriz, modularização e revisão), com casos de teste e solução.
(() => {
    /** Recua as linhas de um algoritmo escrito sem recuo. */
    const arruma = (texto) => {
        let n = 0, emVar = false;
        return texto.trim().split("\n").map((l) => {
            const abre = /^(FUNCAO|PROCEDIMENTO|INICIO)\b/.test(l);
            if (abre && emVar) { n--; emVar = false; }
            if (/^(FIM|SENAO|ATE |CASO|OUTROCASO)/.test(l)) n--;
            const s = "  ".repeat(n) + l;
            if (l === "VAR") { n++; emVar = true; }
            if (/^(SE |SENAO|PARA |ENQUANTO |REPITA|ESCOLHA |CASO|OUTROCASO|INICIO)/.test(l)) n++;
            return /^(FUNCAO|PROCEDIMENTO)/.test(l) ? `\n${s}` : /^FIM(FUNCAO|PROCEDIMENTO)/.test(l) ? `${s}\n` : s;
        }).join("\n").replace(/\n{3,}/g, "\n\n");
    };
    const valores = (x) => (Array.isArray(x) ? x : x.split(" ").filter(Boolean));
    const seq = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i + 1));
    const LISTAS = [];
    /** Cada item: [enunciado, casos [entradas, na tela, não pode aparecer], declarações e subalgoritmos, comandos]. */
    const lista = (sigla, tema, usa, itens) => itens.forEach(([pergunta, casos, decl, corpo], i) => LISTAS.push({
        tema, pergunta: `${sigla}-${i + 1}. ${pergunta}`,
        usa: usa === "sub" ? [/^FUNCAO/m.test(decl) ? "funcao" : "procedimento"] : usa,
        casos: casos.map(([e, s, nao = ""]) => ({ e: valores(e).map(String), ...Object.fromEntries([["s", s], ["nao", nao]].map(([k, v]) => [k, valores(v).map((x) => (/^-?\d/.test(x) ? Number(x) : x))])) })),
        sol: arruma(`ALGORITMO "${sigla.toLowerCase()}_${i + 1}"\n${decl ? `VAR\n${decl.trim()}\n` : ""}INICIO\n${corpo.trim()}\nFIMALGORITMO`),
    }));

    // ==================== Lista 1 ====================
    lista("L1", "Lista 1: Estrutura sequencial", [], [
        ["Leia o lado de um quadrado e escreva a área (lado × lado).", [["5", "25"], ["2.5", "6.25"]], "l, a: REAL", `ESCREVA("Lado: ")
LEIA(l)
a := l * l
ESCREVAL("Área:", a)`],
        ["Leia a base e a altura de um triângulo e escreva a área (base × altura / 2).", [["10 4", "20"], ["7 3", "10.5"]], "b, h, a: REAL", `ESCREVA("Base: ")
LEIA(b)
ESCREVA("Altura: ")
LEIA(h)
a := b * h / 2
ESCREVAL("Área:", a)`],
        ["Leia dois valores, troque o conteúdo das variáveis e escreva a primeira e depois a segunda.", [["8 6", "6 8"], ["15 40", "40 15"]], "v1, v2, aux: REAL", `ESCREVA("Dois valores: ")
LEIA(v1, v2)
aux := v1
v1 := v2
v2 := aux
ESCREVAL("Primeira:", v1, " Segunda:", v2)`],
        ["Leia três valores e escreva a média aritmética.", [["7 8 9", "8"], ["5 6 8.5", "6.5"]], "v1, v2, v3, md: REAL", `ESCREVA("Três valores: ")
LEIA(v1, v2, v3)
md := (v1 + v2 + v3) / 3
ESCREVAL("Média:", md)`],
        ["Leia um valor inteiro e escreva o antecessor e depois o sucessor.", [["10", "9 11"], ["0", "-1 1"]], "vl: INTEIRO", `ESCREVA("Valor: ")
LEIA(vl)
ESCREVAL("Antecessor:", vl - 1, " Sucessor:", vl + 1)`],
        ["Leia dois números inteiros e escreva o quociente inteiro e depois o resto da divisão do 1º pelo 2º.", [["17 5", "3 2"], ["40 8", "5 0"]], "n1, n2, q, r: INTEIRO", `ESCREVA("Dois inteiros: ")
LEIA(n1, n2)
q := n1 DIV n2
r := n1 MOD n2
ESCREVAL("Quociente:", q, " Resto:", r)`],
        ["Leia o saldo de uma aplicação e escreva o novo saldo, com reajuste de 1%.", [["1000", "1010"], ["250", "252.5"]], "sld, sldn: REAL", `ESCREVA("Saldo: ")
LEIA(sld)
sldn := sld + sld * 0.01
ESCREVAL("Saldo reajustado:", sldn)`],
        ["Leia o valor do salário mínimo e o salário de uma pessoa e escreva quantos salários mínimos ela ganha.", [["1500 4500", "3"], ["1000 2500", "2.5"]], "sm, s, qs: REAL", `ESCREVA("Salário mínimo: ")
LEIA(sm)
ESCREVA("Salário: ")
LEIA(s)
qs := s / sm
ESCREVAL("Salários mínimos:", qs)`],
        ["Leia dois números e escreva o quadrado da diferença, (a − b)², e depois a diferença dos quadrados, a² − b².", [["5 3", "4 16"], ["3 5", "4 -16"]], "n1, n2, r1, r2: REAL", `ESCREVA("Dois números: ")
LEIA(n1, n2)
r1 := (n1 - n2) ^ 2
r2 := n1 ^ 2 - n2 ^ 2
ESCREVAL("Quadrado da diferença:", r1)
ESCREVAL("Diferença dos quadrados:", r2)`],
        ["Leia um horário (hora e minuto) e escreva quantos minutos se passaram desde o início do dia.", [["2 30", "150"], ["13 45", "825"]], "h, m, qm: INTEIRO", `ESCREVA("Hora e minuto: ")
LEIA(h, m)
qm := h * 60 + m
ESCREVAL("Total de minutos:", qm)`],
        ["Leia quatro números e escreva a média ponderada, com pesos 1, 2, 3 e 4.", [["7 8 9 10", "9"], ["10 5 5 5", "5.5"]], "n1, n2, n3, n4, mdp: REAL", `ESCREVA("Quatro números: ")
LEIA(n1, n2, n3, n4)
mdp := (n1 + n2 * 2 + n3 * 3 + n4 * 4) / 10
ESCREVAL("Média ponderada:", mdp)`],
        ["Leia o valor da hora-aula, o número de aulas no mês e o percentual de INSS e escreva o salário líquido do professor.", [["50 80 10", "3600"], ["40 100 8", "3680"]], "vh, nh, inss, sb, desc, sl: REAL", `ESCREVA("Valor da hora: ")
LEIA(vh)
ESCREVA("Número de aulas: ")
LEIA(nh)
ESCREVA("Percentual do INSS: ")
LEIA(inss)
sb := vh * nh
desc := sb * inss / 100
sl := sb - desc
ESCREVAL("Salário líquido:", sl)`],
        ["100 quilowatts-hora custam um décimo do salário mínimo. Leia o salário mínimo e o consumo da casa e escreva o valor de cada kWh, o valor a pagar e o valor com 10% de desconto.", [["1500 200", "1.5 300 270"], ["1000 50", "1 50 45"]], "sm, qkw, vkw, vp, vpd: REAL", `ESCREVA("Salário mínimo: ")
LEIA(sm)
ESCREVA("Consumo: ")
LEIA(qkw)
vkw := sm / 10 / 100
vp := qkw * vkw
vpd := vp - vp * 0.1
ESCREVAL("Valor do kWh:", vkw)
ESCREVAL("A pagar:", vp)
ESCREVAL("Com desconto:", vpd)`],
        ["Um carro faz 12 km por litro. Leia o tempo da viagem (horas) e a velocidade média e escreva a velocidade, o tempo, a distância e os litros gastos.", [["4 90", "90 4 360 30"], ["2 60", "60 2 120 10"]], "tempo, vm, dist, litros: REAL", `ESCREVA("Tempo: ")
LEIA(tempo)
ESCREVA("Velocidade média: ")
LEIA(vm)
dist := tempo * vm
litros := dist / 12
ESCREVAL("Velocidade:", vm)
ESCREVAL("Tempo:", tempo)
ESCREVAL("Distância:", dist)
ESCREVAL("Litros:", litros)`],
        ["Poupança programada: leia a taxa mensal em decimal (1% = 0.01), a aplicação mensal e o número de meses e escreva o valor acumulado, p × ((1 + i)^n − 1) / i.", [["0.01 100 12", "1268.25"], ["0.1 100 2", "210"]], "taxa, am, va: REAL\nnm: INTEIRO", `ESCREVA("Taxa: ")
LEIA(taxa)
ESCREVA("Aplicação mensal: ")
LEIA(am)
ESCREVA("Meses: ")
LEIA(nm)
va := am * ((1 + taxa) ^ nm - 1) / taxa
ESCREVAL("Valor acumulado:", va:10:2)`],
        ["Locadora: leia a quantidade de fitas e o valor do aluguel. Escreva o faturamento anual (um terço das fitas é alugado por mês), o ganho mensal com multas (10% do aluguel, em um décimo das alugadas) e as fitas no fim do ano (2% se estragam e compra-se um décimo do total).", [["300 5", "6000 5 324"], ["600 10", "24000 20 648"]], "qf, va, fa, vm, qff: REAL", `ESCREVA("Quantidade de fitas: ")
LEIA(qf)
ESCREVA("Valor do aluguel: ")
LEIA(va)
fa := qf / 3 * va * 12
vm := qf / 3 / 10 * va * 0.1
qff := qf + qf / 10 - qf * 0.02
ESCREVAL("Faturamento anual:", fa)
ESCREVAL("Multas por mês:", vm)
ESCREVAL("Fitas no fim do ano:", qff)`],
        ["Leia um número inteiro de três algarismos e escreva o algarismo das dezenas.", [["123", "2"], ["907", "0"], ["585", "8"]], "num, d: INTEIRO", `ESCREVA("Número: ")
LEIA(num)
d := num DIV 10 MOD 10
ESCREVAL("Dezena:", d)`],
        ["Leia um número inteiro de três algarismos e escreva o número invertido (123 vira 321).", [["123", "321"], ["908", "809"]], "num, c, d, u, numi: INTEIRO", `ESCREVA("Número: ")
LEIA(num)
u := num MOD 10
d := num DIV 10 MOD 10
c := num DIV 100
numi := u * 100 + d * 10 + c
ESCREVAL("Invertido:", numi)`],
    ]);

    // ==================== Lista 2 ====================
    lista("L2", "Lista 2: Estrutura de decisão", [], [
        ["Leia um número e escreva ALERTA se ele for maior que 100. Senão, não escreva ALERTA.", [["150", "ALERTA"], ["100", "", "ALERTA"], ["7", "", "ALERTA"]], "num: REAL", `ESCREVA("Número: ")
LEIA(num)
SE num > 100 ENTAO
ESCREVAL("ALERTA: maior que cem")
FIMSE`],
        ["Leia uma senha e escreva VALIDA se ela for PORTUGOL (maiúsculas ou minúsculas) ou INVALIDA se não for.", [["portugol", "VALIDA", "INVALIDA"], ["PORTUGOL", "VALIDA", "INVALIDA"], ["java", "INVALIDA", "VALIDA"]], "senha: CARACTERE", `ESCREVA("Senha: ")
LEIA(senha)
SE senha = "PORTUGOL" ENTAO
ESCREVAL("VALIDA")
SENAO
ESCREVAL("INVALIDA")
FIMSE`],
        ["Leia um número e escreva DENTRO se ele estiver entre 100 e 500, sem contar os extremos. Senão, não escreva DENTRO.", [["300", "DENTRO"], ["100", "", "DENTRO"], ["500", "", "DENTRO"], ["900", "", "DENTRO"]], "num: REAL", `ESCREVA("Número: ")
LEIA(num)
SE (num > 100) E (num < 500) ENTAO
ESCREVAL("DENTRO da faixa")
FIMSE`],
        ["Leia duas notas e escreva APROVADO se a média for 7 ou mais ou REPROVADO se for menor.", [["8 7", "APROVADO", "REPROVADO"], ["7 7", "APROVADO", "REPROVADO"], ["6 7", "REPROVADO", "APROVADO"]], "md, nt1, nt2: REAL", `ESCREVA("Duas notas: ")
LEIA(nt1, nt2)
md := (nt1 + nt2) / 2
SE md >= 7 ENTAO
ESCREVAL("APROVADO")
SENAO
ESCREVAL("REPROVADO")
FIMSE`],
        ["Leia um número inteiro e escreva SIM se ele for divisível por 5 ou NAO se não for.", [["35", "SIM", "NAO"], ["12", "NAO", "SIM"], ["0", "SIM", "NAO"]], "num: INTEIRO", `ESCREVA("Número: ")
LEIA(num)
SE num MOD 5 = 0 ENTAO
ESCREVAL("SIM")
SENAO
ESCREVAL("NAO")
FIMSE`],
        ["Leia um número inteiro e escreva PAR ou IMPAR.", [["8", "PAR", "IMPAR"], ["15", "IMPAR", "PAR"], ["-3", "IMPAR", "PAR"]], "num: INTEIRO", `ESCREVA("Número: ")
LEIA(num)
SE num MOD 2 = 0 ENTAO
ESCREVAL("PAR")
SENAO
ESCREVAL("IMPAR")
FIMSE`],
        ["Leia dois valores diferentes e escreva somente o maior.", [["12 35", "35", "12"], ["80 -20", "80", "-20"]], "num1, num2: REAL", `ESCREVA("Dois valores: ")
LEIA(num1, num2)
SE num1 > num2 ENTAO
ESCREVAL("Maior:", num1)
SENAO
ESCREVAL("Maior:", num2)
FIMSE`],
        ["Leia o salário bruto e escreva o líquido: desconto de 10% se for menor que 2000; senão, de 20%.", [["1500", "1350"], ["2000", "1600"], ["3000", "2400"]], "sb, sl: REAL", `ESCREVA("Salário bruto: ")
LEIA(sb)
SE sb < 2000 ENTAO
sl := sb - sb * 0.1
SENAO
sl := sb - sb * 0.2
FIMSE
ESCREVAL("Salário líquido:", sl)`],
        ["Leia o valor da compra de um produto e escreva o da venda: lucro de 50% se a compra for menor que 200; senão, de 30%.", [["100", "150"], ["200", "260"], ["300", "390"]], "vlc, vlv: REAL", `ESCREVA("Valor da compra: ")
LEIA(vlc)
SE vlc < 200 ENTAO
vlv := vlc + vlc * 0.5
SENAO
vlv := vlc + vlc * 0.3
FIMSE
ESCREVAL("Valor da venda:", vlv)`],
        ["Leia a média de duas unidades. Escreva a média final e o resultado: APROVADO (7 ou mais), REPROVADO (menor que 3) ou PROVA FINAL.", [["8 7", "7.5 APROVADO", "REPROVADO PROVA"], ["2 3", "2.5 REPROVADO", "APROVADO PROVA"], ["3 3", "3 PROVA FINAL", "APROVADO REPROVADO"], ["6 6.5", "6.25 PROVA FINAL", "APROVADO REPROVADO"]], "un1, un2, md: REAL", `ESCREVA("Duas médias: ")
LEIA(un1, un2)
md := (un1 + un2) / 2
ESCREVAL("Média:", md)
SE md < 3 ENTAO
ESCREVAL("REPROVADO")
SENAO
SE md < 7 ENTAO
ESCREVAL("PROVA FINAL")
SENAO
ESCREVAL("APROVADO")
FIMSE
FIMSE`],
        ["Leia os três lados de um triângulo e escreva EQUILATERO, ISOSCELES ou ESCALENO.", [["3 3 3", "EQUILATERO", "ISOSCELES ESCALENO"], ["5 8 5", "ISOSCELES", "EQUILATERO ESCALENO"], ["3 4 5", "ESCALENO", "EQUILATERO ISOSCELES"]], "l1, l2, l3: REAL", `ESCREVA("Três lados: ")
LEIA(l1, l2, l3)
SE (l1 = l2) E (l1 = l3) ENTAO
ESCREVAL("EQUILATERO")
SENAO
SE (l1 = l2) OU (l1 = l3) OU (l2 = l3) ENTAO
ESCREVAL("ISOSCELES")
SENAO
ESCREVAL("ESCALENO")
FIMSE
FIMSE`],
        ["Leia um salário e escreva o imposto: até 1800, zero; até 2500, 20%; até 3500, 25%; acima disso, 30%. (Valores só do exercício.)", [["1800", "0"], ["2500", "500"], ["3500", "875"], ["4000", "1200"]], "sal, imp: REAL", `ESCREVA("Salário: ")
LEIA(sal)
SE sal <= 1800 ENTAO
imp := 0
SENAO
SE sal <= 2500 ENTAO
imp := sal * 0.2
SENAO
SE sal <= 3500 ENTAO
imp := sal * 0.25
SENAO
imp := sal * 0.3
FIMSE
FIMSE
FIMSE
ESCREVAL("Imposto:", imp)`],
        ["Leia a idade de um nadador e escreva a categoria: INFANTIL A (0 a 7), INFANTIL B (8 a 10), JUVENIL A (11 a 13), JUVENIL B (14 a 17) ou ADULTO.", [["7", "INFANTIL A", "B JUVENIL ADULTO"], ["8", "INFANTIL B", "JUVENIL ADULTO"], ["13", "JUVENIL A", "B INFANTIL ADULTO"], ["17", "JUVENIL B", "INFANTIL ADULTO"], ["18", "ADULTO", "INFANTIL JUVENIL"]], "id: INTEIRO", `ESCREVA("Idade: ")
LEIA(id)
ESCOLHA id
CASO 0, 1, 2, 3, 4, 5, 6, 7
ESCREVAL("INFANTIL A")
CASO 8, 9, 10
ESCREVAL("INFANTIL B")
CASO 11, 12, 13
ESCREVAL("JUVENIL A")
CASO 14, 15, 16, 17
ESCREVAL("JUVENIL B")
OUTROCASO
ESCREVAL("ADULTO")
FIMESCOLHA`],
        ["Leia três números e escreva somente o maior deles.", [["12 35 27", "35", "12 27"], ["90 21 22", "90", "21 22"], ["-9 -7 -5", "-5", "-9 -7"]], "n1, n2, n3, mn: REAL", `ESCREVA("Três números: ")
LEIA(n1, n2, n3)
SE n1 > n2 ENTAO
mn := n1
SENAO
mn := n2
FIMSE
SE n3 > mn ENTAO
mn := n3
FIMSE
ESCREVAL("Maior:", mn)`],
        ["Leia três números e escreva-os em ordem crescente.", [["30 10 20", "10 20 30"], ["33 22 11", "11 22 33"], ["15 25 15", "15 15 25"]], "n1, n2, n3, aux: REAL", `ESCREVA("Três números: ")
LEIA(n1, n2, n3)
SE n1 > n2 ENTAO
aux := n1
n1 := n2
n2 := aux
FIMSE
SE n1 > n3 ENTAO
aux := n1
n1 := n3
n3 := aux
FIMSE
SE n2 > n3 ENTAO
aux := n2
n2 := n3
n3 := aux
FIMSE
ESCREVAL("Em ordem:", n1, n2, n3)`],
        ["Leia o nome do município, a quantidade de eleitores e os votos do 1º colocado. Escreva SIM se houver segundo turno (mais de 200000 eleitores e o 1º sem passar de 50%) ou NAO.", [["Alfa 1900000 800000", "SIM", "NAO"], ["Beta 25000 9000", "NAO", "SIM"], ["Gama 1200000 700000", "NAO", "SIM"], ["Delta 400000 200000", "SIM", "NAO"]], "cidade: CARACTERE\nqe, qv, pv: REAL", `ESCREVA("Município: ")
LEIA(cidade)
ESCREVA("Eleitores: ")
LEIA(qe)
ESCREVA("Votos do primeiro colocado: ")
LEIA(qv)
pv := qv / qe * 100
SE (qe > 200000) E (pv <= 50) ENTAO
ESCREVAL("Segundo turno em ", cidade, ": SIM")
SENAO
ESCREVAL("Segundo turno em ", cidade, ": NAO")
FIMSE`],
        ["Leia o tipo do carro e a distância e escreva os litros gastos: tipo A faz 8 km por litro; B, 9; C, 12. Outro tipo: INVALIDO.", [["A 160", "20"], ["B 90", "10"], ["C 180", "15"], ["X 100", "INVALIDO"]], "tipo: CARACTERE\ndist: REAL", `ESCREVA("Tipo: ")
LEIA(tipo)
ESCREVA("Distância: ")
LEIA(dist)
ESCOLHA tipo
CASO "A"
ESCREVAL("Litros:", dist / 8)
CASO "B"
ESCREVAL("Litros:", dist / 9)
CASO "C"
ESCREVAL("Litros:", dist / 12)
OUTROCASO
ESCREVAL("Tipo INVALIDO")
FIMESCOLHA`],
    ]);

    // ==================== Lista 3 ====================
    const pessoas = [...Array(100).fill(["Fulana", 30, "F"]), ["Carlos", 40, "M"], ["Pedro", 21, "M"], ["Joao", 22, "M"], ...Array(97).fill(["Beltrana", 18, "F"])].flat();
    const turma = seq(100, (i) => (i <= 50 ? ["Ana", 8, 6] : ["Bia", 10, 8])).flat();
    const fib = seq(20).reduce((l, i) => [...l, i < 3 ? 1 : l[i - 2] + l[i - 3]], []);
    lista("L3", "Lista 3: Estrutura de repetição", [], [
        ["Escreva a soma de todos os números de 1 até 100.", [["", "5050"]], "soma, x: INTEIRO", `soma := 0
PARA x DE 1 ATE 100 FACA
soma := soma + x
FIMPARA
ESCREVAL("Somatório:", soma)`],
        ["Leia cem números e escreva o quadrado de cada um.", [[seq(100), seq(100, (i) => i * i)]], "x: INTEIRO\nnum, q: REAL", `PARA x DE 1 ATE 100 FACA
LEIA(num)
q := num ^ 2
ESCREVAL("Quadrado:", q)
FIMPARA`],
        ["Leia vários números, até digitarem zero, e escreva quantos estão entre 100 e 200, sem contar os extremos.", [["150 50 199 300 101 0", "3"], ["100 200 0", "0"]], "qn: INTEIRO\nnum: REAL", `qn := 0
LEIA(num)
ENQUANTO num <> 0 FACA
SE (num > 100) E (num < 200) ENTAO
qn := qn + 1
FIMSE
LEIA(num)
FIMENQUANTO
ESCREVAL("Quantidade:", qn)`],
        ["Escreva todos os números pares de 1 até 100.", [["", seq(50, (i) => 2 * i), "1 51 99"]], "x: INTEIRO", `PARA x DE 1 ATE 100 FACA
SE x MOD 2 = 0 ENTAO
ESCREVA(x)
FIMSE
FIMPARA`],
        ["Leia a profissão de várias pessoas, até digitarem FIM, e escreva quantas são Programador.", [["Programador Medico programador Professor fim", "2"], ["fim", "0"]], "qp: INTEIRO\nprof: CARACTERE", `qp := 0
ESCREVAL("Profissão:")
LEIA(prof)
ENQUANTO prof <> "FIM" FACA
SE prof = "PROGRAMADOR" ENTAO
qp := qp + 1
FIMSE
ESCREVAL("Profissão:")
LEIA(prof)
FIMENQUANTO
ESCREVAL("Programadores:", qp)`],
        ["Leia o sexo (M ou F) de várias pessoas, até digitarem P, e escreva o total de M e depois o total de F.", [["M F F M F P", "2 3"], ["F P", "0 1"]], "tsm, tsf: INTEIRO\nsexo: CARACTERE", `tsm := 0
tsf := 0
LEIA(sexo)
ENQUANTO sexo <> "P" FACA
SE sexo = "M" ENTAO
tsm := tsm + 1
SENAO
tsf := tsf + 1
FIMSE
LEIA(sexo)
FIMENQUANTO
ESCREVAL("Masculino:", tsm)
ESCREVAL("Feminino:", tsf)`],
        ["Leia nome, idade e sexo (M ou F) de 200 pessoas. Escreva o nome de quem for do sexo masculino e tiver mais de 21 anos.", [[pessoas, "CARLOS JOAO", "PEDRO FULANA BELTRANA"]], "nome, sexo: CARACTERE\nid, x: INTEIRO", `PARA x DE 1 ATE 200 FACA
LEIA(nome, id, sexo)
SE (sexo = "M") E (id > 21) ENTAO
ESCREVAL(nome)
FIMSE
FIMPARA`],
        ["Leia várias idades, até digitarem zero, e escreva quantas pessoas têm menos de 21 anos e depois quantas têm mais de 50.", [["15 20 21 50 51 70 80 0", "2 3"], ["30 0", "0 0"]], "id, menos, mais: INTEIRO", `menos := 0
mais := 0
LEIA(id)
ENQUANTO id <> 0 FACA
SE id < 21 ENTAO
menos := menos + 1
SENAO
SE id > 50 ENTAO
mais := mais + 1
FIMSE
FIMSE
LEIA(id)
FIMENQUANTO
ESCREVAL("Mais novos:", menos)
ESCREVAL("Mais velhos:", mais)`],
        ["Leia 100 números e escreva a média aritmética.", [[seq(100), "50.5"]], "num, soma, md: REAL\nx: INTEIRO", `soma := 0
PARA x DE 1 ATE 100 FACA
LEIA(num)
soma := soma + num
FIMPARA
md := soma / 100
ESCREVAL("Média:", md)`],
        ["Leia pedidos de compra (número, preço e quantidade), até o número do pedido ser zero, e escreva o valor total.", [["1 10 2 2 5.5 4 0", "42"], ["0", "0"]], "num: INTEIRO\npreco, qtd, vt: REAL", `vt := 0
ESCREVAL("Número do pedido:")
LEIA(num)
ENQUANTO num <> 0 FACA
ESCREVAL("Preço e quantidade:")
LEIA(preco, qtd)
vt := vt + preco * qtd
ESCREVAL("Número do pedido:")
LEIA(num)
FIMENQUANTO
ESCREVAL("Total da compra:", vt)`],
        ["Leia vários números, até digitarem zero, e escreva o menor e depois o maior.", [["15 -4 82 30 0", "-4 82"], ["-8 -3 -20 0", "-20 -3"]], "num, maior, menor: REAL", `LEIA(num)
menor := num
maior := num
ENQUANTO num <> 0 FACA
SE num < menor ENTAO
menor := num
SENAO
SE num > maior ENTAO
maior := num
FIMSE
FIMSE
LEIA(num)
FIMENQUANTO
ESCREVAL("Menor:", menor)
ESCREVAL("Maior:", maior)`],
        ["Escreva os 20 primeiros termos da série de Fibonacci: 1, 1, 2, 3, 5, 8, 13, 21…", [["", fib]], "ant, atual, prox, x: INTEIRO", `ant := 0
atual := 1
PARA x DE 1 ATE 20 FACA
ESCREVA(atual)
prox := atual + ant
ant := atual
atual := prox
FIMPARA`],
        ["Escreva a sequência 1, 100, 3, 98, 5, 96, …, 99, 2.", [["", seq(50, (i) => [2 * i - 1, 102 - 2 * i]).flat()]], "y, x: INTEIRO", `y := 100
PARA x DE 1 ATE 99 PASSO 2 FACA
ESCREVA(x, y)
y := y - 2
FIMPARA`],
        ["Escreva a sequência 1, 2, 2, 4, 3, 4, 4, 6, 5, 6, 6, 8, 7, 8, 8, 10, 9, 10, 10, 12.", [["", "1 2 2 4 3 4 4 6 5 6 6 8 7 8 8 10 9 10 10 12"]], "y, x: INTEIRO", `y := 2
PARA x DE 1 ATE 10 FACA
ESCREVA(x, y)
SE x MOD 2 <> 0 ENTAO // só aumenta quando x é ímpar
y := y + 2
FIMSE
FIMPARA`],
        ["Leia um número e escreva a tabuada de multiplicação dele, de 1 a 10.", [["7", seq(10, (i) => 7 * i)], ["15", seq(10, (i) => 15 * i)]], "num, x: INTEIRO", `LEIA(num)
PARA x DE 1 ATE 10 FACA
ESCREVAL(num, " x", x, " =", num * x)
FIMPARA`],
        ["Leia nome, 1ª nota e 2ª nota de 100 alunos. Escreva o nome e a média de cada um e, no final, a média geral da turma.", [[turma, "ANA 7 BIA 9 8"]], "nome: CARACTERE\nnt1, nt2, md, sm: REAL\nx: INTEIRO", `sm := 0
PARA x DE 1 ATE 100 FACA
LEIA(nome, nt1, nt2)
md := (nt1 + nt2) / 2
ESCREVAL(nome, " obteve média", md)
sm := sm + md
FIMPARA
ESCREVAL("Média geral:", sm / 100)`],
        ["Leia dois inteiros, A (zero ou positivo) e B, e escreva A × B usando só somas.", [["6 7", "42"], ["0 5", "0"], ["12 -3", "-36"]], "a, b, x, mult: INTEIRO", `LEIA(a, b)
mult := 0
PARA x DE 1 ATE a FACA
mult := mult + b
FIMPARA
ESCREVAL("Multiplicação:", mult)`],
        ["Leia um número e escreva o fatorial dele. Exemplo: 5! = 5 × 4 × 3 × 2 × 1 = 120. Lembre que 0! = 1.", [["5", "120"], ["0", "1"], ["8", "40320"]], "num, x, fat: INTEIRO", `LEIA(num)
fat := 1
PARA x DE num ATE 1 PASSO -1 FACA
fat := fat * x
FIMPARA
ESCREVAL("Fatorial:", fat)`],
        ["Leia um número e escreva SIM se ele for primo (divisível só por 1 e por ele mesmo) ou NAO.", [["11", "SIM", "NAO"], ["15", "NAO", "SIM"], ["1", "NAO", "SIM"], ["2", "SIM", "NAO"]], "num, x, cont: INTEIRO", `cont := 0
LEIA(num)
PARA x DE 1 ATE num FACA
SE num MOD x = 0 ENTAO
cont := cont + 1
FIMSE
FIMPARA
SE cont = 2 ENTAO
ESCREVAL("SIM")
SENAO
ESCREVAL("NAO")
FIMSE`],
        ["Pousada: a diária custa 100, mais uma taxa por dia de 15 (menos de 10 dias) ou de 8 (10 dias ou mais). Leia apartamento, nome e dias de cada cliente, até o apartamento zero, e escreva o nome e o valor da conta.", [["101 Ana 5 102 Bia 10 0", "ANA 575 BIA 1080"], ["7 Caio 9 0", "CAIO 1035"]], "ap, qd: INTEIRO\ntx, vc: REAL\nnome: CARACTERE", `ESCREVAL("Apartamento:")
LEIA(ap)
ENQUANTO ap <> 0 FACA
ESCREVAL("Nome e dias:")
LEIA(nome, qd)
SE qd < 10 ENTAO
tx := qd * 15
SENAO
tx := qd * 8
FIMSE
vc := qd * 100 + tx
ESCREVAL("Conta de ", nome, ":", vc)
ESCREVAL("Apartamento:")
LEIA(ap)
FIMENQUANTO`],
        ["Leia matrícula, nome e 5 notas de cada aluno, até a matrícula zero. A média é 7. Para cada aluno, escreva o nome se todas as notas estiverem na média e, de novo, se a 1ª e a 4ª estiverem. No fim, escreva a porcentagem de alunos com a 3ª nota na média.", [["1 Ana 8 8 8 8 8 2 Bia 7 5 6 9 4 3 Caio 5 8 9 6 7 4 Duda 3 3 3 3 3 0", "ANA ANA BIA 50", "CAIO DUDA"]], "nt1, nt2, nt3, nt4, nt5: REAL\nmat, cont, contg: INTEIRO\nnome: CARACTERE", `cont := 0
contg := 0
LEIA(mat)
ENQUANTO mat <> 0 FACA
LEIA(nome, nt1, nt2, nt3, nt4, nt5)
SE (nt1 >= 7) E (nt2 >= 7) E (nt3 >= 7) E (nt4 >= 7) E (nt5 >= 7) ENTAO
ESCREVAL(nome, ": todas as notas na média")
FIMSE
SE (nt1 >= 7) E (nt4 >= 7) ENTAO
ESCREVAL(nome, ": primeira e quarta notas na média")
FIMSE
SE nt3 >= 7 ENTAO
cont := cont + 1
FIMSE
contg := contg + 1
LEIA(mat)
FIMENQUANTO
SE contg > 0 ENTAO
ESCREVAL("Terceira nota na média (%):", cont / contg * 100)
FIMSE`],
        ["DETRAN: para cada motorista, leia o número da carteira, a quantidade de multas e o valor de cada uma, até a carteira zero. Escreva a carteira e a dívida de cada um e, no final, o total arrecadado e a carteira com mais multas.", [["111 2 100 50 222 3 10 20 30 333 0 0", "111 150 222 60 333 0 210 222"]], "vm, tm, tgm: REAL\nx, nc, qm, mqm, nci: INTEIRO", `mqm := 0
tgm := 0
LEIA(nc)
ENQUANTO nc <> 0 FACA
LEIA(qm)
SE qm > mqm ENTAO
mqm := qm
nci := nc
FIMSE
tm := 0
PARA x DE 1 ATE qm FACA
LEIA(vm)
tm := tm + vm
FIMPARA
ESCREVAL("Carteira", nc, " deve", tm)
tgm := tgm + tm
LEIA(nc)
FIMENQUANTO
ESCREVAL("Total arrecadado:", tgm)
ESCREVAL("Carteira com mais multas:", nci)`],
        ["Leia idade, altura e peso de várias pessoas, até a idade zero. Escreva quantas têm mais de 50 anos, a média das alturas de quem tem entre 10 e 20 anos (sem os extremos) e a porcentagem com menos de 40 quilos. Sem ninguém na faixa, escreva 0.", [["55 1.70 80 15 1.60 38 12 1.50 35 30 1.80 70 0", "1 1.55 50"], ["30 1.80 70 0", "0 0 0"]], "id, mais50, jovens, leves, total: INTEIRO\na, p, talt, mdalt, porc: REAL", `mais50 := 0
jovens := 0
leves := 0
total := 0
talt := 0
LEIA(id)
ENQUANTO id <> 0 FACA
LEIA(a, p)
SE id > 50 ENTAO
mais50 := mais50 + 1
FIMSE
SE (id > 10) E (id < 20) ENTAO
jovens := jovens + 1
talt := talt + a
FIMSE
SE p < 40 ENTAO
leves := leves + 1
FIMSE
total := total + 1
LEIA(id)
FIMENQUANTO
mdalt := 0
porc := 0
SE jovens > 0 ENTAO
mdalt := talt / jovens
FIMSE
SE total > 0 ENTAO
porc := leves / total * 100
FIMSE
ESCREVAL("Mais velhos:", mais50)
ESCREVAL("Altura média dos jovens:", mdalt)
ESCREVAL("Porcentagem de leves:", porc)`],
        ["Leia idade e estado civil (C, S, V ou D) de várias pessoas, até a idade zero. Escreva quantos casados, quantos solteiros, a média das idades dos viúvos e a porcentagem de desquitados. Sem ninguém no grupo, escreva 0.", [["30 C 25 S 70 V 60 V 40 D 0", "1 1 65 20"], ["30 C 41 C 0", "2 0 0 0"]], "id, qc, qs, qv, qd, tid, qgp: INTEIRO\nmdid, porc: REAL\nec: CARACTERE", `qc := 0
qs := 0
qv := 0
qd := 0
qgp := 0
tid := 0
LEIA(id)
ENQUANTO id <> 0 FACA
LEIA(ec)
ESCOLHA ec
CASO "C"
qc := qc + 1
CASO "S"
qs := qs + 1
CASO "V"
qv := qv + 1
tid := tid + id
CASO "D"
qd := qd + 1
FIMESCOLHA
qgp := qgp + 1
LEIA(id)
FIMENQUANTO
mdid := 0
porc := 0
SE qv > 0 ENTAO
mdid := tid / qv
FIMSE
SE qgp > 0 ENTAO
porc := qd / qgp * 100
FIMSE
ESCREVAL("Casados:", qc)
ESCREVAL("Solteiros:", qs)
ESCREVAL("Idade média dos viúvos:", mdid)
ESCREVAL("Porcentagem de desquitados:", porc)`],
        ["Pesquisa: leia time (1 Fluminense, 2 Botafogo, 3 Vasco, 4 Flamengo, 5 outros), cidade (1 Rio, 2 Niterói, 3 outras) e salário, até o time zero. Escreva os torcedores de cada time (de 1 a 5), o salário médio dos botafoguenses, a porcentagem de moradores do Rio que torcem para outros times e quantos de Niterói torcem para o Fluminense. Sem ninguém no grupo, escreva 0.", [["1 2 3000 2 1 2000 2 3 4000 5 1 1500 4 1 2500 3 1 1000 0", "1 2 1 1 1 3000 25 1"]], "qt: VETOR[1..5] DE INTEIRO\ntime, cidade, rio, rio_outros, nit_flu, i: INTEIRO\nsal, tsal, mdsal, porc: REAL", `PARA i DE 1 ATE 5 FACA
qt[i] := 0
FIMPARA
rio := 0
rio_outros := 0
nit_flu := 0
tsal := 0
LEIA(time)
ENQUANTO time <> 0 FACA
LEIA(cidade, sal)
qt[time] := qt[time] + 1
SE time = 2 ENTAO
tsal := tsal + sal
FIMSE
SE cidade = 1 ENTAO
rio := rio + 1
SE time = 5 ENTAO
rio_outros := rio_outros + 1
FIMSE
FIMSE
SE (cidade = 2) E (time = 1) ENTAO
nit_flu := nit_flu + 1
FIMSE
LEIA(time)
FIMENQUANTO
ESCREVAL("Fluminense:", qt[1])
ESCREVAL("Botafogo:", qt[2])
ESCREVAL("Vasco:", qt[3])
ESCREVAL("Flamengo:", qt[4])
ESCREVAL("Outros:", qt[5])
mdsal := 0
porc := 0
SE qt[2] > 0 ENTAO
mdsal := tsal / qt[2]
FIMSE
SE rio > 0 ENTAO
porc := rio_outros / rio * 100
FIMSE
ESCREVAL("Salário médio dos botafoguenses:", mdsal)
ESCREVAL("Moradores do Rio com outros times (%):", porc)
ESCREVAL("Fluminense em Niterói:", nit_flu)`],
    ]);

    // ==================== Lista 4 ====================
    const lerMatriz = (tipo) => `PARA l DE 1 ATE 10 FACA
PARA c DE 1 ATE 10 FACA
LEIA(num[l, c])
SE ${tipo} ENTAO
ESCREVAL(num[l, c])
FIMSE
FIMPARA
FIMPARA`;
    const declMatriz = "l, c: INTEIRO\nnum: VETOR[1..10, 1..10] DE INTEIRO";
    lista("L4", "Lista 4: Vetor e matriz", ["vetor"], [
        ["Leia 10 números num vetor e escreva a soma.", [[seq(10), "55"], ["2 2 2 2 2 2 2 2 2 2.5", "20.5"]], "x: INTEIRO\nsoma: REAL\nnum: VETOR[1..10] DE REAL", `soma := 0
PARA x DE 1 ATE 10 FACA
LEIA(num[x])
soma := soma + num[x]
FIMPARA
ESCREVAL("Somatório:", soma)`],
        ["Leia cinco nomes num vetor e depois uma posição, de 1 a 5. Escreva só o nome dessa posição.", [["Ana Bia Caio Duda Enzo 3", "CAIO", "ANA BIA DUDA ENZO"], ["Ana Bia Caio Duda Enzo 5", "ENZO", "ANA BIA CAIO DUDA"]], "x, num: INTEIRO\nnome: VETOR[1..5] DE CARACTERE", `PARA x DE 1 ATE 5 FACA
LEIA(nome[x])
FIMPARA
ESCREVA("Posição: ")
LEIA(num)
ESCREVAL("Nome: ", nome[num])`],
        ["Leia cinco nomes diferentes num vetor e depois um nome a procurar. Escreva a posição dele ou NAO ENCONTRADO.", [["Ana Bia Caio Duda Enzo Duda", "4", "NAO"], ["Ana Bia Caio Duda Enzo Zeca", "NAO ENCONTRADO"]], "x, posicao: INTEIRO\nnome: CARACTERE\nvetnome: VETOR[1..5] DE CARACTERE", `PARA x DE 1 ATE 5 FACA
LEIA(vetnome[x])
FIMPARA
ESCREVA("Nome a procurar: ")
LEIA(nome)
posicao := 0
PARA x DE 1 ATE 5 FACA
SE nome = vetnome[x] ENTAO
posicao := x
FIMSE
FIMPARA
SE posicao > 0 ENTAO
ESCREVAL("Posição:", posicao)
SENAO
ESCREVAL("NAO ENCONTRADO")
FIMSE`],
        ["Leia uma matriz 10 × 10 de inteiros, linha por linha, e escreva só os ímpares.", [[seq(100), seq(50, (i) => 2 * i - 1), "2 50 100"], [seq(100, (i) => -i), seq(50, (i) => 1 - 2 * i), "-2 -100"]], declMatriz, lerMatriz("num[l, c] MOD 2 <> 0")],
        ["Leia uma matriz de ordem 10, linha por linha, e escreva os elementos da diagonal principal.", [[seq(100), seq(10, (i) => 11 * i - 10), "2 50 91"]], declMatriz, lerMatriz("l = c")],
        ["Leia uma matriz de ordem 10, linha por linha, e escreva os elementos da diagonal secundária.", [[seq(100), seq(10, (i) => 9 * i + 1), "1 50 100"]], declMatriz, lerMatriz("l + c = 11")],
        ["Leia os 10 números de um vetor e depois os 10 de outro. Gere um terceiro vetor com a soma, posição por posição, e escreva-o.", [[[...seq(10), ...seq(10, (i) => 10 * i)], seq(10, (i) => 11 * i)]], "x: INTEIRO\nvet1, vet2, soma: VETOR[1..10] DE INTEIRO", `PARA x DE 1 ATE 10 FACA
LEIA(vet1[x])
FIMPARA
PARA x DE 1 ATE 10 FACA
LEIA(vet2[x])
soma[x] := vet1[x] + vet2[x]
FIMPARA
PARA x DE 1 ATE 10 FACA
ESCREVAL("Soma:", soma[x])
FIMPARA`],
    ]);

    // ==================== Lista 5 ====================
    const ler = (v, n) => `PARA i DE 1 ATE ${n} FACA\nLEIA(${v}[i])\nFIMPARA`;
    const V = (n) => `VETOR[1..${n}] DE INTEIRO`;
    const A5 = seq(5, (i) => 10 * i), B5 = seq(5);
    const troca = (f) => { const m = seq(10, (l) => seq(10, (c) => 10 * (l - 1) + c)); f(m); return m.flat(); };
    const M10 = "VETOR[1..10, 1..10] DE INTEIRO";
    const proc3 = (nome, de, para) => `PROCEDIMENTO ${nome}(VAR m: ${M10})
VAR
i, aux: INTEIRO
INICIO
PARA i DE 1 ATE 10 FACA
aux := m[${de}]
m[${de}] := m[${para}]
m[${para}] := aux
FIMPARA
FIMPROCEDIMENTO`;
    const mostra5 = (nome, conta) => `PROCEDIMENTO ${nome}(a, b: ${V(5)})
VAR
i: INTEIRO
INICIO
PARA i DE 1 ATE 5 FACA
ESCREVAL(${conta})
FIMPARA
FIMPROCEDIMENTO`;
    lista("L5", "Lista 5: Modularização", "sub", [
        ["Leia três notas e passe para uma função que calcule a média. Escreva o resultado.", [["7 8 9", "8"], ["5 6 8.5", "6.5"]], `n1, n2, n3: REAL
FUNCAO Media(a, b, c: REAL): REAL
INICIO
RETORNE (a + b + c) / 3
FIMFUNCAO`, `LEIA(n1, n2, n3)
ESCREVAL("Média:", Media(n1, n2, n3))`],
        ["Leia 100 números e, para cada um, use uma função para calcular o dobro. Escreva os dobros.", [[seq(100), seq(100, (i) => 2 * i)]], `x: INTEIRO
num: REAL
FUNCAO Dobro(n: REAL): REAL
INICIO
RETORNE n * 2
FIMFUNCAO`, `PARA x DE 1 ATE 100 FACA
LEIA(num)
ESCREVAL("Dobro:", Dobro(num))
FIMPARA`],
        ["Leia dois números distintos e passe para um procedimento que escreva só o maior.", [["12 35", "35", "12"], ["80 -20", "80", "-20"]], `n1, n2: REAL
PROCEDIMENTO Maior(a, b: REAL)
INICIO
SE a > b ENTAO
ESCREVAL("Maior:", a)
SENAO
ESCREVAL("Maior:", b)
FIMSE
FIMPROCEDIMENTO`, `LEIA(n1, n2)
Maior(n1, n2)`],
        ["Leia o número de um mês do 1º trimestre e passe para um procedimento que escreva o nome: JANEIRO, FEVEREIRO ou MARCO. Outro número: INVALIDO.", [["1", "JANEIRO", "FEVEREIRO MARCO"], ["2", "FEVEREIRO", "JANEIRO MARCO"], ["3", "MARCO", "JANEIRO FEVEREIRO"], ["8", "INVALIDO"]], `mes: INTEIRO
PROCEDIMENTO NomeMes(m: INTEIRO)
INICIO
ESCOLHA m
CASO 1
ESCREVAL("JANEIRO")
CASO 2
ESCREVAL("FEVEREIRO")
CASO 3
ESCREVAL("MARCO")
OUTROCASO
ESCREVAL("INVALIDO")
FIMESCOLHA
FIMPROCEDIMENTO`, `LEIA(mes)
NomeMes(mes)`],
        ["Leia dividendo e divisor, inteiros positivos, e use uma função que conte quantas vezes o divisor cabe no dividendo (17 e 5: 3 vezes). Se o dividendo for menor que o divisor, escreva ALERTA e não chame a função.", [["17 5", "3", "ALERTA"], ["8 8", "1", "ALERTA"], ["3 9", "ALERTA"]], `dividendo, divisor: INTEIRO
FUNCAO Vezes(a, b: INTEIRO): INTEIRO
VAR
cont: INTEIRO
INICIO
cont := 0
ENQUANTO a >= b FACA
a := a - b
cont := cont + 1
FIMENQUANTO
RETORNE cont
FIMFUNCAO`, `LEIA(dividendo, divisor)
SE dividendo >= divisor ENTAO
ESCREVAL("Cabe", Vezes(dividendo, divisor), " vez(es)")
SENAO
ESCREVAL("ALERTA: o dividendo é menor que o divisor")
FIMSE`],
        ["Leia dois vetores de 4 inteiros. Um procedimento recebe os dois e devolve, por referência, o produto interno: a soma dos produtos (1, 2, 3, 4 e 4, 3, 2, 1 dão 4 + 6 + 6 + 4 = 20). Escreva o resultado.", [["1 2 3 4 4 3 2 1", "20"], ["10 0 5 1 2 9 3 7", "42"]], `veta, vetb: ${V(4)}
i, total: INTEIRO
PROCEDIMENTO Produto(a, b: ${V(4)}; VAR soma: INTEIRO)
VAR
k: INTEIRO
INICIO
soma := 0
PARA k DE 1 ATE 4 FACA
soma := soma + a[k] * b[k]
FIMPARA
FIMPROCEDIMENTO`, `${ler("veta", 4)}
${ler("vetb", 4)}
Produto(veta, vetb, total)
ESCREVAL("Produto interno:", total)`],
        ["Leia um vetor de 10 inteiros. Um procedimento recebe o vetor e devolve, por referência, o menor elemento. Escreva-o.", [["50 40 30 12 60 70 80 90 15 20", "12"], ["-1 -2 -3 -4 -5 -6 -7 -8 -9 -30", "-30"]], `v: ${V(10)}
i, menor: INTEIRO
PROCEDIMENTO AchaMenor(a: ${V(10)}; VAR m: INTEIRO)
VAR
k: INTEIRO
INICIO
m := a[1]
PARA k DE 2 ATE 10 FACA
SE a[k] < m ENTAO
m := a[k]
FIMSE
FIMPARA
FIMPROCEDIMENTO`, `${ler("v", 10)}
AchaMenor(v, menor)
ESCREVAL("Menor:", menor)`],
        ["Leia um vetor de 10 inteiros. Um procedimento inverte a ordem dos elementos (o 1º troca com o último, o 2º com o penúltimo…). Escreva o vetor invertido.", [[seq(10, (i) => 10 * i), seq(10, (i) => 110 - 10 * i)]], `v: ${V(10)}
i: INTEIRO
PROCEDIMENTO Inverte(VAR a: ${V(10)})
VAR
k, aux: INTEIRO
INICIO
PARA k DE 1 ATE 5 FACA
aux := a[k]
a[k] := a[11 - k]
a[11 - k] := aux
FIMPARA
FIMPROCEDIMENTO`, `${ler("v", 10)}
Inverte(v)
PARA i DE 1 ATE 10 FACA
ESCREVA(v[i])
FIMPARA`],
        ["Leia uma frase (até 100 letras) e uma letra. Guarde a frase num vetor, uma letra por posição, e use uma função que troque cada ocorrência da letra por * e devolva quantas trocou. Escreva a frase nova e o total.", [[["banana da terra", "a"], "5", "BANANA"], [["algoritmo", "o"], "2", "ALGORITMO"], [["casa", "x"], "CASA 0"]], `frase, letra: CARACTERE
v: VETOR[1..100] DE CARACTERE
i, total: INTEIRO
FUNCAO Retira(VAR a: VETOR[1..100] DE CARACTERE; x: CARACTERE): INTEIRO
VAR
k, cont: INTEIRO
INICIO
cont := 0
PARA k DE 1 ATE 100 FACA
SE a[k] = x ENTAO
a[k] := "*"
cont := cont + 1
FIMSE
FIMPARA
RETORNE cont
FIMFUNCAO`, `LEIA(frase)
LEIA(letra)
PARA i DE 1 ATE COMPR(frase) FACA
v[i] := COPIA(frase, i, 1)
FIMPARA
total := Retira(v, letra)
PARA i DE 1 ATE COMPR(frase) FACA
ESCREVA(v[i])
FIMPARA
ESCREVAL("")
ESCREVAL("Total:", total)`],
        ["Leia um vetor de 10 inteiros e use uma função que verifique a ordem. Escreva CRESCENTE, DECRESCENTE ou DESORDENADO.", [[seq(10), "CRESCENTE", "DECRESCENTE DESORDENADO"], [seq(10, (i) => 20 - i), "DECRESCENTE", "CRESCENTE DESORDENADO"], ["1 2 3 4 5 6 7 8 10 9", "DESORDENADO", "CRESCENTE DECRESCENTE"]], `v: ${V(10)}
i: INTEIRO
FUNCAO Ordem(a: ${V(10)}): CARACTERE
VAR
k, sobe, desce: INTEIRO
INICIO
sobe := 0
desce := 0
PARA k DE 1 ATE 9 FACA
SE a[k] < a[k + 1] ENTAO
sobe := sobe + 1
FIMSE
SE a[k] > a[k + 1] ENTAO
desce := desce + 1
FIMSE
FIMPARA
SE desce = 0 ENTAO
RETORNE "CRESCENTE"
FIMSE
SE sobe = 0 ENTAO
RETORNE "DECRESCENTE"
FIMSE
RETORNE "DESORDENADO"
FIMFUNCAO`, `${ler("v", 10)}
ESCREVAL(Ordem(v))`],
        ["Leia um vetor de 10 inteiros. Um procedimento recebe o vetor e escreve os valores em ordem crescente.", [["50 10 40 20 30 90 70 60 80 100", seq(10, (i) => 10 * i)]], `v: ${V(10)}
i: INTEIRO
PROCEDIMENTO Ordena(a: ${V(10)})
VAR
k, j, aux: INTEIRO
INICIO
PARA k DE 1 ATE 9 FACA
PARA j DE 1 ATE 10 - k FACA
SE a[j] > a[j + 1] ENTAO
aux := a[j]
a[j] := a[j + 1]
a[j + 1] := aux
FIMSE
FIMPARA
FIMPARA
PARA k DE 1 ATE 10 FACA
ESCREVA(a[k])
FIMPARA
FIMPROCEDIMENTO`, `${ler("v", 10)}
Ordena(v)`],
        ["Leia dois vetores de 5 inteiros e uma opção: 1 imprime os vetores, 2 soma, 3 subtrai (o 1º menos o 2º). Cada opção chama um procedimento. Outra opção: INVALIDA.", [[[...A5, ...B5, 1], [...A5, ...B5]], [[...A5, ...B5, 2], seq(5, (i) => 11 * i)], [[...A5, ...B5, 3], seq(5, (i) => 9 * i)], [[...A5, ...B5, 7], "INVALIDA"]], `v1, v2: ${V(5)}
i, opcao: INTEIRO
PROCEDIMENTO Imprime(a, b: ${V(5)})
VAR
i: INTEIRO
INICIO
PARA i DE 1 ATE 5 FACA
ESCREVA(a[i])
FIMPARA
ESCREVAL("")
PARA i DE 1 ATE 5 FACA
ESCREVA(b[i])
FIMPARA
FIMPROCEDIMENTO
${mostra5("Soma", "a[i] + b[i]")}
${mostra5("Subtrai", "a[i] - b[i]")}`, `${ler("v1", 5)}
${ler("v2", 5)}
ESCREVAL("Opção: imprimir, somar ou subtrair?")
LEIA(opcao)
ESCOLHA opcao
CASO 1
Imprime(v1, v2)
CASO 2
Soma(v1, v2)
CASO 3
Subtrai(v1, v2)
OUTROCASO
ESCREVAL("Opção INVALIDA")
FIMESCOLHA`],
        ["Leia uma matriz 3 × 5 de inteiros, linha por linha. Um procedimento gera e escreve um vetor de 3 posições com a soma de cada linha.", [[seq(15), "15 40 65"]], `m: VETOR[1..3, 1..5] DE INTEIRO
l, c: INTEIRO
PROCEDIMENTO SomaLinhas(a: VETOR[1..3, 1..5] DE INTEIRO)
VAR
s: ${V(3)}
i, j: INTEIRO
INICIO
PARA i DE 1 ATE 3 FACA
s[i] := 0
PARA j DE 1 ATE 5 FACA
s[i] := s[i] + a[i, j]
FIMPARA
FIMPARA
PARA i DE 1 ATE 3 FACA
ESCREVAL("Soma:", s[i])
FIMPARA
FIMPROCEDIMENTO`, `PARA l DE 1 ATE 3 FACA
PARA c DE 1 ATE 5 FACA
LEIA(m[l, c])
FIMPARA
FIMPARA
SomaLinhas(m)`],
        ["Salão: uma matriz 5 × 3 guarda, para cada uma das 5 manicures, os atendimentos de pés (10 reais), mãos (15) e podologia (30). Cada uma recebe 50% do que faturou. Leia a matriz e passe para um procedimento que escreva quanto cada uma vai receber.", [["10 4 2 0 0 1 1 1 1 2 0 0 0 2 0", "110 15 27.5 10 15"]], `m: VETOR[1..5, 1..3] DE INTEIRO
l, c: INTEIRO
PROCEDIMENTO Pagamento(q: VETOR[1..5, 1..3] DE INTEIRO)
VAR
i: INTEIRO
valor: REAL
INICIO
PARA i DE 1 ATE 5 FACA
valor := q[i, 1] * 10 + q[i, 2] * 15 + q[i, 3] * 30
ESCREVAL("Vai receber:", valor * 0.5)
FIMPARA
FIMPROCEDIMENTO`, `PARA l DE 1 ATE 5 FACA
PARA c DE 1 ATE 3 FACA
LEIA(m[l, c])
FIMPARA
FIMPARA
Pagamento(m)`],
        ["Leia uma matriz inteira de ordem 10, linha por linha, e uma opção: 1 troca a 2ª linha pela 8ª, 2 troca a 4ª coluna pela 10ª, 3 troca a diagonal principal pela secundária (na mesma linha). Cada opção chama um subalgoritmo que recebe a matriz por referência. Escreva a matriz modificada. Outra opção: INVALIDA.", [
            [[...seq(100), 1], troca((m) => { [m[1], m[7]] = [m[7], m[1]]; })],
            [[...seq(100), 2], troca((m) => m.forEach((l) => { [l[3], l[9]] = [l[9], l[3]]; }))],
            [[...seq(100), 3], troca((m) => m.forEach((l, i) => { [l[i], l[9 - i]] = [l[9 - i], l[i]]; }))],
            [[...seq(100), 9], "INVALIDA"]], `mat: ${M10}
l, c, opcao: INTEIRO
${proc3("TrocaLinhas", "2, i", "8, i")}
${proc3("TrocaColunas", "i, 4", "i, 10")}
${proc3("TrocaDiagonais", "i, i", "i, 11 - i")}`, `PARA l DE 1 ATE 10 FACA
PARA c DE 1 ATE 10 FACA
LEIA(mat[l, c])
FIMPARA
FIMPARA
LEIA(opcao)
ESCOLHA opcao
CASO 1
TrocaLinhas(mat)
CASO 2
TrocaColunas(mat)
CASO 3
TrocaDiagonais(mat)
OUTROCASO
ESCREVAL("Opção INVALIDA")
FIMESCOLHA
SE (opcao >= 1) E (opcao <= 3) ENTAO
PARA l DE 1 ATE 10 FACA
PARA c DE 1 ATE 10 FACA
ESCREVA(mat[l, c]:4)
FIMPARA
ESCREVAL("")
FIMPARA
FIMSE`],
    ]);

    // ==================== Revisão (a questão 1, de teste de mesa, está no capítulo "Revisão resolvida") ====================
    lista("AV1", "Revisão para a prova (AV1)", [], [
        ["Leia o total de eleitores de um município e o número de votos nulos. Escreva o percentual de nulos e VALIDA ou INVALIDA (mais de 50% de nulos). A regra vale só para o exercício: na vida real, votos nulos não anulam a eleição.", [["1000 400", "40 VALIDA", "INVALIDA"], ["1000 600", "60 INVALIDA", "VALIDA"], ["1000 500", "50 VALIDA", "INVALIDA"]], "eleitores, nulos, perc: REAL", `ESCREVA("Eleitores: ")
LEIA(eleitores)
ESCREVA("Votos nulos: ")
LEIA(nulos)
perc := nulos / eleitores * 100
ESCREVAL("Percentual de nulos:", perc)
SE perc > 50 ENTAO
ESCREVAL("Eleição INVALIDA")
SENAO
ESCREVAL("Eleição VALIDA")
FIMSE`],
        ["Posto: o litro do álcool custa 3.00, com desconto de 3% até 20 litros e de 5% acima; o da gasolina custa 4.00, com 4% até 20 litros e 6% acima. Leia os litros e o tipo (A ou G) e escreva o valor a pagar.", [["20 A", "58.2"], ["30 A", "85.5"], ["20 G", "76.8"], ["30 G", "112.8"]], "litros, preco, desc: REAL\ntipo: CARACTERE", `ESCREVA("Litros: ")
LEIA(litros)
ESCREVA("Tipo (A ou G): ")
LEIA(tipo)
SE tipo = "A" ENTAO
preco := 3
SE litros <= 20 ENTAO
desc := 0.03
SENAO
desc := 0.05
FIMSE
SENAO
preco := 4
SE litros <= 20 ENTAO
desc := 0.04
SENAO
desc := 0.06
FIMSE
FIMSE
ESCREVAL("A pagar:", litros * preco * (1 - desc):8:2)`],
        ["Quitanda: o morango custa 2.50 o quilo até 5 kg e 2.20 acima; a maçã, 1.80 até 5 kg e 1.50 acima. Com mais de 8 kg no total ou compra acima de 25.00, há 10% de desconto. Leia os quilos de morango e de maçã e escreva o valor a pagar.", [["2 3", "10.4"], ["5 3", "17.9"], ["6 3", "16.74"], ["10 10", "33.3"]], "morango, maca, total: REAL", `ESCREVA("Quilos de morango: ")
LEIA(morango)
ESCREVA("Quilos de maçã: ")
LEIA(maca)
SE morango <= 5 ENTAO
total := morango * 2.5
SENAO
total := morango * 2.2
FIMSE
SE maca <= 5 ENTAO
total := total + maca * 1.8
SENAO
total := total + maca * 1.5
FIMSE
SE (morango + maca > 8) OU (total > 25) ENTAO
total := total * 0.9
FIMSE
ESCREVAL("A pagar:", total:8:2)`],
    ]);
    globalThis.MATHACS_ALG.LISTAS = LISTAS;
})();
