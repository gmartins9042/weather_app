# Weather App — Exemplo

Pequeno app front-end que permite buscar o clima atual de uma cidade usando a API pública do Open-Meteo.

Arquivos principais:

- `index.html` — entrada do app
- `src/js/app.js` — lógica de busca e render
- `src/css/styles.css` — estilos

Como rodar (recomendado usar um servidor local):

1. Instale um servidor simples globalmente ou use npx (o exemplo usa http-server):

   npm install -g http-server

2. Inicie o servidor na pasta do projeto:

   npx http-server -c-1 -p 8080

3. Abra no navegador: http://localhost:8080

Notas:

- O app usa a API de geocodificação e a API de forecast do Open-Meteo. Não precisa de chave.
- O mapeamento de códigos de tempo é simplificado e pode ser estendido em `src/js/app.js`.
