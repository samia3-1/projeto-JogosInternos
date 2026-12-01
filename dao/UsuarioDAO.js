const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const Usuario = require('../modelo/usuarioClass.js');

class UsuarioDAO {
    async ConexaoBanco() {
        const db = await open({
            filename: 'database.db',
            driver: sqlite3.Database
        });
        return db;
    }

    async inserirUsuario(usuario) {
        const { nome, email, senha } = usuario;
        const banco = await this.ConexaoBanco();
        const res = await banco.run(
            'INSERT INTO usuario(nome, email, senha) VALUES (?, ?, ?)',
            nome,
            email,
            senha
        );
        return res.lastID;
    }

    async atualizar(usuario) {
        const { id, nome, email, senha } = usuario;
        const banco = await this.ConexaoBanco();
        await banco.run(
            'UPDATE usuario SET nome = ?, email = ?, senha = ? WHERE id = ?',
            nome,
            email,
            senha,
            id
        );
    }

    async remover(id) {
        const banco = await this.ConexaoBanco();
        await banco.run('DELETE FROM usuario WHERE id = ?', id);
    }

    async buscarPorId(id) {
        const banco = await this.ConexaoBanco();
        const result = await banco.get('SELECT * FROM usuario WHERE id = ?', id);
        if (!result) return null;
        return new Usuario(result.id, result.nome, result.email, result.senha);
    }

    async buscarPorEmail(email) {
        const banco = await this.ConexaoBanco();
        const result = await banco.get('SELECT * FROM usuario WHERE email = ?', email);
        if (!result) return null;
        return new Usuario(result.id, result.nome, result.email, result.senha);
    }

    async buscarTodos() {
        const banco = await this.ConexaoBanco();
        const result = await banco.all('SELECT * FROM usuario');
        const lista = [];
        for (const registro of result) {
            lista.push(new Usuario(registro.id, registro.nome, registro.email, registro.senha));
        }
        return lista;
    }
}

module.exports = UsuarioDAO;