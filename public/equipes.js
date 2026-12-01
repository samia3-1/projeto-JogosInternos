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
const form = document.getElementById('form-equipe');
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

    document.getElementById('equipe-id').value = dados.id || '';
    document.getElementById('nome').value = dados.nome || '';
    document.getElementById('id_treinador').value = dados.id_treinador || '';
}

async function carregarEquipes() {
    msgLista.className = '';
    msgLista.textContent = '';
    tabelaCorpo.innerHTML = '';

    try {
        const res = await fetch('/equipes');
        const lista = await res.json();

        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = lista.erro || 'Erro ao carregar equipes.';
            return;
        }

        if (lista.length === 0) {
            tabelaCorpo.innerHTML = '<tr><td colspan="4">Nenhuma equipe cadastrada.</td></tr>';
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
                <td>${item.nome}</td>
                <td>${item.id_treinador}</td>
                <td>${acoesHtml}</td>
            `;
            tabelaCorpo.appendChild(tr);
        }

        document.querySelectorAll('.btn-editar').forEach((btn) => {
            btn.addEventListener('click', () => prepararEdicao(btn.dataset.id));
        });

        document.querySelectorAll('.btn-remover').forEach((btn) => {
            btn.addEventListener('click', () => removerEquipe(btn.dataset.id));
        });
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

async function prepararEdicao(id) {
    try {
        const res = await fetch(`/equipes/${id}`);
        const item = await res.json();
        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = item.erro || 'Erro ao buscar equipe.';
            return;
        }
        mostrarFormulario(`Atualizar Equipe #${item.id}`, item);
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro ao buscar equipe para atualizar.';
    }
}

async function removerEquipe(id) {
    if (!window.confirm(`Deseja realmente remover a equipe #${id}?`)) return;

    try {
        const res = await fetch(`/excluirEquipe/${id}`, { method: 'DELETE' });
        const dados = await res.json();
        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = dados.erro || 'Erro ao remover equipe.';
            return;
        }
        msgLista.className = 'sucesso';
        msgLista.textContent = dados.mensagem || 'Equipe removida.';
        carregarEquipes();
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    msgForm.textContent = '';

    const id = document.getElementById('equipe-id').value.trim();
    const payload = {
        nome: document.getElementById('nome').value.trim(),
        id_treinador: document.getElementById('id_treinador').value.trim()
    };

    if (!payload.nome || !payload.id_treinador) {
        msgForm.textContent = 'Preencha nome e ID do treinador.';
        return;
    }

    const url = id ? `/equipes/${id}` : '/equipes';
    const metodo = id ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const dados = await res.json();
        if (!res.ok) {
            msgForm.textContent = dados.erro || 'Erro ao salvar equipe.';
            return;
        }
        msgLista.className = 'sucesso';
        msgLista.textContent = dados.mensagem || 'Equipe salva com sucesso.';
        mostrarLista();
        carregarEquipes();
    } catch {
        msgForm.textContent = 'Erro de comunicação com o servidor.';
    }
});

btnNovo.addEventListener('click', () => mostrarFormulario('Nova Equipe'));
document.getElementById('btn-voltar').addEventListener('click', () => mostrarLista());

carregarEquipes();