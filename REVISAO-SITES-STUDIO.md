# Revisão visual do AutoZap Sites

Versão publicada no Start e no gerador do servidor em 29/12/2026. Release de interface: `904ab82`.

## O que mudou

- A etapa de site da Start apresenta a prévia ao lado de contato, edição e publicação. O acesso ao painel e os planos ficam em áreas recolhidas.
- O editor tem campos organizados, modelo Nexo fornecido pelo usuário, produtos em seções expansíveis, prévias desktop/celular e abertura da loja em outra aba.
- A loja gerada tem nova tipografia, destaque da marca, catálogo, filtros, detalhes do produto, sacola e versão mobile. Os contatos, a logo e a paleta vêm do projeto.
- O painel do lojista acompanha as cores e a tipografia do editor.
- Os links internos da loja funcionam dentro da prévia sem carregar outro editor no iframe.
- A prévia não executa publicidade de terceiros; usa os espaços ilustrativos quando o plano inclui anúncios. A publicação mantém as regras existentes.

## Prévia local

- Editor: http://127.0.0.1:4327/sites.html
- Loja demonstrativa: http://127.0.0.1:4327/assets/demo-nexo.html
- Estúdio da Start demonstrativo: http://127.0.0.1:4327/validation/automatic-preview.html?isolated=1

Os produtos da demonstração são ilustrativos e o exemplo não recebe pedidos reais. O estúdio demonstrativo usa armazenamento próprio em memória.

## Verificação

29 testes passaram com:

```powershell
node --test validation/storefront-studio.test.cjs server/sites.test.cjs server/sites-gateway.test.cjs validation/checkout-whatsapp.test.cjs
```

Conferência pelo navegador do Windows: editor desktop, editor em iframe de 390 px, loja desktop/mobile, detalhes de produto, inclusão na sacola e total. As larguras pequenas são simulações no navegador, não um teste em telefone físico.

Publicação, contas e benefícios passaram nos testes isolados. Em produção, a interface e os arquivos foram conferidos por HTTP e conteúdo; o gerador central foi atualizado, reiniciado e validado com 17 testes no servidor. A API confirmou `wildcardReady:true` e comissão zero. Não foram realizados pagamentos ou assinaturas reais nem publicada a loja particular do usuário.

## Modelo Nexo

A vitrine agora usa o modelo do arquivo `AutoZap-Start-Nexo (1).zip` enviado pelo usuário: banner e fotos originais, navegação, categorias, grade de produtos, sacola e assistência técnica opcional.

O editor permite configurar título, ênfase, subtítulo, imagem de banner, horário e serviços. A sincronização com a Start preserva essas configurações. Os dados comerciais Nexo e seus produtos foram usados somente na demonstração. O catálogo de cada lojista continua vindo do seu próprio rascunho.

A imagem padrão fica em `assets/nexo/hero.png`. Os arquivos de referência permanecem intactos no ZIP original. A publicação incluiu também `js/sites-model.js`, `js/storefront-renderer.js` e `server/sites-routes.cjs` no serviço central para salvar os novos campos. Os processos `autozap-backend` e `autozap-start-sites` foram confirmados online. Backup: `/DATA/autozap-backend/backups/start-nexo-20261229-123201`. A loja existente foi preservada.

Após a solicitação de trabalho em segundo plano, as verificações restantes foram feitas sem interação com janelas do usuário. O visual desktop Nexo foi observado antes dessa solicitação; o responsivo desta etapa foi conferido por estrutura/CSS e testes funcionais, sem novo teste visual em celular.

Endereço público: https://start.autozap.log.br/desktop.html?v=start-platform-44

O endereço anterior com `v=start-platform-40` também foi conferido e já referencia os arquivos Nexo.
