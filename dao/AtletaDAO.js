const sqlite3 = require('sqlite3')
const { open } = require('sqlite')
const Atleta = require('../modelo/atletaClass.js')

class AtletaDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        })
        return db
    }

    async inserirAtleta(atleta){
        let { id_usuario } = atleta
        const banco = await this.ConexaoBanco()
        await banco.run('INSERT INTO atleta(id_usuario) VALUES (?)', id_usuario)
    }

    async remover(id) {
        const banco = await this.ConexaoBanco()
        await banco.run('DELETE FROM atleta WHERE id = ?', id_usuario)
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco()
        const result = await banco.get('SELECT a.id_usuario, u.nome FROM atleta AS a JOIN usuario AS u ON a.id_usuario = u.id WHERE t.id_usuario = ?', id)
        return new Atleta(result.id_usuario, result.nome)
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco()
        const result = await banco.all('SELECT a.id_usuario, u.nome FROM atleta AS a JOIN usuario AS a ON a.id_usuario = u.id')
        let lista = []
        for (let registro of result)
            lista.push(new Adm(registro.id_usuario, registro.nome))
        return lista
    }
}

module.exports = AtletaDAO