const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

class EquipeModalDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        });
        return db;
    }

    async inserir(id_modal, id_equipe) {
        const banco = await this.ConexaoBanco();
        await banco.run(
            'INSERT INTO equipe_modal(id_modal, id_equipe) VALUES (?, ?)',
            id_modal,
            id_equipe
        );
    }

    async remover(id_modal, id_equipe) {
        const banco = await this.ConexaoBanco();
        await banco.run(
            'DELETE FROM equipe_modal WHERE id_modal = ? AND id_equipe = ?',
            id_modal,
            id_equipe
        );
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco();
        return await banco.all('SELECT * FROM equipe_modal');
    }
}

module.exports = EquipeModalDAO;