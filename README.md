# ➕ MathAcs — Matemática e Conversões

Calculadora científica, razão, proporção e regra de três, equação do 2º grau, sistemas lineares, interpolação, estatística, probabilidade,
matemática financeira, eletricidade básica, bases numéricas, lógica proposicional e conversões de unidades, feito com **JavaScript, HTML e CSS puros**, sem frameworks e sem instalação. Reúne a parte
matemática do programa **n7** (Delphi, versão 1.50, 21/03/2006, Salvador-BA) e a interpolação por
diferenças divididas e os exercícios de estatística (planilhas de 2013), com o mesmo visual de menu do [SSena](https://github.com/antoninocs1/SSena):
menu lateral, tema claro/escuro, PWA e modo offline.

**Versão 1.019**

## Ferramentas

| Ferramenta | O que faz |
| --- | --- |
| Calculadora científica | Expressões com parênteses, potências, raízes, log/ln, trigonometria (graus/radianos), n!, mdc/mmc, memória, Ans e histórico |
| Operações (a e b) | Todas as contas com dois números de uma vez (as do n7: +, −, ×, ÷, elevado a, % de, raiz, 1/x elevado a, div, mod) e MDC/MMC com Euclides, log, porcentagens e médias |
| Razão, proporção e regra de três | Razão simplificada (decimal, %, inversa); proporção a/b = c/d (acha o termo ou verifica); média e terceira proporcional; dois números pela razão e soma/diferença/produto; regra de três simples e composta (até 4 grandezas além da procurada) com a tabela das setas; divisão em partes direta/inversamente proporcionais (um ou dois critérios) e regra de sociedade — com passo a passo e frações exatas |
| Equação do 2º grau | Pelos coeficientes ou pelas raízes, Δ, raízes exatas/irracionais/complexas, soma e produto, vértice, formas canônica e fatorada, biquadrada e gráfico |
| Sistemas lineares | 2 a 8 incógnitas com frações exatas; método prático, Gauss, Gauss-Jordan e Cramer com passo a passo; SPD/SPI/SI, determinante e verificação |
| Interpolação (Newton) | 2 a 15 pontos, tabela de diferenças divididas, polinômio de Newton e expandido, vários x, conferência por Lagrange e gráfico |
| Estatística descritiva | Dados brutos ou tabela pronta: rol, distribuição de frequências (Sturges, por classes ou por valores), histograma e polígono, médias (aritmética, geométrica, harmônica), mediana, moda (Czuber), quartis, variâncias e desvios (amostral e populacional), DAM, CV, assimetria, curtose, regra empírica, IC 95%, Cp/Cpk e comparação de grupos pelo CV |
| Correlação e regressão | Pearson r, r², teste t, retas y(x) e x(y) por mínimos quadrados, previsão, tabela de somas e gráfico de dispersão |
| Probabilidade | Normal (P(X < a), > a, entre, inversa, intervalo central) com a área no gráfico, garantia e lucro esperado, binomial, Poisson e análise combinatória exata (BigInt) |
| Matemática financeira | Juros simples e compostos (qualquer incógnita), taxas equivalente/proporcional/nominal/real, descontos, prestações (PMT, PV, FV, n, taxa), Price e SAC, VPL, TIR e payback |
| Eletricidade básica | Lei de Ohm e potência (com duas grandezas calcula as outras), associação de resistores e capacitores com divisor de tensão, código de cores (nos dois sentidos), consumo em kWh e custo, múltiplos e submúltiplos |
| Bases numéricas | Decimal, hexadecimal, octal, binário e bases 2–36, com frações (dízimas), números enormes, quadro de bits em complemento de 2, passo a passo, operações bit a bit e aritmética de ponto flutuante F(β, t, m, M): normalização, arredondamento/truncamento, overflow/underflow, erros absoluto e relativo e palavra de bits do modelo hipotético (nos dois sentidos) |
| Lógica proposicional | Tabela-verdade com colunas intermediárias, tautologia/contradição/contingência, negação por De Morgan, contrapositiva, forma normal disjuntiva e simplificada, valor lógico passo a passo, equivalência e implicação entre duas proposições, validade de argumentos (premissas ⊢ conclusão, com o método do fluxograma), circuitos com interruptores e portas lógicas (NOT, AND, OR, NAND, NOR, XOR; soma de produtos e simplificação por Quine-McCluskey, a partir de expressão ou tabela) e quantificadores ∀, ∃, ∃! em universo finito (conjunto-verdade, contraexemplo e negação) |
| Algoritmos (Portugol) | Laboratório no estilo VisuAlg: executa tudo ou passo a passo, mostra as variáveis, monta o teste de mesa e explica os erros |
| Laboratório SQL | Oito bancos de exemplo em memória, com a estrutura das tabelas, consultas e alterações, e script para o MySQL |
| Conversões | Temperatura (°C, °F, K, °Ra, °Ré — as do n7), comprimento, área (alqueires), volume, massa, tempo, velocidade, pressão, energia, potência, ângulo e dados |

Todos os tutoriais têm o botão **Salvar em PDF** e o botão **Salvar em Markdown** (arquivo `.md` com índice, tabelas e código).

Mais: **Tutoriais** de Matemática, de Estatística e Probabilidade, de Matemática Financeira, de Razão, Proporção e Regra de Três, de Eletricidade Básica e de Lógica (teoria, fórmulas, exemplos e exercícios resolvidos), **Tutorial de Redação** para Enem e concursos (método em 8 passos, conectivos, proposta de intervenção, redação comentada e esquema-resumo interativo), **Tutorial de Metodologia Ágil** com Scrum (valores, papéis, fases, artefatos, cerimônias, histórias, Planning Poker e métricas, com planejador de Sprint e gerador de histórias), **Tutorial de Análise e Projeto de Sistemas** (engenharia de software, modelos de processo, RUP, requisitos, técnicas de levantamento, análise essencial, UML e os diagramas de casos de uso, classes, objetos, pacotes, componentes, implantação, sequência, comunicação, atividades e estados, com um sistema de matrícula real como exemplo, testes e manutenção, com exercício de classificar requisitos e gerador de caso de uso), **Tutorial de Banco de Dados e SQL** (modelo relacional, normalização, álgebra relacional, DDL, DML, consultas, junções, subconsultas, visões, permissões, gatilhos e procedimentos, com exercícios corrigidos e laboratório SQL offline), **Sobre**, **Nos apoie** (PIX)

Trilha de computação: **Algoritmos e Lógica de Programação** (Portugol no estilo VisuAlg, com interpretador passo a passo, teste de mesa automático, 22 exercícios, mais 85 das listas do curso, com correção, e laboratório), **Programação Orientada a Objetos** (quatro pilares, interfaces, composição, SOLID, padrões, testes, projeto, quadro-resumo e exercícios, com cada exemplo em Java, Kotlin, JavaScript e Python), **Java** (da sintaxe a coleções, exceções, arquivos e threads, com dois projetos e exercícios), **Desenvolvimento Web** (HTML semântico, formulários, CSS, cores e contraste, caixa, Flexbox, Grid, responsivo, Bootstrap e JavaScript na página, com laboratório de páginas, conversor de cores, calculadora de especificidade, projeto e exercícios), **JavaScript** (da sintaxe a promessas, DOM e eventos, com laboratório que roda os exemplos, projeto e exercícios), **Python** (da sintaxe a arquivos, classes, geradores, testes e SQLite, com projeto e exercícios), **Banco de Dados e SQL**, **Modelagem e Normalização** (oito casos resolvidos e analisador de formas normais), **Álgebra Relacional** (calculadora com passo a passo e otimização de consultas), **Transações e Concorrência** (analisador de escalonamentos), **Estudos de Caso em SQL** (sete bancos e 43 exercícios corrigidos), **Arquitetura de Computadores** (portas lógicas e simulador de CPU) e **API REST com Kotlin** (Spring Boot).
e **Outros apps** (SSena, PCF, DinoGames e EvangLar).

## Do n7 em Delphi para a web

- A sinalização e as telecomunicações do n7 ficaram de fora; foi aproveitada a parte matemática.
- **Correção:** o n7 calculava as raízes como `(-b ± sqrt(Delta))/2*a` (divide por 2 e *multiplica* por a);
  aqui é (−b ± √Δ)/(2a).
- O kelvin aparece como **K** (sem “°”).
- Os campos ficam salvos no navegador.

## Como rodar localmente

```bash
npm start          # ou: node server.js
# abra http://localhost:8080
```

Não há dependências para instalar — o `server.js` usa só o Node.js. Por segurança, ele só atende o próprio computador; para testar no
celular, na mesma rede, defina a variável de ambiente `HOST=0.0.0.0`. O `index.html` também abre direto, com dois cliques.

## Testes

```bash
npm test           # Node 22 ou mais novo
```

Conferem os números exatos, as 16 ferramentas com resultados conhecidos, o PDF e o Markdown dos tutoriais, o gabarito de todos os exercícios (SQL, álgebra relacional e Portugol),
o servidor local e a organização dos arquivos: ids, links internos, lista do modo offline e versão.

## Nova versão

```bash
npm run versao            # 1.000 -> 1.001 (ou: npm run versao -- 1.100)
```

Atualiza a versão do rodapé (`hub/hub.js`), o cache do PWA (`sw.js`), os `?v=` dos arquivos, este README e o `package.json`.
Os ícones PNG do PWA são gerados por `npm run icones` (Python com Pillow), com o mesmo desenho de `assets/mathacs.svg`.

## Publicar (GitHub Pages)

Todos os caminhos são relativos: ative em *Settings → Pages → Deploy from a branch → main / (root)*
e o app fica em `https://antoninocs1.github.io/MathAcs/`.

## Visitantes (Flag Counter)

O cartão **Visitantes** da tela inicial junta o contador de acessos e o quadro de visitantes por país. Os dois só
aparecem e só contam no site publicado. O contador do MathAcs é o [Y09x](https://info.flagcounter.com/Y09x). Para trocar,
ponha o servidor e o código do novo em `FLAG_COUNTER`, no `hub/hub.js` (`"s05/Y09x"`). Vazio, o quadro não aparece.

## Estrutura

```
index.html             # app: menu, início, sobre, nos apoie
ferramentas/           # campos e botões das 16 ferramentas, um arquivo por página, carregado só ao abrir
tutoriais/             # texto dos 22 tutoriais, um arquivo por página, carregado só ao abrir
hub/hub.css            # estilos do menu (modelo SSena/DinoGames)
hub/mathacs.css        # estilos das ferramentas (calculadora, matrizes, gráficos, bits…)
hub/impressao.css      # folha impressa e PDF
hub/hub.js             # menu, páginas, tema, PWA, versão e contador de acessos
hub/carregador.js      # busca o texto das ferramentas e dos tutoriais e liga as partes interativas
hub/icons.js           # ícones SVG e o logo
hub/numeros.js         # frações exatas (BigInt), leitura/formatação pt-BR, gráfico SVG, campos salvos, cartões e abas
hub/calculadora.js     # calculadora científica (analisador de expressões, sem eval)
hub/operacoes.js       # operações com a e b
hub/regra3.js          # razão, proporção, regra de três simples e composta e divisão proporcional
hub/equacao.js         # equação do 2º grau e biquadrada
hub/sistemas.js        # sistemas lineares
hub/interpolacao.js    # interpolação de Newton
hub/estatistica.js     # estatística descritiva e funções estatísticas comuns (normal, t, histograma)
hub/correlacao.js      # correlação e regressão linear
hub/probabilidade.js   # normal, garantia, binomial, Poisson e combinatória
hub/financeira.js      # matemática financeira
hub/eletricidade.js    # eletricidade básica
hub/redacao.js         # esquema-resumo interativo do tutorial de redação
hub/agil.js            # planejador de Sprint e gerador de histórias do tutorial de metodologia ágil
hub/analise.js         # exercício de requisitos e gerador de caso de uso do tutorial de análise de sistemas
hub/web.js             # calculadora de especificidade, conversor de cores e laboratório de páginas do tutorial de desenvolvimento web
hub/recolher.js        # grupos do menu e da tela inicial que abrem e fecham; busca dentro de cada tutorial
hub/sqlmini.js         # mini-interpretador SQL em memória e banco de exemplo
hub/banco.js           # exemplos executáveis, exercícios corrigidos e laboratório do tutorial de banco de dados
hub/casos.js           # sete bancos, exercícios e scripts MySQL dos estudos de caso
hub/algebra.js         # calculadora de álgebra relacional com passo a passo
hub/modelagem.js       # analisador de dependências funcionais e formas normais
hub/transacoes.js      # analisador de escalonamentos e simulação de bloqueios
hub/arquitetura.js     # portas lógicas interativas e simulador de CPU
hub/portugol.js        # interpretador de Portugol (VisuAlg) passo a passo, com o teste de mesa
hub/listas.js          # listas de exercícios do curso, com casos de teste e soluções
hub/algoritmos.js      # exemplos executáveis, exercícios corrigidos e laboratório do tutorial de algoritmos
hub/tutoriais.js       # cores de código, botão de copiar e “anterior/próximo” dos tutoriais
hub/pdf.js             # botão “Salvar em PDF” dos tutoriais
hub/bases.js           # bases numéricas e bits
hub/logica.js          # lógica proposicional (tabela-verdade, valoração, equivalência, argumentos, circuitos, quantificadores)
hub/pontoflutuante.js  # aritmética de ponto flutuante F(β, t, m, M) e erros de arredondamento
hub/conversoes.js      # conversões de unidades
assets/                # logo, ícones do PWA e logos dos outros apps
scripts/               # bump-version.js e gen-icons.py
tests/                 # testes automáticos (npm test)
sw.js                  # service worker (offline)
```

Autor: **Antonino Costa da Silva** · Salvador-BA
