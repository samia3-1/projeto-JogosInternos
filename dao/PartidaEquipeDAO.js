const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

class PartidaEquipeDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        });
        return db;
    }

    async inserir(id_partida, id_equipe) {
        const banco = await this.ConexaoBanco();
        await banco.run(
            'INSERT INTO partida_equipe(id_partida, id_equipe) VALUES (?, ?)',
            id_partida,
            id_equipe
        );
    }

    async remover(id_partida, id_equipe) {
        const banco = await this.ConexaoBanco();
        await banco.run(
            'DELETE FROM partida_equipe WHERE id_partida = ? AND id_equipe = ?',
            id_partida,
            id_equipe
        );
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco();
        return await banco.all('SELECT * FROM partida_equipe');
    }
}

module.exports = PartidaEquipeDAO;