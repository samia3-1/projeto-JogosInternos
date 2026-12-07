const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const caminhoBanco = path.resolve(__dirname, 'database.db');

async function abrirDb() {
    return open({ filename: caminhoBanco, driver: sqlite3.Database });
}

async function garantirColunas(db) {
    const colsEq = await db.all('PRAGMA table_info(equipe)');
    if (!colsEq.some((c) => c.name === 'limite_max')) {
        await db.exec('ALTER TABLE equipe ADD COLUMN limite_max INTEGER DEFAULT 12');
    }
    if (!colsEq.some((c) => c.name === 'id_turma')) {
        await db.exec('ALTER TABLE equipe ADD COLUMN id_turma INTEGER');
    }
    if (!colsEq.some((c) => c.name === 'modalidade')) {
        await db.exec('ALTER TABLE equipe ADD COLUMN modalidade TEXT');
    }

    const colsIns = await db.all('PRAGMA table_info(inscricao)');
    if (colsIns.length && !colsIns.some((c) => c.name === 'turno')) {
        await db.exec("ALTER TABLE inscricao ADD COLUMN turno TEXT DEFAULT 'Manha'");
    }
    if (colsIns.length && !colsIns.some((c) => c.name === 'tipo_inscricao')) {
        await db.exec("ALTER TABLE inscricao ADD COLUMN tipo_inscricao TEXT DEFAULT 'coletiva'");
    }
}

async function rodarSeed() {
    const db = await abrirDb();
    try {
        await garantirColunas(db);

        // 1. Garante pelo menos 10 usuários (pessoas)
        const pessoas = [
            { nome: 'Ana Souza', email: 'ana.souza@jogos.edu', senha: '1234' },
            { nome: 'Bruno Lima', email: 'bruno.lima@jogos.edu', senha: '1234' },
            { nome: 'Carla Mendes', email: 'carla.mendes@jogos.edu', senha: '1234' },
            { nome: 'Diego Rocha', email: 'diego.rocha@jogos.edu', senha: '1234' },
            { nome: 'Elena Alves', email: 'elena.alves@jogos.edu', senha: '1234' },
            { nome: 'Felipe Costa', email: 'felipe.costa@jogos.edu', senha: '1234' },
            { nome: 'Gabriela Reis', email: 'gabriela.reis@jogos.edu', senha: '1234' },
            { nome: 'Henrique Dias', email: 'henrique.dias@jogos.edu', senha: '1234' },
            { nome: 'Isabela Melo', email: 'isabela.melo@jogos.edu', senha: '1234' },
            { nome: 'João Pedro', email: 'joao.pedro@jogos.edu', senha: '1234' }
        ];

        for (const p of pessoas) {
            const existe = await db.get('SELECT id FROM usuario WHERE LOWER(email) = LOWER(?)', [p.email]);
            if (!existe) {
                await db.run(
                    'INSERT INTO usuario (nome, email, senha) VALUES (?, ?, ?)',
                    [p.nome, p.email, p.senha]
                );
            }
        }

        let usuarios = await db.all('SELECT id FROM usuario ORDER BY id ASC');
        while (usuarios.length < 10) {
            const idx = usuarios.length + 1;
            await db.run(
                'INSERT INTO usuario (nome, email, senha) VALUES (?, ?, ?)',
                [`Participante ${idx}`, `participante${idx}@jogos.edu`, '1234']
            );
            usuarios = await db.all('SELECT id FROM usuario ORDER BY id ASC');
        }

        // Garante treinador cadastrado
        await db.run('INSERT OR IGNORE INTO treinador (id_usuario) VALUES (?)', [usuarios[1].id]);

        // 2. Garante pelo menos 10 modalidades
        const modalidades = [
            { nome: 'Futsal', local: 'Quadra Coberta', gen: 'misto', tipo: 'coletivo', min: 5, max: 12 },
            { nome: 'Vôlei', local: 'Quadra A', gen: 'misto', tipo: 'coletivo', min: 6, max: 12 },
            { nome: 'Handebol', local: 'Quadra B', gen: 'misto', tipo: 'coletivo', min: 7, max: 14 },
            { nome: 'Basquete', local: 'Quadra Principal', gen: 'misto', tipo: 'coletivo', min: 5, max: 12 },
            { nome: 'Queimada', local: 'Pátio', gen: 'misto', tipo: 'coletivo', min: 6, max: 12 },
            { nome: 'Futebol de Campo', local: 'Campo 1', gen: 'misto', tipo: 'coletivo', min: 7, max: 14 },
            { nome: 'Xadrez', local: 'Sala 102', gen: 'misto', tipo: 'individual', min: 1, max: 2 },
            { nome: 'Dama', local: 'Sala 103', gen: 'misto', tipo: 'individual', min: 1, max: 2 },
            { nome: 'Tênis de Mesa', local: 'Salão de Jogos', gen: 'misto', tipo: 'individual', min: 1, max: 2 },
            { nome: 'Atletismo', local: 'Pista', gen: 'misto', tipo: 'individual', min: 1, max: 2 }
        ];

        for (const m of modalidades) {
            const existe = await db.get('SELECT id FROM modalidade WHERE LOWER(nome) = LOWER(?)', [m.nome]);
            if (!existe) {
                await db.run(
                    'INSERT INTO modalidade (nome, local, gen, tipo, min, max) VALUES (?, ?, ?, ?, ?, ?)',
                    [m.nome, m.local, m.gen, m.tipo, m.min, m.max]
                );
            }
        }

        // 3. Garante pelo menos 10 equipes (cada uma ligada a uma modalidade e turma)
        const equipesSeed = [
            { nome: 'Falcões Futsal 1A', modalidade: 'Futsal', id_turma: 1, limite_max: 12 },
            { nome: 'Águias Futsal 2B', modalidade: 'Futsal', id_turma: 2, limite_max: 12 },
            { nome: 'Titãs Vôlei 1A', modalidade: 'Vôlei', id_turma: 1, limite_max: 12 },
            { nome: 'Fênix Vôlei 3A', modalidade: 'Vôlei', id_turma: 3, limite_max: 12 },
            { nome: 'Dragões Handebol 2A', modalidade: 'Handebol', id_turma: 2, limite_max: 14 },
            { nome: 'Lobos Handebol 1B', modalidade: 'Handebol', id_turma: 1, limite_max: 14 },
            { nome: 'Relâmpagos Basquete 2B', modalidade: 'Basquete', id_turma: 2, limite_max: 12 },
            { nome: 'Vortex Queimada 1A', modalidade: 'Queimada', id_turma: 1, limite_max: 12 },
            { nome: 'Sparta Futebol 3B', modalidade: 'Futebol de Campo', id_turma: 3, limite_max: 14 },
            { nome: 'Alvorada Futsal 3A', modalidade: 'Futsal', id_turma: 3, limite_max: 12 }
        ];

        for (const eq of equipesSeed) {
            const existe = await db.get('SELECT id FROM equipe WHERE LOWER(nome) = LOWER(?)', [eq.nome]);
            if (!existe) {
                await db.run(
                    'INSERT INTO equipe (nome, modalidade, id_treinador, id_turma, limite_max) VALUES (?, ?, ?, ?, ?)',
                    [eq.nome, eq.modalidade, usuarios[1].id, eq.id_turma, eq.limite_max]
                );
            } else {
                await db.run(
                    'UPDATE equipe SET modalidade = COALESCE(modalidade, ?), id_turma = COALESCE(id_turma, ?), limite_max = COALESCE(limite_max, ?) WHERE id = ?',
                    [eq.modalidade, eq.id_turma, eq.limite_max, existe.id]
                );
            }
        }

        const equipes = await db.all('SELECT id, nome, modalidade, id_turma FROM equipe ORDER BY id ASC');

        // 4. Garante pelo menos 10 inscrições
        const totalIns = await db.get('SELECT COUNT(*) AS total FROM inscricao');
        let atualIns = Number(totalIns?.total || 0);

        const inscricoesSeed = [
            { esporte: 'Futsal', nasc: '2009-04-12', idxUser: 0, idxEq: 0, turno: 'Manha', tipo: 'coletiva' },
            { esporte: 'Futsal', nasc: '2008-08-21', idxUser: 1, idxEq: 1, turno: 'Manha', tipo: 'coletiva' },
            { esporte: 'Vôlei', nasc: '2009-01-15', idxUser: 2, idxEq: 2, turno: 'Tarde', tipo: 'coletiva' },
            { esporte: 'Handebol', nasc: '2008-11-03', idxUser: 3, idxEq: 4, turno: 'Tarde', tipo: 'coletiva' },
            { esporte: 'Basquete', nasc: '2009-06-29', idxUser: 4, idxEq: 6, turno: 'Manha', tipo: 'coletiva' },
            { esporte: 'Queimada', nasc: '2009-09-10', idxUser: 5, idxEq: 7, turno: 'Manha', tipo: 'coletiva' },
            { esporte: 'Futebol de Campo', nasc: '2008-03-19', idxUser: 6, idxEq: 8, turno: 'Tarde', tipo: 'coletiva' },
            { esporte: 'Xadrez', nasc: '2009-02-27', idxUser: 7, idxEq: null, turno: 'Manha', tipo: 'individual', turma: 1 },
            { esporte: 'Dama', nasc: '2008-12-05', idxUser: 8, idxEq: null, turno: 'Tarde', tipo: 'individual', turma: 2 },
            { esporte: 'Tênis de Mesa', nasc: '2009-07-14', idxUser: 9, idxEq: null, turno: 'Noite', tipo: 'individual', turma: 3 }
        ];

        for (const item of inscricoesSeed) {
            if (atualIns >= 10) break;
            const u = usuarios[item.idxUser % usuarios.length];
            const eq = item.idxEq !== null ? equipes[item.idxEq % equipes.length] : null;
            const turmaFinal = eq ? (eq.id_turma || 1) : (item.turma || 1);
            const idEqFinal = eq ? eq.id : null;

            await db.run('INSERT OR IGNORE INTO atleta (id_usuario) VALUES (?)', [u.id]);
            await db.run(
                'INSERT INTO inscricao (esporte, nasc, id_atleta, id_turma, id_equipe, turno, tipo_inscricao) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [item.esporte, item.nasc, u.id, turmaFinal, idEqFinal, item.turno, item.tipo]
            );
            atualIns++;
        }

        const cUsu = await db.get('SELECT COUNT(*) AS n FROM usuario');
        const cMod = await db.get('SELECT COUNT(*) AS n FROM modalidade');
        const cEq = await db.get('SELECT COUNT(*) AS n FROM equipe');
        const cIns = await db.get('SELECT COUNT(*) AS n FROM inscricao');

        console.log('Seed concluído:', {
            usuarios: cUsu.n,
            modalidades: cMod.n,
            equipes: cEq.n,
            inscricoes: cIns.n
        });
    } finally {
        await db.close();
    }
}

rodarSeed().catch((err) => {
    console.error('Erro no seed:', err);
    process.exit(1);
});