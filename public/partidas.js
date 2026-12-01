function lerCookie(nome) {
    const partes = document.cookie.split('; ');
    for (const parte of partes) {
        const [chave, ...resto] = parte.split('=');
        if (chave === nome) return decodeURIComponent(resto.join('='));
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
const form = document.getElementById('form-partida');
const btnNovo = document.getElementById('btn-novo');

if (!ehAdm) {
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

    document.getElementById('partida-id').value = dados.id || '';
    document.getElementById('id_modal').value = dados.id_modal || '';
    document.getElementById('horario').value = dados.horario || '';
    document.getElementById('local').value = dados.local || '';
    document.getElementById('status').value = dados.status || 'Agendada';
    document.getElementById('equipes').value = '';
    document.getElementById('pontosA').value = dados.pontosA ?? 0;
    document.getElementById('pontosB').value = dados.pontosB ?? 0;
}

async function carregarPartidas() {
    msgLista.className = '';
    msgLista.textContent = '';
    tabelaCorpo.innerHTML = '';

    try {
        const res = await fetch('/partidas');
        const lista = await res.json();

        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = lista.erro || 'Erro ao carregar partidas.';
            return;
        }

        if (lista.length === 0) {
            tabelaCorpo.innerHTML = '<tr><td colspan="7">Nenhuma partida cadastrada.</td></tr>';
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
                <td>${item.id_modal}</td>
                <td>${item.horario}</td>
                <td>${item.local}</td>
                <td>${item.status}</td>
                <td>${item.pontosA} x ${item.pontosB}</td>
                <td>${acoesHtml}</td>
            `;
            tabelaCorpo.appendChild(tr);
        }

        document.querySelectorAll('.btn-editar').forEach((btn) => {
            btn.addEventListener('click', () => prepararEdicao(btn.dataset.id));
        });

        document.querySelectorAll('.btn-remover').forEach((btn) => {
            btn.addEventListener('click', () => removerPartida(btn.dataset.id));
        });
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

async function prepararEdicao(id) {
    try {
        const res = await fetch(`/partidas/${id}`);
        const item = await res.json();
        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = item.erro || 'Erro ao buscar partida.';
            return;
        }
        mostrarFormulario(`Atualizar Partida #${item.id}`, item);
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro ao buscar partida para atualizar.';
    }
}

async function removerPartida(id) {
    if (!window.confirm(`Deseja realmente remover a partida #${id}?`)) return;

    try {
        const res = await fetch(`/excluirPartida/${id}`, { method: 'DELETE' });
        const dados = await res.json();
        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = dados.erro || 'Erro ao remover partida.';
            return;
        }
        msgLista.className = 'sucesso';
        msgLista.textContent = dados.mensagem || 'Partida removida.';
        carregarPartidas();
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    msgForm.textContent = '';

    const id = document.getElementById('partida-id').value.trim();
    const equipesTexto = document.getElementById('equipes').value.trim();
    const equipes = equipesTexto
        ? equipesTexto.split(',').map((n) => Number(n.trim())).filter((n) => !Number.isNaN(n) && n > 0)
        : [];

    const payload = {
        id_modal: document.getElementById('id_modal').value.trim(),
        horario: document.getElementById('horario').value.trim(),
        local: document.getElementById('local').value.trim(),
        status: document.getElementById('status').value,
        equipes,
        pontosA: Number(document.getElementById('pontosA').value || 0),
        pontosB: Number(document.getElementById('pontosB').value || 0)
    };

    if (!payload.id_modal || !payload.horario || !payload.local || !payload.status) {
        msgForm.textContent = 'Preencha modalidade, horário, local e status.';
        return;
    }

    const url = id ? `/partidas/${id}` : '/partidas';
    const metodo = id ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const dados = await res.json();
        if (!res.ok) {
            msgForm.textContent = dados.erro || 'Erro ao salvar partida.';
            return;
        }
        msgLista.className = 'sucesso';
        msgLista.textContent = dados.mensagem || 'Partida salva com sucesso.';
        mostrarLista();
        carregarPartidas();
    } catch {
        msgForm.textContent = 'Erro de comunicação com o servidor.';
    }
});

btnNovo.addEventListener('click', () => mostrarFormulario('Nova Partida'));
document.getElementById('btn-voltar').addEventListener('click', () => mostrarLista());

carregarPartidas();