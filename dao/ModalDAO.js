const sqlite3 = require('sqlite3')
const { open } = require('sqlite')
const Modal = require('../modelo/modalClass.js')

class ModalDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        })
        return db
    }

    async inserirModal(modalidade){
        let { nome, local, gen, tipo, min, max } = modalidade
        const banco = await this.ConexaoBanco()
        await banco.run('INSERT INTO modalidade(nome, local, gen, tipo, min, max) VALUES ( ?, ?, ?, ?, ?, ?)',
             nome, local, gen, tipo, min, max)
    }

    async atualizar(modalidade){
        let { id, nome, local, gen, tipo, min, max } = modalidade
        const banco = await this.ConexaoBanco()
        await banco.run('UPDATE modalidade SET nome = ?, local = ?, gen = ?, tipo = ?, min = ?, max = ? WHERE id = ?', 
            nome, local, gen, tipo, min, max, id)
    }
    async remover(id) {
        const banco = await this.ConexaoBanco()
        await banco.run('DELETE FROM modalidade WHERE id = ?', id)
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco()
        const result = await banco.get('SELECT * FROM modalidade WHERE id = ?', id)
        if (!result) return null
        return new Modal(result.id, result.nome, result.local, result.gen, result.tipo, result.min, result.max)
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco()
        const result = await banco.all('SELECT * FROM modalidade')
        let lista = []
        for (let registro of result)
            lista.push(new Modal(registro.id, registro.nome, registro.local, registro.gen, registro.tipo, registro.min, registro.max))
        return lista
    }
}

module.exports = ModalDAO