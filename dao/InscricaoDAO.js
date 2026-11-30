const sqlite3 = require('sqlite3')
const { open } = require('sqlite')
const Inscricao = require('../modelo/inscricaoClass.js')

class InscricaoDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        })
        return db
    }

    async inscrever(inscricao){
        let { esporte, nasc, id_atleta, id_turma, id_equipe } = inscricao
        const banco = await this.ConexaoBanco()
        await banco.run(
            'INSERT INTO inscricao(esporte, nasc, id_atleta, id_turma, id_equipe) VALUES (?, ?, ?, ?, ?)', 
            esporte, nasc, id_atleta, id_turma, id_equipe)
    }

    async atualizar(inscricao) {
    let { id, esporte, nasc, id_atleta, id_turma, id_equipe } = inscricao;
    const banco = await this.ConexaoBanco();
    await banco.run(
        'UPDATE inscricao SET esporte = ?, nasc = ?, id_atleta = ?, id_turma = ?, id_equipe = ? WHERE id = ?',
        esporte, nasc, id_atleta, id_turma, id_equipe, id );
}
    async remover(id) {
        const banco = await this.ConexaoBanco()
        await banco.run('DELETE FROM inscricao WHERE id = ?', id)
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco()
        const result = await banco.get('SELECT * FROM inscricao WHERE id = ?', id)
        if (!result) return null
        return new Inscricao(result.id,
                result.esporte,
                result.nasc,
                result.id_atleta,
                result.id_turma,
                result.id_equipe)
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco()
        const result = await banco.all('SELECT * FROM inscricao')
        let lista = []
        for (let registro of result)
            lista.push(new Inscricao(registro.id,
                registro.esporte,
                registro.nasc,
                registro.id_atleta,
                registro.id_turma,
                registro.id_equipe))
        return lista
    }
}

module.exports = InscricaoDAO