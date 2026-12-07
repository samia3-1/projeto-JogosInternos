# projeto-JogosInternos
Projeto final: Sistema para organizar os jogos internos de uma escola: modalidades, equipes, atletas, partidas e classificação.

Grupo: Sâmia, Gerlane e Kimberly        
Turma: 922c

Professor: Tamer

## Como rodar

1. Instale as dependências:
   ```bash
   npm install
Popule o banco:

 HEAD
Rodar o servidor: node testePOO.js
node sistemacli.js

Ana Clara: email ana.clara@ifal.edu.br | senha 123

Lucas Gabriel: email lucas.gabriel@ifal.edu.br | senha 123

Mariana Silva: email mariana.silva@ifal.edu.br | senha 123

Pedro Henrique: email pedro.henrique@ifal.edu.br | senha 123

Beatriz Souza: email beatriz.souza@ifal.edu.br | senha 123

Rafael Costa: email rafael.costa@ifal.edu.br | senha 123

Juliana Lima: email juliana.lima@ifal.edu.br | senha 123

Matheus Alves: email matheus.alves@ifal.edu.br | senha 123

Camila Rocha: email camila.rocha@ifal.edu.br | senha 123

Gabriel Santos: email gabriel.santos@ifal.edu.br | senha 123

Perfis criados para cada usuário: Atleta, Treinador e Adm (com o mesmo ID do usuário).

Turmas criadas (1 a 10):

Série: 2o Ano, 3o Ano ou 1o Ano (alternando de 1 a 10)

Classificação/Turma: Turma 1 até Turma 10

Equipes criadas (1 a 10):

Nome: Equipe 1 até Equipe 10

Treinador: usuário de 1 a 10 correspondente

Modalidades criadas (1 a 10):

Nome: Modalidade 1 até Modalidade 10

Local: Local 1 até Local 10

Gênero: masculino, misto ou feminino (alternando)

Tipo: coletivo ou individual (alternando)

Mínimo / Máximo: 5 a 12 (coletivo) ou 1 a 2 (individual)

Inscrições criadas (1 a 10):

Esporte: nome da modalidade correspondente (1 a 10)

Data de nascimento: 2009-02-15 até 2009-01-15 (de 1 a 10: mês 2, 3, 4, 5, 6, 7, 8, 9, 1, 2)

Atleta, Turma e Equipe: registros 1 a 10 correspondentes

Partidas criadas (1 a 10):

Modalidade: modalidade de 1 a 10 correspondente

Horário: 09:00 até 18:00

Local: Ginasio 1 até Ginasio 10

Status: em andamento, finalizada ou agendada (alternando)

Placar: começa com 1 x 0 e vai subindo de 1 em 1 até 10 x 9
=======
Bash
node seed10.js
Ligue o servidor:

Bash
node server.js
Acesse http://localhost:3000 no navegador.

Permissão de ADM e usuários de teste
O perfil de ADM já vem definido previamente no código e apenas ele tem permissão para realizar ações administrativas (como cadastrar, editar ou remover modalidades, equipes e partidas, além de promover ou remover treinadores). Sem ser com o ADM, não é possível fazer essas alterações administrativas.

ADM: admin@jogos.edu.br | Senha: 1234

Usuários criados pelo seed10.js (senha de todos: 1234):

Ana Souza — ana.souza@jogos.edu

Bruno Lima — bruno.lima@jogos.edu

Carla Mendes — carla.mendes@jogos.edu

Diego Rocha — diego.rocha@jogos.edu

Elena Alves — elena.alves@jogos.edu

Felipe Costa — felipe.costa@jogos.edu

Gabriela Reis — gabriela.reis@jogos.edu

Henrique Dias — henrique.dias@jogos.edu

Isabela Melo — isabela.melo@jogos.edu

João Pedro — joao.pedro@jogos.edu
>>>>>>> 5fc7843 (progweb)
