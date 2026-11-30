const sqlite3 = require('sqlite3')
const { open } = require('sqlite')
const Usuario = require('../modelo/usuarioClass.js')

class UsuarioDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        })
        return db
    }

    async inserirUsuario(usuario){
        let { nome, id } = usuario
        const banco = await this.ConexaoBanco()
        await banco.run('INSERT INTO usuario(nome, id) VALUES (?, ?)', nome, id)
    }

    async atualizar(usuario){
        let { nome, id } = usuario
        const banco = await this.ConexaoBanco()
        await banco.run('UPDATE usuario SET nome = ? WHERE id = ?', nome, id)
    }
    async remover(id) {
        const banco = await this.ConexaoBanco()
        await banco.run('DELETE FROM usuario WHERE id = ?', id)
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco()
        const result = await banco.get('SELECT * FROM usuario WHERE id = ?', id)
        if (!result) return null
        return new Usuario(result.nome, result.id)
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco()
        const result = await banco.all('SELECT * FROM usuario')
        let lista = []
        for (let registro of result)
            lista.push(new Usuario(registro.nome, registro.id))
        return lista
    }
}


module.exports = UsuarioDAO