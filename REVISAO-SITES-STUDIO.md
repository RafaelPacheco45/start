# Revisão visual do AutoZap Sites

Versão preparada localmente em 29/12/2026. Ainda não publicada.

## O que mudou

- A etapa de site da Start apresenta a prévia ao lado de contato, edição e publicação. O acesso ao painel e os planos ficam em áreas recolhidas.
- O editor tem campos organizados, três estilos visuais, produtos em seções expansíveis, prévias desktop/celular e abertura da loja em outra aba.
- A loja gerada tem nova tipografia, destaque da marca, catálogo, filtros, detalhes do produto, sacola e versão mobile. Os contatos, a logo e a paleta vêm do projeto.
- O painel do lojista acompanha as cores e a tipografia do editor.
- Os links internos da loja funcionam dentro da prévia sem carregar outro editor no iframe.
- A prévia não executa publicidade de terceiros; usa os espaços ilustrativos quando o plano inclui anúncios. A publicação mantém as regras existentes.

## Prévia local

- Editor: http://127.0.0.1:4327/sites.html
- Loja demonstrativa: http://127.0.0.1:4327/assets/demo-aurora.html
- Estúdio da Start demonstrativo: http://127.0.0.1:4327/validation/automatic-preview.html?isolated=1

Os produtos da demonstração são ilustrativos e o exemplo não recebe pedidos reais. O estúdio demonstrativo usa armazenamento próprio em memória.

## Verificação

24 testes passaram com:

```powershell
node --test validation/storefront-studio.test.cjs server/sites.test.cjs server/sites-gateway.test.cjs validation/checkout-whatsapp.test.cjs
```

Conferência pelo navegador do Windows: editor desktop, editor em iframe de 390 px, loja desktop/mobile, detalhes de produto, inclusão na sacola e total. As larguras pequenas são simulações no navegador, não um teste em telefone físico.

Publicação, contas e benefícios foram testados com o adaptador local. Esta revisão não confirma uma publicação em produção, acesso real a provedores ou alterações nos sites já publicados. O serviço central não foi modificado.
