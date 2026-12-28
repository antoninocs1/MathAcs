// Tutorial de Estudos de Caso em SQL: sete bancos de exemplo, exercícios corrigidos, laboratório e script MySQL.
// Usa o interpretador de hub/sqlmini.js e as peças de hub/banco.js.
(() => {
    const SQL = globalThis.MATHACS_SQL;
    const N = "número", T = "texto";
    const ID = "INT AUTO_INCREMENT", TXT = (n) => `VARCHAR(${n})`, DIN = "DECIMAL(10,2)", QUANDO = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP";
    // Colunas: [nome, tipo no interpretador, tipo no MySQL]. As tabelas estão na ordem em que devem ser criadas.

    const pedidos = {
        clientes: {
            cols: [["id_cliente", N, ID], ["nome", T, TXT(255)], ["email", T, TXT(255)], ["telefone", T, TXT(20)], ["endereco", T, "TEXT"], ["data_cadastro", T, QUANDO]],
            pk: ["id_cliente"], auto: true, obrigatorias: ["nome", "email"], unicas: ["email"], fks: [],
            linhas: [
                [1, "Ana Lima", "ana@exemplo.com", "7190000-0001", "Rua A, 10", "2024-11-02 10:00:00"],
                [2, "Bruno Reis", "bruno@exemplo.com", "7190000-0002", "Rua B, 20", "2024-12-15 14:30:00"],
                [3, "Carla Dias", "carla@exemplo.com", null, "Rua C, 30", "2025-01-20 08:45:00"],
                [4, "Davi Melo", "davi@exemplo.com", "7190000-0004", null, "2025-02-01 19:10:00"],
            ],
        },
        produtos: {
            cols: [["id_produto", N, ID], ["nome", T, TXT(255)], ["preco", N, DIN], ["descricao", T, "TEXT"]],
            pk: ["id_produto"], auto: true, obrigatorias: ["nome", "preco"], fks: [],
            linhas: [[1, "Notebook", 3200, "15 polegadas"], [2, "Mouse", 60, "Sem fio"], [3, "Teclado", 150, null], [4, "Monitor", 900, "24 polegadas"], [5, "Webcam", 250, "Full HD"]],
        },
        pedidos: {
            cols: [["id_pedido", N, ID], ["id_cliente", N, "INT"], ["data_pedido", T, QUANDO], ["total", N, DIN], ["status", T, TXT(50)]],
            pk: ["id_pedido"], auto: true, obrigatorias: ["total", "status"], fks: [["id_cliente", "clientes", "id_cliente"]],
            linhas: [
                [1, 1, "2025-01-10 09:15:00", 3320, "Concluído"],
                [2, 2, "2025-01-31 16:40:00", 150, "Enviado"],
                [3, 1, "2025-02-05 11:20:00", 900, "Em Processamento"],
                [4, 3, "2025-02-12 13:05:00", 210, "Aguardando Pagamento"],
                [5, null, "2025-02-20 17:55:00", 60, "Concluído"],
                [6, 2, "2025-03-01 08:30:00", 0, "Aguardando Pagamento"],
            ],
        },
        itens_pedido: {
            cols: [["id_item", N, ID], ["id_pedido", N, "INT"], ["id_produto", N, "INT"], ["quantidade", N, "INT"], ["subtotal", N, DIN]],
            pk: ["id_item"], auto: true, obrigatorias: ["quantidade", "subtotal"], fks: [["id_pedido", "pedidos", "id_pedido"], ["id_produto", "produtos", "id_produto"]],
            linhas: [[1, 1, 1, 1, 3200], [2, 1, 2, 2, 120], [3, 2, 3, 1, 150], [4, 3, 4, 1, 900], [5, 4, 2, 1, 60], [6, 4, 3, 1, 150], [7, 5, 2, 1, 60]],
        },
    };

    const METODOS = ["Cartão", "Boleto", "Pix"];
    const loja = {
        clientes: {
            cols: [["id_cliente", N, ID], ["nome", T, TXT(100)], ["email", T, TXT(150)], ["telefone", T, TXT(20)], ["data_cadastro", T, QUANDO]],
            pk: ["id_cliente"], auto: true, obrigatorias: ["nome", "email"], unicas: ["email"], fks: [],
            linhas: [
                [1, "Maria Souza", "maria@email.com", "7199999-0001", "2025-01-05 10:00:00"],
                [2, "João Silva", "joao@email.com", "7199999-0002", "2025-01-08 15:20:00"],
                [3, "Rita Campos", "rita@email.com", null, "2025-02-11 09:40:00"],
            ],
        },
        enderecos: {
            cols: [["id_endereco", N, ID], ["id_cliente", N, "INT"], ["rua", T, TXT(150)], ["cidade", T, TXT(100)], ["estado", T, TXT(50)], ["cep", T, TXT(15)]],
            pk: ["id_endereco"], auto: true, obrigatorias: ["rua", "cidade", "estado", "cep"], fks: [["id_cliente", "clientes", "id_cliente"]],
            linhas: [[1, 1, "Rua das Flores, 123", "Salvador", "BA", "40000-000"], [2, 2, "Av. Central, 456", "Feira de Santana", "BA", "44000-000"], [3, 1, "Rua do Porto, 77", "Lauro de Freitas", "BA", "42700-000"]],
        },
        categorias: {
            cols: [["id_categoria", N, ID], ["nome_categoria", T, TXT(100)]],
            pk: ["id_categoria"], auto: true, obrigatorias: ["nome_categoria"], fks: [],
            linhas: [[1, "Eletrônicos"], [2, "Roupas"], [3, "Livros"]],
        },
        produtos: {
            cols: [["id_produto", N, ID], ["nome", T, TXT(150)], ["preco", N, DIN], ["estoque", N, "INT"], ["id_categoria", N, "INT"]],
            pk: ["id_produto"], auto: true, obrigatorias: ["nome", "preco", "estoque"], fks: [["id_categoria", "categorias", "id_categoria"]],
            linhas: [[1, "Smartphone Samsung", 1500, 10, 1], [2, "Camisa Polo", 80, 50, 2], [3, "Livro de MySQL", 45.9, 30, 3], [4, "Fone Bluetooth", 200, 5, 1]],
        },
        pedidos: {
            cols: [["id_pedido", N, ID], ["id_cliente", N, "INT"], ["data_pedido", T, QUANDO], ["status", T, null]],
            pk: ["id_pedido"], auto: true, obrigatorias: [], fks: [["id_cliente", "clientes", "id_cliente"]],
            valores: { status: ["Pendente", "Pago", "Enviado", "Concluído", "Cancelado"] }, padrao: { status: "Pendente" },
            linhas: [[1, 1, "2025-03-02 10:12:00", "Pago"], [2, 2, "2025-03-04 18:03:00", "Pendente"], [3, 1, "2025-04-10 09:30:00", "Enviado"]],
        },
        itens_pedido: {
            cols: [["id_item", N, ID], ["id_pedido", N, "INT"], ["id_produto", N, "INT"], ["quantidade", N, "INT"], ["subtotal", N, DIN]],
            pk: ["id_item"], auto: true, obrigatorias: ["quantidade", "subtotal"], fks: [["id_pedido", "pedidos", "id_pedido"], ["id_produto", "produtos", "id_produto"]],
            linhas: [[1, 1, 1, 1, 1500], [2, 1, 3, 2, 91.8], [3, 2, 2, 3, 240], [4, 3, 2, 1, 80]],
        },
        pagamentos: {
            cols: [["id_pagamento", N, ID], ["id_pedido", N, "INT"], ["valor_pago", N, DIN], ["metodo", T, null], ["data_pagamento", T, QUANDO]],
            pk: ["id_pagamento"], auto: true, obrigatorias: ["valor_pago", "metodo"], fks: [["id_pedido", "pedidos", "id_pedido"]], valores: { metodo: METODOS },
            linhas: [[1, 1, 1591.8, "Cartão", "2025-03-02 10:15:00"], [2, 3, 50, "Pix", "2025-04-10 09:31:00"], [3, 3, 30, "Cartão", "2025-04-10 09:33:00"]],
        },
        log_estoque: {
            cols: [["id_log", N, ID], ["id_produto", N, "INT"], ["estoque_antigo", N, "INT"], ["estoque_novo", N, "INT"], ["tipo_operacao", T, null], ["data_alteracao", T, QUANDO], ["usuario", T, TXT(100)]],
            pk: ["id_log"], auto: true, obrigatorias: ["tipo_operacao"], fks: [], valores: { tipo_operacao: ["AUMENTO", "REDUCAO"] },
            linhas: [],
        },
    };

    const hospital = {
        pacientes: {
            cols: [["id_paciente", N, ID], ["nome", T, TXT(100)], ["data_nascimento", T, "DATE"], ["telefone", T, TXT(20)], ["email", T, TXT(100)]],
            pk: ["id_paciente"], auto: true, obrigatorias: [], fks: [],
            linhas: [[1, "Maria Silva", "1985-05-10", "11999999999", "maria@exemplo.com"], [2, "João Souza", "1990-08-20", "11888888888", "joao@exemplo.com"], [3, "Paula Nunes", "2001-12-03", null, "paula@exemplo.com"]],
        },
        medicos: {
            cols: [["id_medico", N, ID], ["nome", T, TXT(100)], ["crm", T, TXT(20)], ["especialidade", T, TXT(100)]],
            pk: ["id_medico"], auto: true, obrigatorias: [], unicas: ["crm"], fks: [],
            linhas: [[1, "Dr. Carlos Pereira", "CRM1234", "Cardiologia"], [2, "Dra. Fernanda Lima", "CRM5678", "Clínica Geral"], [3, "Dr. Hugo Matos", "CRM9012", "Ortopedia"]],
        },
        especialidades: {
            cols: [["id_especialidade", N, ID], ["nome_especialidade", T, TXT(100)]],
            pk: ["id_especialidade"], auto: true, obrigatorias: [], fks: [],
            linhas: [[1, "Cardiologia"], [2, "Clínica Geral"]],
        },
        consultas: {
            cols: [["id_consulta", N, ID], ["id_paciente", N, "INT"], ["id_medico", N, "INT"], ["data_consulta", T, "DATETIME"]],
            pk: ["id_consulta"], auto: true, obrigatorias: [], fks: [["id_paciente", "pacientes", "id_paciente"], ["id_medico", "medicos", "id_medico"]],
            linhas: [[1, 1, 1, "2025-08-20 09:00:00"], [2, 2, 2, "2025-08-21 14:00:00"], [3, 1, 2, "2025-09-02 10:30:00"]],
        },
        exames: {
            cols: [["id_exame", N, ID], ["id_consulta", N, "INT"], ["tipo_exame", T, TXT(100)], ["resultado", T, "TEXT"]],
            pk: ["id_exame"], auto: true, obrigatorias: [], fks: [["id_consulta", "consultas", "id_consulta"]],
            linhas: [[1, 1, "Eletrocardiograma", "Normal"], [2, 2, "Hemograma", "Anemia leve"]],
        },
        internacoes: {
            cols: [["id_internacao", N, ID], ["id_paciente", N, "INT"], ["data_internacao", T, "DATE"], ["data_alta", T, "DATE"]],
            pk: ["id_internacao"], auto: true, obrigatorias: [], fks: [["id_paciente", "pacientes", "id_paciente"]],
            linhas: [[1, 1, "2025-08-15", "2025-08-18"], [2, 2, "2025-08-22", null]],
        },
        quartos: {
            cols: [["id_quarto", N, ID], ["numero", N, "INT"], ["tipo", T, TXT(50)], ["status", T, TXT(20)]],
            pk: ["id_quarto"], auto: true, obrigatorias: [], unicas: ["numero"], fks: [],
            linhas: [[1, 101, "Individual", "Ocupado"], [2, 102, "Duplo", "Livre"]],
        },
        enfermarias: {
            cols: [["id_enfermaria", N, ID], ["nome", T, TXT(100)], ["capacidade", N, "INT"]],
            pk: ["id_enfermaria"], auto: true, obrigatorias: [], fks: [],
            linhas: [[1, "Enfermaria A", 10], [2, "Enfermaria B", 20]],
        },
        prescricoes: {
            cols: [["id_prescricao", N, ID], ["id_consulta", N, "INT"], ["medicamento", T, TXT(100)], ["dosagem", T, TXT(50)]],
            pk: ["id_prescricao"], auto: true, obrigatorias: [], fks: [["id_consulta", "consultas", "id_consulta"]],
            linhas: [[1, 1, "Aspirina", "1 comprimido ao dia"], [2, 2, "Vitamina B12", "1 ampola semanal"]],
        },
        pagamentos: {
            cols: [["id_pagamento", N, ID], ["id_paciente", N, "INT"], ["valor", N, DIN], ["data_pagamento", T, "DATE"], ["status", T, TXT(20)]],
            pk: ["id_pagamento"], auto: true, obrigatorias: [], fks: [["id_paciente", "pacientes", "id_paciente"]],
            linhas: [[1, 1, 500, "2025-08-19", "Pago"], [2, 2, 300, "2025-08-21", "Pendente"]],
        },
    };

    const universidade = {
        alunos: {
            cols: [["id_aluno", N, ID], ["nome", T, TXT(100)], ["cpf", T, TXT(14)], ["data_nascimento", T, "DATE"], ["email", T, TXT(150)], ["data_cadastro", T, QUANDO]],
            pk: ["id_aluno"], auto: true, obrigatorias: ["nome", "cpf", "data_nascimento", "email"], unicas: ["cpf", "email"], fks: [],
            linhas: [
                [1, "Maria Silva", "111.111.111-11", "2000-05-10", "maria.silva@email.com", "2025-01-05 09:00:00"],
                [2, "João Santos", "222.222.222-22", "1999-09-22", "joao.santos@email.com", "2025-01-06 09:00:00"],
                [3, "Ana Oliveira", "333.333.333-33", "2001-02-15", "ana.oliveira@email.com", "2025-01-07 09:00:00"],
                [4, "Pedro Rocha", "444.444.444-44", "2002-07-30", "pedro.rocha@email.com", "2025-01-08 09:00:00"],
            ],
        },
        enderecos: {
            cols: [["id_endereco", N, ID], ["id_aluno", N, "INT"], ["rua", T, TXT(150)], ["cidade", T, TXT(100)], ["estado", T, TXT(50)], ["cep", T, TXT(15)]],
            pk: ["id_endereco"], auto: true, obrigatorias: [], fks: [["id_aluno", "alunos", "id_aluno"]],
            linhas: [[1, 1, "Rua das Flores, 100", "Salvador", "BA", "40000-000"], [2, 2, "Av. Central, 200", "Feira de Santana", "BA", "44000-000"], [3, 3, "Rua Bahia, 300", "Lauro de Freitas", "BA", "42700-000"]],
        },
        professores: {
            cols: [["id_professor", N, ID], ["nome", T, TXT(100)], ["titulacao", T, TXT(50)], ["email", T, TXT(150)]],
            pk: ["id_professor"], auto: true, obrigatorias: ["nome", "titulacao", "email"], unicas: ["email"], fks: [],
            linhas: [[1, "Carlos Pereira", "Mestre", "carlos.pereira@uni.com"], [2, "Fernanda Costa", "Doutora", "fernanda.costa@uni.com"]],
        },
        cursos: {
            cols: [["id_curso", N, ID], ["nome_curso", T, TXT(100)], ["carga_horaria", N, "INT"]],
            pk: ["id_curso"], auto: true, obrigatorias: ["nome_curso", "carga_horaria"], fks: [],
            linhas: [[1, "Ciência da Computação", 3200], [2, "Administração", 3000]],
        },
        disciplinas: {
            cols: [["id_disciplina", N, ID], ["nome_disciplina", T, TXT(100)], ["carga_horaria", N, "INT"], ["id_curso", N, "INT"]],
            pk: ["id_disciplina"], auto: true, obrigatorias: ["nome_disciplina", "carga_horaria"], fks: [["id_curso", "cursos", "id_curso"]],
            linhas: [[1, "Banco de Dados", 80, 1], [2, "Programação Orientada a Objetos", 100, 1], [3, "Gestão Empresarial", 60, 2]],
        },
        turmas: {
            cols: [["id_turma", N, ID], ["id_disciplina", N, "INT"], ["id_professor", N, "INT"], ["semestre", T, TXT(10)], ["ano", N, "INT"]],
            pk: ["id_turma"], auto: true, obrigatorias: ["semestre", "ano"], fks: [["id_disciplina", "disciplinas", "id_disciplina"], ["id_professor", "professores", "id_professor"]],
            linhas: [[1, 1, 1, "1º", 2025], [2, 2, 1, "1º", 2025], [3, 3, 2, "1º", 2025], [4, 3, 2, "2º", 2024]],
        },
        matriculas: {
            cols: [["id_matricula", N, ID], ["id_aluno", N, "INT"], ["id_turma", N, "INT"], ["data_matricula", T, QUANDO]],
            pk: ["id_matricula"], auto: true, obrigatorias: [], fks: [["id_aluno", "alunos", "id_aluno"], ["id_turma", "turmas", "id_turma"]],
            linhas: [[1, 1, 1, "2025-02-01 10:00:00"], [2, 1, 2, "2025-02-01 10:05:00"], [3, 2, 1, "2025-02-02 11:00:00"], [4, 3, 3, "2025-02-03 12:00:00"], [5, 2, 4, "2024-08-01 09:00:00"], [6, 2, 2, "2025-02-02 11:10:00"]],
        },
        notas: {
            cols: [["id_nota", N, ID], ["id_matricula", N, "INT"], ["nota", N, "DECIMAL(4,2)"], ["data_avaliacao", T, "DATE"]],
            pk: ["id_nota"], auto: true, obrigatorias: ["nota", "data_avaliacao"], fks: [["id_matricula", "matriculas", "id_matricula"]],
            linhas: [[1, 1, 8.5, "2025-03-15"], [2, 1, 7.5, "2025-06-20"], [3, 2, 9, "2025-03-18"], [4, 3, 6, "2025-03-19"], [5, 4, 7, "2025-03-21"], [6, 5, 8, "2024-10-10"]],
        },
        pagamentos: {
            cols: [["id_pagamento", N, ID], ["id_aluno", N, "INT"], ["valor", N, DIN], ["data_pagamento", T, "DATE"], ["metodo", T, null]],
            pk: ["id_pagamento"], auto: true, obrigatorias: ["valor", "data_pagamento", "metodo"], fks: [["id_aluno", "alunos", "id_aluno"]], valores: { metodo: METODOS },
            linhas: [[1, 1, 1200, "2025-01-10", "Cartão"], [2, 1, 1200, "2025-02-10", "Cartão"], [3, 2, 1000, "2025-01-12", "Pix"], [4, 3, 900, "2025-01-15", "Boleto"]],
        },
        log_notas: {
            cols: [["id_log", N, ID], ["id_nota", N, "INT"], ["nota_antiga", N, "DECIMAL(4,2)"], ["nota_nova", N, "DECIMAL(4,2)"], ["data_alteracao", T, QUANDO], ["usuario", T, TXT(100)]],
            pk: ["id_log"], auto: true, obrigatorias: [], fks: [], linhas: [],
        },
    };

    const inteiro = "INT", dia = "DATE";
    const loteria = {
        clientes: {
            cols: [["id_cliente", N, ID], ["nome", T, TXT(100)], ["cpf", T, TXT(14)], ["telefone", T, TXT(15)]],
            pk: ["id_cliente"], auto: true, obrigatorias: ["nome"], unicas: ["cpf"], fks: [],
            linhas: [[1, "Paula Nunes", "111.111.111-11", "7190000-1001"], [2, "Rui Barros", "222.222.222-22", null], [3, "Lia Torres", "333.333.333-33", "7190000-1003"]],
        },
        loterias: {
            cols: [["id_loteria", N, ID], ["nome", T, TXT(50)], ["dias_sorteio", T, TXT(50)]],
            pk: ["id_loteria"], auto: true, obrigatorias: ["nome"], fks: [],
            linhas: [[1, "Mega-Sena", "terça, quinta, sábado"], [2, "Quina", "segunda a sábado"], [3, "Lotofácil", "segunda a sábado"]],
        },
        apostas: {
            cols: [["id_aposta", N, ID], ["id_cliente", N, inteiro], ["id_loteria", N, inteiro], ["data_aposta", T, dia], ["numeros_apostados", T, TXT(100)], ["valor_apostado", N, DIN]],
            pk: ["id_aposta"], auto: true, obrigatorias: ["data_aposta", "valor_apostado"], fks: [["id_cliente", "clientes", "id_cliente"], ["id_loteria", "loterias", "id_loteria"]],
            linhas: [[1, 1, 1, "2025-05-02", "04 11 23 35 48 59", 6], [2, 2, 1, "2025-05-02", "01 08 19 27 33 60", 6], [3, 1, 2, "2025-05-05", "07 21 40 55 78", 3], [4, 2, 1, "2025-05-09", "05 14 23 38 41 52 57", 42], [5, 1, 2, "2025-05-12", "02 18 36 49 71", 3]],
        },
        resultados: {
            cols: [["id_resultado", N, ID], ["id_loteria", N, inteiro], ["data_sorteio", T, dia], ["numeros_sorteados", T, TXT(100)]],
            pk: ["id_resultado"], auto: true, obrigatorias: ["data_sorteio"], fks: [["id_loteria", "loterias", "id_loteria"]],
            linhas: [[1, 1, "2025-05-03", "04 11 23 35 50 58"], [2, 2, "2025-05-05", "07 21 40 62 80"], [3, 1, "2025-05-10", "05 14 23 38 44 60"]],
        },
        pagamentos: {
            cols: [["id_pagamento", N, ID], ["id_aposta", N, inteiro], ["valor_pago", N, DIN], ["data_pagamento", T, dia]],
            pk: ["id_pagamento"], auto: true, obrigatorias: ["valor_pago"], fks: [["id_aposta", "apostas", "id_aposta"]],
            linhas: [[1, 1, 950.5, "2025-05-06"], [2, 3, 120, "2025-05-07"], [3, 4, 1020.25, "2025-05-12"]],
        },
    };

    const biblioteca = {
        autores: {
            cols: [["id_autor", N, ID], ["nome", T, TXT(100)], ["data_nascimento", T, dia], ["local_nascimento", T, TXT(100)]],
            pk: ["id_autor"], auto: true, obrigatorias: ["nome"], fks: [],
            linhas: [[1, "Machado de Assis", "1839-06-21", "Rio de Janeiro"], [2, "Jorge Amado", "1912-08-10", "Itabuna"], [3, "Clarice Lispector", "1920-12-10", "Chechelnyk"], [4, "Zélia Gattai", "1916-07-02", "São Paulo"]],
        },
        livros: {
            cols: [["isbn", N, inteiro], ["titulo", T, TXT(150)], ["area", T, TXT(60)]],
            pk: ["isbn"], obrigatorias: ["titulo"], fks: [],
            linhas: [[1001, "Dom Casmurro", "Romance"], [1002, "Capitães da Areia", "Romance"], [1003, "A Hora da Estrela", "Romance"], [1004, "Anarquistas, Graças a Deus", "Memórias"], [1005, "Memórias Póstumas de Brás Cubas", "Romance"]],
        },
        livro_autor: {
            cols: [["isbn", N, inteiro], ["id_autor", N, inteiro]],
            pk: ["isbn", "id_autor"], obrigatorias: [], fks: [["isbn", "livros", "isbn"], ["id_autor", "autores", "id_autor"]],
            linhas: [[1001, 1], [1002, 2], [1003, 3], [1004, 4], [1005, 1]],
        },
        exemplares: {
            cols: [["id_exemplar", N, ID], ["isbn", N, inteiro], ["referencia", T, "CHAR(1)"]],
            pk: ["id_exemplar"], auto: true, obrigatorias: ["isbn", "referencia"], fks: [["isbn", "livros", "isbn"]],
            linhas: [[1, 1001, "S"], [2, 1001, "N"], [3, 1001, "N"], [4, 1001, "N"], [5, 1002, "S"], [6, 1002, "N"], [7, 1002, "N"], [8, 1003, "S"], [9, 1003, "N"], [10, 1004, "S"], [11, 1004, "N"]],
        },
        usuarios: {
            cols: [["id_usuario", N, ID], ["nome", T, TXT(100)], ["telefone", T, TXT(20)]],
            pk: ["id_usuario"], auto: true, obrigatorias: ["nome"], fks: [],
            linhas: [[1, "Beatriz", "7190000-2001"], [2, "Otávio", "7190000-2002"], [3, "Sônia", null], [4, "Igor", "7190000-2004"]],
        },
        emprestimos: {
            cols: [["id_emprestimo", N, ID], ["id_exemplar", N, inteiro], ["id_usuario", N, inteiro], ["data_emprestimo", T, dia], ["data_prevista", T, dia], ["data_devolucao", T, dia]],
            pk: ["id_emprestimo"], auto: true, obrigatorias: ["id_exemplar", "id_usuario", "data_emprestimo", "data_prevista"], fks: [["id_exemplar", "exemplares", "id_exemplar"], ["id_usuario", "usuarios", "id_usuario"]],
            linhas: [[1, 2, 1, "2025-03-03", "2025-03-17", "2025-03-15"], [2, 2, 2, "2025-03-20", "2025-04-03", "2025-04-08"], [3, 3, 3, "2025-03-21", "2025-04-04", "2025-04-04"], [4, 6, 1, "2025-04-01", "2025-04-15", "2025-04-14"], [5, 9, 1, "2025-04-16", "2025-04-30", null], [6, 6, 2, "2025-04-20", "2025-05-04", null], [7, 7, 3, "2025-04-22", "2025-05-06", null], [8, 4, 1, "2025-05-02", "2025-05-16", null]],
        },
        reservas: {
            cols: [["id_reserva", N, ID], ["isbn", N, inteiro], ["id_usuario", N, inteiro], ["data_reserva", T, dia]],
            pk: ["id_reserva"], auto: true, obrigatorias: ["isbn", "id_usuario", "data_reserva"], fks: [["isbn", "livros", "isbn"], ["id_usuario", "usuarios", "id_usuario"]],
            linhas: [[1, 1002, 4, "2025-04-23"], [2, 1003, 2, "2025-04-24"], [3, 1002, 1, "2025-04-25"]],
        },
    };

    const transportadora = {
        motoristas: {
            cols: [["id_motorista", N, ID], ["nome", T, TXT(100)], ["cnh", T, TXT(15)]],
            pk: ["id_motorista"], auto: true, obrigatorias: ["nome", "cnh"], unicas: ["cnh"], fks: [],
            linhas: [[1, "Aldo", "CNH-001"], [2, "Bento", "CNH-002"], [3, "Célia", "CNH-003"], [4, "Dora", "CNH-004"]],
        },
        veiculos: {
            cols: [["placa", T, "CHAR(7)"], ["marca", T, TXT(40)], ["modelo", T, TXT(40)], ["ano_fabricacao", N, inteiro]],
            pk: ["placa"], obrigatorias: ["marca", "modelo", "ano_fabricacao"], fks: [],
            linhas: [["JAA1001", "FIAT", "Ducato", 2001], ["JBB2002", "FIAT", "Fiorino", 2004], ["JCC3003", "VOLVO", "FH12", 2000], ["JDD4004", "FORD", "Cargo", 2005]],
        },
        oficinas: {
            cols: [["id_oficina", N, ID], ["nome", T, TXT(100)]],
            pk: ["id_oficina"], auto: true, obrigatorias: ["nome"], fks: [],
            linhas: [[1, "Oficina Central"], [2, "Auto Porto"], [3, "Mecânica Sul"]],
        },
        servicos: {
            cols: [["id_servico", N, ID], ["placa", T, "CHAR(7)"], ["id_oficina", N, inteiro], ["data_servico", T, dia], ["descricao", T, TXT(100)], ["valor", N, DIN]],
            pk: ["id_servico"], auto: true, obrigatorias: ["placa", "id_oficina", "data_servico", "valor"], fks: [["placa", "veiculos", "placa"], ["id_oficina", "oficinas", "id_oficina"]],
            linhas: [[1, "JAA1001", 1, "2006-01-10", "Freios", 420], [2, "JAA1001", 1, "2006-02-15", "Embreagem", 510], [3, "JAA1001", 1, "2006-03-08", "Revisão", 180], [4, "JBB2002", 1, "2006-01-20", "Pneus", 640], [5, "JCC3003", 2, "2006-02-02", "Motor", 2300], [6, "JCC3003", 1, "2006-04-11", "Suspensão", 890]],
        },
        entregas: {
            cols: [["id_entrega", N, ID], ["id_motorista", N, inteiro], ["placa", T, "CHAR(7)"], ["data_entrega", T, dia], ["cidade", T, TXT(80)], ["valor_frete", N, DIN]],
            pk: ["id_entrega"], auto: true, obrigatorias: ["id_motorista", "placa", "data_entrega", "valor_frete"], fks: [["id_motorista", "motoristas", "id_motorista"], ["placa", "veiculos", "placa"]],
            linhas: [[1, 1, "JAA1001", "2006-02-03", "Feira de Santana", 800], [2, 1, "JCC3003", "2006-02-20", "Recife", 2600], [3, 2, "JDD4004", "2006-02-14", "Aracaju", 1500], [4, 3, "JDD4004", "2006-03-01", "Maceió", 1900], [5, 2, "JBB2002", "2006-02-25", "Camaçari", 300], [6, 3, "JDD4004", "2006-02-28", "Ilhéus", 950]],
        },
    };

    const BANCOS = {
        pedidos: { nome: "Sistema de Pedidos", db: "pedidos_db", esquema: pedidos },
        loja: { nome: "Loja Virtual", db: "loja_virtual", esquema: loja },
        hospital: { nome: "Hospital", db: "hospital_db", esquema: hospital },
        universidade: { nome: "Universidade", db: "universidade_db", esquema: universidade },
        loteria: { nome: "Loterias", db: "loterias_db", esquema: loteria },
        biblioteca: { nome: "Biblioteca", db: "biblioteca_db", esquema: biblioteca },
        transportadora: { nome: "Transportadora", db: "transportadora_db", esquema: transportadora },
    };

    // [banco, enunciado, gabarito, colunas da ordem pedida]
    const DESAFIOS = [
        ["pedidos", "Mostre o nome do cliente, o número e o total de cada pedido, incluindo os clientes que nunca pediram.", "SELECT c.nome, p.id_pedido, p.total\nFROM clientes c\nLEFT JOIN pedidos p ON p.id_cliente = c.id_cliente;"],
        ["pedidos", "Mostre o nome dos produtos que nunca foram comprados.", "SELECT p.nome\nFROM produtos p\nWHERE NOT EXISTS (SELECT 1\n                  FROM itens_pedido i\n                  WHERE i.id_produto = p.id_produto);"],
        ["pedidos", "Mostre o número e o status dos pedidos sem nenhum item.", "SELECT p.id_pedido, p.status\nFROM pedidos p\nLEFT JOIN itens_pedido i ON i.id_pedido = p.id_pedido\nWHERE i.id_item IS NULL;"],
        ["pedidos", "Mostre o nome de cada produto e a quantidade total vendida (0 se nunca vendeu), do mais vendido para o menos vendido.", "SELECT p.nome, COALESCE(SUM(i.quantidade), 0) AS vendidos\nFROM produtos p\nLEFT JOIN itens_pedido i ON i.id_produto = p.id_produto\nGROUP BY p.id_produto, p.nome\nORDER BY vendidos DESC;", [1]],
        ["pedidos", "Mostre o nome dos produtos comprados em janeiro de 2025, sem repetir. Cuidado com o dia 31.", "SELECT DISTINCT p.nome\nFROM pedidos pe\nJOIN itens_pedido i ON i.id_pedido = pe.id_pedido\nJOIN produtos p ON p.id_produto = i.id_produto\nWHERE pe.data_pedido >= '2025-01-01'\n  AND pe.data_pedido < '2025-02-01';"],
        ["pedidos", "Mostre o nome e o e-mail do cliente do pedido de maior total.", "SELECT c.nome, c.email\nFROM clientes c\nJOIN pedidos p ON p.id_cliente = c.id_cliente\nWHERE p.total = (SELECT MAX(total) FROM pedidos);"],
        ["loja", "Mostre o nome de cada categoria e quantos produtos ela tem.", "SELECT c.nome_categoria, COUNT(p.id_produto) AS produtos\nFROM categorias c\nLEFT JOIN produtos p ON p.id_categoria = c.id_categoria\nGROUP BY c.id_categoria, c.nome_categoria;"],
        ["loja", "Mostre o número de cada pedido, o nome do cliente e o total do pedido (soma dos subtotais).", "SELECT p.id_pedido, c.nome, SUM(i.subtotal) AS total\nFROM pedidos p\nJOIN clientes c ON c.id_cliente = p.id_cliente\nJOIN itens_pedido i ON i.id_pedido = p.id_pedido\nGROUP BY p.id_pedido, c.nome;"],
        ["loja", "Mostre o nome dos produtos que nunca foram vendidos e o estoque deles.", "SELECT p.nome, p.estoque\nFROM produtos p\nLEFT JOIN itens_pedido i ON i.id_produto = p.id_produto\nWHERE i.id_item IS NULL;"],
        ["loja", "Mostre o número dos pedidos sem nenhum pagamento.", "SELECT id_pedido\nFROM pedidos p\nWHERE NOT EXISTS (SELECT 1\n                  FROM pagamentos g\n                  WHERE g.id_pedido = p.id_pedido);"],
        ["loja", "Mostre o método de pagamento e o total recebido em cada um, do maior para o menor.", "SELECT metodo, SUM(valor_pago) AS total\nFROM pagamentos\nGROUP BY metodo\nORDER BY total DESC;", [1]],
        ["hospital", "Mostre o nome do paciente, o nome do médico e a data de cada consulta, em ordem de data.", "SELECT p.nome AS paciente, m.nome AS medico, c.data_consulta\nFROM consultas c\nJOIN pacientes p ON p.id_paciente = c.id_paciente\nJOIN medicos m ON m.id_medico = c.id_medico\nORDER BY c.data_consulta;", [2]],
        ["hospital", "Mostre a especialidade e a quantidade de consultas de cada uma, incluindo as especialidades de médicos sem consultas.", "SELECT m.especialidade, COUNT(c.id_consulta) AS consultas\nFROM medicos m\nLEFT JOIN consultas c ON c.id_medico = m.id_medico\nGROUP BY m.especialidade;"],
        ["hospital", "Mostre o nome dos pacientes com pagamento pendente e o valor devido.", "SELECT p.nome, g.valor\nFROM pagamentos g\nJOIN pacientes p ON p.id_paciente = g.id_paciente\nWHERE g.status = 'Pendente';"],
        ["hospital", "Mostre o nome dos pacientes que estiveram internados em algum momento entre 16/08/2025 e 25/08/2025. Quem não teve alta continua internado.", "SELECT DISTINCT p.nome\nFROM internacoes i\nJOIN pacientes p ON p.id_paciente = i.id_paciente\nWHERE i.data_internacao <= '2025-08-25'\n  AND (i.data_alta IS NULL OR i.data_alta >= '2025-08-16');"],
        ["hospital", "Mostre o nome dos pacientes que nunca fizeram uma consulta.", "SELECT p.nome\nFROM pacientes p\nWHERE NOT EXISTS (SELECT 1\n                  FROM consultas c\n                  WHERE c.id_paciente = p.id_paciente);"],
        ["universidade", "Avaliação, questão 1: mostre o nome do aluno, o da disciplina e o do professor de cada turma em que o aluno está matriculado, em ordem de aluno.", "SELECT a.nome AS aluno, d.nome_disciplina, p.nome AS professor\nFROM matriculas m\nJOIN alunos a ON a.id_aluno = m.id_aluno\nJOIN turmas t ON t.id_turma = m.id_turma\nJOIN disciplinas d ON d.id_disciplina = t.id_disciplina\nJOIN professores p ON p.id_professor = t.id_professor\nORDER BY a.nome;", [0]],
        ["universidade", "Avaliação, questão 2: mostre o nome de cada aluno e o total pago, com 0 para quem ainda não pagou nada.", "SELECT a.nome, COALESCE(SUM(p.valor), 0) AS total_pago\nFROM alunos a\nLEFT JOIN pagamentos p ON p.id_aluno = a.id_aluno\nGROUP BY a.id_aluno, a.nome;"],
        ["universidade", "Avaliação, questão 3: mostre o nome do aluno, o da disciplina e a média das notas dele nas turmas de 2025, só de quem tem notas, em ordem de aluno.", "SELECT a.nome AS aluno, d.nome_disciplina, AVG(n.nota) AS media\nFROM matriculas m\nJOIN alunos a ON a.id_aluno = m.id_aluno\nJOIN turmas t ON t.id_turma = m.id_turma\nJOIN disciplinas d ON d.id_disciplina = t.id_disciplina\nJOIN notas n ON n.id_matricula = m.id_matricula\nWHERE t.ano = 2025\nGROUP BY m.id_matricula, a.nome, d.nome_disciplina\nORDER BY a.nome;", [0]],
        ["universidade", "Mostre o nome do aluno e o da disciplina das matrículas de 2025 que ainda não têm nota.", "SELECT a.nome, d.nome_disciplina\nFROM matriculas m\nJOIN alunos a ON a.id_aluno = m.id_aluno\nJOIN turmas t ON t.id_turma = m.id_turma\nJOIN disciplinas d ON d.id_disciplina = t.id_disciplina\nLEFT JOIN notas n ON n.id_matricula = m.id_matricula\nWHERE t.ano = 2025\n  AND n.id_nota IS NULL;"],
        ["universidade", "Mostre o nome dos alunos que não estão matriculados em nenhuma turma.", "SELECT nome\nFROM alunos\nWHERE id_aluno NOT IN (SELECT id_aluno\n                       FROM matriculas\n                       WHERE id_aluno IS NOT NULL);"],
        ["universidade", "Mostre o nome dos alunos da turma 1 cuja média é maior que a média de todas as notas dessa turma.", "SELECT a.nome\nFROM alunos a\nJOIN matriculas m ON m.id_aluno = a.id_aluno\nJOIN notas n ON n.id_matricula = m.id_matricula\nWHERE m.id_turma = 1\nGROUP BY a.id_aluno, a.nome\nHAVING AVG(n.nota) > (SELECT AVG(n2.nota)\n                      FROM notas n2\n                      JOIN matriculas m2 ON m2.id_matricula = n2.id_matricula\n                      WHERE m2.id_turma = 1);"],
        ["loteria", "Mostre o nome do cliente, o nome da loteria e os números de cada aposta.", "SELECT c.nome AS cliente, l.nome AS loteria, a.numeros_apostados\nFROM apostas a\nJOIN clientes c ON c.id_cliente = a.id_cliente\nJOIN loterias l ON l.id_loteria = a.id_loteria;"],
        ["loteria", "Mostre o total pago em prêmios só das apostas da Mega-Sena (um único número).", "SELECT SUM(p.valor_pago) AS total_pago\nFROM pagamentos p\nJOIN apostas a ON a.id_aposta = p.id_aposta\nJOIN loterias l ON l.id_loteria = a.id_loteria\nWHERE l.nome = 'Mega-Sena';"],
        ["loteria", "Mostre o nome de cada loteria e o valor total apostado nela, com 0 para a que não teve apostas.", "SELECT l.nome, COALESCE(SUM(a.valor_apostado), 0) AS total\nFROM loterias l\nLEFT JOIN apostas a ON a.id_loteria = l.id_loteria\nGROUP BY l.id_loteria, l.nome;"],
        ["loteria", "Mostre o número de todas as apostas, o nome do cliente e o valor pago, mesmo das apostas ainda sem pagamento.", "SELECT a.id_aposta, c.nome, p.valor_pago\nFROM apostas a\nJOIN clientes c ON c.id_cliente = a.id_cliente\nLEFT JOIN pagamentos p ON p.id_aposta = a.id_aposta;"],
        ["loteria", "Mostre o nome dos clientes que nunca apostaram.", "SELECT nome\nFROM clientes c\nWHERE NOT EXISTS (SELECT 1\n                  FROM apostas a\n                  WHERE a.id_cliente = c.id_cliente);"],
        ["biblioteca", "Mostre o título de cada livro e quantos exemplares diferentes dele já foram emprestados, só dos livros que já tiveram empréstimo.", "SELECT l.titulo, COUNT(DISTINCT e.id_exemplar) AS exemplares\nFROM livros l\nJOIN exemplares x ON x.isbn = l.isbn\nJOIN emprestimos e ON e.id_exemplar = x.id_exemplar\nGROUP BY l.isbn, l.titulo;"],
        ["biblioteca", "Mostre o código dos exemplares que nunca foram emprestados.", "SELECT x.id_exemplar\nFROM exemplares x\nWHERE NOT EXISTS (SELECT 1\n                  FROM emprestimos e\n                  WHERE e.id_exemplar = x.id_exemplar);"],
        ["biblioteca", "Mostre o título dos livros com mais de 3 exemplares.", "SELECT l.titulo\nFROM livros l\nJOIN exemplares x ON x.isbn = l.isbn\nGROUP BY l.isbn, l.titulo\nHAVING COUNT(*) > 3;"],
        ["biblioteca", "Mostre, sem repetir, o nome dos autores de livros com mais de 2 exemplares.", "SELECT DISTINCT a.nome\nFROM autores a\nJOIN livro_autor la ON la.id_autor = a.id_autor\nWHERE la.isbn IN (SELECT isbn\n                  FROM exemplares\n                  GROUP BY isbn\n                  HAVING COUNT(*) > 2);"],
        ["biblioteca", "Mostre, sem repetir, o título dos livros que já foram reservados.", "SELECT titulo\nFROM livros\nWHERE isbn IN (SELECT isbn FROM reservas);"],
        ["biblioteca", "Quantos usuários já tomaram emprestados mais de 2 títulos diferentes? (um único número)", "SELECT COUNT(*) AS usuarios\nFROM (SELECT e.id_usuario\n      FROM emprestimos e\n      JOIN exemplares x ON x.id_exemplar = e.id_exemplar\n      GROUP BY e.id_usuario\n      HAVING COUNT(DISTINCT x.isbn) > 2) t;"],
        ["biblioteca", "Mostre o título dos livros sem nenhum exemplar.", "SELECT l.titulo\nFROM livros l\nLEFT JOIN exemplares x ON x.isbn = l.isbn\nWHERE x.id_exemplar IS NULL;"],
        ["biblioteca", "Mostre o nome do usuário e o título dos livros emprestados e ainda não devolvidos, em ordem de data prevista.", "SELECT u.nome, l.titulo\nFROM emprestimos e\nJOIN usuarios u ON u.id_usuario = e.id_usuario\nJOIN exemplares x ON x.id_exemplar = e.id_exemplar\nJOIN livros l ON l.isbn = x.isbn\nWHERE e.data_devolucao IS NULL\nORDER BY e.data_prevista;", [0, 1]],
        ["transportadora", "Mostre, sem repetir, o ano de fabricação e o modelo dos veículos que já passaram por oficina.", "SELECT ano_fabricacao, modelo\nFROM veiculos\nWHERE placa IN (SELECT placa FROM servicos);"],
        ["transportadora", "Mostre, sem repetir, o nome dos motoristas com entregas em fevereiro de 2006 de valor acima da média de todos os fretes.", "SELECT DISTINCT m.nome\nFROM motoristas m\nJOIN entregas e ON e.id_motorista = m.id_motorista\nWHERE e.data_entrega >= '2006-02-01'\n  AND e.data_entrega < '2006-03-01'\n  AND e.valor_frete > (SELECT AVG(valor_frete) FROM entregas);"],
        ["transportadora", "Mostre a placa dos veículos da marca FIAT com mais de 2 serviços de oficina.", "SELECT v.placa\nFROM veiculos v\nJOIN servicos s ON s.placa = v.placa\nWHERE v.marca = 'FIAT'\nGROUP BY v.placa\nHAVING COUNT(*) > 2;"],
        ["transportadora", "Mostre a placa dos veículos que gastaram mais de R$ 1.000,00 em oficina.", "SELECT placa\nFROM servicos\nGROUP BY placa\nHAVING SUM(valor) > 1000;"],
        ["transportadora", "Mostre, sem repetir, o nome dos motoristas que já dirigiram veículos que passaram por oficina.", "SELECT DISTINCT m.nome\nFROM motoristas m\nJOIN entregas e ON e.id_motorista = m.id_motorista\nWHERE e.placa IN (SELECT placa FROM servicos);"],
        ["transportadora", "Mostre a placa dos veículos que nunca passaram por oficina.", "SELECT placa\nFROM veiculos\nWHERE placa NOT IN (SELECT placa FROM servicos);"],
        ["transportadora", "Mostre o nome das oficinas que já realizaram mais de 4 serviços.", "SELECT o.nome\nFROM oficinas o\nJOIN servicos s ON s.id_oficina = o.id_oficina\nGROUP BY o.id_oficina, o.nome\nHAVING COUNT(*) > 4;"],
        ["transportadora", "Mostre o nome dos motoristas que nunca fizeram entregas.", "SELECT m.nome\nFROM motoristas m\nLEFT JOIN entregas e ON e.id_motorista = m.id_motorista\nWHERE e.id_entrega IS NULL;"],
    ].map(([banco, pergunta, sql, ordem]) => ({ banco, tema: BANCOS[banco].nome, esquema: BANCOS[banco].esquema, pergunta, sql, ordem }));

    /** Script completo para MySQL: CREATE DATABASE, CREATE TABLE e INSERT. */
    const literal = (v) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`);
    const script = (id) => {
        const { nome, db, esquema } = BANCOS[id];
        const partes = [`-- ${nome} (MySQL 8)\nCREATE DATABASE IF NOT EXISTS ${db} CHARACTER SET utf8mb4;\nUSE ${db};`];
        for (const [t, e] of Object.entries(esquema)) {
            const linhas = e.cols.map(([c, , tipo]) => {
                const enumeracao = e.valores?.[c] ? `ENUM(${e.valores[c].map(literal).join(", ")})` : null;
                return `    ${c} ${tipo ?? enumeracao}${e.obrigatorias.includes(c) ? " NOT NULL" : ""}${e.unicas?.includes(c) ? " UNIQUE" : ""}${e.padrao?.[c] ? ` DEFAULT ${literal(e.padrao[c])}` : ""}`;
            });
            linhas.push(`    PRIMARY KEY (${e.pk.join(", ")})`, ...e.fks.map(([c, alvo, pk]) => `    FOREIGN KEY (${c}) REFERENCES ${alvo} (${pk})`));
            partes.push(`CREATE TABLE ${t} (\n${linhas.join(",\n")}\n);`);
        }
        for (const [t, e] of Object.entries(esquema)) {
            if (e.linhas.length) partes.push(`INSERT INTO ${t} (${e.cols.map(([c]) => c).join(", ")}) VALUES\n${e.linhas.map((l) => `    (${l.map(literal).join(", ")})`).join(",\n")};`);
        }
        return `${partes.join("\n\n")}\n`;
    };
    SQL.CASOS = { BANCOS, DESAFIOS, script };

    if (typeof document === "undefined") return;
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;

    // ---------- Estrutura das tabelas ----------
    const estrutura = (esquema) => Object.entries(esquema).map(([t, e]) => `<div class="bd-tabela"><strong>${t}</strong><ul>${e.cols.map(([c]) => {
        const fk = e.fks.find(([x]) => x === c);
        return `<li>${e.pk.includes(c) ? `<b>${c}</b> <em>PK</em>` : c}${fk ? ` <em title="Aponta para ${fk[1]}">→ ${fk[1]}</em>` : ""}</li>`;
    }).join("")}</ul></div>`).join("");

    M.aoCarregar("tutorial-casos", (pagina) => {
        pagina.querySelectorAll("[data-estrutura]").forEach((div) => {
            const id = div.dataset.estrutura;
            div.className = "bd-tabelas";
            div.innerHTML = estrutura(BANCOS[id].esquema);
            const barra = document.createElement("div");
            barra.className = "sql-barra";
            barra.append(SQL.ui.botao("⧉ Copiar o script para MySQL", "btn-ghost", (b) => M.copiar(script(id), b)), SQL.ui.botao("▶ Abrir no laboratório", "btn-ghost", () => abrir(`SELECT * FROM ${Object.keys(BANCOS[id].esquema)[0]};`, id)));
            div.after(barra);
        });

        // ---------- Laboratório, exemplos e exercícios ----------
        const escolha = $("caso-banco");
        escolha.innerHTML = Object.entries(BANCOS).map(([id, b]) => `<option value="${id}">${b.nome}</option>`).join("");
        const salvo = M.store.get("caso-banco", "pedidos");
        escolha.value = BANCOS[salvo] ? salvo : "pedidos";
        const lab = SQL.ui.laboratorio("caso", BANCOS[escolha.value].esquema, "ec-lab");
        const trocar = (id) => {
            escolha.value = id;
            M.store.set("caso-banco", id);
            lab.trocar(BANCOS[id].esquema);
        };
        escolha.addEventListener("change", () => {
            trocar(escolha.value);
            $("caso-tabelas").firstElementChild.click();
        });
        const abrir = (texto, id) => {
            if (escolha.value !== id) trocar(id);
            lab.abrir(texto);
        };
        const bancoDe = (pre) => pre.closest("[data-banco]").dataset.banco;
        SQL.ui.exemplos(pagina, (pre) => BANCOS[bancoDe(pre)].esquema, (texto, pre) => abrir(texto, bancoDe(pre)));

        SQL.ui.exerciciosSQL("ex-caso", DESAFIOS);
        const verTabelas = () => {
            const d = DESAFIOS[Number($("ex-caso-desafio").value) || 0];
            $("ex-caso-tabelas").innerHTML = `Banco: <strong>${d.tema}</strong>. ${Object.entries(d.esquema).map(([t, e]) => `<code>${t}(${e.cols.map(([c]) => c).join(", ")})</code>`).join(" ")}`;
        };
        ["ex-caso-desafio", "ex-caso-anterior", "ex-caso-proximo"].forEach((id) => $(id).addEventListener(id.endsWith("desafio") ? "change" : "click", verTabelas));
        verTabelas();
    });

    // ---------- Ferramenta SQL: o laboratório com todos os bancos ----------
    M.aoCarregar("sql", () => {
        const TODOS = { tutorial: { nome: "Empresa (do tutorial)", esquema: SQL.ESQUEMA }, ...BANCOS };
        const banco = $("fsql-banco"), campo = $("fsql-texto");
        banco.innerHTML = Object.entries(TODOS).map(([id, b]) => `<option value="${id}">${b.nome}</option>`).join("");
        const ultimo = M.store.get("fsql-banco", "tutorial");
        banco.value = Object.hasOwn(TODOS, ultimo) ? ultimo : "tutorial";
        const labSql = SQL.ui.laboratorio("fsql", TODOS[banco.value].esquema, "page-sql");
        const verBanco = () => {
            $("fsql-estrutura").innerHTML = estrutura(TODOS[banco.value].esquema);
            $("fsql-script").hidden = !BANCOS[banco.value];
        };
        banco.addEventListener("change", () => {
            M.store.set("fsql-banco", banco.value);
            labSql.trocar(TODOS[banco.value].esquema);
            verBanco();
            $("fsql-tabelas").firstElementChild.click();
        });
        $("fsql-script").addEventListener("click", (ev) => M.copiar(script(banco.value), ev.currentTarget));
        verBanco();
        if (!campo.value.trim()) campo.value = `SELECT * FROM ${Object.keys(TODOS[banco.value].esquema)[0]};`;
    });
})();
