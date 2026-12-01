const express = require('express');
const router = express.Router();

const ModalDAO = require('../dao/ModalDAO');
const Modalidade = require('../modelo/modalClass.js');
const { exigirAdm } = require('../middlewares/permissao');

const modalDAO = new ModalDAO();

function formatarModalidade(modalidade) {
    return {
        id: modalidade.id,
        nome: modalidade.nome,
        local: modalidade.local,
        gen: modalidade.gen,
        tipo: modalidade.tipo,
        min: modalidade.min,
        max: modalidade.max
    };
}

function validarModalidade(corpo) {
    const { nome, local, gen, tipo, min, max } = corpo;

    if (!nome || !String(nome).trim() || String(nome).trim().length < 2) {
        return 'Informe o nome da modalidade (pelo menos 2 caracteres).';
    }
    if (!local || !String(local).trim() || String(local).trim().length < 2) {
        return 'Informe o local da modalidade.';
    }
    if (!['feminino', 'masculino', 'misto'].includes(String(gen || '').trim())) {
        return 'Selecione um gênero válido (feminino, masculino ou misto).';
    }
    if (!['individual', 'coletivo'].includes(String(tipo || '').trim())) {
        return 'Selecione um tipo válido (individual ou coletivo).';
    }

    const minNum = Number(min);
    const maxNum = Number(max);

    if (min === undefined || min === null || String(min).trim() === '' || Number.isNaN(minNum) || minNum < 1) {
        return 'Informe um mínimo de participantes válido (maior ou igual a 1).';
    }
    if (max === undefined || max === null || String(max).trim() === '' || Number.isNaN(maxNum) || maxNum < 1) {
        return 'Informe um máximo de participantes válido (maior ou igual a 1).';
    }
    if (maxNum < minNum) {
        return 'O máximo de participantes não pode ser menor que o mínimo.';
    }

    return null;
}

router.get('/', async (req, res) => {
    try {
        const modalidades = await modalDAO.buscarTodos();
        res.status(200).json(modalidades.map(formatarModalidade));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar modalidades.' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id) || id <= 0) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const modalidade = await modalDAO.buscarPorId(id);
        if (!modalidade) {
            return res.status(404).json({ erro: 'Modalidade não encontrada.' });
        }

        res.status(200).json(formatarModalidade(modalidade));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar modalidade.' });
    }
});

router.post('/', exigirAdm, async (req, res) => {
    try {
        const erroValidacao = validarModalidade(req.body);
        if (erroValidacao) {
            return res.status(400).json({ erro: erroValidacao });
        }

        const { nome, local, gen, tipo, min, max } = req.body;
        const modalidade = new Modalidade(
            null,
            String(nome).trim(),
            String(local).trim(),
            String(gen).trim(),
            String(tipo).trim(),
            Number(min),
            Number(max)
        );

        await modalDAO.inserirModal(modalidade);
        res.status(201).json({
            mensagem: 'Modalidade cadastrada com sucesso.',
            modalidade: formatarModalidade(modalidade)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao cadastrar modalidade.' });
    }
});

router.put('/:id', exigirAdm, async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id) || id <= 0) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await modalDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Modalidade não encontrada para atualizar.' });
        }

        const erroValidacao = validarModalidade(req.body);
        if (erroValidacao) {
            return res.status(400).json({ erro: erroValidacao });
        }

        const { nome, local, gen, tipo, min, max } = req.body;
        const modalidade = new Modalidade(
            id,
            String(nome).trim(),
            String(local).trim(),
            String(gen).trim(),
            String(tipo).trim(),
            Number(min),
            Number(max)
        );

        await modalDAO.atualizar(modalidade);
        res.status(200).json({
            mensagem: 'Modalidade atualizada com sucesso.',
            modalidade: formatarModalidade(modalidade)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao atualizar modalidade.' });
    }
});

router.delete('/:id', exigirAdm, async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id) || id <= 0) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await modalDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Modalidade não encontrada para remover.' });
        }

        await modalDAO.remover(id);
        res.status(200).json({ mensagem: 'Modalidade removida com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao remover modalidade.' });
    }
});

module.exports = router;