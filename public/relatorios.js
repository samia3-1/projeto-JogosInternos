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

const msgErro = document.getElementById('msg-erro');

async function carregarClassificacao() {
    const corpo = document.getElementById('corpo-classificacao');
    corpo.innerHTML = '';
    try {
        const res = await fetch('/relatorios/classificacao');
        const dados = await res.json();
        if (!res.ok) throw new Error(dados.erro || 'Erro ao carregar classificação.');

        if (!dados.length) {
            corpo.innerHTML = '<tr><td colspan="7">Sem dados de classificação.</td></tr>';
            return;
        }

        for (const linha of dados) {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${linha.modalidade}</td>
                <td>${linha.equipe || 'Sem equipe'}</td>
                <td>${linha.pontos ?? 0}</td>
                <td>${linha.vitorias ?? 0}</td>
                <td>${linha.empates ?? 0}</td>
                <td>${linha.derrotas ?? 0}</td>
                <td>${linha.saldo ?? 0}</td>
            `;
            corpo.appendChild(tr);
        }
    } catch (e) {
        msgErro.textContent = e.message;
    }
}

async function carregarAgenda(data = '') {
    const corpo = document.getElementById('corpo-agenda');
    corpo.innerHTML = '';
    try {
        const query = data ? `?data=${encodeURIComponent(data)}` : '';
        const res = await fetch(`/relatorios/agenda-dia${query}`);
        const dados = await res.json();
        if (!res.ok) throw new Error(dados.erro || 'Erro ao carregar agenda.');

        if (!dados.length) {
            corpo.innerHTML = '<tr><td colspan="7">Nenhuma partida encontrada.</td></tr>';
            return;
        }

        for (const linha of dados) {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${linha.id}</td>
                <td>${linha.horario}</td>
                <td>${linha.local}</td>
                <td>${linha.modalidade}</td>
                <td>${linha.confronto || '-'}</td>
                <td>${linha.pontosA} x ${linha.pontosB}</td>
                <td>${linha.status}</td>
            `;
            corpo.appendChild(tr);
        }
    } catch (e) {
        msgErro.textContent = e.message;
    }
}

async function carregarVitoriasTurma() {
    const corpo = document.getElementById('corpo-vitorias');
    corpo.innerHTML = '';
    try {
        const res = await fetch('/relatorios/vitorias-turma');
        const dados = await res.json();
        if (!res.ok) throw new Error(dados.erro || 'Erro ao carregar vitórias por turma.');

        if (!dados.length) {
            corpo.innerHTML = '<tr><td colspan="3">Nenhuma vitória registrada por turma.</td></tr>';
            return;
        }

        for (const linha of dados) {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${linha.serie}</td>
                <td>${linha.classif}</td>
                <td>${linha.total_vitorias}</td>
            `;
            corpo.appendChild(tr);
        }
    } catch (e) {
        msgErro.textContent = e.message;
    }
}

document.getElementById('btn-filtrar').addEventListener('click', () => {
    carregarAgenda(document.getElementById('filtro-data').value.trim());
});

carregarClassificacao();
carregarAgenda();
carregarVitoriasTurma();