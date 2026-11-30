const sqlite3 = require('sqlite3')
const { open } = require('sqlite')
const Adm = require('../modelo/admClass.js')

class AdmDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        })
        return db
    }

    async inserirAdm(adm){
        let { id_usuario } = adm
        const banco = await this.ConexaoBanco()
        await banco.run('INSERT INTO adm(id_usuario) VALUES (?)', id_usuario)
    }

    async remover(id_usuario) {
        const banco = await this.ConexaoBanco()
        await banco.run('DELETE FROM adm WHERE id_usuario = ?', id_usuario)
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco()
        const result = await banco.get(
        'SELECT a.id_usuario, u.nome FROM adm as a join usuario as u on a.id_usuario = u.id WHERE a.id_usuario = ?', id)
        if (!result) return null
        return new Adm(result.id_usuario, result.nome)
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco()
        const result = await banco.all('SELECT a.id_usuario, u.nome FROM adm as a join usuario as u on a.id_usuario = u.id')
        let lista = []
        for (let registro of result)
            lista.push(new Adm(registro.id_usuario, registro.nome))
        return lista
    }
}

module.exports = AdmDAO