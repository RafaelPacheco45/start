# Revisão final do AutoZap Start

Data: 2026-12-29T15:43:52.161957+00:00

Resultado: 31 verificações online aprovadas, 29 testes automatizados de integração aprovados e 208 verificações funcionais no navegador aprovadas (149 de navegação e 59 de fluxos completos).

## Verificações reais

- OK: Página pública /
- OK: Entrada principal usa a versão atual
- OK: Página pública /desktop.html?v=start-platform-40
- OK: Página pública /sites.html
- OK: Página pública /automatic.html
- OK: Página pública /painel.html
- OK: Página pública /assets/demo-nexo.html
- OK: Arquivos públicos atualizados e sem 404
- OK: Saúde da API
- OK: Sites: domínio pronto e comissão zero
- OK: Catálogo de fornecedores disponível
- OK: Produtos dos fornecedores consultados
- OK: CORS da publicação
- OK: Criar sessão real
- OK: Geração real do texto de identidade
- OK: Geração real da imagem de identidade
- OK: Gerar loja real com marca e catálogo
- OK: Preservar logo, paleta e WhatsApp
- OK: Publicação exige conta
- OK: Criar conta gratuita real
- OK: Entrar pela autenticação central
- OK: Salvar campos do modelo Nexo
- OK: Voltar à Start preserva personalização e produtos
- OK: Publicar loja real
- OK: Loja publicada abre com HTTPS e modelo Nexo
- OK: Loja publicada tem sacola e assistência
- OK: Dados públicos não expõem gestão ou dono
- OK: Sessão sem conta não acessa loja vinculada
- OK: Outro login recupera o painel e a loja
- OK: Domínio da loja não expõe rotas administrativas
- OK: Plano inválido bloqueado sem cobrança

## Limpeza e estado final

- Removidas duas contas, duas lojas e duas sessões criadas exclusivamente para esta revisão.
- Os registros originais foram comparados antes e depois da limpeza e permaneceram iguais.
- Os endereços temporários agora retornam 404. Start, API, preços e privacidade retornam 200.
- A loja real do usuário não foi publicada nem teve seu catálogo substituído.

## Alcance

A revisão foi feita em segundo plano por requisições reais, testes de integração e testes funcionais de JavaScript. As mensagens de pedido foram verificadas como conteúdo/link; nenhuma mensagem foi enviada. Não foram efetuadas cobranças, assinaturas ou compras reais. Não foi realizado teste em aparelho celular físico nesta revisão.

Na primeira passagem, uma imagem de teste acima do limite de tamanho foi descartada como previsto pelo contrato da API. O teste foi repetido com uma logo já preparada dentro do limite, e a preservação da marca, da paleta e do contato passou.

## Continuação: navegador e downloads

- Navegador Edge headless com perfis temporários, sem abrir janelas nem utilizar a sessão pessoal do usuário.
- Vitrine Nexo testada em oito larguras entre 320 e 1920 pixels: menu, pesquisa, categorias, produtos, quantidades, sacola e orçamento de assistência.
- Editor, Start integrada e painel testados em quatro larguras: edição, rascunho, recarregamento, prévia e publicação pela interface.
- Questionário completo, nome obrigatório, slogan opcional, logotipo PNG e recuperação do projeto testados em três larguras.
- Formulário do fornecedor validado em três larguras: uma ação no carrinho, consentimento alinhado e mensagem contendo produtos, comprador e entrega.
- O navegador usa respostas de API isoladas; criação de conta, geração de imagem e publicação reais foram verificadas separadamente nas 31 verificações online descritas acima.
- Corrigido um defeito real: os ZIPs não incluíam as quatro aplicações exibidas na apresentação. Agora os pacotes incluem quatro PNGs completos, usando as mesmas fotos, posição da marca e composição da prévia.
- A composição ocorre apenas durante a exportação, sem novas chamadas de geração e sem aumentar o projeto armazenado.
- Simulada falha de rede ao carregar a foto de uma aplicação: o download informa o erro, libera o botão e funciona ao tentar novamente.
- Validado o retorno de limite de imagens sem perder as escolhas do questionário.
- Nenhuma exceção JavaScript nos cenários aprovados. A entrada pública passa a usar `start-platform-46` e o script atualizado possui nova versão de cache vinculada ao commit da correção.
- A verificação pública identificou uma resposta antiga do JavaScript retida no cache da CDN. A referência do script foi renovada após a publicação da correção, para que o novo endereço busque a versão atual.
