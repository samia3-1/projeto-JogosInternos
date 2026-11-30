const ConexaoBanco = require('../ConexaoBanco');

async function tabelaUsuario() {
    const conexao = new ConexaoBanco();
    const db = await conexao.conexaoBanco();

    await db.exec(`
        CREATE TABLE IF NOT EXISTS usuario (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL
        );
    `);

    console.log('Tabela usuario criada!');
    await db.close();
}

tabelaUsuario();