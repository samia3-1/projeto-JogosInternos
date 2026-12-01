const express = require('express');
const router = express.Router();

const PartidaEquipeDAO = require('../dao/PartidaEquipeDAO');
const partidaEquipeDAO = new PartidaEquipeDAO();

router.get('/', async (req, res) => {
    try {
        const registros = await partidaEquipeDAO.buscarTodos();
        res.status(200).json(registros);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar registros.' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { id_partida, id_equipe } = req.body;

        if (!id_partida || Number.isNaN(Number(id_partida)) || !id_equipe || Number.isNaN(Number(id_equipe))) {
            return res.status(400).json({ erro: 'Os campos id_partida e id_equipe são obrigatórios.' });
        }

        await partidaEquipeDAO.inserir(Number(id_partida), Number(id_equipe));
        res.status(201).json({
            mensagem: 'Equipe vinculada à partida com sucesso.',
            id_partida: Number(id_partida),
            id_equipe: Number(id_equipe)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao vincular equipe à partida.' });
    }
});

router.delete('/', async (req, res) => {
    try {
        const { id_partida, id_equipe } = req.body;

        if (!id_partida || Number.isNaN(Number(id_partida)) || !id_equipe || Number.isNaN(Number(id_equipe))) {
            return res.status(400).json({ erro: 'Os campos id_partida e id_equipe são obrigatórios.' });
        }

        await partidaEquipeDAO.remover(Number(id_partida), Number(id_equipe));
        res.status(200).json({ mensagem: 'Vínculo removido com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao remover vínculo.' });
    }
});

module.exports = router;