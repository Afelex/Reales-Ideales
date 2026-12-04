'use strict';
// Tienda visual. No procesa pagos ni simula saldo de dinero real.
(function () {
  const categories = [
    ['fondos','Fondos','mountain'], ['banderas','Banderas','flag'],
    ['efectos','Efectos','spark'], ['accesorios','Accesorios','glasses'],
    ['deluxe','Modelos Deluxe','crown']
  ];
  const symbols = {
    mountain:'<path d="M3 22 12 6l7 11 5-7 9 12Z" fill="#7bbbe9"/><path d="m8 13 4-7 4 7-4-2Z" fill="#fff6dc"/>',
    flag:'<path d="M8 30V4" stroke="#ffd77e" stroke-width="3"/><path d="M9 5h21v17l-10-4-11 4Z" fill="#ba3542" stroke="#ffd77e" stroke-width="1.6"/>',
    spark:'<path d="M18 2l3.8 10.2L32 16l-10.2 3.8L18 30l-3.8-10.2L4 16l10.2-3.8Z" fill="#8ae4ff" stroke="#ffe4a4" stroke-width="1.4"/>',
    glasses:'<path d="M3 13h12v9H6Q3 22 3 18Zm18 0h12v5q0 4-3 4h-9Z" fill="#192b56" stroke="#ffd477" stroke-width="2.5"/><path d="M15 15q3-4 6 0M1 12l3 2m28 0 3-2" fill="none" stroke="#ffd477" stroke-width="2.5"/>',
    hat:'<path d="M7 20 12 6q6-4 12 0l5 14" fill="#6e4593" stroke="#ffc973" stroke-width="2"/><ellipse cx="18" cy="23" rx="16" ry="5" fill="#50346d" stroke="#ffc973" stroke-width="2"/><path d="M9 16h18" stroke="#ffd477" stroke-width="4"/>',
    bandana:'<path d="M3 8q15 8 30 0l-4 10-11 11L7 18Z" fill="#c64a45" stroke="#ffd477" stroke-width="2"/><path d="m9 13 9 7 9-7" fill="none" stroke="#f8d18a" stroke-width="2"/>',
    cape:'<path d="M10 4q8 5 16 0l8 26-10-4-6 5-6-5-10 4Z" fill="#844eb4" stroke="#ffd477" stroke-width="2"/><path d="M12 10 8 25m16-15 4 15" stroke="#c293e4" stroke-width="2"/>',
    sticker:'<path d="m18 2 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z" fill="#ffcd55" stroke="#fff2bc" stroke-width="2"/><circle cx="14" cy="17" r="1.7"/><circle cx="22" cy="17" r="1.7"/><path d="M14 22q4 4 8 0" fill="none" stroke="#633919" stroke-width="1.8"/>',
    crown:'<path d="m3 9 8 7 7-12 7 12 8-7-4 18H7Z" fill="#f4b93b" stroke="#ffeba6" stroke-width="2"/><path d="m18 14 5 6-5 5-5-5Z" fill="#a66bff"/>',
    sun:'<circle cx="18" cy="18" r="7" fill="#ffc850" stroke="#fff1b5" stroke-width="2"/><path d="M18 1v7m0 20v7M1 18h7m20 0h7M6 6l5 5m14 14 5 5M6 30l5-5M25 11l5-5" stroke="#ffdc81" stroke-width="3" stroke-linecap="round"/>',
    moon:'<path d="M24 3A15 15 0 1 0 33 24 13 13 0 0 1 24 3Z" fill="#badbff" stroke="#fff0c4" stroke-width="1.8"/>'
  };
  const icon = key => '<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">'+symbols[key]+'</svg>';
  const flagArt = side => 'assets/sala/ui/estandarte-'+(side==='R'?'realista':'idealista')+'.png';
  const catalogue = {
    banderas: [
      {id:'estandarte',name:'Estandarte clásico',icon:'flag',flag:true},
      {id:'sol',name:'Estandarte del Sol',icon:'sun',flag:true},
      {id:'luna',name:'Estandarte lunar',icon:'moon',flag:true}
    ],
    efectos: [
      {id:'fire',name:'Llama eterna',art:'assets/poderes/fire.webp'},
      {id:'electric',name:'Tormenta eléctrica',art:'assets/poderes/electric.webp'},
      {id:'frost',name:'Aura de escarcha',art:'assets/poderes/frost.webp'},
      {id:'stars',name:'Polvo de estrellas',icon:'spark'}
    ],
    accesorios: [
      {id:'glasses',name:'Lentes dorados',icon:'glasses'},
      {id:'hat',name:'Sombrero de gala',icon:'hat'},
      {id:'bandana',name:'Bandana andina',icon:'bandana'},
      {id:'cape',name:'Capa flotante',icon:'cape'},
      {id:'sticker',name:'Sticker estelar',icon:'sticker'}
    ],
    deluxe: [
      {id:'sol',name:'Guardián del Sol',icon:'sun'},
      {id:'luna',name:'Centinela lunar',icon:'moon'},
      {id:'crown',name:'Soberano de los Andes',icon:'crown'}
    ]
  };
  const descriptions = {
    fondos:'Escoge el escenario hexagonal de tu tarjeta de combate.',
    banderas:'Estandartes inclinados detrás de tu personaje.',
    efectos:'Auras y partículas decorativas, sin ventajas de combate.',
    accesorios:'Combina lentes, sombreros, bandanas, capas y stickers.',
    deluxe:'Conceptos de lujo: apariencias completas de máxima rareza.'
  };
  window.RealesIdealesAvatarShop = function ({root,frames,heroArt,roster,defaultCharacter,characterName,onEquip,getEquipped,getGold=()=>0}) {
    root.innerHTML = '<div class="av-shop-wallet"><span>Oro de prueba <b class="av-shop-gold">0</b></span></div>'+
      '<div class="av-shop-top"><div class="av-shop-preview-wrap"><div class="av-shop-preview" aria-label="Vista previa de tu avatar">'+
      '<img class="av-shop-frame" alt=""><div class="av-shop-layer av-shop-cape"></div><div class="av-shop-layer av-shop-flag"></div>'+
      '<div class="av-shop-layer av-shop-aura"></div><img class="av-shop-hero" alt=""><div class="av-shop-layer av-shop-accessory"></div><div class="av-shop-layer av-shop-deluxe"></div>'+
      '</div><span class="av-shop-preview-caption">Vista previa de tu avatar</span></div>'+
      '<nav class="av-shop-tabs" aria-label="Categorías de avatares"></nav></div>'+
      '<div class="av-shop-selects"><label>Bando<select class="av-shop-side"><option value="I">Idealistas</option><option value="R">Realistas</option></select></label><label>Personaje<select class="av-shop-character"></select></label></div>'+
      '<div class="av-shop-section"><h4 class="av-shop-heading"></h4><p class="av-shop-desc"></p><div class="av-shop-grid"></div></div>'+
      '<p class="av-shop-notice" role="status" aria-live="polite"></p><button class="av-shop-clear" type="button">Restablecer vista previa</button>'+
      '<small class="av-shop-disclaimer">Catálogo en desarrollo. El oro de prueba se guarda en este dispositivo, no tiene valor monetario y no es canjeable. Los fondos actuales son gratuitos. No se realizan compras ni cobros.</small>';
    const q = selector => root.querySelector(selector);
    const tabs=q('.av-shop-tabs'), grid=q('.av-shop-grid'), sideSelect=q('.av-shop-side'), charSelect=q('.av-shop-character');
    const notice=q('.av-shop-notice'), preview=q('.av-shop-preview');
    let category='fondos', side='I', animal=defaultCharacter('I'), frame='clasico', layers={};
    const say = message => { notice.textContent=message; };
    function renderCharacters() {
      charSelect.replaceChildren();
      for (const id of roster[side]) {
        const option=document.createElement('option');
        option.value=id; option.textContent=characterName(side,id); charSelect.append(option);
      }
      if (!roster[side].includes(animal)) animal=defaultCharacter(side);
      charSelect.value=animal;
    }
    function renderPreview() {
      preview.dataset.side=side;
      q('.av-shop-frame').src=frames.art(side,frame);
      const hero=q('.av-shop-hero'); hero.src=heroArt(side,animal).src; hero.alt=characterName(side,animal);
      const banner=q('.av-shop-flag'); banner.replaceChildren();
      if(layers.banderas) {
        const img=document.createElement('img'); img.src=flagArt(side); img.alt=''; banner.append(img);
        if(layers.banderas.id!=='estandarte') banner.insertAdjacentHTML('beforeend',icon(layers.banderas.icon));
      }
      const aura=q('.av-shop-aura'); aura.dataset.effect=layers.efectos?.id||'';
      q('.av-shop-cape').innerHTML=layers.accesorios?.cape?icon('cape'):'';
      const acc=q('.av-shop-accessory'); acc.replaceChildren();
      for (const [key,item] of Object.entries(layers.accesorios||{})) {
        if(key==='cape') continue;
        const el=document.createElement('span'); el.className='av-shop-wear av-shop-wear-'+key; el.innerHTML=icon(item.icon); acc.append(el);
      }
      q('.av-shop-deluxe').innerHTML=layers.deluxe?icon(layers.deluxe.icon):'';
      preview.dataset.deluxe=layers.deluxe?.id||'';
    }
    function items() {
      return category==='fondos'?Object.entries(frames.themes).map(([id,name])=>({id,name,art:frames.art(side,id)})):catalogue[category];
    }
    function renderGrid() {
      for(const btn of tabs.children) btn.setAttribute('aria-pressed',String(btn.dataset.category===category));
      q('.av-shop-heading').innerHTML=icon(categories.find(c=>c[0]===category)[2])+'<span>'+categories.find(c=>c[0]===category)[1]+'</span>';
      q('.av-shop-desc').textContent=descriptions[category];
      grid.replaceChildren();
      for(const item of items()) {
        const card=document.createElement('article'); card.className='av-shop-card';
        const active=category==='fondos'?frame===item.id:category==='accesorios'?!!layers.accesorios?.[item.id]:layers[category]?.id===item.id;
        card.dataset.active=String(active);
        const thumb=document.createElement('button'); thumb.type='button'; thumb.className='av-shop-thumb';
        thumb.setAttribute('aria-label','Vista previa: '+item.name); thumb.setAttribute('aria-pressed',String(active));
        if(category==='deluxe') {
          const img=document.createElement('img'); img.src=heroArt(side,animal).src; img.alt=''; thumb.append(img);
          const mark=document.createElement('span'); mark.className='av-shop-deluxe-mark'; mark.innerHTML=icon(item.icon); thumb.append(mark);
        } else if(item.art || item.flag) {
          const img=document.createElement('img'); img.src=item.flag?flagArt(side):item.art; img.alt=''; thumb.append(img);
          if(item.flag && item.id!=='estandarte') { const mark=document.createElement('span'); mark.className='av-shop-flag-mark'; mark.innerHTML=icon(item.icon); thumb.append(mark); }
        } else thumb.innerHTML=icon(item.icon);
        const title=document.createElement('strong'); title.textContent=item.name;
        const meta=document.createElement('small'); meta.textContent=category==='fondos'?'Gratis':category==='deluxe'?'Concepto Deluxe':'Próximamente';
        const action=document.createElement('button'); action.type='button'; action.className='av-shop-action';
        if(category==='fondos') {
          action.textContent=getEquipped()===item.id?'Equipado':'Equipar';
          action.disabled=getEquipped()===item.id;
          action.addEventListener('click',()=>{frame=item.id; onEquip(item.id); say(item.name+' equipado para la sala de espera.'); renderPreview(); renderGrid();});
        } else {
          action.textContent=active?'Quitar':'Probar';
          action.addEventListener('click',()=>selectItem(item));
        }
        thumb.addEventListener('click',()=>selectItem(item));
        card.append(thumb,title,meta,action); grid.append(card);
      }
    }
    function selectItem(item) {
      if(category==='fondos') frame=item.id;
      else if(category==='accesorios') {
        layers.accesorios ||= {};
        if(layers.accesorios[item.id]) delete layers.accesorios[item.id];
        else layers.accesorios[item.id]=item;
      } else if(layers[category]?.id===item.id) delete layers[category];
      else layers[category]=item;
      say(category==='fondos'?'Vista previa: '+item.name:'Vista previa cosmética. Disponible para probar; compra no habilitada.');
      renderPreview(); renderGrid();
    }
    for(const [id,label,glyph] of categories) {
      const btn=document.createElement('button'); btn.type='button'; btn.dataset.category=id;
      btn.innerHTML=icon(glyph)+'<span>'+label+'</span>';
      btn.addEventListener('click',()=>{category=id; renderGrid();}); tabs.append(btn);
    }
    sideSelect.addEventListener('change',()=>{side=sideSelect.value; renderCharacters(); renderPreview(); renderGrid();});
    charSelect.addEventListener('change',()=>{animal=charSelect.value; renderPreview(); if(category==='deluxe') renderGrid();});
    q('.av-shop-clear').addEventListener('click',()=>{layers={}; frame=getEquipped(); say('Vista previa restablecida.'); renderPreview(); renderGrid();});
    return {open(initialSide){q('.av-shop-gold').textContent=Number(getGold()||0).toLocaleString('es-EC');side=initialSide==='R'?'R':'I'; animal=defaultCharacter(side); sideSelect.value=side; category='fondos'; frame=getEquipped(); layers={}; say('Selecciona un artículo para probarlo.'); renderCharacters(); renderPreview(); renderGrid();}};
  };
})();
