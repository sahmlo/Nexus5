# Nexus5 — Previsibilidade de Demanda 
 
🏆 **3º lugar — Grand Prix de Inovação do SENAI 2025**
 
Solução de gestão de estoque e previsibilidade de demanda, desenvolvida **em equipe** durante o Grand Prix de Inovação - SENAI, para empresa Nova Corrente, em novembro de 2025

> ### ⚠️ Leia antes: o que este repositório é (e o que não é)
>
> - **É** uma **versão de demonstração do front-end**, que funciona sozinha no navegador, com dados fictícios. Ela existe para mostrar a interface e a ideia da solução, sem depender de servidor ou API.
> - **Não é** o sistema completo apresentado na competição. O **back-end, a API, o modelo de previsão e o Power BI não estão aqui** e **não foram desenvolvidos por mim**. Os créditos de cada parte estão em [Equipe e créditos](#-equipe-e-créditos).
> - **Não é** a prova de que os cálculos de previsão e recomendação do projeto original funcionam como descrito no vídeo. Nesta versão eles foram **reimplementados de forma simplificada** (veja [Limitações](#-limitações-e-diferenças-em-relação-ao-protótipo)).
 
---
 
## 🎯 Sobre o projeto
 
O sistema foi criado na competição para apoiar o gerenciamento de materiais e serviços: centralizar cadastros, acompanhar o consumo, controlar perdas e **alertar quando o estoque está em risco**, indicando quanto comprar.
 
---
 
## 🎬 O protótipo funcional da competição
 
Gravamos um vídeo de demonstração do protótipo final (novembro de 2025). A interface dele exibe o nome **Nexus5**. As telas mostradas no vídeo são:
 
| Tela | O que o protótipo mostrava |
|---|---|
| **Dashboard** | Indicadores (total de itens, serviços ativos, perdas registradas) e o card **Assistente de Reposição**: escolhe-se um item e o sistema analisa a demanda e exibe um alerta de ruptura, com estoque atual e estoque de segurança |
| **Itens** | Cadastro (nome, unidade, lead time, estoque de segurança), busca, filtros por unidade e lead time, ordenação, status (Normal / Estoque baixo), edição, exclusão e exportação em CSV e PDF |
| **Serviços** | Cadastro e listagem com data de cadastro |
| **Perdas** | Registro de perda (item, serviço associado opcional, quantidade, motivo e data) e relatório com filtros por item e período |
| **Consumo por Serviço** | Gráfico de rosca com a participação de cada serviço no consumo do item escolhido |
| **Projeção de Demanda** | Gráfico de projeção para 30 dias, tabela diária e indicador de erro médio de previsão |
| **Assistente IA** | Chat que responde a comandos como "Previsão *item*" e "Quantos itens" |
 
O vídeo mostra o protótipo funcionando, mas **não documenta como cada parte foi implementada**. A API usada está descrita em [`docs/api/documentacao-api.md`](docs/api/documentacao-api.md).
 
Se quiser, adicione aqui o link do vídeo: [Assistir ao vídeo do protótipo](https://youtu.be/Q01Ed9uCSJI?feature=shared)
 
---
 
## 🧪 Esta versão de demonstração
 
Reformulei o front-end para que qualquer pessoa possa **ver e usar as funcionalidades sem consumir API**. Tudo roda no navegador e os dados ficam no `localStorage`, já preenchidos com um exemplo fictício.
 
### Acesso
 
A tela de login mostra, no rodapé, o acesso de demonstração:
 
- **Usuário:** `admin`
- **Senha:** `admin123`
 
Há também o botão **Preencher e entrar**. É um login **apenas ilustrativo**: a senha fica visível no código e não protege nenhum dado real.
 
### O que funciona
 
- **Visão geral** com indicadores, itens que precisam de atenção e perdas recentes
- **Itens**: cadastrar, editar, excluir e buscar por nome
- **Serviços**: cadastrar, editar e excluir
- **Perdas**: registrar, editar, excluir e filtrar por item
- **Consumo**: registrar consumo por item e serviço e ver o consumo por serviço de cada item
- **Projeção de demanda**: previsão das próximas 4 semanas, tendência, cobertura em dias e **semáforo de estoque** (verde, amarelo ou vermelho) com a quantidade sugerida de compra. Dá para simular outro valor de estoque atual
- **Assistente**: responde sobre alertas, perdas, ajuda de uso e o nome de um item, usando os dados da tela
- **Configurações**: exportar itens (CSV) e todos os dados (JSON), restaurar o exemplo ou apagar tudo
- Tema claro e escuro, e layout responsivo com menu lateral para celular
 
### 🔎 Limitações e diferenças em relação ao protótipo
 
| Item | Protótipo da competição (vídeo) | Esta versão |
|---|---|---|
| Dados | Cadastrados no sistema, com back-end | Fictícios, salvos só no navegador |
| Previsão | Gráfico de 30 dias, tabela diária e erro médio | **Regressão linear simples** sobre 12 semanas de consumo, prevendo 4 semanas. Não é o modelo original e não calcula erro de previsão |
| Alerta de estoque | Retornado pela API de recomendação | **Regra própria e simplificada**, inspirada no conceito (verde, amarelo, vermelho), sem garantia de equivalência com a regra original |
| Consumo por serviço | Gráfico de rosca | Gráfico de barras |
| Assistente | Chat com respostas do sistema | Respostas por **regras locais**, sem serviço externo de IA |
| Exportação | CSV e PDF | CSV e JSON (sem PDF) |
| Itens | Filtros por unidade e lead time, ordenação | Busca por nome |
| Perdas | Filtro por período e serviço associado | Filtro por item, sem serviço associado |
| Outras telas | Análise estratégica, centro de relatórios e analytics existiam no front-end original | Não foram refeitas |
 
---
 
## ▶️ Como executar
 
1. Baixe ou clone o repositório.
2. Abra o `index.html` no navegador.
3. Entre com o acesso de demonstração mostrado no rodapé da tela de login.
 
Não é preciso instalar nada. Para recomeçar do zero, use **Configurações → Restaurar dados de exemplo**.
 
---
 
## 💻 Tecnologias
 
- HTML5, CSS3 e JavaScript puro (sem frameworks e sem dependências externas)
- `localStorage` e `sessionStorage` para persistência e sessão
- SVG para os gráficos
- `<dialog>` nativo para os formulários
 
> O front-end original da competição usava Tailwind CSS e a fonte Inter. Esta versão não usa mais Tailwind nem carrega fontes externas.
 
---
 
## 🗂️ Estrutura do projeto
 
```text
Nexus5/
├── README.md
├── index.html      # estrutura: login, menu e área de conteúdo
└── css
    └── estilos.css # cores, layout, tema claro/escuro e responsividade
└── js
    └── script.js   # dados de exemplo, telas, previsão, assistente e eventos
└── images
    └── nexus-modo-claro
    └── nexus-modo-escuro
└── docs
    └── documentacao-api.md
```
 
---
 
## 🔌 API (documentação do projeto original)
 
A API foi desenvolvida pelo time de back-end e **não está neste repositório**. Esta versão **não faz chamadas** a ela. A documentação fica em [`docs/api/documentacao-api.md`](docs/documentacao-api.md).
 
```text
POST /material/
POST /servico/
POST /consumo/
GET  /grafico/consumo_por_servico/{material_id}
GET  /recomendacao/{material_id}?estoque_atual={numero}
```
 
O endpoint de recomendação recebe o ID do material e o estoque atual e retorna um alerta (`VERDE`, `AMARELO` ou `VERMELHO`) com um texto de recomendação.
 
---
 
## 👩‍💻 Minha participação
 
**Na competição (em equipe):**
 
- Desenvolvimento do **front-end**
- **Product Management (PM)**
- **Modelagem da solução**
- Organização e definição das funcionalidades junto à equipe
- Construção e organização das interfaces
 
**Neste repositório (depois da competição):**
 
- Reformulei o front-end para a versão de demonstração descrita acima: dados de exemplo, funcionamento sem API, nova interface e código comentado.
 
---
 
## 👥 Equipe e créditos
 
Projeto desenvolvido colaborativamente durante o **Grand Prix de Inovação do SENAI**.
 
| Integrante | Participação |
|---|---|
| **Sara Melo** | Front-end, PM e Modelagem |
| **Ericsson** | Back-end, Power BI, PM e Modelagem |
| **Luiz** | Front-end |
| **Douglas** | Front-end |
| **Cauan** | Documentação |
 
**Ficam fora deste repositório e são trabalho de outros integrantes:** o back-end e a API (Ericsson), o Power BI (Ericsson) e a documentação da API (Cauan).
 
### 🔗 LinkedIn
 
- **Ericsson:** [LinkedIn](https://www.linkedin.com/in/ericsson-dos-santos/)
- **Luiz:** [LinkedIn](https://www.linkedin.com/in/luis-fernando-front-end/)
- **Douglas:** [LinkedIn](https://www.linkedin.com/in/douglass154/)
- **Cauan:** [LinkedIn](https://www.linkedin.com/in/caua-santos-069aa6390/)
 
### Sobre o histórico de commits
 
O projeto original foi desenvolvido em um computador disponibilizado para a equipe durante a competição. Por isso, o histórico de commits **não representa todos os integrantes** que participaram. A tabela acima é a referência correta de autoria.
 
---
 
## 🏆 Resultado e contexto
 
🥉 **3º lugar no Grand Prix de Inovação do SENAI — 2025** (novembro de 2025).
 
Durante a competição, a equipe trabalhou em várias frentes: front-end, back-end, Power BI, modelagem, product management, documentação, integração com IA e hospedagem na AWS.
 
---
 
## 📌 Status
 
- **Projeto da competição:** concluído em novembro de 2025.
- **Versão de demonstração (este repositório):** reformulada em dezembro de 2026, mantida como registro e como parte do meu portfólio acadêmico e profissional.
 
---
 
**Projeto acadêmico — SENAI | Grand Prix de Inovação 2025**