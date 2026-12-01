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

const email = lerCookie('email') || '';
const perfil = lerCookie('perfil') === 'adm' ? 'ADM' : 'Usuário comum';

document.getElementById('email-usuario').textContent = `${email} (${perfil})`;
document.getElementById('boas-vindas').textContent = `Você entrou como ${perfil}.`;

document.getElementById('btn-sair').addEventListener('click', async () => {
    await fetch('/logout', { method: 'POST' });
    window.location.href = '/index.html';
});