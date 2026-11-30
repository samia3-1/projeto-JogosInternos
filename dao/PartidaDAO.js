const sqlite3 = require('sqlite3')
const { open } = require('sqlite')
const Partida = require('../modelo/partidaClass.js')

class PartidaDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        })
        return db
    }

    async inserirPartida(partida){
        let { id_modal, horario, local, status, pontosA, pontosB } = partida
        const banco = await this.ConexaoBanco()
        await banco.run(
            'INSERT INTO partida(id_modal, horario, local, status, pontosA, pontosB) VALUES (?, ?, ?, ?, ?, ?)',
            id_modal, horario, local, status, pontosA, pontosB)
    }

    async atualizar(partida){
        let { id, id_modal, horario, local, status, pontosA, pontosB } = partida
        const banco = await this.ConexaoBanco()
        await banco.run(
            'UPDATE partida SET id_modal = ?, horario = ?, local = ?, status = ?, pontosA = ?, pontosB = ? WHERE id = ?',
             id_modal, horario, local, status, pontosA, pontosB, id)
    }
    async remover(id) {
        const banco = await this.ConexaoBanco()
        await banco.run('DELETE FROM partida WHERE id = ?', id)
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco()
        const result = await banco.get('SELECT * FROM partida WHERE id = ?', id)
        if (!result) return null
        return new Partida(
            result.id, result.id_modal, result.horario, result.local, result.status, result.pontosA, result.pontosB)
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco()
        const result = await banco.all('SELECT * FROM partida')
        let lista = []
        for (let registro of result)
            lista.push(new Partida(
            registro.id, registro.id_modal, registro.horario, registro.local, registro.status, registro.pontosA, registro.pontosB))
        return lista
    }
}

module.exports = PartidaDAO