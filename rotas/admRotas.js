const express = require('express');
const router = express.Router();

const AdmDAO = require('../dao/AdmDAO');
const Adm = require('../modelo/admClass.js');

const admDAO = new AdmDAO();

function formatarAdm(adm) {
    return {
        id_usuario: adm.id_usuario,
        nome: adm.nome
    };
}

router.get('/', async (req, res) => {
    try {
        const admins = await admDAO.buscarTodos();
        res.status(200).json(admins.map(formatarAdm));
    } catch (erro) {
        console.error('Erro ao listar admins:', erro);
        res.status(500).json({ erro: 'Erro interno ao buscar administradores.' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const adm = await admDAO.buscarPorId(id);
        if (!adm) {
            return res.status(404).json({ erro: 'Administrador não encontrado.' });
        }

        res.status(200).json(formatarAdm(adm));
    } catch (erro) {
        console.error('Erro ao buscar admin por ID:', erro);
        res.status(500).json({ erro: 'Erro interno ao buscar administrador.' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { id_usuario } = req.body;

        if (!id_usuario || Number.isNaN(Number(id_usuario))) {
            return res.status(400).json({ erro: 'O campo id_usuario é obrigatório.' });
        }

        const adm = new Adm();
        adm.id_usuario = Number(id_usuario);

        await admDAO.inserirAdm(adm);
        res.status(201).json({
            mensagem: 'Administrador cadastrado com sucesso.',
            adm: formatarAdm(adm)
        });
    } catch (erro) {
        console.error('Erro ao inserir admin:', erro);
        res.status(500).json({ erro: 'Erro interno ao cadastrar administrador.' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await admDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Administrador não encontrado para remover.' });
        }

        await admDAO.remover(id);
        res.status(200).json({ mensagem: 'Administrador removido com sucesso.' });
    } catch (erro) {
        console.error('Erro ao remover admin:', erro);
        res.status(500).json({ erro: 'Erro interno ao remover administrador.' });
    }
});

module.exports = router;