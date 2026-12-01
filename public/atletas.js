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
const form = document.getElementById('form-atleta');
const btnNovo = document.getElementById('btn-novo');

if (!ehAdm) {
    btnNovo.style.display = 'none';
}

function mostrarLista() {
    telaForm.classList.add('escondido');
    telaLista.classList.remove('escondido');
    msgForm.textContent = '';
}

function mostrarFormulario() {
    if (!ehAdm) return;
    telaLista.classList.add('escondido');
    telaForm.classList.remove('escondido');
    msgForm.textContent = '';
    document.getElementById('id_usuario').value = '';
}

async function carregarAtletas() {
    msgLista.className = '';
    msgLista.textContent = '';
    tabelaCorpo.innerHTML = '';

    try {
        const res = await fetch('/atletas');
        const lista = await res.json();

        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = lista.erro || 'Erro ao carregar atletas.';
            return;
        }

        if (lista.length === 0) {
            tabelaCorpo.innerHTML = '<tr><td colspan="3">Nenhum atleta cadastrado.</td></tr>';
            return;
        }

        for (const item of lista) {
            const acoesHtml = ehAdm
                ? `<button type="button" class="btn-remover" data-id="${item.id_usuario}">Remover</button>`
                : 'Somente leitura';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.id_usuario}</td>
                <td>${item.nome || '-'}</td>
                <td>${acoesHtml}</td>
            `;
            tabelaCorpo.appendChild(tr);
        }

        document.querySelectorAll('.btn-remover').forEach((btn) => {
            btn.addEventListener('click', () => removerAtleta(btn.dataset.id));
        });
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

async function removerAtleta(id) {
    if (!window.confirm(`Deseja realmente remover o atleta #${id}?`)) return;

    try {
        const res = await fetch(`/excluirAtleta/${id}`, { method: 'DELETE' });
        const dados = await res.json();
        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = dados.erro || 'Erro ao remover atleta.';
            return;
        }
        msgLista.className = 'sucesso';
        msgLista.textContent = dados.mensagem || 'Atleta removido.';
        carregarAtletas();
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    msgForm.textContent = '';

    const id_usuario = document.getElementById('id_usuario').value.trim();
    if (!id_usuario || Number.isNaN(Number(id_usuario)) || Number(id_usuario) <= 0) {
        msgForm.textContent = 'Informe um ID de usuário válido.';
        return;
    }

    try {
        const res = await fetch('/atletas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id_usuario: Number(id_usuario) })
        });
        const dados = await res.json();
        if (!res.ok) {
            msgForm.textContent = dados.erro || 'Erro ao cadastrar atleta.';
            return;
        }
        msgLista.className = 'sucesso';
        msgLista.textContent = dados.mensagem || 'Atleta cadastrado com sucesso.';
        mostrarLista();
        carregarAtletas();
    } catch {
        msgForm.textContent = 'Erro de comunicação com o servidor.';
    }
});

btnNovo.addEventListener('click', mostrarFormulario);
document.getElementById('btn-voltar').addEventListener('click', mostrarLista);

carregarAtletas();