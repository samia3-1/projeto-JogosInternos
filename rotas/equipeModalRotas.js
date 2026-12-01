const express = require('express');
const router = express.Router();

const EquipeModalDAO = require('../dao/EquipeModalDAO');
const equipeModalDAO = new EquipeModalDAO();

router.get('/', async (req, res) => {
    try {
        const registros = await equipeModalDAO.buscarTodos();
        res.status(200).json(registros);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar vínculos.' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { id_modal, id_equipe } = req.body;

        if (!id_modal || Number.isNaN(Number(id_modal)) || !id_equipe || Number.isNaN(Number(id_equipe))) {
            return res.status(400).json({ erro: 'Os campos id_modal e id_equipe são obrigatórios.' });
        }

        await equipeModalDAO.inserir(Number(id_modal), Number(id_equipe));
        res.status(201).json({
            mensagem: 'Vínculo cadastrado com sucesso.',
            id_modal: Number(id_modal),
            id_equipe: Number(id_equipe)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao cadastrar vínculo.' });
    }
});

router.delete('/', async (req, res) => {
    try {
        const { id_modal, id_equipe } = req.body;

        if (!id_modal || Number.isNaN(Number(id_modal)) || !id_equipe || Number.isNaN(Number(id_equipe))) {
            return res.status(400).json({ erro: 'Os campos id_modal e id_equipe são obrigatórios.' });
        }

        await equipeModalDAO.remover(Number(id_modal), Number(id_equipe));
        res.status(200).json({ mensagem: 'Vínculo removido com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao remover vínculo.' });
    }
});

module.exports = router;