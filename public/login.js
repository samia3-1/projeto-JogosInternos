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

if (lerCookie('logado') === '1') {
    window.location.href = '/menu.html';
}

const areaLogin = document.getElementById('area-login');
const areaCadastro = document.getElementById('area-cadastro');
const irCadastro = document.getElementById('ir-cadastro');
const voltarLogin = document.getElementById('voltar-login');
const formLogin = document.getElementById('form-login');
const formCadastro = document.getElementById('form-cadastro');
const msgLogin = document.getElementById('msg-login');
const msgCadastro = document.getElementById('msg-cadastro');

irCadastro.addEventListener('click', () => {
    areaLogin.classList.add('escondido');
    areaCadastro.classList.remove('escondido');
    msgCadastro.textContent = '';
});

voltarLogin.addEventListener('click', () => {
    areaCadastro.classList.add('escondido');
    areaLogin.classList.remove('escondido');
    msgLogin.textContent = '';
});

formLogin.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    msgLogin.textContent = '';

    const email = document.getElementById('login-email').value.trim();
    const senha = document.getElementById('login-senha').value.trim();

    if (!email || !email.includes('@')) {
        msgLogin.textContent = 'Informe um e-mail válido.';
        return;
    }
    if (!senha) {
        msgLogin.textContent = 'Informe a senha.';
        return;
    }

    try {
        const resposta = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, senha })
        });
        const dados = await resposta.json();

        if (!resposta.ok) {
            msgLogin.textContent = dados.erro || 'Falha ao realizar login.';
            return;
        }

        window.location.href = '/menu.html';
    } catch {
        msgLogin.textContent = 'Erro de comunicação com o servidor.';
    }
});

formCadastro.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    msgCadastro.className = 'erro';
    msgCadastro.textContent = '';

    const nome = document.getElementById('cad-nome').value.trim();
    const email = document.getElementById('cad-email').value.trim();
    const senha = document.getElementById('cad-senha').value.trim();

    if (!nome) {
        msgCadastro.textContent = 'O nome é obrigatório.';
        return;
    }
    if (!email || !email.includes('@')) {
        msgCadastro.textContent = 'Informe um e-mail válido.';
        return;
    }
    if (senha.length < 4) {
        msgCadastro.textContent = 'A senha deve ter pelo menos 4 caracteres.';
        return;
    }

    try {
        const resposta = await fetch('/usuarios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, email, senha })
        });
        const dados = await resposta.json();

        if (!resposta.ok) {
            msgCadastro.textContent = dados.erro || 'Erro ao cadastrar.';
            return;
        }

        msgCadastro.className = 'sucesso';
        msgCadastro.textContent = 'Cadastro realizado! Faça login para continuar.';
        formCadastro.reset();
    } catch {
        msgCadastro.textContent = 'Erro de comunicação com o servidor.';
    }
});