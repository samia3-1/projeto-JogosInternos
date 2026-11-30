const sqlite3 = require('sqlite3')
const { open } = require('sqlite')
const Treinador = require('../modelo/treinadorClass.js')

class TreinadorDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        })
        return db
    }

    async inserirTreinador(treinador){
        let { id_usuario } = treinador
        const banco = await this.ConexaoBanco()
        await banco.run('INSERT INTO treinador(id_usuario) VALUES (?)', id_usuario)
    }

    async remover(id) {
        const banco = await this.ConexaoBanco()
        await banco.run('DELETE FROM treinador WHERE id_usuario = ?', id)
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco()
        const result = await banco.get(
        'SELECT t.id_usuario, u.nome FROM usuario as u join treinador as t on t.id_usuario = u.id WHERE t.id_usuario = ?', id)
        if (!result) return null
        return new Treinador(result.id_usuario, result.nome)
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco()
        const result = await banco.all('SELECT t.id_usuario, u.nome FROM usuario as u join treinador as t on t.id_usuario = u.id')
        let lista = []
        for (let registro of result)
            lista.push(new Treinador(registro.id_usuario, registro.nome))
        return lista
    }
}

module.exports = TreinadorDAO