# AutoZap Start: criação e publicação de lojas

O fluxo mantém a criação da identidade e o catálogo gratuitos. A publicação exige uma conta central AutoZap com senha armazenada por hash. A conta gratuita não ativa licença, créditos ou módulos pagos. O e-mail de acesso é privado; o e-mail comercial é um campo separado e opcional.

O site usa a logo preparada pela Start, a paleta escolhida, os contatos comerciais e os produtos selecionados. Preços de compra do fornecedor não são tratados como preços de venda: sem valor de venda informado, o produto aparece sob consulta. Alterar a seleção exige confirmação para substituir o catálogo; republicar continua sendo uma ação explícita.

## Oferta comercial

- Site gratuito: catálogo, carrinho, WhatsApp, painel de edição, endereço aleatório e anúncios institucionais AutoZap.
- Qualquer licença AutoZap ativa: retirada dos anúncios e escolha de um endereço AutoZap disponível. O Premium custa R$ 220/mês; Básico R$ 60/mês e Profissional R$ 120/mês.
- Comissão AutoZap sobre vendas: **zero em todos os casos**.
- A contratação usa a conta já criada e o serviço de assinaturas existente do Mercado Pago. O servidor escolhe preços e planos. A confirmação do navegador não libera benefícios; vale a licença confirmada no backend.
- Registro/renovação de domínio próprio externo não estão incluídos. O endereço personalizado implementado é `marca.autozap.log.br`. Conectar domínios externos exige um fluxo adicional de validação de propriedade e TLS.
- Anúncios institucionais já funcionam. Monetização por redes externas exige credenciais e aprovação do provedor. Pagamento online das vendas da loja permanece indisponível até integrar a conta de recebimento; os pedidos funcionam pelo WhatsApp.

## DNS e hospedagem

Uma única entrada **CNAME `*.autozap.log.br`**, com proxy Cloudflare, aponta para o túnel `efd8caa1-e896-4b16-a2b5-6b1fc37b7dfa.cfargotunnel.com`. Cada loja recebe um identificador no backend; publicar novas lojas não cria novos registros DNS. Os registros específicos existentes prevalecem sobre o curinga.

A Cloudflare limita registros por zona. A documentação consultada em 28/12/2026 informa 200 registros em zonas Free recentes, 1.000 em zonas Free anteriores a setembro/2024 e 3.500 em Pro/Business. Isso não limita o número de lojas ao mesmo número de registros quando se usa curinga. Capacidade de servidor, armazenamento e limites de uso continuam finitos.

Fontes: [cotas DNS](https://developers.cloudflare.com/dns/manage-dns-records/), [DNS curinga](https://developers.cloudflare.com/dns/manage-dns-records/reference/wildcard-dns-records/), [cobertura TLS](https://developers.cloudflare.com/ssl/edge-certificates/).

O site institucional Start continua no GitHub Pages. As lojas são renderizadas no Axion; não se tenta criar um projeto Pages ou uma configuração de domínio por cliente.

O gateway atende somente GET/HEAD na raiz de subdomínios válidos e encaminha exclusivamente para a vitrine. Não repassa caminhos de autenticação, administração ou arquivos do backend. Nomes de serviços conhecidos são reservados.

## Estado da implantação em 28/12/2026

O adaptador está instalado no backend central e o gateway `autozap-start-sites` está registrado no PM2. O túnel recebeu o encaminhamento curinga preservando os quatro encaminhamentos existentes. A API pública `/start/sites/pricing` funciona.

**O registro DNS curinga foi criado e ativado em 28/12/2026.** A conta foi acessada pelo perfil Google já salvo no navegador. O painel confirmou plano Free, inicialmente com 37 de 200 registros e depois com 38 de 200. A cópia dos 37 registros anteriores foi validada e preservada em `validation/dns-before-wildcard-20261228.bind.txt`.

DNS público, HTTPS com certificado válido e o gateway foram verificados antes de ativar `START_SITES_WILDCARD_READY=true`. Novas publicações retornam `https://loja-<id>.autozap.log.br/`. Os links anteriores `https://start.autozap.log.br/loja.html?loja=loja-<id>` continuam disponíveis. Todos os nomes de serviços identificados no inventário DNS foram reservados no backend e no gateway, incluindo os sites institucionais que não usam o túnel.

Para reprovisionar a configuração em manutenção futura:

1. Executar `python tools/provision-sites-dns.py`. Usa o certificado existente ou `CLOUDFLARE_API_TOKEN` do ambiente, sem imprimir/gravar o segredo. O script guarda o inventário anterior e não sobrescreve um curinga conflitante.
2. Revisar os nomes existentes em `validation/sites-reserved-hosts.json` e acrescentar novos serviços à variável `START_SITES_RESERVED_HOSTS` e à configuração do gateway antes de liberar nomes personalizados. Os 19 nomes encontrados nesta implantação já estão incluídos nas listas padrão.
3. Executar `tools/activate-sites-wildcard.py` no Axion. Ele exige resolução pública, TLS válido e identificação do gateway antes de ativar as URLs por subdomínio.

O script `tools/install-sites.py` cria backup privado de código, ambiente e banco antes de alterar o servidor. Não se restaura um banco antigo durante rollback de código, para preservar novos cadastros e pedidos.

## Persistência e validação

Os usuários e as lojas usam o banco central existente (`db.json`) com gravação atômica do serviço. Não foi introduzido um segundo cadastro paralelo ou uma senha em texto puro. Para crescimento elevado, o armazenamento de imagens e lojas deve migrar para banco/objetos dedicados; a arquitetura atual não significa capacidade ilimitada.

Testes: `node --test server/sites.test.cjs server/sites-gateway.test.cjs`, `python tools/verify-sites-browser.py` e `python tools/verify-sites-production.py`. O último cria somente uma conta e loja QA identificadas para posterior limpeza. Resultados e imagens ficam em `validation/`, ignorado no Git.

Os testes cobrem isolamento de proprietários, publicação, preservação de identidade/produtos, conta central, comissão zero, licença, expiração, preços no servidor e indisponibilidade de checkout. `tools/verify-sites-public-browser.py` exercita cadastro, publicação, vitrine, carrinho e login em outra sessão contra a interface pública; com o curinga ativo, a vitrine é aberta no subdomínio retornado pelo backend. Não confirmam uma cobrança real, recebimento de vendas, geração de nova logo pelo provedor ou aprovação de uma rede de anúncios.
