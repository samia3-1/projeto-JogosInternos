const express = require('express');
const router = express.Router();
const UsuarioDAO = require('../dao/UsuarioDAO');
const Usuario = require('../modelo/usuarioClass.js');

const dao = new UsuarioDAO();

router.get('/', async (req, res) => {
    try {
        const lista = await dao.buscarTodos();
        res.json(lista.map(u => ({ id: u.id, nome: u.nome, email: u.email })));
    } catch (err) {
        res.status(500).json({ erro: err.message });
    }
});

router.post('/', async (req, res) => {
    try {
        const { nome, email, senha } = req.body;
        if (!nome || !email || !senha) {
            return res.status(400).json({ erro: 'Preencha nome, e-mail e senha.' });
        }

        const usuario = new Usuario(null, nome.trim(), email.trim(), senha.trim());
        const id = await dao.inserirUsuario(usuario);
        res.status(201).json({ mensagem: 'Usuário cadastrado.', id });
    } catch (err) {
        res.status(500).json({ erro: err.message });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const { nome, email, senha } = req.body;
        const atual = await dao.buscarPorId(req.params.id);
        if (!atual) {
            return res.status(404).json({ erro: 'Usuário não encontrado.' });
        }

        const usuario = new Usuario(
            Number(req.params.id),
            nome ? nome.trim() : atual.nome,
            email ? email.trim() : atual.email,
            senha ? senha.trim() : atual.senha
        );
        await dao.atualizar(usuario);
        res.json({ mensagem: 'Usuário atualizado.' });
    } catch (err) {
        res.status(500).json({ erro: err.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        await dao.remover(req.params.id);
        res.json({ mensagem: 'Usuário removido.' });
    } catch (err) {
        res.status(500).json({ erro: err.message });
    }
});

module.exports = router;