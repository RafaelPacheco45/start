(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AutoZapSitesModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const text = (v, n = 500) => String(v ?? '').trim().slice(0, n);
  const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const slugify = v => text(v, 120).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  function image(v) {
    if(String(v||'').length>400000)return '';
    const s = text(v, 400000);
    if (/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(s)) return s;
    try { const u = new URL(s); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; }
  }
  async function prepareLogo(value) {
    if (!value) return '';
    if (String(value).length <= 350000) {
      const safe = image(value);
      if (!safe) throw new Error('site_logo_invalid');
      return safe;
    }
    if (!/^data:image\/(png|jpeg|webp);base64,/i.test(value)) throw new Error('site_logo_invalid');
    return new Promise((resolve, reject) => {
      const picture = new Image();
      let settled = false;
      const finish = (result, error) => {
        if (settled) return;
        settled = true; clearTimeout(timeout);
        if (error) reject(new Error('site_logo_preparation_failed')); else resolve(result);
      };
      const timeout = setTimeout(() => finish('', true), 15000);
      picture.onerror = () => finish('', true);
      picture.onload = () => {
        if (settled) return;
        try {
          for (const max of [1024, 768, 512, 384, 256, 128]) {
            const scale = Math.min(1, max / Math.max(picture.naturalWidth, picture.naturalHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(picture.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(picture.naturalHeight * scale));
            canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
            const result = canvas.toDataURL('image/webp', 0.96);
            if (result.length <= 350000 && image(result)) return finish(result, false);
          }
          finish('', true);
        } catch { finish('', true); }
      };
      picture.src = value;
    });
  }
  function normalize(input = {}) {
    const validColor = v => /^#[a-f0-9]{6}$/i.test(v);
    const palette = Array.isArray(input.colors) ? input.colors : [];
    const color = validColor(input.color) ? input.color : validColor(palette[0]) ? palette[0] : '#2463eb';
    const colors = [color, validColor(palette[1]) ? palette[1] : '#16352c', validColor(palette[2]) ? palette[2] : color];
    const name = text(input.name, 80);
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(input.email, 254)) ? text(input.email, 254) : '';
    return {name, email, heroTitle:text(input.heroTitle,80),heroEmphasis:text(input.heroEmphasis,60),heroSubtitle:text(input.heroSubtitle,200),heroImage:image(input.heroImage),openingHours:text(input.openingHours,180),servicesEnabled:input.servicesEnabled===true,services:(Array.isArray(input.services)?input.services:['Troca de tela','Troca de bateria','Diagnóstico','Outro reparo']).slice(0,12).map(v=>text(v,100)).filter(Boolean), slug: slugify(input.slug || name), slogan: text(input.slogan, 160), description: text(input.description, 1500), city: text(input.city, 100), colors, whatsapp: text(input.whatsapp, 20).replace(/\D/g, ''), color, logo: image(input.logo), layout: ['nexo','editorial','classic','bold'].includes(input.layout) ? input.layout : 'nexo', products: (Array.isArray(input.products) ? input.products : []).slice(0, 100).map((p, i) => ({id: 'p' + i, name: text(p.name, 120), description: text(p.description, 400), category: text(p.category, 50), priceOnRequest:p.priceOnRequest===true, price: Math.round(Math.min(10000000, Math.max(0, Number(p.price) || 0)) * 100) / 100, image: image(p.image)})).filter(p => p.name)};
  }
  function fromStart(project = {}, selection = []) {
    const b=project.brand||{}, i=project.identity||{};
    const products=(Array.isArray(selection)?selection:[]).map(p=>({
      name:p.name||p.title,description:p.description||p.shortDescription||'',category:p.category||'',image:p.image||p.imageUrl||p.photo||'',
      price:p.salePrice,priceOnRequest:p.salePrice===undefined||p.salePrice===null||p.salePrice===''
    }));
    return normalize({name:b.name||i.name||project.storeName,slogan:b.slogan??i.slogan??project.slogan,description:i.whatsappDescription||b.message||project.whatsappDescription,
      city:[b.city||project.city,b.uf].filter(Boolean).join(', '),whatsapp:project.contact?.whatsapp||project.whatsapp||project.leadWhatsapp||'',email:project.contact?.email||project.email||project.leadEmail||'',
      colors:b.colors||i.colors||project.colors||[],color:(b.colors||i.colors||project.colors||[])[0],logo:i.logoPngDataUrl||i.imageDataUrl||project.logoImageDataUrl||project.imageDataUrl,
      layout:/premium|elegante/i.test(b.style||'')?'classic':/urbana|tecnol/i.test(b.style||'')?'bold':'editorial',products});
  }
  function pricing(activeLicense = false) {
    return {currency:'BRL', licenseActive: activeLicense === true, siteMonthly:0, brandingMonthly:0, marketingMonthly:0, paymentPercent:0, customDomainMonthly:0, domainRegistrationIncluded:false, domainPaidByCustomer:true, completeMonthly:220};
  }
  const money = v => new Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL'}).format(v);
  function render(input, entitlements = {}) {
    const renderer=typeof module==='object'&&module.exports?require('./storefront-renderer'):globalThis.AutoZapStorefront;
    if(!renderer)throw new Error('storefront_renderer_unavailable');
    return renderer.render(normalize(input),entitlements);
  }

  return {normalize, fromStart, prepareLogo, pricing, render, escape, slugify, money};
});
