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
const form = document.getElementById('form-modalidade');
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

    document.getElementById('modalidade-id').value = dados.id || '';
    document.getElementById('nome').value = dados.nome || '';
    document.getElementById('local').value = dados.local || '';
    document.getElementById('gen').value = dados.gen || 'feminino';
    document.getElementById('tipo').value = dados.tipo || 'coletivo';
    document.getElementById('min').value = dados.min ?? '';
    document.getElementById('max').value = dados.max ?? '';
    document.getElementById('ativa').checked = dados.ativa !== undefined ? Boolean(dados.ativa) : true;
}

async function carregarModalidades() {
    msgLista.className = '';
    msgLista.textContent = '';
    tabelaCorpo.innerHTML = '';

    try {
        const res = await fetch('/modalidades');
        const lista = await res.json();

        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = lista.erro || 'Erro ao carregar modalidades.';
            return;
        }

        if (lista.length === 0) {
            tabelaCorpo.innerHTML = '<tr><td colspan="8">Nenhuma modalidade cadastrada.</td></tr>';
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
                <td>${item.local}</td>
                <td>${item.gen}</td>
                <td>${item.tipo}</td>
                <td>${item.min}</td>
                <td>${item.max}</td>
                <td>${acoesHtml}</td>
            `;
            tabelaCorpo.appendChild(tr);
        }

        if (ehAdm) {
            document.querySelectorAll('.btn-editar').forEach((btn) => {
                btn.addEventListener('click', () => prepararEdicao(btn.dataset.id));
            });

            document.querySelectorAll('.btn-remover').forEach((btn) => {
                btn.addEventListener('click', () => removerModalidade(btn.dataset.id));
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
        const res = await fetch(`/modalidades/${id}`);
        const item = await res.json();
        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = item.erro || 'Erro ao buscar modalidade.';
            return;
        }
        mostrarFormulario(`Atualizar Modalidade #${item.id}`, item);
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro ao buscar modalidade para atualizar.';
    }
}

async function removerModalidade(id) {
    if (!ehAdm) return;
    const confirmou = window.confirm(`Deseja realmente remover a modalidade #${id}?`);
    if (!confirmou) return;

    try {
        const res = await fetch(`/excluirModalidade/${id}`, { method: 'DELETE' });
        const dados = await res.json();

        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = dados.erro || 'Erro ao remover modalidade.';
            return;
        }

        msgLista.className = 'sucesso';
        msgLista.textContent = dados.mensagem || 'Modalidade removida.';
        carregarModalidades();
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

function validarFront(payload) {
    if (!payload.nome || payload.nome.length < 2) {
        return 'Informe o nome da modalidade (mínimo 2 caracteres).';
    }
    if (!payload.local || payload.local.length < 2) {
        return 'Informe o local da modalidade.';
    }
    if (!payload.gen) {
        return 'Selecione um gênero.';
    }
    if (!payload.tipo) {
        return 'Selecione um tipo.';
    }
    if (payload.min === '' || Number.isNaN(Number(payload.min)) || Number(payload.min) < 1) {
        return 'Informe um mínimo válido (maior ou igual a 1).';
    }
    if (payload.max === '' || Number.isNaN(Number(payload.max)) || Number(payload.max) < 1) {
        return 'Informe um máximo válido (maior ou igual a 1).';
    }
    if (Number(payload.max) < Number(payload.min)) {
        return 'O máximo não pode ser menor que o mínimo.';
    }
    return null;
}

form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (!ehAdm) return;
    msgForm.textContent = '';

    const id = document.getElementById('modalidade-id').value.trim();
    const payload = {
        nome: document.getElementById('nome').value.trim(),
        local: document.getElementById('local').value.trim(),
        gen: document.getElementById('gen').value,
        tipo: document.getElementById('tipo').value,
        min: document.getElementById('min').value.trim(),
        max: document.getElementById('max').value.trim(),
        ativa: document.getElementById('ativa').checked
    };

    const erroFront = validarFront(payload);
    if (erroFront) {
        msgForm.textContent = erroFront;
        return;
    }

    const url = id ? `/modalidades/${id}` : '/modalidades';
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
        carregarModalidades();
    } catch {
        msgForm.textContent = 'Erro de comunicação com o servidor.';
    }
});

if (btnNovo) {
    btnNovo.addEventListener('click', () => {
        mostrarFormulario('Nova Modalidade');
    });
}

document.getElementById('btn-voltar').addEventListener('click', () => {
    mostrarLista();
});

carregarModalidades();