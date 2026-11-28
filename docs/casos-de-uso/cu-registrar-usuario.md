# Caso de Uso: Registrar Usuário (T1)

## Descrição
Permite que um novo usuário da comunidade universitária crie uma conta no UNISpace utilizando seu e-mail institucional.

## Atores
- Estudante / Servidor (Usuário)

## Pré-condições
- O usuário possui um e-mail institucional ativo.
- O e-mail ainda não está cadastrado no sistema.

## Fluxo Principal
1. O usuário acessa a tela de registro.
2. O usuário preenche os campos: Nome, E-mail Institucional e Senha.
3. O sistema valida se o e-mail pertence ao domínio institucional permitido.
4. O sistema verifica se o e-mail já existe na base de dados.
5. O sistema criptografa a senha utilizando o utilitário de segurança.
6. O sistema salva o novo usuário na base de dados.
7. O sistema redireciona o usuário para a tela de login.

## Fluxos Alternativos / Exceções
- **E-mail inválido:** Se o e-mail não pertencer ao domínio institucional, o sistema exibe uma mensagem de erro: "Domínio de e-mail não institucional".
- **E-mail já cadastrado:** Se o e-mail já existir, o sistema exibe: "E-mail já cadastrado no sistema".
- **Senha fraca:** Se a senha não atender aos requisitos mínimos, o sistema exibe erro.

## Pós-condições
- Novo usuário registrado com sucesso e apto a realizar login.
