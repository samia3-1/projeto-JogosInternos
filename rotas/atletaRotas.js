const express = require('express');
const router = express.Router();

const AtletaDAO = require('../dao/AtletaDAO');
const Atleta = require('../modelo/atletaClass.js');

const atletaDAO = new AtletaDAO();

function formatarAtleta(atleta) {
    return {
        id_usuario: atleta.id_usuario,
        nome: atleta.nome
    };
}

router.get('/', async (req, res) => {
    try {
        const atletas = await atletaDAO.buscarTodos();
        res.status(200).json(atletas.map(formatarAtleta));
    } catch (erro) {
        console.error('Erro ao listar atletas:', erro);
        res.status(500).json({ erro: 'Erro interno ao buscar atletas.' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const atleta = await atletaDAO.buscarPorId(id);
        if (!atleta) {
            return res.status(404).json({ erro: 'Atleta não encontrado.' });
        }

        res.status(200).json(formatarAtleta(atleta));
    } catch (erro) {
        console.error('Erro ao buscar atleta por ID:', erro);
        res.status(500).json({ erro: 'Erro interno ao buscar atleta.' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { id_usuario } = req.body;

        if (!id_usuario || Number.isNaN(Number(id_usuario))) {
            return res.status(400).json({ erro: 'O campo id_usuario é obrigatório.' });
        }

        const atleta = new Atleta();
        atleta.id_usuario = Number(id_usuario);

        await atletaDAO.inserirAtleta(atleta);
        res.status(201).json({
            mensagem: 'Atleta cadastrado com sucesso.',
            atleta: formatarAtleta(atleta)
        });
    } catch (erro) {
        console.error('Erro ao inserir atleta:', erro);
        res.status(500).json({ erro: 'Erro interno ao cadastrar atleta.' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await atletaDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Atleta não encontrado para remover.' });
        }

        await atletaDAO.remover(id);
        res.status(200).json({ mensagem: 'Atleta removido com sucesso.' });
    } catch (erro) {
        console.error('Erro ao remover atleta:', erro);
        res.status(500).json({ erro: 'Erro interno ao remover atleta.' });
    }
});

module.exports = router;