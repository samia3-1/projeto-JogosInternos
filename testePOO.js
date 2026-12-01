const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const Usuario = require('./modelo/usuarioClass.js');
const Adm = require('./modelo/admClass.js');
const Atleta = require('./modelo/atletaClass.js');
const Treinador = require('./modelo/treinadorClass.js');
const Turma = require('./modelo/turmaClass.js');
const Equipe = require('./modelo/equipeClass.js');
const Modalidade = require('./modelo/modalClass.js');
const Inscricao = require('./modelo/inscricaoClass.js');
const Partida = require('./modelo/partidaClass.js');

const UsuarioDAO = require('./dao/UsuarioDAO.js');
const AdmDAO = require('./dao/AdmDAO.js');
const AtletaDAO = require('./dao/AtletaDAO.js');
const TreinadorDAO = require('./dao/TreinadorDAO.js');
const TurmaDAO = require('./dao/TurmaDAO.js');
const EquipeDAO = require('./dao/EquipeDAO.js');
const ModalDAO = require('./dao/ModalDAO.js');
const InscricaoDAO = require('./dao/InscricaoDAO.js');
const PartidaDAO = require('./dao/PartidaDAO.js');

async function garantirTabelas() {
    const db = await open({
        filename: path.join(__dirname, 'database.db'),
        driver: sqlite3.Database
    });

    await db.exec(`
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS usuario (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            senha TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS adm (
            id_usuario INTEGER PRIMARY KEY,
            FOREIGN KEY (id_usuario) REFERENCES usuario(id)
        );

        CREATE TABLE IF NOT EXISTS atleta (
            id_usuario INTEGER PRIMARY KEY,
            FOREIGN KEY (id_usuario) REFERENCES usuario(id)
        );

        CREATE TABLE IF NOT EXISTS treinador (
            id_usuario INTEGER PRIMARY KEY,
            FOREIGN KEY (id_usuario) REFERENCES usuario(id)
        );

        CREATE TABLE IF NOT EXISTS turma (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            serie TEXT NOT NULL,
            classif TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS equipe (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            id_treinador INTEGER NOT NULL,
            nome TEXT NOT NULL,
            FOREIGN KEY (id_treinador) REFERENCES treinador(id_usuario)
        );

        CREATE TABLE IF NOT EXISTS modalidade (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            local TEXT NOT NULL,
            gen TEXT NOT NULL CHECK (gen IN ('feminino', 'masculino', 'misto')),
            tipo TEXT NOT NULL CHECK (tipo IN ('individual', 'coletivo')),
            min INTEGER NOT NULL,
            max INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS inscricao (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            id_atleta INTEGER NOT NULL,
            id_turma INTEGER NOT NULL,
            esporte TEXT NOT NULL,
            id_equipe INTEGER NOT NULL,
            nasc TEXT NOT NULL,
            FOREIGN KEY (id_atleta) REFERENCES atleta(id_usuario),
            FOREIGN KEY (id_turma) REFERENCES turma(id),
            FOREIGN KEY (id_equipe) REFERENCES equipe(id)
        );

        CREATE TABLE IF NOT EXISTS partida (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            id_modal INTEGER NOT NULL,
            horario TEXT NOT NULL,
            local TEXT NOT NULL,
            status TEXT NOT NULL,
            pontosA INTEGER NOT NULL DEFAULT 0,
            pontosB INTEGER NOT NULL DEFAULT 0,
            FOREIGN KEY (id_modal) REFERENCES modalidade(id)
        );

        CREATE TABLE IF NOT EXISTS equipe_modal (
            id_modal INTEGER NOT NULL,
            id_equipe INTEGER NOT NULL,
            PRIMARY KEY (id_modal, id_equipe),
            FOREIGN KEY (id_modal) REFERENCES modalidade(id),
            FOREIGN KEY (id_equipe) REFERENCES equipe(id)
        );

        CREATE TABLE IF NOT EXISTS partida_equipe (
            id_partida INTEGER NOT NULL,
            id_equipe INTEGER NOT NULL,
            PRIMARY KEY (id_partida, id_equipe),
            FOREIGN KEY (id_partida) REFERENCES partida(id),
            FOREIGN KEY (id_equipe) REFERENCES equipe(id)
        );
    `);

    await db.close();
    console.log('Tabelas verificadas/criadas com sucesso.');
}

async function obterOuCriarUsuario(item, usuarioDAO, atletaDAO, treinadorDAO, admDAO) {
    const existente = await usuarioDAO.buscarPorEmail(item.email);
    if (existente) {
        console.log(`[USUÁRIO EXISTENTE] ID: ${existente.id} | Nome: ${item.nome} | Email: ${item.email}`);
        return existente.id;
    }

    const usuario = new Usuario(null, item.nome, item.email, item.senha);
    const idUsuario = await usuarioDAO.inserirUsuario(usuario);
    usuario.id = idUsuario;

    await atletaDAO.inserirAtleta(new Atleta(idUsuario, usuario.nome, usuario.email, usuario.senha));
    await treinadorDAO.inserirTreinador(new Treinador(idUsuario, usuario.nome, usuario.email, usuario.senha));
    await admDAO.inserirAdm(new Adm(idUsuario, usuario.nome, usuario.email, usuario.senha));

    console.log(`[USUÁRIO CRIADO] ID: ${idUsuario} | Nome: ${item.nome} | Email: ${item.email} | Senha: ${item.senha} (+ Atleta, Treinador, Adm)`);
    return idUsuario;
}

async function main() {
    await garantirTabelas();

    const usuarioDAO = new UsuarioDAO();
    const admDAO = new AdmDAO();
    const atletaDAO = new AtletaDAO();
    const treinadorDAO = new TreinadorDAO();
    const turmaDAO = new TurmaDAO();
    const equipeDAO = new EquipeDAO();
    const modalDAO = new ModalDAO();
    const inscricaoDAO = new InscricaoDAO();
    const partidaDAO = new PartidaDAO();

    const usuariosDados = [
        { nome: 'Ana Clara', email: 'ana.clara@ifal.edu.br', senha: '123' },
        { nome: 'Lucas Gabriel', email: 'lucas.gabriel@ifal.edu.br', senha: '123' },
        { nome: 'Mariana Silva', email: 'mariana.silva@ifal.edu.br', senha: '123' },
        { nome: 'Pedro Henrique', email: 'pedro.henrique@ifal.edu.br', senha: '123' },
        { nome: 'Beatriz Souza', email: 'beatriz.souza@ifal.edu.br', senha: '123' },
        { nome: 'Rafael Costa', email: 'rafael.costa@ifal.edu.br', senha: '123' },
        { nome: 'Juliana Lima', email: 'juliana.lima@ifal.edu.br', senha: '123' },
        { nome: 'Matheus Alves', email: 'matheus.alves@ifal.edu.br', senha: '123' },
        { nome: 'Camila Rocha', email: 'camila.rocha@ifal.edu.br', senha: '123' },
        { nome: 'Gabriel Santos', email: 'gabriel.santos@ifal.edu.br', senha: '123' }
    ];

    const generos = ['feminino', 'masculino', 'misto'];
    const tipos = ['individual', 'coletivo'];
    const statusLista = ['agendada', 'em andamento', 'finalizada'];

    const idsUsuarios = [];
    const idsTurmas = [];
    const idsEquipes = [];
    const modalidadesCriadas = [];

    console.log('\n--- USUÁRIOS E PERFIS ---');
    for (let i = 0; i < usuariosDados.length; i++) {
        const idUsuario = await obterOuCriarUsuario(
            usuariosDados[i],
            usuarioDAO,
            atletaDAO,
            treinadorDAO,
            admDAO
        );
        idsUsuarios.push(idUsuario);
    }

    console.log('\n--- TURMAS (10) ---');
    for (let i = 1; i <= 10; i++) {
        const serie = `${(i % 3) + 1}o Ano`;
        const classif = `Turma ${i}`;
        await turmaDAO.inserirTurma(new Turma(null, serie, classif));
        const turmas = await turmaDAO.buscarTodos();
        const turmaCriada = turmas[turmas.length - 1];
        idsTurmas.push(turmaCriada.id);
        console.log(`[TURMA INSERIDA] ID: ${turmaCriada.id} | Série: ${serie} | Classificação: ${classif}`);
    }

    console.log('\n--- EQUIPES (10) ---');
    for (let i = 1; i <= 10; i++) {
        const nomeEquipe = `Equipe ${i}`;
        const idTreinador = idsUsuarios[i - 1];
        await equipeDAO.inserirEquipe(new Equipe(null, nomeEquipe, idTreinador));
        const equipes = await equipeDAO.buscarTodos();
        const equipeCriada = equipes[equipes.length - 1];
        idsEquipes.push(equipeCriada.id);
        console.log(`[EQUIPE INSERIDA] ID: ${equipeCriada.id} | Nome: ${nomeEquipe} | Treinador ID: ${idTreinador}`);
    }

    console.log('\n--- MODALIDADES (10) ---');
    for (let i = 1; i <= 10; i++) {
        const nomeModal = `Modalidade ${i}`;
        const localModal = `Local ${i}`;
        const gen = generos[i % generos.length];
        const tipo = tipos[i % tipos.length];
        const min = tipo === 'individual' ? 1 : 5;
        const max = tipo === 'individual' ? 2 : 12;

        await modalDAO.inserirModal(new Modalidade(null, nomeModal, localModal, gen, tipo, min, max));
        const modalidades = await modalDAO.buscarTodos();
        const modalCriada = modalidades[modalidades.length - 1];
        modalidadesCriadas.push(modalCriada);
        console.log(`[MODALIDADE INSERIDA] ID: ${modalCriada.id} | Nome: ${nomeModal} | Local: ${localModal} | ${gen} (${tipo}) | Min: ${min} / Max: ${max}`);
    }

    console.log('\n--- INSCRIÇÕES (10) ---');
    for (let i = 1; i <= 10; i++) {
        const esporte = modalidadesCriadas[i - 1].nome;
        const nasc = `2009-0${(i % 9) + 1}-15`;
        const idAtleta = idsUsuarios[i - 1];
        const idTurma = idsTurmas[i - 1];
        const idEquipe = idsEquipes[i - 1];

        await inscricaoDAO.inscrever(
            new Inscricao(null, esporte, nasc, idAtleta, idTurma, idEquipe)
        );
        console.log(`[INSCRIÇÃO INSERIDA] Esporte: ${esporte} | Atleta ID: ${idAtleta} | Turma ID: ${idTurma} | Equipe ID: ${idEquipe} | Nasc: ${nasc}`);
    }

    console.log('\n--- PARTIDAS (10) ---');
    for (let i = 1; i <= 10; i++) {
        const idModal = modalidadesCriadas[i - 1].id;
        const horario = `${String(8 + i).padStart(2, '0')}:00`;
        const localPartida = `Ginasio ${i}`;
        const status = statusLista[i % statusLista.length];
        const pontosA = i;
        const pontosB = i - 1;

        await partidaDAO.inserirPartida(
            new Partida(null, idModal, horario, localPartida, status, pontosA, pontosB)
        );
        console.log(`[PARTIDA INSERIDA] Modalidade ID: ${idModal} | Horário: ${horario} | Local: ${localPartida} | Status: ${status} | Placar: ${pontosA} x ${pontosB}`);
    }

    console.log('\nPopulação concluída com sucesso!');
}

main();