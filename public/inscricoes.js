function lerCookie(nome) {
    const partes = document.cookie.split('; ');
    for (const parte of partes) {
        const [chave, ...resto] = parte.split('=');
        if (chave === nome) {
            return decodeURIComponent(resto.join('='));
        }
    }
    return null;
}

if (lerCookie('logado') !== '1') {
    window.location.href = '/index.html';
}

const ehAdm = lerCookie('perfil') === 'adm';
const idUsuarioLogado = Number(lerCookie('id_usuario'));

const telaLista = document.getElementById('tela-lista');
const telaForm = document.getElementById('tela-form');
const tabelaCorpo = document.getElementById('tabela-corpo');
const corpoVagas = document.getElementById('corpo-vagas');
const selectTipo = document.getElementById('tipo_inscricao');
const gatilhoModalidade = document.getElementById('gatilho-modalidade');
const blocoSeletorModalidade = document.getElementById('bloco-seletor-modalidade');
const selectModalidade = document.getElementById('modalidade-select');
const esporteEscolhidoTexto = document.getElementById('esporte-escolhido-texto');
const inputEsporte = document.getElementById('esporte');
const boxTurmasDisponiveis = document.getElementById('box-turmas-disponiveis');
const conteudoTurmasDisponiveis = document.getElementById('conteudo-turmas-disponiveis');
const inputIdTurma = document.getElementById('id_turma');
const campoEquipe = document.getElementById('campo-equipe');
const avisoIndividual = document.getElementById('aviso-individual');
const selectEquipe = document.getElementById('id_equipe');
const campoIdAtleta = document.getElementById('campo-id-atleta');
const msgLista = document.getElementById('msg-lista');
const msgForm = document.getElementById('msg-form');
const tituloForm = document.getElementById('titulo-form');
const infoPerfil = document.getElementById('info-perfil');
const form = document.getElementById('form-inscricao');
const btnNovo = document.getElementById('btn-novo');

let modalidadesCache = [];
let equipesCache = [];
let inscricoesCache = [];

if (ehAdm) {
    infoPerfil.textContent = 'Perfil ADM: você pode criar, editar e remover inscrições coletivas ou individuais.';
    campoIdAtleta.classList.remove('escondido');
} else {
    infoPerfil.textContent = `Usuário comum (ID #${idUsuarioLogado || '-'}): você pode fazer inscrição coletiva ou individual (1x1) e gerenciar apenas as suas inscrições.`;
    campoIdAtleta.classList.add('escondido');
}

function ehModalidadeIndividual(mod) {
    const tipo = String(mod?.tipo || '').trim().toLowerCase();
    const nome = String(mod?.nome || '').trim().toLowerCase();

    if (
        tipo.includes('indiv') ||
        tipo.includes('1x1') ||
        tipo.includes('solo') ||
        tipo.includes('dupla')
    ) {
        return true;
    }

    return ['xadrez', 'dama', 'tenis de mesa', 'tênis de mesa', 'atletismo', 'natacao', 'natação', 'judo', 'judô'].some(
        (chave) => nome === chave || nome.includes(chave)
    );
}

function obterModalidadesFiltradas(tipoInscricaoAtual = selectTipo.value) {
    const querIndividual = tipoInscricaoAtual === 'individual';
    const filtradas = modalidadesCache.filter((m) => ehModalidadeIndividual(m) === querIndividual);

    if (filtradas.length > 0) {
        return filtradas;
    }

    return modalidadesCache;
}

function obterEquipesDaModalidade(esporteAtual) {
    const esporteNorm = String(esporteAtual || '').trim().toLowerCase();
    if (!esporteNorm) return [];

    return equipesCache.filter((eq) => {
        const modEq = String(eq.modalidade || '').trim().toLowerCase();
        return modEq.length > 0 && modEq === esporteNorm;
    });
}

function atualizarOpcoesEquipeFiltradas(equipePreservada = '') {
    const esporteAtual = inputEsporte.value.trim();
    const valorAlvo = equipePreservada || selectEquipe.value;
    const disponiveis = esporteAtual ? obterEquipesDaModalidade(esporteAtual) : [];

    selectEquipe.innerHTML = esporteAtual
        ? '<option value="">Selecione uma equipe da modalidade</option>'
        : '<option value="">Escolha a modalidade primeiro</option>';

    for (const eq of disponiveis) {
        const limite = Number(eq.limite_max || 12);
        const ocupadas = inscricoesCache.filter(
            (ins) => (ins.tipo_inscricao || 'coletiva') !== 'individual' && Number(ins.id_equipe) === Number(eq.id)
        ).length;
        const cheia = ocupadas >= limite;
        const turmaRotulo = eq.id_turma ? `Turma #${eq.id_turma}` : 'Turma livre';

        const option = document.createElement('option');
        option.value = String(eq.id);
        option.textContent = `${eq.nome} - ${turmaRotulo} (${ocupadas}/${limite} vagas)${cheia ? ' - LOTADA' : ''}`;
        selectEquipe.appendChild(option);
    }

    if (valorAlvo && disponiveis.some((eq) => String(eq.id) === String(valorAlvo))) {
        selectEquipe.value = String(valorAlvo);
    } else {
        selectEquipe.value = '';
    }
}

function atualizarDisponibilidadeModalidade() {
    const esporteAtual = inputEsporte.value.trim();
    const ehIndividual = selectTipo.value === 'individual';

    if (!esporteAtual) {
        boxTurmasDisponiveis.classList.add('escondido');
        conteudoTurmasDisponiveis.innerHTML = '';
        return;
    }

    boxTurmasDisponiveis.classList.remove('escondido');

    const modEncontrada = modalidadesCache.find(
        (m) => String(m.nome || '').trim().toLowerCase() === esporteAtual.toLowerCase()
    );

    if (ehIndividual) {
        const inscritosNoEsporte = inscricoesCache.filter(
            (ins) => (ins.tipo_inscricao || 'coletiva') === 'individual'
                && String(ins.esporte || '').trim().toLowerCase() === esporteAtual.toLowerCase()
        );
        const turmasUnicas = [...new Set(inscritosNoEsporte.map((i) => i.id_turma).filter(Boolean))];
        const infoLocal = modEncontrada?.local ? ` • Local: <strong>${modEncontrada.local}</strong>` : '';

        conteudoTurmasDisponiveis.innerHTML = `
            <div>Modalidade individual: <strong>${esporteAtual}</strong>${infoLocal}</div>
            <ul>
                <li>Disputa 1x1 (sem necessidade de equipe).</li>
                <li>Inscritos nesse esporte: <strong>${inscritosNoEsporte.length}</strong>${turmasUnicas.length ? ` (Turmas: ${turmasUnicas.map((t) => `#${t}`).join(', ')})` : ''}.</li>
            </ul>
        `;
        return;
    }

    const equipesFiltradas = obterEquipesDaModalidade(esporteAtual);

    if (!equipesFiltradas.length) {
        conteudoTurmasDisponiveis.innerHTML = `Nenhuma equipe/turma cadastrada para <strong>${esporteAtual}</strong>. Vincule uma equipe a essa modalidade na tela de Equipes para abrir inscrições.`;
        return;
    }

    const linhasTurmas = equipesFiltradas.map((eq) => {
        const limite = Number(eq.limite_max || 12);
        const ocupadas = inscricoesCache.filter(
            (ins) => (ins.tipo_inscricao || 'coletiva') !== 'individual' && Number(ins.id_equipe) === Number(eq.id)
        ).length;
        const vagasRestantes = Math.max(0, limite - ocupadas);
        const turmaTexto = eq.id_turma ? `Turma #${eq.id_turma}` : 'Turma livre';
        const statusTexto = vagasRestantes > 0
            ? `<span class="badge-ok">${vagasRestantes} vaga(s) disponível(is)</span>`
            : `<span class="badge-cheia">Sem vagas</span>`;

        return `<li><strong>${turmaTexto}</strong> — Equipe: <strong>${eq.nome}</strong> — ${statusTexto}</li>`;
    });

    const infoMod = modEncontrada
        ? `<div>Modalidade: <strong>${modEncontrada.nome}</strong>${modEncontrada.local ? ` • Local: <strong>${modEncontrada.local}</strong>` : ''}</div>`
        : `<div>Modalidade: <strong>${esporteAtual}</strong></div>`;

    conteudoTurmasDisponiveis.innerHTML = `
        ${infoMod}
        <ul>${linhasTurmas.join('')}</ul>
    `;
}

function limparEsporteSelecionado() {
    selectModalidade.value = '';
    inputEsporte.value = '';
    esporteEscolhidoTexto.textContent = '';
    esporteEscolhidoTexto.classList.add('escondido');
    boxTurmasDisponiveis.classList.add('escondido');
    conteudoTurmasDisponiveis.innerHTML = '';
    atualizarOpcoesEquipeFiltradas('');
}

function montarOpcoesModalidades(valorAtual = '') {
    const listaMod = obterModalidadesFiltradas(selectTipo.value);
    selectModalidade.innerHTML = '<option value="">Escolha a modalidade cadastrada...</option>';

    for (const mod of listaMod) {
        const opt = document.createElement('option');
        opt.value = mod.nome;
        opt.textContent = mod.local ? `${mod.nome} (${mod.local})` : mod.nome;
        selectModalidade.appendChild(opt);
    }

    if (valorAtual) {
        const achou = listaMod.find(
            (m) => String(m.nome || '').trim().toLowerCase() === String(valorAtual).trim().toLowerCase()
        );
        if (achou) {
            selectModalidade.value = achou.nome;
            inputEsporte.value = achou.nome;
            esporteEscolhidoTexto.textContent = `Modalidade selecionada: ${achou.nome}`;
            esporteEscolhidoTexto.classList.remove('escondido');
            blocoSeletorModalidade.classList.add('escondido');
            atualizarOpcoesEquipeFiltradas(selectEquipe.value);
            return;
        }
    }

    limparEsporteSelecionado();
}

function atualizarModoTipoInscricao() {
    const ehIndividual = selectTipo.value === 'individual';
    if (ehIndividual) {
        campoEquipe.classList.add('escondido');
        avisoIndividual.classList.remove('escondido');
        selectEquipe.value = '';
    } else {
        campoEquipe.classList.remove('escondido');
        avisoIndividual.classList.add('escondido');
    }

    const esporteAtual = inputEsporte.value.trim();
    const listaMod = obterModalidadesFiltradas(selectTipo.value);
    const continuaValido = esporteAtual && listaMod.some(
        (m) => String(m.nome || '').trim().toLowerCase() === esporteAtual.toLowerCase()
    );

    montarOpcoesModalidades(continuaValido ? esporteAtual : '');
    atualizarDisponibilidadeModalidade();
}

function abrirSeletorModalidade() {
    montarOpcoesModalidades(inputEsporte.value);
    blocoSeletorModalidade.classList.remove('escondido');
    selectModalidade.focus();
}

gatilhoModalidade.addEventListener('click', abrirSeletorModalidade);
gatilhoModalidade.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrirSeletorModalidade();
    }
});

selectModalidade.addEventListener('change', () => {
    const escolhida = selectModalidade.value.trim();
    inputEsporte.value = escolhida;

    if (escolhida) {
        esporteEscolhidoTexto.textContent = `Modalidade selecionada: ${escolhida}`;
        esporteEscolhidoTexto.classList.remove('escondido');
        blocoSeletorModalidade.classList.add('escondido');
    } else {
        esporteEscolhidoTexto.textContent = '';
        esporteEscolhidoTexto.classList.add('escondido');
    }

    atualizarOpcoesEquipeFiltradas('');
    atualizarDisponibilidadeModalidade();
});

selectTipo.addEventListener('change', atualizarModoTipoInscricao);

selectEquipe.addEventListener('change', () => {
    const idSel = Number(selectEquipe.value);
    if (!idSel) return;
    const eq = equipesCache.find((e) => Number(e.id) === idSel);
    if (eq && eq.id_turma && !inputIdTurma.value) {
        inputIdTurma.value = String(eq.id_turma);
    }
});

async function carregarModalidades() {
    try {
        const res = await fetch('/modalidades');
        if (!res.ok) return;
        const dados = await res.json();
        modalidadesCache = Array.isArray(dados) ? dados : [];
        montarOpcoesModalidades(inputEsporte.value);
    } catch {
        // ignora erro secundário
    }
}

function mostrarLista() {
    telaForm.classList.add('escondido');
    telaLista.classList.remove('escondido');
    msgForm.textContent = '';
}

async function mostrarFormulario(titulo, dados = {}) {
    telaLista.classList.add('escondido');
    telaForm.classList.remove('escondido');
    tituloForm.textContent = titulo;
    msgForm.textContent = '';

    blocoSeletorModalidade.classList.add('escondido');
    boxTurmasDisponiveis.classList.add('escondido');
    inputEsporte.value = dados.esporte || '';

    await carregarModalidades();

    document.getElementById('inscricao-id').value = dados.id || '';
    selectTipo.value = dados.tipo_inscricao === 'individual' ? 'individual' : 'coletiva';
    atualizarModoTipoInscricao();

    document.getElementById('nasc').value = dados.nasc || '';
    document.getElementById('id_atleta').value = dados.id_atleta || (ehAdm ? '' : (idUsuarioLogado || ''));
    document.getElementById('id_turma').value = dados.id_turma || '';
    atualizarOpcoesEquipeFiltradas(selectTipo.value === 'individual' ? '' : (dados.id_equipe || ''));
    document.getElementById('turno').value = dados.turno || 'Manha';
    document.getElementById('atestado').checked = Boolean(dados.atestado);
    atualizarDisponibilidadeModalidade();
}

function podeGerenciarInscricao(item) {
    if (ehAdm) return true;
    return idUsuarioLogado > 0 && Number(item.id_atleta) === idUsuarioLogado;
}

async function carregarEquipesEVagas(inscricoes = []) {
    corpoVagas.innerHTML = '';

    try {
        const res = await fetch('/equipes');
        const equipes = await res.json();
        if (!res.ok) return;

        equipesCache = Array.isArray(equipes) ? equipes : [];

        if (!equipesCache.length) {
            corpoVagas.innerHTML = '<tr><td colspan="5">Nenhuma equipe cadastrada.</td></tr>';
            atualizarOpcoesEquipeFiltradas('');
            return;
        }

        for (const eq of equipesCache) {
            const limite = Number(eq.limite_max || 12);
            const ocupadas = inscricoes.filter(
                (ins) => (ins.tipo_inscricao || 'coletiva') !== 'individual' && Number(ins.id_equipe) === Number(eq.id)
            ).length;
            const cheia = ocupadas >= limite;
            const turmaRotulo = eq.id_turma ? `Turma #${eq.id_turma}` : 'Turma livre';
            const modRotulo = eq.modalidade ? ` • ${eq.modalidade}` : ' • Sem modalidade';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${eq.id}</td>
                <td>${eq.nome} (${turmaRotulo}${modRotulo})</td>
                <td>${eq.id_treinador}</td>
                <td>${ocupadas} / ${limite}</td>
                <td><span class="${cheia ? 'badge-cheia' : 'badge-ok'}">${cheia ? 'Lotada' : 'Disponível'}</span></td>
            `;
            corpoVagas.appendChild(tr);
        }

        atualizarOpcoesEquipeFiltradas(selectEquipe.value);
        atualizarDisponibilidadeModalidade();
    } catch {
        corpoVagas.innerHTML = '<tr><td colspan="5">Erro ao carregar vagas das equipes.</td></tr>';
    }
}

async function carregarInscricoes() {
    msgLista.className = '';
    msgLista.textContent = '';
    tabelaCorpo.innerHTML = '';

    try {
        const res = await fetch('/inscricoes');
        const lista = await res.json();

        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = lista.erro || 'Erro ao carregar inscrições.';
            return;
        }

        inscricoesCache = Array.isArray(lista) ? lista : [];
        await carregarEquipesEVagas(inscricoesCache);

        if (inscricoesCache.length === 0) {
            tabelaCorpo.innerHTML = '<tr><td colspan="9">Nenhuma inscrição cadastrada.</td></tr>';
            return;
        }

        for (const item of inscricoesCache) {
            const ehIndividual = (item.tipo_inscricao || 'coletiva') === 'individual';
            const tipoTexto = ehIndividual ? 'Individual (1x1)' : 'Coletiva';
            const equipeOuDisputa = ehIndividual
                ? `Solo / 1x1 (Atleta #${item.id_atleta})`
                : `Equipe #${item.id_equipe}`;

            const permitido = podeGerenciarInscricao(item);
            const rotuloRemover = ehAdm ? 'Remover' : 'Sair';
            const acoesHtml = permitido
                ? `<button type="button" class="btn-editar" data-id="${item.id}">Atualizar</button>
                   <button type="button" class="btn-remover" data-id="${item.id}">${rotuloRemover}</button>`
                : 'Somente leitura';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.id}</td>
                <td>${tipoTexto}</td>
                <td>${item.esporte}</td>
                <td>${item.turno || 'Manha'}</td>
                <td>${item.nasc}</td>
                <td>${item.id_atleta}</td>
                <td>${item.id_turma}</td>
                <td>${equipeOuDisputa}</td>
                <td>${acoesHtml}</td>
            `;
            tabelaCorpo.appendChild(tr);
        }

        document.querySelectorAll('.btn-editar').forEach((btn) => {
            btn.addEventListener('click', () => prepararEdicao(btn.dataset.id));
        });

        document.querySelectorAll('.btn-remover').forEach((btn) => {
            btn.addEventListener('click', () => removerInscricao(btn.dataset.id));
        });
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

async function prepararEdicao(id) {
    try {
        const res = await fetch(`/inscricoes/${id}`);
        const item = await res.json();
        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = item.erro || 'Erro ao buscar inscrição.';
            return;
        }
        if (!podeGerenciarInscricao(item)) {
            msgLista.className = 'erro';
            msgLista.textContent = 'Você só pode alterar a sua própria inscrição.';
            return;
        }
        mostrarFormulario(`Atualizar Inscrição #${item.id}`, item);
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro ao buscar inscrição para atualizar.';
    }
}

async function removerInscricao(id) {
    const msgConfirmacao = ehAdm
        ? `Deseja realmente remover a inscrição #${id}?`
        : `Deseja realmente sair/cancelar a sua inscrição #${id}?`;

    if (!window.confirm(msgConfirmacao)) return;

    try {
        const res = await fetch(`/inscricoes/${id}`, { method: 'DELETE' });
        const dados = await res.json();

        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = dados.erro || 'Erro ao remover inscrição.';
            return;
        }

        msgLista.className = 'sucesso';
        msgLista.textContent = dados.mensagem || 'Inscrição removida.';
        carregarInscricoes();
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

function validarFront(payload) {
    if (!payload.esporte || payload.esporte.length < 2) {
        return 'Clique em "Selecionar uma modalidade cadastrada" e escolha uma modalidade.';
    }
    if (!payload.nasc) {
        return 'Informe a data de nascimento.';
    }
    if (ehAdm) {
        if (!payload.id_atleta || Number.isNaN(Number(payload.id_atleta)) || Number(payload.id_atleta) <= 0) {
            return 'Informe um ID de atleta válido.';
        }
    }
    if (!payload.id_turma || Number.isNaN(Number(payload.id_turma)) || Number(payload.id_turma) <= 0) {
        return 'Informe um ID de turma válido.';
    }
    if (payload.tipo_inscricao === 'coletiva') {
        if (!payload.id_equipe || Number.isNaN(Number(payload.id_equipe)) || Number(payload.id_equipe) <= 0) {
            return 'Selecione uma equipe válida para inscrição coletiva.';
        }
    }
    if (!payload.turno) {
        return 'Selecione um turno.';
    }
    return null;
}

form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    msgForm.textContent = '';

    const id = document.getElementById('inscricao-id').value.trim();
    const tipoInscricao = selectTipo.value === 'individual' ? 'individual' : 'coletiva';
    const esporteFinal = inputEsporte.value.trim();

    const payload = {
        tipo_inscricao: tipoInscricao,
        esporte: esporteFinal,
        nasc: document.getElementById('nasc').value.trim(),
        id_turma: document.getElementById('id_turma').value.trim(),
        id_equipe: tipoInscricao === 'individual' ? null : document.getElementById('id_equipe').value.trim(),
        turno: document.getElementById('turno').value,
        atestado: document.getElementById('atestado').checked
    };

    if (ehAdm) {
        payload.id_atleta = document.getElementById('id_atleta').value.trim();
    }

    const erroFront = validarFront(payload);
    if (erroFront) {
        msgForm.textContent = erroFront;
        return;
    }

    const url = id ? `/inscricoes/${id}` : '/inscricoes';
    const metodo = id ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const dados = await res.json();

        if (!res.ok) {
            msgForm.textContent = dados.erro || 'Dados inválidos no servidor.';
            return;
        }

        msgLista.className = 'sucesso';
        msgLista.textContent = dados.mensagem || 'Salvo com sucesso.';
        mostrarLista();
        carregarInscricoes();
    } catch {
        msgForm.textContent = 'Erro de comunicação com o servidor.';
    }
});

if (btnNovo) {
    btnNovo.addEventListener('click', () => {
        mostrarFormulario('Nova Inscrição');
    });
}

document.getElementById('btn-voltar').addEventListener('click', () => {
    mostrarLista();
});

carregarModalidades();
carregarInscricoes();