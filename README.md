# projeto-JogosInternos
Projeto final: Sistema para organizar os jogos internos de uma escola: modalidades, equipes, atletas, partidas e classificação.

Grupo: Sâmia, Gerlane e Kimberly        
Turma: 922c

Professor: Tamer

## Como rodar

1. Instale as dependências:
   ```powershell
   npm install

Suba o servidor: node server.js

Abra http://localhost:3000 no navegador.

Perfis e rotas principais
ADM: pode criar, editar e remover registros (POST, PUT, DELETE).

Usuário comum: consulta os dados e relatórios, sem acesso às ações de alteração.

Rotas: /login, /logout, /modalidades, /equipes, /atletas, /inscricoes, /partidas e /relatorios.
