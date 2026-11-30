const sqlite3 = require('sqlite3')
const { open } = require('sqlite')
const Turma = require('../modelo/turmaClass.js')

class TurmaDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        })
        return db
    }

    async inserirTurma(turma){
        let { serie, classif } = turma
        const banco = await this.ConexaoBanco()
        await banco.run('INSERT INTO turma(serie, classif) VALUES (?, ?)', serie, classif)
    }

    async atualizar(turma){
        let { id, serie, classif } = turma
        const banco = await this.ConexaoBanco()
        await banco.run('UPDATE turma SET serie = ?, classif = ? WHERE id = ?', serie, classif, id)
    }
    async remover(id) {
        const banco = await this.ConexaoBanco()
        await banco.run('DELETE FROM turma WHERE id = ?', id)
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco()
        const result = await banco.get('SELECT * FROM turma WHERE id = ?', id)
        if (!result) return null
        return new Turma(result.id, result.serie, result.classif)
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco()
        const result = await banco.all('SELECT * FROM turma')
        let lista = []
        for (let registro of result)
            lista.push(new Turma(registro.id, registro.serie, registro.classif))
        return lista
    }
}

module.exports = TurmaDAO