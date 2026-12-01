const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const Partida = require('../modelo/partidaClass.js');

class PartidaDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: path.join(__dirname, '..', 'database.db'),
            driver: sqlite3.Database
        });
        return db;
    }

    async inserirPartida(partida) {
        const idModal = partida.id_modal ?? partida.idModal;
        const { horario, local, status, pontosA, pontosB } = partida;
        const banco = await this.ConexaoBanco();
        try {
            await banco.run(
                'INSERT INTO partida(id_modal, horario, local, status, pontosA, pontosB) VALUES (?, ?, ?, ?, ?, ?)',
                idModal, horario, local, status, pontosA, pontosB
            );
        } finally {
            await banco.close();
        }
    }

    async atualizar(partida) {
        const idModal = partida.id_modal ?? partida.idModal;
        const { id, horario, local, status, pontosA, pontosB } = partida;
        const banco = await this.ConexaoBanco();
        try {
            await banco.run(
                'UPDATE partida SET id_modal = ?, horario = ?, local = ?, status = ?, pontosA = ?, pontosB = ? WHERE id = ?',
                idModal, horario, local, status, pontosA, pontosB, id
            );
        } finally {
            await banco.close();
        }
    }

    async remover(id) {
        const banco = await this.ConexaoBanco();
        try {
            await banco.run('DELETE FROM partida WHERE id = ?', id);
        } finally {
            await banco.close();
        }
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco();
        try {
            const result = await banco.get('SELECT * FROM partida WHERE id = ?', id);
            if (!result) return null;
            return new Partida(
                result.id, result.id_modal, result.horario, result.local, result.status, result.pontosA, result.pontosB
            );
        } finally {
            await banco.close();
        }
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco();
        try {
            const result = await banco.all('SELECT * FROM partida');
            const lista = [];
            for (const registro of result) {
                lista.push(
                    new Partida(
                        registro.id, registro.id_modal, registro.horario, registro.local, registro.status, registro.pontosA, registro.pontosB
                    )
                );
            }
            return lista;
        } finally {
            await banco.close();
        }
    }
}

module.exports = PartidaDAO;