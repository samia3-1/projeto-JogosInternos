const express = require('express');
const router = express.Router();

const TreinadorDAO = require('../dao/TreinadorDAO');
const Treinador = require('../modelo/treinadorClass.js');

const treinadorDAO = new TreinadorDAO();

function formatarTreinador(treinador) {
    return {
        id_usuario: treinador.id_usuario,
        nome: treinador.nome
    };
}

router.get('/', async (req, res) => {
    try {
        const treinadores = await treinadorDAO.buscarTodos();
        res.status(200).json(treinadores.map(formatarTreinador));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar treinadores.' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const treinador = await treinadorDAO.buscarPorId(id);
        if (!treinador) {
            return res.status(404).json({ erro: 'Treinador não encontrado.' });
        }

        res.status(200).json(formatarTreinador(treinador));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar treinador.' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { id_usuario } = req.body;

        if (!id_usuario || Number.isNaN(Number(id_usuario))) {
            return res.status(400).json({ erro: 'O campo id_usuario é obrigatório.' });
        }

        const treinador = new Treinador();
        treinador.id_usuario = Number(id_usuario);

        await treinadorDAO.inserirTreinador(treinador);
        res.status(201).json({
            mensagem: 'Treinador cadastrado com sucesso.',
            treinador: formatarTreinador(treinador)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao cadastrar treinador.' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await treinadorDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Treinador não encontrado para remover.' });
        }

        await treinadorDAO.remover(id);
        res.status(200).json({ mensagem: 'Treinador removido com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao remover treinador.' });
    }
});

module.exports = router;