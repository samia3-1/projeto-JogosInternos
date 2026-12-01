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
const telaLista = document.getElementById('tela-lista');
const telaForm = document.getElementById('tela-form');
const tabelaCorpo = document.getElementById('tabela-corpo');
const msgLista = document.getElementById('msg-lista');
const msgForm = document.getElementById('msg-form');
const tituloForm = document.getElementById('titulo-form');
const form = document.getElementById('form-inscricao');
const btnNovo = document.getElementById('btn-novo');

if (!ehAdm && btnNovo) {
    btnNovo.style.display = 'none';
}

function mostrarLista() {
    telaForm.classList.add('escondido');
    telaLista.classList.remove('escondido');
    msgForm.textContent = '';
}

function mostrarFormulario(titulo, dados = {}) {
    if (!ehAdm) return;
    telaLista.classList.add('escondido');
    telaForm.classList.remove('escondido');
    tituloForm.textContent = titulo;
    msgForm.textContent = '';

    document.getElementById('inscricao-id').value = dados.id || '';
    document.getElementById('esporte').value = dados.esporte || '';
    document.getElementById('nasc').value = dados.nasc || '';
    document.getElementById('id_atleta').value = dados.id_atleta || '';
    document.getElementById('id_turma').value = dados.id_turma || '';
    document.getElementById('id_equipe').value = dados.id_equipe || '';
    document.getElementById('turno').value = dados.turno || 'Manha';
    document.getElementById('atestado').checked = Boolean(dados.atestado);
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

        if (lista.length === 0) {
            tabelaCorpo.innerHTML = '<tr><td colspan="8">Nenhuma inscrição cadastrada.</td></tr>';
            return;
        }

        for (const item of lista) {
            const acoesHtml = ehAdm
                ? `<button type="button" class="btn-editar" data-id="${item.id}">Atualizar</button>
                   <button type="button" class="btn-remover" data-id="${item.id}">Remover</button>`
                : 'Somente leitura';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.id}</td>
                <td>${item.esporte}</td>
                <td>${item.turno || 'Manha'}</td>
                <td>${item.nasc}</td>
                <td>${item.id_atleta}</td>
                <td>${item.id_turma}</td>
                <td>${item.id_equipe}</td>
                <td>${acoesHtml}</td>
            `;
            tabelaCorpo.appendChild(tr);
        }

        if (ehAdm) {
            document.querySelectorAll('.btn-editar').forEach((btn) => {
                btn.addEventListener('click', () => prepararEdicao(btn.dataset.id));
            });

            document.querySelectorAll('.btn-remover').forEach((btn) => {
                btn.addEventListener('click', () => removerInscricao(btn.dataset.id));
            });
        }
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

async function prepararEdicao(id) {
    if (!ehAdm) return;
    try {
        const res = await fetch(`/inscricoes/${id}`);
        const item = await res.json();
        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = item.erro || 'Erro ao buscar inscrição.';
            return;
        }
        mostrarFormulario(`Atualizar Inscrição #${item.id}`, item);
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro ao buscar inscrição para atualizar.';
    }
}

async function removerInscricao(id) {
    if (!ehAdm) return;
    const confirmou = window.confirm(`Deseja realmente remover a inscrição #${id}?`);
    if (!confirmou) return;

    try {
        const res = await fetch(`/excluirInscricao/${id}`, { method: 'DELETE' });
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
        return 'Informe o esporte (mínimo 2 caracteres).';
    }
    if (!payload.nasc) {
        return 'Informe a data de nascimento.';
    }
    if (!payload.id_atleta || Number.isNaN(Number(payload.id_atleta)) || Number(payload.id_atleta) <= 0) {
        return 'Informe um ID de atleta válido.';
    }
    if (!payload.id_turma || Number.isNaN(Number(payload.id_turma)) || Number(payload.id_turma) <= 0) {
        return 'Informe um ID de turma válido.';
    }
    if (!payload.id_equipe || Number.isNaN(Number(payload.id_equipe)) || Number(payload.id_equipe) <= 0) {
        return 'Informe um ID de equipe válido.';
    }
    if (!payload.turno) {
        return 'Selecione um turno.';
    }
    return null;
}

form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (!ehAdm) return;
    msgForm.textContent = '';

    const id = document.getElementById('inscricao-id').value.trim();
    const payload = {
        esporte: document.getElementById('esporte').value.trim(),
        nasc: document.getElementById('nasc').value.trim(),
        id_atleta: document.getElementById('id_atleta').value.trim(),
        id_turma: document.getElementById('id_turma').value.trim(),
        id_equipe: document.getElementById('id_equipe').value.trim(),
        turno: document.getElementById('turno').value,
        atestado: document.getElementById('atestado').checked
    };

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

carregarInscricoes();