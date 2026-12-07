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
const selectModalidade = document.getElementById('modalidade');

const painelTreinador = document.getElementById('painel-treinador');
const btnPromoverTreinador = document.getElementById('btn-promover-treinador');
const inputIdTreinador = document.getElementById('id-usuario-treinador');
const listaTreinadoresEl = document.getElementById('lista-treinadores');

let modalidadesCache = [];

if (!ehAdm) {
    btnNovo.style.display = 'none';
}

async function carregarModalidadesEquipe(valorSelecionado = '') {
    try {
        const res = await fetch('/modalidades');
        if (!res.ok) return;
        const dados = await res.json();
        modalidadesCache = Array.isArray(dados) ? dados : [];

        selectModalidade.innerHTML = '<option value="">Selecione a modalidade...</option>';
        for (const mod of modalidadesCache) {
            const opt = document.createElement('option');
            opt.value = mod.nome;
            opt.textContent = mod.nome;
            selectModalidade.appendChild(opt);
        }

        if (valorSelecionado) {
            selectModalidade.value = valorSelecionado;
        }
    } catch {
        // ignora falha secundária
    }
}

async function removerTreinador(idUsuario, nomeTreinador) {
    if (!ehAdm) return;
    if (!window.confirm(`Remover o cargo de treinador de "${nomeTreinador}" (#${idUsuario})?`)) return;

    msgLista.className = '';
    msgLista.textContent = '';

    try {
        const res = await fetch(`/treinadores/${idUsuario}`, { method: 'DELETE' });
        const dados = await res.json();
        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = dados.erro || 'Erro ao remover treinador.';
            return;
        }
        msgLista.className = 'sucesso';
        msgLista.textContent = dados.mensagem || 'Treinador removido.';
        carregarTreinadores();
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

async function carregarTreinadores() {
    if (!listaTreinadoresEl) return;
    try {
        const res = await fetch('/treinadores');
        const treinadores = await res.json();
        if (!res.ok) return;
        if (!treinadores.length) {
            listaTreinadoresEl.textContent = 'Treinadores cadastrados: nenhum ainda.';
            return;
        }

        listaTreinadoresEl.innerHTML = '<strong>Treinadores cadastrados:</strong> ';
        treinadores.forEach((t, idx) => {
            const nome = t.nome || 'Usuário';
            const span = document.createElement('span');
            span.textContent = `${nome} (#${t.id_usuario})`;
            listaTreinadoresEl.appendChild(span);

            if (ehAdm) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'btn-remover';
                btn.style.padding = '2px 8px';
                btn.style.fontSize = '12px';
                btn.style.marginLeft = '4px';
                btn.textContent = 'Remover';
                btn.addEventListener('click', () => removerTreinador(t.id_usuario, nome));
                listaTreinadoresEl.appendChild(btn);
            }

            if (idx < treinadores.length - 1) {
                listaTreinadoresEl.appendChild(document.createTextNode(' • '));
            }
        });
    } catch {
        // ignora falha secundária
    }
}

if (ehAdm && painelTreinador) {
    painelTreinador.classList.remove('escondido');
    carregarTreinadores();

    btnPromoverTreinador.addEventListener('click', async () => {
        msgLista.className = '';
        msgLista.textContent = '';

        const idUsuario = Number(inputIdTreinador.value.trim());
        if (!idUsuario || idUsuario <= 0) {
            msgLista.className = 'erro';
            msgLista.textContent = 'Informe um ID de usuário válido para promover a treinador.';
            return;
        }

        try {
            const res = await fetch('/treinadores', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id_usuario: idUsuario })
            });
            const dados = await res.json();
            if (!res.ok) {
                msgLista.className = 'erro';
                msgLista.textContent = dados.erro || 'Erro ao promover treinador.';
                return;
            }
            inputIdTreinador.value = '';
            msgLista.className = 'sucesso';
            msgLista.textContent = dados.mensagem || 'Usuário promovido a treinador.';
            carregarTreinadores();
        } catch {
            msgLista.className = 'erro';
            msgLista.textContent = 'Erro de comunicação com o servidor.';
        }
    });
}

function mostrarLista() {
    telaForm.classList.add('escondido');
    telaLista.classList.remove('escondido');
    msgForm.textContent = '';
}

async function mostrarFormulario(titulo, dados = {}) {
    if (!ehAdm) return;
    telaLista.classList.add('escondido');
    telaForm.classList.remove('escondido');
    tituloForm.textContent = titulo;
    msgForm.textContent = '';

    await carregarModalidadesEquipe(dados.modalidade || '');

    document.getElementById('equipe-id').value = dados.id || '';
    document.getElementById('nome').value = dados.nome || '';
    document.getElementById('modalidade').value = dados.modalidade || '';
    document.getElementById('id_turma').value = dados.id_turma || '';
    document.getElementById('id_treinador').value = dados.id_treinador || '';
    document.getElementById('limite_max').value = dados.limite_max || 12;
}

function renderizarMembros(membros = []) {
    if (!membros.length) {
        return '<em>Nenhum participante inscrito</em>';
    }
    const itens = membros.map((m) => {
        const btnRemover = ehAdm
            ? ` <button type="button" class="btn-remover" data-inscricao="${m.id_inscricao}" data-nome="${m.nome}">Remover do time</button>`
            : '';
        return `<li><strong>${m.nome}</strong> (ID #${m.id_atleta} - ${m.esporte}, ${m.turno})${btnRemover}</li>`;
    }).join('');
    return `<ul class="lista-membros">${itens}</ul>`;
}

async function carregarEquipes() {
    msgLista.className = '';
    msgLista.textContent = '';
    tabelaCorpo.innerHTML = '';

    try {
        const res = await fetch('/equipes/detalhes');
        const lista = await res.json();

        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = lista.erro || 'Erro ao carregar equipes.';
            return;
        }

        if (lista.length === 0) {
            tabelaCorpo.innerHTML = '<tr><td colspan="8">Nenhuma equipe cadastrada.</td></tr>';
            return;
        }

        for (const item of lista) {
            const ocupadas = Number(item.ocupadas || 0);
            const limite = Number(item.limite_max || 12);
            const cheia = ocupadas >= limite;
            const turmaTexto = item.id_turma ? `Turma #${item.id_turma}` : 'Livre';
            const modTexto = item.modalidade ? item.modalidade : 'Não definida';

            const acoesHtml = ehAdm
                ? `<button type="button" class="btn-editar" data-id="${item.id}">Atualizar</button>
                   <button type="button" class="btn-remover" data-id="${item.id}">Remover</button>`
                : 'Somente leitura';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.id}</td>
                <td>${item.nome}</td>
                <td>${modTexto}</td>
                <td>${turmaTexto}</td>
                <td>${item.id_treinador}</td>
                <td>
                    <div>${ocupadas} / ${limite}</div>
                    <span class="${cheia ? 'badge-cheia' : 'badge-ok'}">${cheia ? 'Cheia' : 'Com vagas'}</span>
                </td>
                <td>${renderizarMembros(item.membros)}</td>
                <td>${acoesHtml}</td>
            `;
            tabelaCorpo.appendChild(tr);
        }

        document.querySelectorAll('.btn-editar').forEach((btn) => {
            btn.addEventListener('click', () => prepararEdicao(btn.dataset.id));
        });

        document.querySelectorAll('.btn-remover[data-id]').forEach((btn) => {
            btn.addEventListener('click', () => removerEquipe(btn.dataset.id));
        });

        document.querySelectorAll('.btn-remover[data-inscricao]').forEach((btn) => {
            btn.addEventListener('click', () => removerParticipante(btn.dataset.inscricao, btn.dataset.nome));
        });
    } catch {
        msgLista.className = 'erro';
        msgLista.textContent = 'Erro de comunicação com o servidor.';
    }
}

async function removerParticipante(idInscricao, nomeAtleta) {
    if (!ehAdm) return;
    if (!window.confirm(`Remover "${nomeAtleta}" (inscrição #${idInscricao}) da equipe?`)) return;

    try {
        const res = await fetch(`/inscricoes/${idInscricao}`, { method: 'DELETE' });
        const dados = await res.json();
        if (!res.ok) {
            msgLista.className = 'erro';
            msgLista.textContent = dados.erro || 'Erro ao remover participante da equipe.';
            return;
        }
        msgLista.className = 'sucesso';
        msgLista.textContent = 'Participante removido da equipe.';
        carregarEquipes();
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
        modalidade: document.getElementById('modalidade').value.trim(),
        id_turma: document.getElementById('id_turma').value.trim(),
        id_treinador: document.getElementById('id_treinador').value.trim(),
        limite_max: document.getElementById('limite_max').value.trim() || 12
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

carregarModalidadesEquipe();
carregarEquipes();