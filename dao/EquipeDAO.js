const sqlite3 = require('sqlite3')
const { open } = require('sqlite')
const Equipe = require('../modelo/equipeClass.js')

class EquipeDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        })
        return db
    }

    async inserirEquipe(equipe){
        let { nome, id_treinador } = equipe
        const banco = await this.ConexaoBanco()
        await banco.run('INSERT INTO equipe(nome, id_treinador) VALUES (?, ?)', nome, id_treinador)
    }

    async atualizar(equipe){
        let { id, nome, id_treinador } = equipe
        const banco = await this.ConexaoBanco()
        await banco.run('UPDATE equipe SET nome = ?, id_treinador = ? WHERE id = ?', nome, id_treinador, id)
    }

    async remover(id) {
        const banco = await this.ConexaoBanco()
        await banco.run('DELETE FROM equipe WHERE id = ?', id)
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco()
        const result = await banco.get('SELECT * FROM equipe WHERE id = ?', id)
        if (!result) return null
        return new Equipe(result.id, result.nome, result.id_treinador)
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco()
        const result = await banco.all('SELECT * FROM equipe')
        let lista = []
        for (let registro of result)
            lista.push(new Equipe(registro.id, registro.nome, registro.id_treinador))
        return lista
    }
}

module.exports = EquipeDAO