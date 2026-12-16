/*
 * Motor de invitaciones
 * ---------------------
 * Convierte un objeto de datos (nombres, fecha, lugares…) en una invitación
 * usando la plantilla elegida. Lo usan:
 *   - invitacion.html  → para mostrar una boda
 *   - editor.html      → para la vista previa en vivo y para descargar el HTML final
 *
 * Una plantilla se registra con Invitacion.registrar({ id, nombre, fuentes, css, render, adornos, efecto }).
 */
(function () {
  'use strict';

  const Plantillas = {};

  // ---------------------------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------------------------
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const br = (s) => esc(s).replace(/\n/g, '<br>');
  /** Huella corta de un texto (sirve para identificar cada foto subida). */
  function huella(s) {
    let h = 5381; s = String(s || '');
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'f' + (h >>> 0).toString(36) + s.length.toString(36);
  }
  const desesc = (s) => String(s).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const lineas = (s) => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
  const hay = (v) => Array.isArray(v) ? v.length > 0 : !!(v && String(v).trim());

  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  function fechaInfo(d) {
    const [y, m, dd] = String(d.fecha || '2027-01-01').split('-').map(Number);
    const local = new Date(y, (m || 1) - 1, dd || 1);
    return {
      anio: y, mes: MESES[(m || 1) - 1], mesNum: String(m).padStart(2, '0'), dia: dd,
      diaSemana: DIAS[local.getDay()],
      corta: `${String(dd).padStart(2, '0')} · ${String(m).padStart(2, '0')} · ${y}`,
      larga: `${DIAS[local.getDay()]} ${dd} de ${MESES[(m || 1) - 1].toLowerCase()} de ${y}`,
      iso: `${d.fecha || '2027-01-01'}T${d.hora || '17:00'}:00${d.zonaHoraria || '-06:00'}`
    };
  }
  function fechaTexto(iso) {
    if (!iso) return '';
    const [y, m, dd] = iso.split('-').map(Number);
    return `${dd} de ${MESES[m - 1].toLowerCase()} de ${y}`;
  }
  // ---------------------------------------------------------------------------
  // Tipos de evento. Solo la boda lleva dos nombres; los demás, uno (d.festejada).
  // voz: 'yo' (habla quien celebra: "¿Me acompañarás?") o 'nos' (hablan los novios o los papás).
  // {n} = nombre de quien celebra. Para agregar un evento basta con agregarlo aquí.
  // ---------------------------------------------------------------------------
  const EVENTOS = {
    boda: { nombre: 'Boda', mio: 'nuestra boda', emoji: '💍', voz: 'nos', plantilla: 'floral', intro: 'Nos casamos', del: 'la boda de {n}', cal: 'Boda {n}', titulo: '{n} · Nuestra boda', og: '{n} · ¡Nos casamos!',
      padres: 'Padres de la novia', recibe: 'los novios', contactos: ['', ''], honor: 'Novios', fiesta: 'la boda', etqNombre: '',
      familia: ['Con la bendición de Dios y de nuestros padres', 'tenemos el honor de invitarte a celebrar la unión de nuestras vidas'], historia: 'Nuestra historia', despedida: 'Gracias por ser parte de nuestra historia',
      itinerario: [['17:00', 'Ceremonia religiosa', 'iglesia'], ['19:00', 'Cóctel de bienvenida', 'copa'], ['20:30', 'Cena', 'cena'], ['22:00', '¡A bailar!', 'musica']], lugares: ['Ceremonia', 'Recepción'] },
    babyshower: { nombre: 'Baby shower', mio: 'nuestro baby shower', emoji: '🍼', voz: 'nos', plantilla: 'globos', intro: 'Baby shower', del: 'el baby shower de {n}', cal: 'Baby shower de {n}', titulo: 'Baby shower de {n}', og: '¡Baby shower de {n}!',
      padres: 'Los papás', recibe: 'los papás', contactos: ['Mamá', 'Papá'], honor: 'Mesa de los papás', fiesta: 'el baby shower', etqNombre: 'Nombre del bebé (o de la mamá)',
      familia: ['Con mucha ilusión', 'te invitamos a celebrar la próxima llegada de nuestro bebé'], historia: 'Esperándote', despedida: 'Gracias por celebrar con nosotros la llegada de nuestro bebé',
      itinerario: [['16:00', 'Bienvenida', 'copa'], ['17:00', 'Juegos', 'corazon'], ['18:00', 'Abrir regalos', 'regalo'], ['18:30', 'Pastel', 'pastel']], lugares: ['Lugar', ''] },
    // Revelación de sexo: festejada = los papás ("Carla & Alejandro"). Lleva votación Team Niño / Team Niña y revelación en vivo (S.equipos).
    revelacion: { nombre: 'Revelación de sexo', mio: 'nuestra revelación de sexo', emoji: '🎈', voz: 'nos', plantilla: 'ositos', sello: '?', intro: '¿Niño o niña?', del: 'la revelación del bebé de {n}', cal: 'Revelación: bebé de {n}', titulo: '¿Niño o niña? · Bebé de {n}', og: '¿Niño o niña? Descúbrelo con {n}',
      padres: 'Los papás', recibe: 'los papás', contactos: ['Mamá', 'Papá'], honor: 'Mesa de los papás', fiesta: 'la revelación', etqNombre: 'Nombres de los papás (ej. Carla & Alejandro)',
      familia: ['Con mucha ilusión', 'te invitamos a descubrir junto a nosotros si nuestro bebé es niño o niña'], historia: 'Esperándote', despedida: 'Gracias por descubrir con nosotros a nuestro bebé',
      itinerario: [['16:00', 'Bienvenida', 'copa'], ['17:00', 'Juegos y votación', 'corazon'], ['18:00', '¡La gran revelación!', 'estrella'], ['18:30', 'Pastel', 'pastel']], lugares: ['Lugar', ''] },
  };
  const ev = (d) => EVENTOS[d && d.evento] || EVENTOS.boda;
  /** ¿Lleva un solo nombre (todo menos la boda)? */
  const unNombre = (d) => (d && d.evento || 'boda') !== 'boda';
  const esXV = (d) => d.evento === 'xv';
  const habloYo = (d) => ev(d).voz === 'yo';
  const conNombre = (t, d) => String(t || '').replace(/\{n\}/g, titular(d));
  /** Quién celebra: "Valeria & Santiago" o "Sofía". */
  function titular(d) { return unNombre(d) ? (d.festejada || '') : `${d.novia} & ${d.novio}`; }
  /** Texto de "Aparta la fecha": el que escribió el cliente o uno según el evento. */
  function apartaTexto(d) {
    if (d.aparta && hay(d.aparta.texto)) return d.aparta.texto;
    const E = ev(d), mio = unNombre(d) && E.voz === 'nos' ? delEvento(d) : E.mio;
    return `${mio.charAt(0).toUpperCase() + mio.slice(1)} ${/^mis /i.test(mio) ? 'serán' : 'será'} el ${fechaInfo(d).larga.toLowerCase()}${hay(d.ciudad) ? ' en ' + d.ciudad : ''}. Muy pronto te llegará la invitación formal.`;
  }
  /** "la boda de Valeria & Santiago" / "los XV años de Sofía" / "el bautizo de Mateo" */
  const delEvento = (d) => conNombre(ev(d).del, d);
  /** Para Mis bodas y el panel: "Valeria & Santiago" / "XV años de Sofía" / "Bautizo de Mateo" */
  const cabecera = (d) => unNombre(d) ? `${ev(d).nombre} de ${d.festejada}` : titular(d);
  /** Textos que cambian según quién habla */
  const VOZ = { yo: { acompanas: '¿Me acompañarás?', dejanos: 'Déjame un mensaje', nuestros: 'Para mis invitados', acompanaron: 'me acompañaron', conNos: 'conmigo', dia: 'Mi día', escribieron: 'Lo que me escribieron mis invitados', gracias: 'acompañarme' },
    nos: { acompanas: '¿Nos acompañarás?', dejanos: 'Déjanos un mensaje', nuestros: 'Para nuestros invitados', acompanaron: 'nos acompañaron', conNos: 'nosotros', dia: 'Nuestro día', escribieron: 'Lo que nos escribieron nuestros invitados', gracias: 'acompañarnos' } };
  const voz = (d) => VOZ[ev(d).voz] || VOZ.nos;
  function iniciales(d) {
    if (d.iniciales && d.iniciales.trim()) return d.iniciales.trim();
    if (ev(d).sello) return ev(d).sello;
    if (unNombre(d)) return ((d.festejada || '').trim()[0] || '♥').toUpperCase();
    return `${(d.novia || 'A').trim()[0] || ''} & ${(d.novio || 'B').trim()[0] || ''}`;
  }
  function enlaceCalendario(d) {
    const f = fechaInfo(d);
    const ini = new Date(f.iso);
    if (isNaN(ini)) return '#';
    const fin = new Date(ini.getTime() + 9 * 36e5);
    const z = (x) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const recepcion = (d.lugares || [])[1] || (d.lugares || [])[0] || {};
    const q = new URLSearchParams({
      action: 'TEMPLATE', text: conNombre(ev(d).cal, d), dates: `${z(ini)}/${z(fin)}`,
      location: [recepcion.nombre, recepcion.direccion].filter(Boolean).join(', ').replace(/\n/g, ' '),
      details: '¡Te esperamos!'
    });
    return 'https://calendar.google.com/calendar/render?' + q.toString();
  }
  function enlaceMapa(l) {
    if (l.mapa && l.mapa.trim()) return l.mapa.trim();
    return 'https://maps.google.com/?q=' + encodeURIComponent([l.nombre, (l.direccion || '').replace(/\n/g, ' ')].join(' '));
  }

  // ---------------------------------------------------------------------------
  // Íconos (trazo fino, heredan color)
  // ---------------------------------------------------------------------------
  const I = (p, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" ${extra}>${p}</svg>`;
  const ICONOS = {
    iglesia: I('<path d="M12 2v4M10 4h4M5 22V11l7-5 7 5v11M9 22v-6a3 3 0 016 0v6M3 22h18"/>'),
    anillos: I('<circle cx="9" cy="14" r="6"/><circle cx="15" cy="14" r="6"/><path d="M10 4l2 3 2-3"/>'),
    copa: I('<path d="M8 2h8l-1 7a3 3 0 01-6 0zM12 12v8M8 22h8"/>'),
    brindis: I('<path d="M5 3h5l-.5 5a2 2 0 01-4 0zM14 3h5l.5 5a2 2 0 01-4 0zM7.5 10v9M16.5 10v9M5 21h5M14 21h5"/>'),
    cena: I('<path d="M3 11h18M5 11a7 7 0 0114 0M12 4V2M4 15h16M7 15v5M17 15v5"/>'),
    musica: I('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
    pastel: I('<path d="M4 21h16M5 21v-7h14v7M7 14v-4h10v4M12 10V7M12 4.5a1 1 0 010 2"/>'),
    foto: I('<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="4"/>'),
    luna: I('<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>'),
    auto: I('<path d="M3 16v-4l2-5h14l2 5v4zM3 16v3M21 16v3M7 12h10"/><circle cx="7" cy="16" r="1.5"/><circle cx="17" cy="16" r="1.5"/>'),
    corazon: I('<path d="M12 21s-8-5.5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.5-8 11-8 11z"/>'),
    mapa: I('<path d="M12 22s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
    calendario: I('<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    regalo: I('<path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9c-2-4-7-4-6-1 1 2 6 1 6 1zm0 0c2-4 7-4 6-1-1 2-6 1-6 1z"/>'),
    bolsa: I('<path d="M4 7h16l-1 13H5zM9 7V5a3 3 0 016 0v2"/>'),
    banco: I('<path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>'),
    sobre: I('<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/>'),
    hacienda: I('<path d="M2 21h20M4 21V10h16v11M2 10l10-6 10 6M8 21v-5a2 2 0 014 0v5M14 14h3v3h-3z"/>'),
    flecha: I('<path d="M6 9l6 6 6-6"/>'),
    whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.4z"/></svg>',
    corona: I('<path d="M3 18h18M4 18L3 8l5 4 4-7 4 7 5-4-1 10"/><circle cx="12" cy="4" r="1"/><circle cx="3" cy="7.5" r=".8"/><circle cx="21" cy="7.5" r=".8"/>'),
    zapatilla: I('<path d="M3 15c3 0 6-1 8-4l2-3 2 1-1 3c2 2 5 3 7 3v3H3z"/><path d="M15 18v3"/>'),
    mariposa: I('<path d="M12 7v12M12 9c-2-4-8-6-9-3s2 6 9 5c-6 1-7 5-5 7s4-1 5-4M12 9c2-4 8-6 9-3s-2 6-9 5c6 1 7 5 5 7s-4-1-5-4M11 6l-1.5-2.5M13 6l1.5-2.5"/>'),
    estrella: I('<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z"/>'),
    traje: '<svg viewBox="0 0 70 110" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M27 6l8 8 8-8M27 6l-11 6-4 28 8 2 2 64h26l2-64 8-2-4-28-11-6"/><path d="M35 14l-5 16 5 6 5-6-5-16M31 20l4 3 4-3"/><circle cx="35" cy="48" r="1"/><circle cx="35" cy="58" r="1"/></svg>',
    vestido: '<svg viewBox="0 0 70 110" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M28 6c0 8 2 14 7 18 5-4 7-10 7-18"/><path d="M28 6l-4 2 3 26-4 6-13 66h50L47 40l-4-6 3-26-4-2"/><path d="M24 40h22"/></svg>'
  };
  const ICONOS_EVENTO = ['iglesia', 'anillos', 'copa', 'brindis', 'cena', 'musica', 'pastel', 'foto', 'auto', 'corazon', 'luna', 'corona', 'zapatilla', 'mariposa', 'estrella'];
  /** Emblemas del sello de cera (en vez de las iniciales). Se dibujan en el color de las letras del sello, en relieve. */
  const EMBLEMAS = {
    olivo: '<path d="M11 32C16 25 22 16 30 8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
      + [[14.5, 27.5, -1], [17.5, 23.2, 1], [20.4, 19.2, -1], [23.4, 15.2, 1], [26.4, 11.6, -1]].map(([x, y, s]) => `<ellipse cx="${x + s * 3.2}" cy="${y + s * 1.4}" rx="4.4" ry="1.7" transform="rotate(${s > 0 ? 10 : -95} ${x + s * 3.2} ${y + s * 1.4})" fill="currentColor"/>`).join('')
      + '<ellipse cx="30.6" cy="7.4" rx="3.4" ry="1.5" transform="rotate(-50 30.6 7.4)" fill="currentColor"/><circle cx="12.6" cy="23.6" r="1.6" fill="currentColor"/><circle cx="26.6" cy="19.6" r="1.6" fill="currentColor"/>',
    paloma: '<g transform="translate(-1.2 0.6) scale(.66)"><path d="M14 31.5l4.6-2.6c1.9-3 6-3.4 8.4-.8 2.8-5.6 7.4-11.6 15.5-15.6-1.4 6.2-2.6 11.3-5.6 16.4 4.6.4 9-.6 13.6-3.4l-2.6 6.4 4.2 4.4c-7 1.8-12.6 4.4-19.6 3.8-6-.5-10.6-3.4-12.8-7.4z" fill="currentColor"/><path d="M15.6 33c-1.8 3-2.2 6.4-.8 10" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="11.6" cy="37.2" rx="2.9" ry="1.3" transform="rotate(25 11.6 37.2)" fill="currentColor"/><ellipse cx="17.8" cy="39.6" rx="2.9" ry="1.3" transform="rotate(-30 17.8 39.6)" fill="currentColor"/></g>',
    flor: [0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="20" cy="11.5" rx="4.2" ry="7.6" transform="rotate(${a} 20 20)" fill="currentColor" opacity=".9"/>`).join('') + '<circle cx="20" cy="20" r="3.6" fill="currentColor"/><circle cx="20" cy="20" r="2" fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>',
    corona: '<path d="M8 28l2-14 6 6.5L20 9l4 11.5 6-6.5 2 14z" fill="currentColor"/><rect x="8" y="29.5" width="24" height="2.6" rx="1" fill="currentColor"/><circle cx="20" cy="7.4" r="1.9" fill="currentColor"/><circle cx="9.6" cy="12.6" r="1.5" fill="currentColor"/><circle cx="30.4" cy="12.6" r="1.5" fill="currentColor"/>',
    corazon: '<path d="M20 33s-12-7.4-12-15.2A6.6 6.6 0 0 1 20 13.6a6.6 6.6 0 0 1 12 4.2C32 25.6 20 33 20 33z" fill="currentColor"/>',
    argollas: '<circle cx="16" cy="22" r="7.6" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="24" cy="22" r="7.6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M13.2 10.6l2.8-3.2 2.8 3.2-2.8 3.8z" fill="currentColor"/>'
  };
  const ICONOS_REGALO = ['regalo', 'bolsa', 'banco', 'sobre', 'corazon'];

  // ---------------------------------------------------------------------------
  // Datos por defecto (se mezclan con los de cada boda)
  // ---------------------------------------------------------------------------
  const SECCIONES = ['frase', 'familia', 'cuenta', 'itinerario', 'ubicacion', 'vestimenta', 'historia', 'regalos', 'hospedaje', 'rsvp', 'deseos', 'canciones', 'contactos', 'cierre'];
  function normalizar(d) {
    d = JSON.parse(JSON.stringify(d || {}));
    const E = EVENTOS[d.evento] || EVENTOS.boda, uno = E !== EVENTOS.boda, yo = E.voz === 'yo';
    const def = {
      evento: 'boda', plantilla: E.plantilla, novia: uno ? '' : 'Novia', novio: uno ? '' : 'Novio', festejada: uno ? 'Nombre' : '', iniciales: '',
      fecha: '2027-03-20', hora: '17:00', zonaHoraria: '-06:00', ciudad: '',
      introPortada: E.intro, fotoPortada: '', selloEmblema: 'iniciales', letraSobre: 'manuscrita',
      frase: '', fraseAutor: '',
      tituloFamilia: E.familia[0],
      textoFamilia: E.familia[1],
      padresNovia: '', padresNovio: '', padrinos: [],
      itinerario: [], lugares: [],
      vestimenta: { tipo: 'Formal', texto: '', colores: [], nota: '' },
      historia: { titulo: E.historia, texto: '', fotos: [], estilo: 'cuadricula' },
      regalos: { titulo: yo ? 'Tu presencia es mi mejor regalo' : 'Tu presencia es nuestro mejor regalo', texto: '', opciones: [], banco: '', titular: '', clabe: '' },
      rsvp: { whatsapp: '', fechaLimite: '', pases: 2, texto: '' },
      hospedaje: [], contactos: { novia: '', novio: '' },
      invitados: [], mesas: { activo: false, texto: '', lista: [], elementos: [] },
      confirmaciones: { url: '', boda: '', clave: '', whatsapp: false },
      acceso: { activo: false, texto: '' },
      aparta: { texto: '' },
      revelacion: { votacion: true, texto: '', nino: '', nina: '', resultado: '' },
      hashtag: '', nota: '', despedida: E.despedida,
      musica: 'melodia', adornos: {}, ocultar: {}, encuadres: {}
    };
    for (const k in def) {
      if (d[k] == null) d[k] = def[k];
      else if (typeof def[k] === 'object' && !Array.isArray(def[k])) d[k] = Object.assign({}, def[k], d[k]);
    }
    return d;
  }

  // ---------------------------------------------------------------------------
  // Secciones comunes. Cada plantilla las acomoda y decora a su gusto.
  // opts: { clase, antes, despues, titulo }
  // ---------------------------------------------------------------------------
  function seccion(id, interior, opts = {}) {
    return `<section id="${id}" class="sec sec-${id} ${opts.clase || ''}">${opts.antes || ''}<div class="cont">${interior}</div>${opts.despues || ''}</section>`;
  }
  const encabezado = (eyebrow, titulo, lead) =>
    `${eyebrow ? `<p class="eyebrow rv">${esc(eyebrow)}</p>` : ''}<h2 class="titulo rv">${esc(titulo)}</h2>${lead ? `<p class="lead rv">${br(lead)}</p>` : ''}`;

  /** Adorno reemplazable: usa la imagen subida (o plantillas/adornos/<plantilla>-<slot>.png) y si no existe, el dibujo SVG. */
  function adorno(d, slot, fallback, clase = '') {
    const src = (d.adornos && d.adornos[slot]) || (d._rutaAdornos != null ? `${d._rutaAdornos}${d.plantilla}-${slot}.png` : '');
    const img = src ? `<img src="${esc(src)}" alt="" onerror="this.remove()">` : '';
    return `<span class="orn orn-${slot} ${clase}" aria-hidden="true">${img}<span class="fb">${fallback || ''}</span></span>`;
  }

  /** ¿Las respuestas se guardan en Google Sheets? ¿También se abre WhatsApp? */
  const conHoja = (d) => hay(d.confirmaciones && d.confirmaciones.url);
  const iconoEnviar = (d) => conHoja(d) && !d.confirmaciones.whatsapp ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg>' : ICONOS.whatsapp;

  const S = {
    esc, br, lineas, hay, fechaInfo, iniciales, esXV, unNombre, ev, voz, titular, delEvento, cabecera, apartaTexto, ICONOS, adorno, seccion, encabezado,

    sobre(d, o = {}) {
      const emb = EMBLEMAS[d.selloEmblema];
      const contenido = emb ? `<svg class="sello-emblema" viewBox="0 0 40 40" aria-hidden="true">${emb}</svg>` : (o.sello || esc(iniciales(d)).replace(/&amp;/, '<i>&amp;</i>'));
      return `
<div id="sobre" class="sobre-pantalla${o.portada ? ' en-portada' : ''}" ${o.portada ? '' : 'role="dialog"'} aria-label="Abrir invitación">
  ${o.fondo || ''}
  <p class="sobre-para">${esc(o.textoPara || 'Una invitación especial para')}<strong data-invitado-nombre${d.letraSobre === 'manuscrita' ? ' class="manuscrita"' : ''}>ti</strong><span class="sobre-reserva" data-sobre-reserva hidden>Hemos reservado <b data-pases>2</b> <span data-pases-palabra>lugares</span> para ti</span></p>
  <div class="sobre" tabindex="0" role="button" aria-label="Abrir sobre">
    <svg class="sobre-formas" width="0" height="0" aria-hidden="true" focusable="false"><defs><clipPath id="sb-solapa" clipPathUnits="objectBoundingBox"><path d="M0 0H1V.03C.86 .25 .67 .6 .565 .86C.535 .945 .465 .945 .435 .86C.33 .6 .14 .25 0 .03Z"/></clipPath><clipPath id="sb-abajo" clipPathUnits="objectBoundingBox"><path d="M0 1V.96C.17 .72 .35 .4 .455 .14C.48 .07 .52 .07 .545 .14C.65 .4 .83 .72 1 .96V1Z"/></clipPath></defs></svg>
    <div class="sobre-atras"></div>
    <div class="sobre-carta">${o.carta || `<small>${esc(d.introPortada || 'Nos casamos')}</small><span>${esc(iniciales(d))}</span><small>${fechaInfo(d).corta}</small>`}</div>
    <div class="sobre-frente"></div>
    <div class="sobre-sombra"></div>
    <div class="sobre-solapa"><div class="solapa-fuera"></div><div class="solapa-dentro">${o.forro || ''}</div></div>
    <div class="sobre-luz"></div>
    <div class="sello${emb ? ' con-emblema' : ''}">${o.selloExtra || ''}${[1, 2].map(n => `<span class="mitad mitad-${n}">${contenido}</span>`).join('')}</div>
  </div>
  <p class="sobre-pista">${esc(o.pista || 'Toca el sello para abrir')}</p>
</div>
<button id="btn-musica" class="btn-musica" aria-label="Pausar o reproducir música">${ICONOS.musica}</button>`;
    },

    nombres(d, tag = 'h1', amp = '&amp;') {
      if (unNombre(d)) return `<${tag} class="nombres nombre-xv nombre-uno${d.evento === 'revelacion' ? ' nombre-papas' : ''}"><span class="n1">${esc(d.festejada)}</span></${tag}>`;
      return `<${tag} class="nombres"><span class="n1">${esc(d.novia)}</span><span class="amp">${amp}</span><span class="n2">${esc(d.novio)}</span></${tag}>`;
    },

    fechaBloque(d) {
      const f = fechaInfo(d);
      return `<div class="fecha-bloque"><span class="lado">${f.diaSemana}</span><span class="dia">${f.dia}<small>${f.mes}</small></span><span class="lado">${f.anio}</span></div>`;
    },

    frase(d, o = {}) {
      if (!hay(d.frase) || d.ocultar.frase) return '';
      return seccion('frase', `${o.arriba || ''}<blockquote class="rv">“${br(d.frase)}”</blockquote>${hay(d.fraseAutor) ? `<cite class="rv">${esc(d.fraseAutor)}</cite>` : ''}`, o);
    },

    familia(d, o = {}) {
      if (d.ocultar.familia) return '';
      const [t1, ...t2] = String(d.tituloFamilia).split(' y de ');
      const titulo = t2.length ? `<p class="eyebrow rv">${esc(t1)}</p><h2 class="titulo rv">y de ${esc(t2.join(' y de '))}</h2>` : `<h2 class="titulo rv">${esc(d.tituloFamilia)}</h2>`;
      if (unNombre(d)) d = Object.assign({}, d, { padresNovio: '' });
      const padres = (hay(d.padresNovia) || hay(d.padresNovio)) ? `<div class="padres">
        ${hay(d.padresNovia) ? `<div class="rv"><h3>${esc(ev(d).padres)}</h3><p>${lineas(d.padresNovia).map(esc).join('<br>')}</p></div>` : ''}
        ${hay(d.padresNovio) ? `<div class="rv"><h3>Padres del novio</h3><p>${lineas(d.padresNovio).map(esc).join('<br>')}</p></div>` : ''}
      </div>` : '';
      const pad = (d.padrinos || []).filter(p => hay(p.nombres));
      const padrinos = pad.length ? `<div class="padrinos">${pad.map(p => `<div class="rv"><h3>${esc(p.rol)}</h3><p>${br(p.nombres)}</p></div>`).join('')}</div>` : '';
      return seccion('familia', `${o.arriba || ''}${titulo}${hay(d.textoFamilia) ? `<p class="lead rv">${br(d.textoFamilia)}</p>` : ''}${padres}${padrinos}`, o);
    },

    reloj(cortas) {
      const u = (id, l) => `<div><span data-cd="${id}">00</span><small>${l}</small></div>`;
      const n = cortas ? ['D', 'H', 'M', 'S'] : ['Días', 'Horas', 'Minutos', 'Segundos'];
      return `<div class="reloj rv">${u('d', n[0])}<b>:</b>${u('h', n[1])}<b>:</b>${u('m', n[2])}<b>:</b>${u('s', n[3])}</div>`;
    },
    enlaceCalendario, enlaceMapa, conHoja,

    cuenta(d, o = {}) {
      if (d.ocultar.cuenta) return '';
      return seccion('cuenta', `${encabezado('Faltan', o.titulo || 'para el gran día')}
        ${S.reloj()}
        <a class="btn rv" target="_blank" rel="noopener" href="${esc(enlaceCalendario(d))}">${ICONOS.calendario}Agendar en calendario</a>`, Object.assign({ clase: 'oscura' }, o));
    },

    itinerario(d, o = {}) {
      const it = (d.itinerario || []).filter(x => hay(x.evento));
      if (!it.length || d.ocultar.itinerario) return '';
      return seccion('itinerario', `${encabezado('Itinerario', o.titulo || 'Programa del día')}
        <div class="linea">${it.map(x => `<div class="evento rv">
          <div class="hora">${esc(x.hora)}</div>
          <div class="icono">${ICONOS[x.icono] || ICONOS.corazon}</div>
          <div class="que">${esc(x.evento)}${hay(x.detalle) ? `<small>${esc(x.detalle)}</small>` : ''}</div>
        </div>`).join('')}</div>`, o);
    },

    ubicacion(d, o = {}) {
      const ls = (d.lugares || []).filter(x => hay(x.nombre));
      if (!ls.length || d.ocultar.ubicacion) return '';
      return seccion('ubicacion', `${encabezado('Dónde', o.titulo || 'Ubicación')}
        <div class="lugares n${ls.length}">${ls.map((l, i) => `<div class="lugar rv">
          ${o.decoLugar ? o.decoLugar(i) : `<div class="lugar-icono">${ICONOS[l.icono] || (i === 0 ? ICONOS.iglesia : ICONOS.hacienda)}</div>`}
          <h3>${esc(l.tipo)}</h3>
          ${hay(l.hora) ? `<p class="lugar-hora">${esc(l.hora)} hrs</p>` : ''}
          <p class="lugar-nombre">${esc(l.nombre)}</p>
          <p class="lugar-dir">${br(l.direccion)}</p>
          <a class="btn" target="_blank" rel="noopener" href="${esc(enlaceMapa(l))}">${ICONOS.mapa}Ver mapa</a>
        </div>`).join('')}</div>`, o);
    },

    vestimenta(d, o = {}) {
      const v = d.vestimenta || {};
      if (!hay(v.tipo) || d.ocultar.vestimenta) return '';
      const col = (v.colores || []).filter(Boolean);
      return seccion('vestimenta', `${encabezado('Código de vestimenta', v.tipo)}
        <div class="figuras rv"><figure>${ICONOS.traje}<figcaption>Traje</figcaption></figure><figure>${ICONOS.vestido}<figcaption>Vestido largo</figcaption></figure></div>
        ${hay(v.texto) ? `<p class="rv">${br(v.texto)}</p>` : ''}
        ${col.length ? `<div class="paleta rv">${col.map(c => `<span style="background:${esc(c)}"></span>`).join('')}</div>` : ''}
        ${hay(v.nota) ? `<p class="nota rv">${br(v.nota)}</p>` : ''}`, o);
    },

    historia(d, o = {}) {
      const h = d.historia || {};
      const fotos = h.fotos || [];
      if ((!fotos.length && !hay(h.texto)) || d.ocultar.historia) return '';
      // Estilo de la galería: cuadrícula, carrusel (deslizable), collage (mosaico), polaroid o película
      const estilo = ['carrusel', 'collage', 'polaroid', 'pelicula'].includes(h.estilo) ? h.estilo : 'cuadricula';
      const figs = fotos.map((f, i) => `<figure class="foto${estilo === 'carrusel' || estilo === 'pelicula' ? '' : ' rv'}${f.src ? '' : ' vacia'}" ${f.src ? `data-zoom="${esc(f.src)}"` : ''}>
          ${f.src ? `<img src="${esc(f.src)}" alt="${esc(f.pie || 'Foto ' + (i + 1))}" loading="lazy">` : `<span class="foto-hueco">${ICONOS.foto}</span>`}
          ${hay(f.pie) ? `<figcaption>${esc(f.pie)}</figcaption>` : ''}
        </figure>`).join('');
      // Película: la tira se repite dos veces para que corra sin fin
      const copia = figs.replace(/<figure /g, '<figure aria-hidden="true" ');
      const galeria = !fotos.length ? '' : estilo === 'pelicula'
        ? `<div class="pelicula rv" aria-label="Galería de fotos en tira de película"><div class="pel-pista" style="--pel-dur:${Math.max(20, fotos.length * 6)}s">${figs}${copia}</div></div>`
        : estilo === 'carrusel'
        ? `<div class="carrusel-caja rv"><div class="galeria carrusel" tabindex="0" aria-label="Galería de fotos: desliza para ver más">${figs}</div>
            ${fotos.length > 1 ? `<button type="button" class="car-btn car-prev" aria-label="Foto anterior">‹</button><button type="button" class="car-btn car-next" aria-label="Foto siguiente">›</button>
            <div class="car-puntos">${fotos.map((_, i) => `<span${i ? '' : ' class="on"'}></span>`).join('')}</div>` : ''}</div>`
        : `<div class="galeria ${estilo} g${Math.min(fotos.length, 6)}">${figs}</div>`;
      return seccion('historia', `${encabezado('Momentos', h.titulo, h.texto)}${galeria}`, o);
    },

    regalos(d, o = {}) {
      const r = d.regalos || {};
      const ops = (r.opciones || []).filter(x => hay(x.nombre));
      if ((!ops.length && !hay(r.clabe)) || d.ocultar.regalos) return '';
      const clabe = String(r.clabe || '').replace(/\s/g, '');
      return seccion('regalos', `${encabezado('Mesa de regalos', r.titulo, r.texto)}
        ${ops.length ? `<div class="regalos n${ops.length}">${ops.map(x => {
          const tag = hay(x.enlace) ? `a href="${esc(x.enlace)}" target="_blank" rel="noopener"` : 'div';
          return `<${tag} class="regalo rv">${ICONOS[x.icono] || ICONOS.regalo}<h4>${esc(x.nombre)}</h4>${hay(x.detalle) ? `<p>${esc(x.detalle)}</p>` : ''}</${tag.split(' ')[0]}>`;
        }).join('')}</div>` : ''}
        ${clabe ? `<p class="banco rv">${hay(r.banco) ? esc(r.banco) + ' · ' : ''}CLABE: <code>${esc(clabe.replace(/(\d{4})(?=\d)/g, '$1 '))}</code><button class="copiar" data-copiar="${esc(clabe)}">Copiar</button>${hay(r.titular) ? `<br>${esc(r.titular)}` : ''}</p>` : ''}`, o);
    },

    formRsvp(d) {
      const r = d.rsvp || {};
      return `<form id="form-rsvp" class="rv" novalidate>
          <label for="f-nombre">Nombre completo</label>
          <input type="text" id="f-nombre" placeholder="Tu nombre" autocomplete="name">
          <label>${voz(d).acompanas}</label>
          <div class="opciones">
            <input type="radio" name="asiste" id="asiste-si" value="si" checked><label for="asiste-si">Sí, ahí estaré</label>
            <input type="radio" name="asiste" id="asiste-no" value="no"><label for="asiste-no">No podré asistir</label>
          </div>
          <div id="caja-pases"><label for="f-pases">Número de asistentes</label><select id="f-pases"></select></div>
          <label for="f-msg">Mensaje para ${esc(conNombre(ev(d).recibe, d))} (opcional)</label>
          <textarea id="f-msg" placeholder="Escribe unas palabras…"></textarea>
          <button class="btn solido" type="submit">${iconoEnviar(d)}${conHoja(d) && !d.confirmaciones.whatsapp ? 'Enviar confirmación' : 'Confirmar por WhatsApp'}</button>
          ${hay(r.fechaLimite) ? `<p class="limite">Agradeceremos tu confirmación antes del ${esc(fechaTexto(r.fechaLimite))}</p>` : ''}
        </form>`;
    },

    rsvp(d, o = {}) {
      const r = d.rsvp || {};
      if (d.ocultar.rsvp) return S.equipos(d, { clase: o.clase });
      return S.equipos(d, { clase: o.clase }) + seccion('rsvp', `${encabezado('R.S.V.P.', o.titulo || 'Confirma tu asistencia', r.texto)}
        <div class="pase rv"><strong data-invitado-nombre>Querido invitado</strong>Hemos reservado <b data-pases>${esc(r.pases || 2)}</b> <span data-pases-palabra>lugares</span> en tu honor<em class="pase-mesa" data-mesa-pase hidden></em></div>
        ${S.formRsvp(d)}`, o);
    },

    hospedaje(d, o = {}) {
      const hs = (d.hospedaje || []).filter(h => hay(h.nombre));
      if (!hs.length || d.ocultar.hospedaje) return '';
      return seccion('hospedaje', `${encabezado(voz(d).nuestros, o.titulo || 'Hospedaje')}
        <div class="hoteles">${hs.map(h => `<div class="hotel rv"><h4>${esc(h.nombre)}</h4>${hay(h.nota) ? `<p class="hotel-nota">${br(h.nota)}</p>` : ''}${hay(h.direccion) ? `<p class="hotel-dir">${br(h.direccion)}</p>` : ''}<a class="btn" target="_blank" rel="noopener" href="${esc(enlaceMapa(h))}">${ICONOS.mapa}Ver ubicación</a></div>`).join('')}</div>`, o);
    },

    /** Revelación de sexo: votación Team Niño / Team Niña (y, el día del evento, el resultado). Va una sola vez:
     *  las plantillas de revelación la ponen donde quieren; si no, sale sola antes de "Confirma tu asistencia". */
    equipos(d, o = {}) {
      const R = d.revelacion || {};
      if (d.evento !== 'revelacion' || R.votacion === false || d.ocultar.equipos || d._equipos) return '';
      d._equipos = true;
      const ICO = {
        nino: '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M30 20L7 8.5c-2-1-4 .4-4 2.6v17.8c0 2.2 2 3.6 4 2.6zM34 20l23-11.5c2-1 4 .4 4 2.6v17.8c0 2.2-2 3.6-4 2.6z" fill="currentColor"/><rect x="26" y="13.5" width="12" height="13" rx="3.5" fill="currentColor"/><path d="M12 15l8 5-8 5M52 15l-8 5 8 5" stroke="rgba(255,255,255,.35)" stroke-width="1.6" fill="none"/></svg>',
        nina: '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M32 18C25 6 9 1 6.5 8.5S9 23 32 18zM32 18C39 6 55 1 57.5 8.5S55 23 32 18z" fill="currentColor"/><path d="M29.5 20l-8 17 6.5-3 3.5 5 1-18M34.5 20l8 17-6.5-3-3.5 5-1-18" fill="currentColor" opacity=".75"/><circle cx="32" cy="18" r="5.5" fill="currentColor"/><path d="M14 9c4 1 9 4 13 8M50 9c-4 1-9 4-13 8" stroke="rgba(255,255,255,.4)" stroke-width="1.4" fill="none"/></svg>'
      };
      const eq = (k, t, txt) => `<button type="button" class="equipo eq-${k}" data-voto="${k}" aria-pressed="false">
          <span class="eq-ico">${ICO[k]}</span><span class="eq-team">Team</span><span class="eq-nom">${t}</span>
          ${hay(txt) ? `<span class="eq-txt">${br(txt)}</span>` : ''}
          <span class="eq-barra"><i data-barra="${k}"></i></span><span class="eq-votos"><b data-cuenta="${k}">0</b> <span data-votos-palabra="${k}">votos</span></span>
          <span class="eq-mio">✓ Tu voto</span></button>`;
      return seccion('equipos', `${encabezado(o.eyebrow || '¿Niño o niña?', o.titulo || 'Elige tu equipo', R.texto || 'Vota por lo que crees que será nuestro bebé. ¡El día de la fiesta lo descubrimos juntos!')}
        <div class="equipos-caja rv" data-equipos>
          <input type="text" class="eq-nombre" data-voto-nombre placeholder="Escribe tu nombre para votar" autocomplete="name" hidden>
          <div class="equipos">${eq('nino', 'Niño', R.nino)}${eq('nina', 'Niña', R.nina)}</div>
          <p class="eq-pie" data-eq-pie>Toca un equipo para votar</p>
          <div class="revelado" data-revelado hidden><p class="rev-es">¡Es <b data-rev-sexo></b>!</p><p class="rev-atinaron" data-atinaron></p></div>
        </div>`, o);
    },

    /** Formulario corto que se envía por WhatsApp (buenos deseos, canciones). */
    formWhats(d, tipo, o) {
      return `<form class="form-whats" data-whats="${tipo}" novalidate>
        <input type="text" name="nombre" placeholder="Tu nombre" autocomplete="name" data-nombre-invitado>
        ${tipo === 'cancion' ? '<input type="text" name="texto" placeholder="Canción y artista">' : '<textarea name="texto" placeholder="Escribe tus buenos deseos…"></textarea>'}
        <button class="btn solido" type="submit">${iconoEnviar(d)}${esc(o.boton)}</button>
      </form>`;
    },
    deseos(d, o = {}) {
      if (d.ocultar.deseos || !(hay(d.rsvp.whatsapp) || conHoja(d))) return '';
      return seccion('deseos', `${encabezado(voz(d).dejanos, o.titulo || 'Buenos deseos', o.texto || 'Tus palabras serán un recuerdo para siempre')}${S.formWhats(d, 'deseo', { boton: 'Enviar mis buenos deseos' })}`, o);
    },
    canciones(d, o = {}) {
      if (d.ocultar.canciones || !(hay(d.rsvp.whatsapp) || conHoja(d))) return '';
      return seccion('canciones', `${encabezado('¡Que no pare la fiesta!', o.titulo || 'Sugiere una canción', o.texto || '¿Qué canción no puede faltar en la pista?')}${S.formWhats(d, 'cancion', { boton: 'Enviar canción' })}`, o);
    },
    contactos(d, o = {}) {
      const c = d.contactos || {};
      if (d.ocultar.contactos || (!hay(c.novia) && !hay(c.novio))) return '';
      const b = (num, quien) => hay(num) ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${esc(String(num).replace(/\D/g, ''))}">${ICONOS.whatsapp}${esc(quien)}</a>` : '';
      return seccion('contactos', `${encabezado('¿Tienes dudas?', o.titulo || 'Contactos')}<div class="contactos rv">${b(c.novia, unNombre(d) ? ev(d).contactos[0] : d.novia)}${b(c.novio, unNombre(d) ? ev(d).contactos[1] : d.novio)}</div>`, o);
    },
    /** Hospedaje, buenos deseos, canciones y contactos juntos. */
    /** Plano del salón con las mesas (paquete opcional "Mesas"). */
    plano(d) {
      const m = d.mesas || {};
      const ETQ = { pista: 'Pista', novios: ev(d).honor, entrada: 'Entrada', barra: 'Barra', dj: 'DJ', pastel: 'Pastel' };
      return `<div class="plano">
        ${(m.elementos || []).map(x => `<div class="pl-el pl-${esc(x.tipo)}" style="left:${+x.x || 0}%;top:${+x.y || 0}%;width:${+x.w || 20}%;height:${+x.h || 15}%"><span>${esc(x.texto || ETQ[x.tipo] || '')}</span></div>`).join('')}
        ${(m.lista || []).map(x => `<div class="pl-mesa ${x.forma === 'rectangular' ? 'rect' : ''}" data-mesa="${esc(x.nombre)}" style="left:${+x.x || 0}%;top:${+x.y || 0}%"><span>${esc(x.nombre)}</span></div>`).join('')}
      </div>`;
    },
    mesa(d, o = {}) {
      const m = d.mesas || {};
      if (!m.activo || !(m.lista || []).length) return '';
      return seccion('mesa', `${encabezado('Su lugar', o.titulo || 'Tu mesa')}
        <p class="mesa-txt rv"><span data-invitado-nombre>Querido invitado</span>, te esperamos en la</p>
        <p class="mesa-num rv" data-mesa-nombre></p>
        ${hay(m.texto) ? `<p class="lead rv">${br(m.texto)}</p>` : ''}
        <div class="rv">${S.plano(d)}</div>`, Object.assign({}, o, { clase: (o.clase || '') + ' sin-mesa' }));
    },

    /** Pase de entrada con QR (paquete opcional). Solo se ve en la invitación personalizada de cada familia. */
    acceso(d, o = {}) {
      const a = d.acceso || {};
      if (!a.activo || !(d.confirmaciones && d.confirmaciones.boda)) return '';
      return seccion('acceso', `${encabezado('Tu acceso', o.titulo || 'Pase de entrada')}
        <div class="acceso-tarjeta rv">
          <p class="acceso-para">Pase para</p>
          <strong class="acceso-nombre" data-invitado-nombre>Invitado</strong>
          <p class="acceso-lug"><b data-pases>2</b> <span data-pases-palabra>lugares</span><span data-acceso-mesa></span></p>
          <div class="acceso-qr" data-acceso-qr role="img" aria-label="Código QR de tu pase de entrada"></div>
          <p class="acceso-nota">${esc(a.texto || 'Presenta este código en la entrada')}</p>
        </div>
        <button class="btn rv" type="button" data-acceso-guardar>${ICONOS.foto}Guardar mi pase</button>`, Object.assign({}, o, { clase: (o.clase || '') + ' sin-acceso' }));
    },

    extras(d, o = {}) {
      return S.mesa(d, o.mesa) + S.acceso(d, o.acceso) + S.hospedaje(d, o.hospedaje) + S.deseos(d, o.deseos) + S.canciones(d, o.canciones) + S.contactos(d, o.contactos);
    },

    cierre(d, o = {}) {
      if (d.ocultar.cierre) return '';
      return `${(hay(d.hashtag) || hay(d.nota)) ? seccion('compartir', `${o.separador || ''}
          ${hay(d.hashtag) ? `<p class="eyebrow rv">Comparte tus fotos</p><p class="hashtag rv">${esc(d.hashtag)}</p>` : ''}
          ${hay(d.nota) ? `<p class="nota rv">${br(d.nota)}</p>` : ''}`, {}) : ''}
        <footer class="pie ${o.clase || ''}">${o.antes || ''}
          <p class="rv">${esc(d.despedida)}</p>
          ${S.nombres(d, 'p')}
          <p class="pie-fecha rv">${fechaInfo(d).corta}</p>
        </footer>`;
    }
  };

  // ---------------------------------------------------------------------------
  // CSS base: estructura común. Cada plantilla define colores, fuentes y adornos.
  // Variables: --fondo --fondo2 --tinta --suave --acento --acento2 --linea --oscuro --sobre-oscuro
  //            --f-titulo --f-texto --f-etiqueta
  // ---------------------------------------------------------------------------
  const CSS_BASE = `
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--fondo);color:var(--tinta);font-family:var(--f-texto);font-size:19px;line-height:1.6;overflow-x:hidden;-webkit-font-smoothing:antialiased}
body.bloqueado{overflow:hidden;height:100vh}
img{max-width:100%;display:block}
main{position:relative;z-index:1}
.sec{padding:96px 24px;text-align:center;position:relative;overflow:hidden}
.cont{max-width:760px;margin:0 auto;position:relative;z-index:2}
.eyebrow{font-family:var(--f-etiqueta);font-size:12px;font-weight:500;letter-spacing:.38em;text-transform:uppercase;color:var(--acento-texto,var(--acento));margin-bottom:14px}
.titulo{font-family:var(--f-titulo);font-weight:400;font-size:clamp(44px,11vw,68px);color:var(--titulo,var(--tinta));line-height:1.1;margin-bottom:22px}
.lead{font-size:21px;font-style:italic;color:var(--suave);max-width:560px;margin:0 auto}
.nota{font-size:17px;font-style:italic;color:var(--suave);margin-top:14px}
.btn{display:inline-flex;align-items:center;gap:10px;font-family:var(--f-etiqueta);font-size:11px;font-weight:500;letter-spacing:.22em;text-transform:uppercase;padding:15px 30px;border-radius:var(--radio-btn,40px);text-decoration:none;cursor:pointer;border:1px solid var(--acento2);color:var(--acento2);background:transparent;transition:all .35s ease}
.btn:hover{background:var(--acento2);color:var(--fondo)}
.btn.solido{background:var(--acento2);color:var(--fondo)}
.btn.solido:hover{filter:brightness(.9)}
.btn svg{width:15px;height:15px}
.oscura{background:var(--oscuro);color:var(--sobre-oscuro)}
.oscura .titulo{color:var(--sobre-oscuro)}
.oscura .btn{border-color:var(--acento);color:var(--acento)}
.oscura .btn:hover{background:var(--acento);color:var(--oscuro)}
:where(a,button,[tabindex],summary):focus-visible{outline:2px solid var(--acento2);outline-offset:3px}
.oscura :where(a,button):focus-visible,.pie :where(a,button):focus-visible{outline-color:var(--acento)}
.oscura,.pie{--acento-claro:var(--acento);--acento-claro:color-mix(in srgb,var(--acento) 60%,#fff)}
.oscura .eyebrow,.oscura .pase-mesa,.pie .eyebrow{color:var(--acento)}
.oscura .eyebrow,.oscura .reloj small,.oscura .btn{color:var(--acento-claro)}
.oscura .btn{border-color:var(--acento-claro)}
.rv{opacity:0;transform:translateY(30px);transition:opacity 1.1s ease,transform 1.1s ease}
.rv.vis{opacity:1;transform:none}
.sin-anim .rv{opacity:1;transform:none;transition:none}
.encuadre{display:block;overflow:hidden;width:100%;height:100%}
.encuadre>img{width:100%;height:100%;object-fit:cover}
.orn{display:block;pointer-events:none}
.orn>img{width:100%;height:auto}
.orn>img+.fb{display:none}
.orn .fb svg{width:100%;height:auto;display:block}

/* Sobre: 1) el sello se rompe  2) la solapa se abre en 3D  3) sale la carta  4) la carta se acerca y aparece la invitación */
.sobre-pantalla{position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;background:var(--fondo-sobre,var(--fondo));overflow:hidden}
.sobre-pantalla::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cfilter id='b' x='-20%25' y='-20%25' width='140%25' height='140%25'%3E%3CfeGaussianBlur stdDeviation='3'/%3E%3C/filter%3E%3Cg fill='rgb%2870%2C55%2C40%29' filter='url%28%23b%29'%3E%3Cellipse cx='80.7' cy='-0.7' rx='6.5' ry='2.6' transform='rotate%2863 80.7 -0.7%29'/%3E%3Cellipse cx='72.0' cy='-5.3' rx='6.5' ry='2.6' transform='rotate%28173 72.0 -5.3%29'/%3E%3Ccircle cx='78.0' cy='-6.0' r='1'/%3E%3Cellipse cx='76.5' cy='7.3' rx='6.5' ry='2.6' transform='rotate%2863 76.5 7.3%29'/%3E%3Cellipse cx='67.8' cy='2.7' rx='6.5' ry='2.6' transform='rotate%28173 67.8 2.7%29'/%3E%3Ccircle cx='73.8' cy='1.9' r='1'/%3E%3Cellipse cx='72.3' cy='15.2' rx='6.5' ry='2.6' transform='rotate%2863 72.3 15.2%29'/%3E%3Cellipse cx='63.6' cy='10.6' rx='6.5' ry='2.6' transform='rotate%28173 63.6 10.6%29'/%3E%3Ccircle cx='69.5' cy='9.9' r='1'/%3E%3Cellipse cx='68.0' cy='23.2' rx='6.5' ry='2.6' transform='rotate%2863 68.0 23.2%29'/%3E%3Cellipse cx='59.4' cy='18.6' rx='6.5' ry='2.6' transform='rotate%28173 59.4 18.6%29'/%3E%3Ccircle cx='65.3' cy='17.8' r='1'/%3E%3Cellipse cx='63.8' cy='31.1' rx='6.5' ry='2.6' transform='rotate%2863 63.8 31.1%29'/%3E%3Cellipse cx='55.1' cy='26.5' rx='6.5' ry='2.6' transform='rotate%28173 55.1 26.5%29'/%3E%3Ccircle cx='61.1' cy='25.8' r='1'/%3E%3Cellipse cx='59.6' cy='39.1' rx='6.5' ry='2.6' transform='rotate%2863 59.6 39.1%29'/%3E%3Cellipse cx='50.9' cy='34.5' rx='6.5' ry='2.6' transform='rotate%28173 50.9 34.5%29'/%3E%3Ccircle cx='56.9' cy='33.7' r='1'/%3E%3Cellipse cx='55.4' cy='47.0' rx='6.5' ry='2.6' transform='rotate%2863 55.4 47.0%29'/%3E%3Cellipse cx='46.7' cy='42.4' rx='6.5' ry='2.6' transform='rotate%28173 46.7 42.4%29'/%3E%3Ccircle cx='52.6' cy='41.7' r='1'/%3E%3Cellipse cx='51.1' cy='55.0' rx='6.5' ry='2.6' transform='rotate%2863 51.1 55.0%29'/%3E%3Cellipse cx='42.5' cy='50.4' rx='6.5' ry='2.6' transform='rotate%28173 42.5 50.4%29'/%3E%3Ccircle cx='48.4' cy='49.6' r='1'/%3E%3Cellipse cx='46.9' cy='62.9' rx='6.5' ry='2.6' transform='rotate%2863 46.9 62.9%29'/%3E%3Cellipse cx='38.2' cy='58.3' rx='6.5' ry='2.6' transform='rotate%28173 38.2 58.3%29'/%3E%3Ccircle cx='44.2' cy='57.6' r='1'/%3E%3Cellipse cx='99.5' cy='28.0' rx='6.5' ry='2.6' transform='rotate%2895 99.5 28.0%29'/%3E%3Cellipse cx='94.6' cy='19.5' rx='6.5' ry='2.6' transform='rotate%28205 94.6 19.5%29'/%3E%3Ccircle cx='100.0' cy='22.0' r='1'/%3E%3Cellipse cx='91.7' cy='32.5' rx='6.5' ry='2.6' transform='rotate%2895 91.7 32.5%29'/%3E%3Cellipse cx='86.8' cy='24.0' rx='6.5' ry='2.6' transform='rotate%28205 86.8 24.0%29'/%3E%3Ccircle cx='92.2' cy='26.5' r='1'/%3E%3Cellipse cx='83.9' cy='37.0' rx='6.5' ry='2.6' transform='rotate%2895 83.9 37.0%29'/%3E%3Cellipse cx='79.0' cy='28.5' rx='6.5' ry='2.6' transform='rotate%28205 79.0 28.5%29'/%3E%3Ccircle cx='84.4' cy='31.0' r='1'/%3E%3Cellipse cx='76.1' cy='41.5' rx='6.5' ry='2.6' transform='rotate%2895 76.1 41.5%29'/%3E%3Cellipse cx='71.2' cy='33.0' rx='6.5' ry='2.6' transform='rotate%28205 71.2 33.0%29'/%3E%3Ccircle cx='76.6' cy='35.5' r='1'/%3E%3Cellipse cx='68.3' cy='46.0' rx='6.5' ry='2.6' transform='rotate%2895 68.3 46.0%29'/%3E%3Cellipse cx='63.4' cy='37.5' rx='6.5' ry='2.6' transform='rotate%28205 63.4 37.5%29'/%3E%3Ccircle cx='68.8' cy='40.0' r='1'/%3E%3Cellipse cx='60.5' cy='50.5' rx='6.5' ry='2.6' transform='rotate%2895 60.5 50.5%29'/%3E%3Cellipse cx='55.6' cy='42.0' rx='6.5' ry='2.6' transform='rotate%28205 55.6 42.0%29'/%3E%3Ccircle cx='61.0' cy='44.5' r='1'/%3E%3Cellipse cx='52.7' cy='55.0' rx='6.5' ry='2.6' transform='rotate%2895 52.7 55.0%29'/%3E%3Cellipse cx='47.8' cy='46.5' rx='6.5' ry='2.6' transform='rotate%28205 47.8 46.5%29'/%3E%3Ccircle cx='53.2' cy='49.0' r='1'/%3E%3Cellipse cx='44.9' cy='59.5' rx='6.5' ry='2.6' transform='rotate%2895 44.9 59.5%29'/%3E%3Cellipse cx='40.0' cy='51.0' rx='6.5' ry='2.6' transform='rotate%28205 40.0 51.0%29'/%3E%3Ccircle cx='45.4' cy='53.5' r='1'/%3E%3Cellipse cx='64.5' cy='-6.1' rx='6.5' ry='2.6' transform='rotate%2841 64.5 -6.1%29'/%3E%3Cellipse cx='54.8' cy='-7.1' rx='6.5' ry='2.6' transform='rotate%28151 54.8 -7.1%29'/%3E%3Ccircle cx='60.0' cy='-10.0' r='1'/%3E%3Cellipse cx='63.6' cy='2.9' rx='6.5' ry='2.6' transform='rotate%2841 63.6 2.9%29'/%3E%3Cellipse cx='53.8' cy='1.9' rx='6.5' ry='2.6' transform='rotate%28151 53.8 1.9%29'/%3E%3Ccircle cx='59.1' cy='-1.0' r='1'/%3E%3Cellipse cx='62.6' cy='11.8' rx='6.5' ry='2.6' transform='rotate%2841 62.6 11.8%29'/%3E%3Cellipse cx='52.9' cy='10.8' rx='6.5' ry='2.6' transform='rotate%28151 52.9 10.8%29'/%3E%3Ccircle cx='58.1' cy='7.9' r='1'/%3E%3Cellipse cx='61.7' cy='20.8' rx='6.5' ry='2.6' transform='rotate%2841 61.7 20.8%29'/%3E%3Cellipse cx='51.9' cy='19.8' rx='6.5' ry='2.6' transform='rotate%28151 51.9 19.8%29'/%3E%3Ccircle cx='57.2' cy='16.9' r='1'/%3E%3Cellipse cx='60.8' cy='29.7' rx='6.5' ry='2.6' transform='rotate%2841 60.8 29.7%29'/%3E%3Cellipse cx='51.0' cy='28.7' rx='6.5' ry='2.6' transform='rotate%28151 51.0 28.7%29'/%3E%3Ccircle cx='56.2' cy='25.8' r='1'/%3E%3Cellipse cx='59.8' cy='38.7' rx='6.5' ry='2.6' transform='rotate%2841 59.8 38.7%29'/%3E%3Cellipse cx='50.0' cy='37.7' rx='6.5' ry='2.6' transform='rotate%28151 50.0 37.7%29'/%3E%3Ccircle cx='55.3' cy='34.8' r='1'/%3E%3Cellipse cx='58.9' cy='47.6' rx='6.5' ry='2.6' transform='rotate%2841 58.9 47.6%29'/%3E%3Cellipse cx='49.1' cy='46.6' rx='6.5' ry='2.6' transform='rotate%28151 49.1 46.6%29'/%3E%3Ccircle cx='54.4' cy='43.7' r='1'/%3E%3C/g%3E%3C/svg%3E") right -10vmax top -8vmax/min(140vmin,950px) auto no-repeat;opacity:.16;mix-blend-mode:multiply}
.sobre-pantalla::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.7' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .5 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url%28%23n%29'/%3E%3C/svg%3E");opacity:.35;mix-blend-mode:multiply}
.sobre-pantalla.abierto{animation:pantallaFuera .7s ease 3s forwards;pointer-events:none}
.sobre-pantalla.fin,.sin-sobre .sobre-pantalla{display:none}
@keyframes pantallaFuera{to{opacity:0}}
.sobre-para{font-style:italic;font-size:22px;color:var(--suave);text-align:center;padding:0 16px;position:relative;z-index:2;transition:opacity .6s ease,transform .6s ease}
.sobre-para strong{display:block;font-family:var(--f-titulo);font-style:normal;font-weight:400;font-size:42px;color:var(--titulo,var(--tinta));line-height:1.25}
.sobre-reserva{display:block;margin-top:10px;font-family:var(--f-etiqueta);font-style:normal;font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:var(--suave)}
.sobre-reserva[hidden]{display:none}
.sobre-reserva b{font-weight:600;color:var(--titulo,var(--tinta))}
.sobre-pista{font-family:var(--f-etiqueta);font-size:11px;letter-spacing:.35em;text-transform:uppercase;color:var(--suave);animation:pulso 2.4s ease-in-out infinite;position:relative;z-index:2;transition:opacity .4s ease}
.abierto .sobre-para{opacity:0;transform:translateY(-20px)}
.abierto .sobre-pista{opacity:0;animation:none}
@keyframes pulso{0%,100%{opacity:.45}50%{opacity:1}}
.sobre{position:relative;width:min(370px,86vw);aspect-ratio:1.45;cursor:pointer;z-index:2;perspective:1100px;animation:flotarSobre 3.2s ease-in-out infinite}
.abierto .sobre{animation:none;cursor:default}
@keyframes flotarSobre{0%,100%{transform:translateY(0) rotate(-.6deg)}50%{transform:translateY(-8px) rotate(.6deg)}}
.sobre-atras{position:absolute;inset:0;background:var(--sobre-c1);border-radius:4px;box-shadow:0 30px 44px -14px rgba(40,25,10,.42),0 8px 14px -6px rgba(40,25,10,.22),0 1px 2px rgba(40,25,10,.25)}
.sobre-carta{position:absolute;left:6%;right:6%;top:6%;bottom:5%;z-index:2;background:var(--fondo);border-radius:3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--titulo,var(--tinta));box-shadow:0 4px 18px rgba(40,25,10,.18);outline:1px solid var(--linea);outline-offset:-8px;opacity:0}
.abierto .sobre-carta{opacity:1;transition:opacity .15s ease .5s}
.sobre-carta span{font-family:var(--f-titulo);font-size:clamp(28px,8.5vw,40px);line-height:1.1}
.sobre-carta small{font-family:var(--f-etiqueta);font-size:9px;letter-spacing:.35em;text-transform:uppercase;color:var(--acento-texto,var(--acento))}
.sobre-frente{position:absolute;inset:0;z-index:3;border-radius:4px;overflow:hidden;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cfilter id='b' x='-10%25' y='-10%25' width='120%25' height='120%25'%3E%3CfeGaussianBlur stdDeviation='1.8 2.6'/%3E%3C/filter%3E%3Cpath d='M 0.00 97.00 V 93.00 C 17.00 69.00 35.00 37.00 45.50 11.00 C 48.00 4.00 52.00 4.00 54.50 11.00 C 65.00 37.00 83.00 69.00 100.00 93.00 V 97.00 Z' fill='rgba%2830%2C15%2C5%2C.20%29' filter='url%28%23b%29'/%3E%3C/svg%3E") left bottom/100% 61% no-repeat,radial-gradient(ellipse at 0% 100%,rgba(0,0,0,.07),rgba(0,0,0,0) 45%),radial-gradient(ellipse at 100% 100%,rgba(0,0,0,.07),rgba(0,0,0,0) 45%),var(--sobre-c2);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath fill-rule='evenodd' d='M0 0H100V100H0Z M 2.00 -1.00 H 98.00 V 0.81 C 84.56 14.12 66.32 35.30 56.24 51.03 C 53.36 56.17 46.64 56.17 43.76 51.03 C 33.68 35.30 15.44 14.12 2.00 0.81 Z'/%3E%3C/svg%3E") center/100% 100% no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath fill-rule='evenodd' d='M0 0H100V100H0Z M 2.00 -1.00 H 98.00 V 0.81 C 84.56 14.12 66.32 35.30 56.24 51.03 C 53.36 56.17 46.64 56.17 43.76 51.03 C 33.68 35.30 15.44 14.12 2.00 0.81 Z'/%3E%3C/svg%3E") center/100% 100% no-repeat}
.sobre-frente::after{content:"";position:absolute;left:0;right:0;bottom:0;height:58%;background:var(--sobre-c3);background:color-mix(in srgb,var(--sobre-c3) 45%,var(--sobre-c2));-webkit-clip-path:url(#sb-abajo);clip-path:url(#sb-abajo)}
.sobre-formas{position:absolute;width:0;height:0;overflow:hidden}
/* Realismo: sombra que la solapa proyecta, papel con fibras, luz de arriba a la izquierda y filo de los dobleces */
.sobre-sombra{position:absolute;left:0;right:0;top:0;height:68%;z-index:4;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 70' preserveAspectRatio='none'%3E%3Cfilter id='b' x='-10%25' y='-10%25' width='120%25' height='130%25'%3E%3CfeGaussianBlur stdDeviation='1.5 2.2'/%3E%3C/filter%3E%3Cpath d='M 0.00 3.20 H 100.00 V 5.06 C 86.00 18.70 67.00 40.40 56.50 56.52 C 53.50 61.79 46.50 61.79 43.50 56.52 C 33.00 40.40 14.00 18.70 0.00 5.06 Z' fill='rgba%2830%2C15%2C5%2C.40%29' filter='url%28%23b%29'/%3E%3C/svg%3E") center/100% 100% no-repeat;transition:opacity .25s ease .45s}
.abierto .sobre-sombra{opacity:0}
.sobre-luz{position:absolute;inset:0;z-index:5;border-radius:4px;pointer-events:none;overflow:hidden;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M 0.00 100.00 V 96.00 C 17.00 72.00 35.00 40.00 45.50 14.00 C 48.00 7.00 52.00 7.00 54.50 14.00 C 65.00 40.00 83.00 72.00 100.00 96.00 V 100.00 Z' fill='none' stroke='rgba%28255%2C255%2C255%2C.42%29' stroke-width='1.3' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E") left bottom/100% 58% no-repeat,linear-gradient(128deg,rgba(255,255,255,.16) 0%,rgba(255,255,255,0) 38%,rgba(0,0,0,0) 62%,rgba(0,0,0,.10) 100%),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.012 .09' numOctaves='2' seed='4'/%3E%3CfeColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .35 0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url%28%23f%29'/%3E%3C/svg%3E"),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url%28%23n%29'/%3E%3C/svg%3E");mix-blend-mode:soft-light}
.sobre-luz::after{content:"";position:absolute;inset:0;border-radius:4px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),inset 0 -1px 0 rgba(0,0,0,.12)}
.sobre-solapa{position:absolute;left:0;right:0;top:0;height:62%;z-index:5;transform-origin:50% 0;transform-style:preserve-3d}
.solapa-fuera,.solapa-dentro{position:absolute;inset:0;-webkit-clip-path:url(#sb-solapa);clip-path:url(#sb-solapa);backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.solapa-fuera{background:var(--sobre-solapa,var(--sobre-c1));background:var(--sobre-solapa,color-mix(in srgb,var(--sobre-c1) 40%,var(--sobre-c2)))}
.solapa-fuera::after{content:"";position:absolute;inset:0;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M 0.00 0.00 H 100.00 V 3.00 C 86.00 25.00 67.00 60.00 56.50 86.00 C 53.50 94.50 46.50 94.50 43.50 86.00 C 33.00 60.00 14.00 25.00 0.00 3.00 Z' fill='none' stroke='rgba%28255%2C255%2C255%2C.55%29' stroke-width='1.6' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E") center/100% 100% no-repeat,linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,0) 55%,rgba(0,0,0,.07))}
.solapa-dentro{transform:rotateY(180deg);background:var(--sobre-c3)}
.solapa-dentro>svg{width:100%;height:100%;display:block}
.sello{position:absolute;left:50%;top:56%;width:66px;height:66px;margin:-33px 0 0 -33px;z-index:6;font-family:var(--f-titulo);color:var(--sello-texto,#fff8e8);font-size:19px;white-space:nowrap;text-shadow:0 1px 0 rgba(255,255,255,.3),0 -1px 1px rgba(0,0,0,.45);filter:drop-shadow(0 3px 3px rgba(0,0,0,.28)) drop-shadow(0 1px 1px rgba(0,0,0,.2))}
.sello::before{content:"";position:absolute;inset:-12px;background:radial-gradient(ellipse at 30% 24%,rgba(255,255,255,.38),rgba(255,255,255,0) 42%),radial-gradient(circle,rgba(0,0,0,0) 55%,rgba(0,0,0,.22) 100%),var(--sello);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath d='M93.9 50.0C94.1 51.3 94.1 52.6 93.7 53.8C93.2 55.0 92.3 56.2 91.4 57.3C90.5 58.4 89.2 59.3 88.3 60.3C87.4 61.2 86.5 62.1 86.0 63.1C85.5 64.1 85.3 65.2 85.1 66.4C84.9 67.5 84.9 68.8 84.6 70.0C84.4 71.2 84.0 72.4 83.5 73.5C83.0 74.6 82.3 75.5 81.7 76.6C81.0 77.6 80.4 78.6 79.7 79.7C79.0 80.8 78.4 81.9 77.6 82.9C76.9 84.0 76.0 85.0 75.0 85.7C74.0 86.4 72.8 87.0 71.6 87.3C70.4 87.7 69.0 87.8 67.8 88.1C66.5 88.4 65.3 88.5 64.2 88.9C63.0 89.3 62.0 90.0 60.9 90.6C59.8 91.3 58.7 92.3 57.6 92.9C56.4 93.5 55.1 94.2 53.9 94.2C52.6 94.3 51.2 94.0 50.0 93.3C48.8 92.6 47.6 91.3 46.5 90.2C45.4 89.1 44.5 87.6 43.5 86.7C42.6 85.7 41.7 85.0 40.7 84.5C39.8 84.1 38.7 84.1 37.6 84.1C36.5 84.0 35.3 84.2 34.1 84.1C32.9 84.0 31.7 83.9 30.6 83.6C29.5 83.3 28.5 82.7 27.4 82.3C26.3 81.8 25.2 81.3 24.1 80.9C23.0 80.4 21.7 80.0 20.6 79.4C19.4 78.9 18.2 78.3 17.3 77.4C16.4 76.6 15.7 75.5 15.2 74.4C14.7 73.2 14.6 71.8 14.3 70.6C14.1 69.3 14.1 68.0 13.8 66.9C13.5 65.7 13.0 64.7 12.4 63.7C11.9 62.6 11.0 61.7 10.4 60.6C9.8 59.5 9.2 58.4 9.0 57.2C8.9 56.1 9.1 54.7 9.5 53.5C9.9 52.3 10.8 51.1 11.5 50.0C12.2 48.9 13.1 47.9 13.5 46.8C14.0 45.8 14.2 44.8 14.2 43.7C14.3 42.6 14.0 41.5 13.9 40.3C13.8 39.2 13.6 38.0 13.6 36.7C13.6 35.5 13.7 34.4 13.8 33.1C13.8 31.8 14.0 30.6 13.9 29.2C13.9 27.7 13.5 26.1 13.4 24.4C13.4 22.8 13.0 20.7 13.4 19.3C13.8 17.8 14.5 16.4 15.7 15.7C16.9 15.0 18.9 15.0 20.7 15.1C22.5 15.2 24.8 16.1 26.5 16.4C28.2 16.8 29.8 17.4 31.2 17.4C32.5 17.4 33.5 17.1 34.4 16.6C35.4 16.2 36.2 15.2 37.1 14.6C38.0 13.9 38.9 13.0 40.0 12.5C41.0 12.0 42.1 11.8 43.2 11.6C44.3 11.4 45.5 11.5 46.6 11.3C47.7 11.2 48.9 11.1 50.0 10.9C51.1 10.7 52.3 10.3 53.5 10.0C54.7 9.8 55.9 9.5 57.1 9.6C58.3 9.6 59.5 9.9 60.7 10.2C61.8 10.5 62.9 11.2 64.0 11.5C65.2 11.8 66.4 12.0 67.7 12.0C69.1 12.0 70.8 11.5 72.2 11.5C73.6 11.6 75.3 11.6 76.4 12.3C77.5 13.0 78.2 14.4 78.7 15.8C79.2 17.2 79.1 19.2 79.2 20.8C79.2 22.4 79.0 24.2 79.0 25.7C79.0 27.1 79.0 28.4 79.3 29.5C79.7 30.5 80.3 31.3 81.0 32.1C81.7 32.9 82.7 33.6 83.6 34.3C84.5 35.1 85.4 35.9 86.2 36.8C87.0 37.7 87.6 38.7 88.3 39.7C89.0 40.8 89.6 41.8 90.3 42.9C90.9 44.0 91.8 45.1 92.4 46.3C93.0 47.5 93.7 48.7 93.9 50.0Z'/%3E%3C/svg%3E") center/100% 100% no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath d='M93.9 50.0C94.1 51.3 94.1 52.6 93.7 53.8C93.2 55.0 92.3 56.2 91.4 57.3C90.5 58.4 89.2 59.3 88.3 60.3C87.4 61.2 86.5 62.1 86.0 63.1C85.5 64.1 85.3 65.2 85.1 66.4C84.9 67.5 84.9 68.8 84.6 70.0C84.4 71.2 84.0 72.4 83.5 73.5C83.0 74.6 82.3 75.5 81.7 76.6C81.0 77.6 80.4 78.6 79.7 79.7C79.0 80.8 78.4 81.9 77.6 82.9C76.9 84.0 76.0 85.0 75.0 85.7C74.0 86.4 72.8 87.0 71.6 87.3C70.4 87.7 69.0 87.8 67.8 88.1C66.5 88.4 65.3 88.5 64.2 88.9C63.0 89.3 62.0 90.0 60.9 90.6C59.8 91.3 58.7 92.3 57.6 92.9C56.4 93.5 55.1 94.2 53.9 94.2C52.6 94.3 51.2 94.0 50.0 93.3C48.8 92.6 47.6 91.3 46.5 90.2C45.4 89.1 44.5 87.6 43.5 86.7C42.6 85.7 41.7 85.0 40.7 84.5C39.8 84.1 38.7 84.1 37.6 84.1C36.5 84.0 35.3 84.2 34.1 84.1C32.9 84.0 31.7 83.9 30.6 83.6C29.5 83.3 28.5 82.7 27.4 82.3C26.3 81.8 25.2 81.3 24.1 80.9C23.0 80.4 21.7 80.0 20.6 79.4C19.4 78.9 18.2 78.3 17.3 77.4C16.4 76.6 15.7 75.5 15.2 74.4C14.7 73.2 14.6 71.8 14.3 70.6C14.1 69.3 14.1 68.0 13.8 66.9C13.5 65.7 13.0 64.7 12.4 63.7C11.9 62.6 11.0 61.7 10.4 60.6C9.8 59.5 9.2 58.4 9.0 57.2C8.9 56.1 9.1 54.7 9.5 53.5C9.9 52.3 10.8 51.1 11.5 50.0C12.2 48.9 13.1 47.9 13.5 46.8C14.0 45.8 14.2 44.8 14.2 43.7C14.3 42.6 14.0 41.5 13.9 40.3C13.8 39.2 13.6 38.0 13.6 36.7C13.6 35.5 13.7 34.4 13.8 33.1C13.8 31.8 14.0 30.6 13.9 29.2C13.9 27.7 13.5 26.1 13.4 24.4C13.4 22.8 13.0 20.7 13.4 19.3C13.8 17.8 14.5 16.4 15.7 15.7C16.9 15.0 18.9 15.0 20.7 15.1C22.5 15.2 24.8 16.1 26.5 16.4C28.2 16.8 29.8 17.4 31.2 17.4C32.5 17.4 33.5 17.1 34.4 16.6C35.4 16.2 36.2 15.2 37.1 14.6C38.0 13.9 38.9 13.0 40.0 12.5C41.0 12.0 42.1 11.8 43.2 11.6C44.3 11.4 45.5 11.5 46.6 11.3C47.7 11.2 48.9 11.1 50.0 10.9C51.1 10.7 52.3 10.3 53.5 10.0C54.7 9.8 55.9 9.5 57.1 9.6C58.3 9.6 59.5 9.9 60.7 10.2C61.8 10.5 62.9 11.2 64.0 11.5C65.2 11.8 66.4 12.0 67.7 12.0C69.1 12.0 70.8 11.5 72.2 11.5C73.6 11.6 75.3 11.6 76.4 12.3C77.5 13.0 78.2 14.4 78.7 15.8C79.2 17.2 79.1 19.2 79.2 20.8C79.2 22.4 79.0 24.2 79.0 25.7C79.0 27.1 79.0 28.4 79.3 29.5C79.7 30.5 80.3 31.3 81.0 32.1C81.7 32.9 82.7 33.6 83.6 34.3C84.5 35.1 85.4 35.9 86.2 36.8C87.0 37.7 87.6 38.7 88.3 39.7C89.0 40.8 89.6 41.8 90.3 42.9C90.9 44.0 91.8 45.1 92.4 46.3C93.0 47.5 93.7 48.7 93.9 50.0Z'/%3E%3C/svg%3E") center/100% 100% no-repeat;transition:opacity .25s ease .3s}
.sello::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:2px solid var(--acento);opacity:0;animation:aro 2.4s ease-out infinite}
@keyframes aro{0%{transform:scale(.9);opacity:.7}80%,100%{transform:scale(1.6);opacity:0}}
.sello i{font-style:normal;font-size:.7em;margin:0 2px}
.mitad{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle,rgba(0,0,0,0) 0 71%,rgba(0,0,0,.2) 72.5% 74%,rgba(255,255,255,.22) 75.5%,rgba(255,255,255,0) 78%),radial-gradient(ellipse at 34% 26%,rgba(255,255,255,.26),rgba(255,255,255,0) 34%),var(--sello);box-shadow:inset 0 2px 3px rgba(0,0,0,.3),inset 0 -1px 2px rgba(255,255,255,.22),0 0 0 1.5px rgba(0,0,0,.1),0 1px 0 1.5px rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center}
.mitad-1{clip-path:polygon(0 0,52% 0,46% 22%,56% 40%,44% 60%,55% 78%,48% 100%,0 100%)}
.mitad-2{clip-path:polygon(52% 0,100% 0,100% 100%,48% 100%,55% 78%,44% 60%,56% 40%,46% 22%)}
.mitad::before,.mitad::after{content:"";position:absolute;inset:4%;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='37' fill='none' stroke='black' stroke-width='1.6'/%3E%3Cellipse cx='13.6' cy='56.4' rx='2.6' ry='6' transform='rotate%28-135 13.6 56.4%29'/%3E%3Cellipse cx='18.6' cy='69.6' rx='2.6' ry='6' transform='rotate%28-157 18.6 69.6%29'/%3E%3Cellipse cx='28.3' cy='79.9' rx='2.6' ry='6' transform='rotate%28-179 28.3 79.9%29'/%3E%3Cellipse cx='41.0' cy='85.9' rx='2.6' ry='6' transform='rotate%28-201 41.0 85.9%29'/%3E%3Cellipse cx='55.1' cy='86.6' rx='2.6' ry='6' transform='rotate%28-223 55.1 86.6%29'/%3E%3Cellipse cx='68.5' cy='82.0' rx='2.6' ry='6' transform='rotate%28-245 68.5 82.0%29'/%3E%3Cellipse cx='79.2' cy='72.8' rx='2.6' ry='6' transform='rotate%28-267 79.2 72.8%29'/%3E%3Cellipse cx='86.4' cy='56.4' rx='2.6' ry='6' transform='rotate%28135 86.4 56.4%29'/%3E%3Cellipse cx='81.4' cy='69.6' rx='2.6' ry='6' transform='rotate%28157 81.4 69.6%29'/%3E%3Cellipse cx='71.7' cy='79.9' rx='2.6' ry='6' transform='rotate%28179 71.7 79.9%29'/%3E%3Cellipse cx='59.0' cy='85.9' rx='2.6' ry='6' transform='rotate%28201 59.0 85.9%29'/%3E%3Cellipse cx='44.9' cy='86.6' rx='2.6' ry='6' transform='rotate%28223 44.9 86.6%29'/%3E%3Cellipse cx='31.5' cy='82.0' rx='2.6' ry='6' transform='rotate%28245 31.5 82.0%29'/%3E%3Cellipse cx='20.8' cy='72.8' rx='2.6' ry='6' transform='rotate%28267 20.8 72.8%29'/%3E%3C/svg%3E") center/100% 100% no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='37' fill='none' stroke='black' stroke-width='1.6'/%3E%3Cellipse cx='13.6' cy='56.4' rx='2.6' ry='6' transform='rotate%28-135 13.6 56.4%29'/%3E%3Cellipse cx='18.6' cy='69.6' rx='2.6' ry='6' transform='rotate%28-157 18.6 69.6%29'/%3E%3Cellipse cx='28.3' cy='79.9' rx='2.6' ry='6' transform='rotate%28-179 28.3 79.9%29'/%3E%3Cellipse cx='41.0' cy='85.9' rx='2.6' ry='6' transform='rotate%28-201 41.0 85.9%29'/%3E%3Cellipse cx='55.1' cy='86.6' rx='2.6' ry='6' transform='rotate%28-223 55.1 86.6%29'/%3E%3Cellipse cx='68.5' cy='82.0' rx='2.6' ry='6' transform='rotate%28-245 68.5 82.0%29'/%3E%3Cellipse cx='79.2' cy='72.8' rx='2.6' ry='6' transform='rotate%28-267 79.2 72.8%29'/%3E%3Cellipse cx='86.4' cy='56.4' rx='2.6' ry='6' transform='rotate%28135 86.4 56.4%29'/%3E%3Cellipse cx='81.4' cy='69.6' rx='2.6' ry='6' transform='rotate%28157 81.4 69.6%29'/%3E%3Cellipse cx='71.7' cy='79.9' rx='2.6' ry='6' transform='rotate%28179 71.7 79.9%29'/%3E%3Cellipse cx='59.0' cy='85.9' rx='2.6' ry='6' transform='rotate%28201 59.0 85.9%29'/%3E%3Cellipse cx='44.9' cy='86.6' rx='2.6' ry='6' transform='rotate%28223 44.9 86.6%29'/%3E%3Cellipse cx='31.5' cy='82.0' rx='2.6' ry='6' transform='rotate%28245 31.5 82.0%29'/%3E%3Cellipse cx='20.8' cy='72.8' rx='2.6' ry='6' transform='rotate%28267 20.8 72.8%29'/%3E%3C/svg%3E") center/100% 100% no-repeat;pointer-events:none}
.mitad::before{background:rgba(255,255,255,.30);transform:translate(-.6px,-.6px)}
.mitad::after{background:rgba(0,0,0,.24);transform:translate(.6px,.8px)}
.sello-emblema{width:74%;height:74%;display:block;overflow:visible;filter:drop-shadow(0 .8px 0 rgba(255,255,255,.38)) drop-shadow(0 -.8px .4px rgba(0,0,0,.42))}
.con-emblema .mitad::before,.con-emblema .mitad::after{display:none}
.sobre-para strong.manuscrita{font-family:'Great Vibes',var(--f-titulo),cursive;font-size:52px;line-height:1.15;letter-spacing:0;padding:0 .15em}
.abierto .sello{animation:temblar .28s ease}
.abierto .sello::before{opacity:0}
.abierto .sello::after{animation:none;opacity:0}
.abierto .mitad-1{animation:mitad1 .8s cubic-bezier(.3,.6,.5,1) .26s forwards}
.abierto .mitad-2{animation:mitad2 .8s cubic-bezier(.3,.6,.5,1) .26s forwards}
@keyframes temblar{20%{transform:rotate(-7deg)}45%{transform:rotate(6deg)}70%{transform:rotate(-3deg)}100%{transform:none}}
@keyframes mitad1{to{transform:translate(-60px,70px) rotate(-50deg);opacity:0}}
@keyframes mitad2{to{transform:translate(58px,80px) rotate(42deg);opacity:0}}
.abierto .sobre-solapa{animation:abrirSolapa .85s cubic-bezier(.45,.05,.3,1) .45s forwards}
@keyframes abrirSolapa{0%{transform:rotateX(0);z-index:5}55%{z-index:5}56%{z-index:1}100%{transform:rotateX(180deg);z-index:1}}
.abierto .sobre-carta{animation:sacarCarta 2.3s ease-in-out 1.1s forwards}
@keyframes sacarCarta{0%{transform:none;opacity:1}40%{transform:translateY(-64%)}68%{transform:translateY(-64%) scale(1.02);z-index:2;opacity:1}69%{z-index:7}100%{transform:translateY(-15%) scale(1.7);z-index:7;opacity:0}}
.abierto .sobre-atras,.abierto .sobre-frente,.abierto .sobre-luz{animation:bajarSobre .8s ease-in 2.6s forwards}
@keyframes bajarSobre{to{translate:0 70px;opacity:0}}
.abierto .solapa-dentro{animation:bajarSobreDentro .8s ease-in 2.6s forwards}
@keyframes bajarSobreDentro{to{transform:rotateY(180deg) translateY(-70px);opacity:0}}
.chispa{position:absolute;left:50%;top:56%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:var(--acento);z-index:8;pointer-events:none;animation:chispa .9s cubic-bezier(.2,.7,.4,1) forwards}
@keyframes chispa{to{transform:translate(var(--x),var(--y)) scale(0);opacity:0}}

.btn-musica{position:fixed;right:18px;bottom:18px;z-index:50;width:50px;height:50px;border-radius:50%;border:1px solid var(--acento);background:var(--fondo);color:var(--acento);cursor:pointer;display:none;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.12)}
.btn-musica.ver{display:flex}
.btn-musica svg{width:20px;height:20px}
.btn-musica.sonando svg{animation:girar 6s linear infinite}
@keyframes girar{to{transform:rotate(360deg)}}

/* Portada */
.portada{min-height:100vh;min-height:100svh;display:flex;align-items:center;justify-content:center;padding:70px 20px;position:relative;overflow:hidden;text-align:center}
.nombres{font-family:var(--f-titulo);font-weight:400;color:var(--titulo,var(--tinta));font-size:clamp(60px,16vw,110px);line-height:1;margin:24px 0 12px}
.nombres span{display:block}
.nombres .amp{font-size:.45em;color:var(--acento);margin:6px 0}
.fecha-bloque{display:flex;align-items:center;justify-content:center;gap:18px;margin-top:28px}
.fecha-bloque .lado{font-family:var(--f-etiqueta);font-size:11px;letter-spacing:.3em;text-transform:uppercase;padding:8px 0;border-top:1px solid var(--linea);border-bottom:1px solid var(--linea);width:100px}
.fecha-bloque .dia{font-size:58px;font-weight:300;line-height:1}
.fecha-bloque .dia small{display:block;font-family:var(--f-etiqueta);font-size:10px;letter-spacing:.3em;text-transform:uppercase;margin-top:6px}
.bajar{position:absolute;bottom:12px;left:50%;padding:10px;color:var(--acento);animation:flotar 2.2s ease-in-out infinite;z-index:3}
.bajar svg{width:24px;height:24px}
@keyframes flotar{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,8px)}}

/* Frase */
.sec-frase blockquote{font-size:clamp(22px,5.4vw,30px);font-style:italic;font-weight:300;line-height:1.5;color:var(--titulo,var(--tinta))}
.sec-frase cite{display:block;margin-top:18px;font-family:var(--f-etiqueta);font-style:normal;font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--acento-texto,var(--acento))}

/* Familia */
.padres{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:34px}
.padres>div:only-child{grid-column:1/-1}
.sec-familia h3{font-family:var(--f-etiqueta);font-size:12px;font-weight:500;letter-spacing:.3em;text-transform:uppercase;color:var(--acento-texto,var(--acento));margin-bottom:10px}
.padres p{font-size:21px;line-height:1.5}
.padrinos{display:flex;flex-wrap:wrap;justify-content:center;gap:24px 40px;margin-top:44px;padding-top:38px;border-top:1px solid var(--linea)}
.padrinos>div{flex:0 1 330px;min-width:160px}
.padrinos p{font-size:18px}

/* Cuenta */
.reloj{display:flex;justify-content:center;align-items:flex-start;gap:clamp(8px,3.5vw,34px);margin:16px 0 40px}
.reloj span{display:block;font-size:clamp(40px,11vw,68px);font-weight:300;line-height:1;font-variant-numeric:lining-nums tabular-nums}
.reloj small{display:block;margin-top:10px;font-family:var(--f-etiqueta);font-size:11px;letter-spacing:.25em;text-transform:uppercase;color:var(--acento)}
.reloj b{font-weight:300;font-size:clamp(34px,9vw,54px);color:var(--acento);line-height:1}

/* Itinerario */
.linea{position:relative;max-width:580px;margin:40px auto 0}
.linea::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:1px;background:linear-gradient(var(--linea),var(--linea) 88%,transparent)}
.evento{display:grid;grid-template-columns:1fr 64px 1fr;column-gap:18px;align-items:center;margin-bottom:38px}
.evento .hora{font-size:30px;font-weight:300;color:var(--titulo,var(--tinta));text-align:right}
.evento .icono{width:54px;height:54px;margin:0 auto;border-radius:50%;position:relative;z-index:1;background:var(--fondo);border:1px solid var(--linea);color:var(--acento2);display:flex;align-items:center;justify-content:center}
.evento .icono svg{width:24px;height:24px}
.evento .que{text-align:left;font-size:20px;line-height:1.35}
.evento .que small{display:block;font-family:var(--f-etiqueta);font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--suave);margin-top:4px}
.evento:nth-child(even) .hora{order:3;text-align:left}
.evento:nth-child(even) .que{order:1;text-align:right}
.evento:nth-child(even) .icono{order:2}

/* Ubicación */
.lugares{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:26px;margin-top:30px}
.lugar{background:var(--tarjeta,var(--fondo));padding:42px 26px 34px;border:1px solid var(--linea);position:relative}
.lugar-icono{width:60px;height:60px;margin:0 auto 14px;color:var(--acento)}
.lugar-icono svg{width:100%;height:100%;stroke-width:.9}
.lugar h3{font-family:var(--f-titulo);font-weight:400;font-size:40px;color:var(--titulo,var(--tinta));line-height:1.1}
.lugar-hora{font-family:var(--f-etiqueta);font-size:12px;letter-spacing:.25em;text-transform:uppercase;color:var(--acento-texto,var(--acento));margin:6px 0 14px}
.lugar-nombre{font-size:21px;font-weight:600}
.lugar-dir{font-size:17px;color:var(--suave);margin:4px 0 24px}
.lugar .btn{padding:13px 22px}

/* Vestimenta */
.figuras{display:flex;justify-content:center;gap:50px;margin:30px 0 24px;color:var(--acento2)}
.figuras svg{width:70px;height:110px}
.figuras figcaption{font-family:var(--f-etiqueta);font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--suave);margin-top:8px}
.paleta{display:flex;justify-content:center;flex-wrap:wrap;gap:12px;margin-top:20px}
.paleta span{width:36px;height:36px;border-radius:50%;border:3px solid var(--fondo);box-shadow:0 0 0 1px var(--linea)}

/* Galería */
.galeria{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:36px auto 0;max-width:900px}
.galeria.g1{grid-template-columns:1fr;max-width:520px}
.galeria.g2,.galeria.g4{grid-template-columns:repeat(2,1fr)}
.foto{position:relative;aspect-ratio:3/4;overflow:hidden;background:var(--fondo2);cursor:zoom-in}
.foto img{width:100%;height:100%;object-fit:cover;transition:transform 1.2s ease}
.foto:hover img{transform:scale(1.05)}
.foto figcaption{position:absolute;left:0;right:0;bottom:0;padding:30px 10px 12px;font-family:var(--f-titulo);font-size:24px;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.45))}
.foto.vacia{cursor:default;display:flex;align-items:center;justify-content:center;border:1px dashed var(--linea)}
.foto-hueco{width:40px;color:var(--suave);opacity:.6}
.foto.vacia figcaption{background:none;color:var(--suave)}
/* Galería en carrusel */
.carrusel-caja{position:relative;margin:36px auto 0;max-width:900px}
.galeria.carrusel{display:flex;gap:14px;margin:0;max-width:none;overflow-x:auto;scroll-snap-type:x mandatory;padding:6px 10%;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.galeria.carrusel::-webkit-scrollbar{display:none}
.galeria.carrusel .foto{flex:0 0 80%;max-width:440px;scroll-snap-align:center;aspect-ratio:4/5;border-radius:10px}
.car-btn{position:absolute;top:calc(50% - 30px);width:42px;height:42px;border-radius:50%;border:1px solid var(--linea);background:var(--fondo);color:var(--titulo,var(--tinta));font-size:26px;line-height:1;cursor:pointer;z-index:2;box-shadow:0 4px 14px rgba(0,0,0,.12)}
.car-prev{left:4px}.car-next{right:4px}
.car-puntos{display:flex;justify-content:center;gap:8px;margin-top:14px}
.car-puntos span{width:8px;height:8px;border-radius:50%;background:var(--linea);transition:all .3s}
.car-puntos span.on{background:var(--acento);width:22px;border-radius:4px}
/* Galería en tira de película */
.pelicula{position:relative;margin:36px auto 0;max-width:900px;background:#161311;padding:26px 0;overflow:hidden;border-radius:3px;box-shadow:0 14px 34px rgba(0,0,0,.25)}
.pelicula::before,.pelicula::after{content:"";position:absolute;left:0;right:0;height:9px;background:repeating-linear-gradient(90deg,transparent 0 8px,rgba(255,250,240,.82) 8px 20px,transparent 20px 30px);z-index:1;pointer-events:none}
.pelicula::before{top:8px}.pelicula::after{bottom:8px}
.pel-pista{display:flex;gap:10px;width:max-content;animation:pel-corre var(--pel-dur,40s) linear infinite}
.pelicula:hover .pel-pista,.pelicula:active .pel-pista,.pelicula:focus-within .pel-pista{animation-play-state:paused}
.pelicula .pel-pista .foto{flex:0 0 auto;width:160px;aspect-ratio:3/4;margin:0;padding:0!important;border:none!important;border-radius:2px!important;box-shadow:none!important;transform:none!important;background:#000}
.pelicula .pel-pista .foto img{filter:sepia(.12) contrast(1.04)}
.pelicula .pel-pista .foto figcaption{position:absolute!important;left:0;right:0;bottom:0;font-size:15px;padding:20px 6px 8px;color:#fff!important;background:linear-gradient(transparent,rgba(0,0,0,.55))!important;text-align:center}
@keyframes pel-corre{to{transform:translateX(calc(-50% - 5px))}}
.pelicula .pel-pista .foto,.galeria.carrusel .foto,.galeria.collage .foto,.galeria.polaroid .foto{rotate:none!important}
@media (prefers-reduced-motion:reduce){.pel-pista{animation:none}.pelicula{overflow-x:auto}.pel-pista .foto[aria-hidden]{display:none}}
/* Galería en collage (mosaico) */
.galeria.collage{grid-template-columns:repeat(3,1fr);grid-auto-rows:150px;grid-auto-flow:dense;gap:8px}
.galeria.collage .foto{aspect-ratio:auto;border-radius:8px;height:100%}
.galeria.collage .foto:nth-child(6n+1){grid-column:span 2;grid-row:span 2}
.galeria.collage .foto:nth-child(6n+4){grid-row:span 2}
.galeria.collage .foto:nth-child(6n+5){grid-column:span 2}
.galeria.collage.g1 .foto{grid-column:1/-1;grid-row:span 3}
.galeria.collage.g2 .foto{grid-row:span 2}
/* Galería en polaroid */
.galeria.polaroid{grid-template-columns:repeat(2,1fr);gap:26px 18px;max-width:640px;padding:6px}
.galeria.polaroid .foto{aspect-ratio:auto;overflow:visible;background:#fff;padding:9px 9px 40px;border-radius:2px;border:none;box-shadow:0 10px 24px rgba(0,0,0,.18);transform:rotate(-2.5deg)}
.galeria.polaroid .foto:nth-child(even){transform:rotate(2deg) translateY(14px)}
.galeria.polaroid .foto:nth-child(3n){transform:rotate(1deg)}
.galeria.polaroid .foto img{aspect-ratio:1;height:auto;border-radius:0}
.galeria.polaroid .foto figcaption{position:absolute;left:0;right:0;bottom:6px;padding:0 8px;background:none;color:#4a4038;font-size:20px;text-align:center}
.galeria.polaroid.g1{grid-template-columns:1fr;max-width:360px}
.zoom{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:20px;cursor:zoom-out}
.zoom img{max-height:92vh;max-width:96vw;object-fit:contain}

/* Regalos */
.regalos{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:18px;margin-top:34px}
.regalo{display:block;padding:30px 16px;border:1px solid var(--linea);background:var(--tarjeta,var(--fondo));color:inherit;text-decoration:none;transition:transform .4s ease,box-shadow .4s ease}
a.regalo:hover{transform:translateY(-5px);box-shadow:0 14px 30px rgba(0,0,0,.08)}
.regalo svg{width:36px;height:36px;color:var(--acento);margin:0 auto 12px}
.regalo h4{font-family:var(--f-etiqueta);font-size:11px;font-weight:500;letter-spacing:.22em;text-transform:uppercase}
.regalo p{font-size:16px;color:var(--suave);margin-top:6px}
.banco{margin-top:26px;font-size:17px;color:var(--suave)}
.banco code{font-family:var(--f-etiqueta);font-size:14px;color:var(--tinta);letter-spacing:.06em}
.copiar{background:none;border:none;color:var(--acento-texto,var(--acento));cursor:pointer;font-family:var(--f-etiqueta);font-size:12px;padding:12px 6px;letter-spacing:.15em;text-transform:uppercase;text-decoration:underline;text-underline-offset:3px;margin-left:8px}

/* RSVP */
.pase{display:inline-block;margin:6px auto 30px;padding:18px 34px;border:1px dashed var(--acento);font-size:19px;background:var(--tarjeta,var(--fondo))}
.pase strong{display:block;font-family:var(--f-titulo);font-weight:400;font-size:36px;color:var(--titulo,var(--tinta));line-height:1.25}
.pase b{font-weight:600;color:var(--acento-texto,var(--acento));font-size:24px}
#form-rsvp{max-width:460px;margin:0 auto;text-align:left}
#form-rsvp label{display:block;font-family:var(--f-etiqueta);font-size:12px;font-weight:500;letter-spacing:.25em;text-transform:uppercase;color:var(--suave);margin:20px 0 8px}
#form-rsvp input[type=text],#form-rsvp select,#form-rsvp textarea{width:100%;padding:13px 16px;font-family:var(--f-texto);font-size:19px;color:var(--tinta);background:var(--tarjeta,var(--fondo));border:1px solid var(--linea);border-radius:2px;outline:none}
#form-rsvp input:focus,#form-rsvp select:focus,#form-rsvp textarea:focus,.form-whats input:focus,.form-whats textarea:focus{border-color:var(--acento2);box-shadow:0 0 0 3px color-mix(in srgb,var(--acento2) 22%,transparent)}
#form-rsvp textarea{resize:vertical;min-height:90px}
.opciones{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.opciones input{position:absolute;opacity:0;pointer-events:none}
#form-rsvp .opciones label{margin:0;padding:14px;text-align:center;border:1px solid var(--linea);background:var(--tarjeta,var(--fondo));cursor:pointer;font-size:11px;letter-spacing:.12em;color:var(--tinta);transition:all .3s}
#form-rsvp .opciones input:checked+label{background:var(--acento2);border-color:var(--acento2);color:var(--fondo)}
.opciones input:focus-visible+label{outline:2px solid var(--acento);outline-offset:2px}
#form-rsvp .btn{width:100%;justify-content:center;margin-top:30px}
.limite{font-size:16px;font-style:italic;color:var(--suave);text-align:center;margin-top:16px}

/* Hospedaje, deseos, canciones, contactos */
.hoteles{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;margin-top:28px}
.hotel{border:1px solid var(--linea);background:var(--tarjeta,var(--fondo));padding:28px 20px}
.hotel h4{font-family:var(--f-titulo);font-weight:400;font-size:30px;color:var(--titulo,var(--tinta));line-height:1.2}
.hotel-nota{font-family:var(--f-etiqueta);font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--acento-texto,var(--acento));margin:6px 0}
.hotel-dir{font-size:16px;color:var(--suave);margin-bottom:18px}
.form-whats{max-width:440px;margin:26px auto 0;display:flex;flex-direction:column;gap:12px}
.form-whats input,.form-whats textarea{width:100%;padding:13px 16px;font-family:var(--f-texto);font-size:18px;color:var(--tinta);background:var(--tarjeta,var(--fondo));border:1px solid var(--linea);border-radius:2px;outline:none}
.form-whats textarea{min-height:100px;resize:vertical}
.form-whats .btn{justify-content:center}
.contactos{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;margin-top:26px}

/* Sobre como portada (se queda abierto) */
.sobre-pantalla.en-portada{position:relative;inset:auto;z-index:2;min-height:100vh;min-height:100svh;background:none;overflow:visible}
.sobre-pantalla.en-portada.abierto{animation:none;pointer-events:auto}
.sin-sobre .sobre-pantalla.en-portada{display:flex}
.en-portada.ya *,.en-portada.ya *::before,.en-portada.ya *::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important}
.en-portada .sobre-atras,.en-portada .sobre-frente,.en-portada .sobre-luz{animation:none!important}

/* Respuesta registrada */
.gracias{max-width:460px;margin:10px auto 0;padding:30px 24px;text-align:center;border:1px solid var(--linea);background:var(--tarjeta,var(--fondo))}
.gracias-ico{display:inline-flex;width:54px;height:54px;border-radius:50%;align-items:center;justify-content:center;background:var(--acento2);color:var(--fondo);font-size:26px;margin-bottom:12px}
.gracias strong{display:block;font-family:var(--f-titulo);font-weight:400;font-size:32px;line-height:1.2;color:var(--titulo,var(--tinta))}
.gracias p{color:var(--suave);margin-top:6px}
.gracias-otra{margin-top:16px;background:none;border:none;color:var(--acento-texto,var(--acento));font-family:var(--f-etiqueta);font-size:11px;letter-spacing:.15em;text-transform:uppercase;text-decoration:underline;cursor:pointer}
.ya-respondio{max-width:460px;margin:0 auto 14px;padding:10px 14px;font-size:15px;color:var(--acento2);border:1px dashed var(--acento2);text-align:center}

/* Mesas */
.sec-mesa.sin-mesa{display:none}
.sec-aparta .lead{max-width:540px;margin-left:auto;margin-right:auto}.sec-aparta .btn{margin-top:20px}
.aparta-pronto{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:26px;font-family:var(--f-etiqueta);font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--acento-texto,var(--acento))}
.aparta-pronto svg{width:20px;height:20px;flex-shrink:0}
.sec-acceso.sin-acceso{display:none}
.acceso-tarjeta{max-width:360px;margin:6px auto 22px;padding:30px 24px 26px;background:var(--tarjeta,#fff);color:var(--tinta);border:1px solid var(--linea);border-radius:22px;box-shadow:0 18px 40px rgba(0,0,0,.08);position:relative}
.acceso-tarjeta::before,.acceso-tarjeta::after{content:"";position:absolute;top:52%;width:26px;height:26px;border-radius:50%;background:var(--fondo);border:1px solid var(--linea)}
.acceso-tarjeta::before{left:-14px;clip-path:inset(0 0 0 50%)}.acceso-tarjeta::after{right:-14px;clip-path:inset(0 50% 0 0)}
.acceso-para{font-family:var(--f-etiqueta);font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--acento-texto,var(--acento))}
.acceso-nombre{display:block;font-family:var(--f-titulo);font-weight:400;font-size:clamp(34px,9vw,44px);line-height:1.15;color:var(--titulo,var(--tinta));margin:6px 0 4px}
.acceso-lug{font-size:18px;color:var(--suave)}
.acceso-lug b{color:var(--tinta)}
.acceso-qr{width:min(230px,70vw);margin:20px auto 12px;padding:12px;background:#fff;border-radius:14px;border:1px dashed var(--linea)}
.acceso-qr svg{display:block;width:100%;height:auto}
.acceso-nota{font-family:var(--f-etiqueta);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--suave)}
.oscura .acceso-tarjeta{color:var(--tinta)}
.mesa-txt{font-style:italic;color:var(--suave)}
.mesa-num{font-family:var(--f-titulo);font-size:clamp(46px,12vw,64px);line-height:1.1;color:var(--titulo,var(--tinta));margin:4px 0 14px}
.pase-mesa{display:block;font-style:normal;font-family:var(--f-etiqueta);font-size:12px;letter-spacing:.25em;text-transform:uppercase;color:var(--acento-texto,var(--acento));margin-top:6px}
.plano{position:relative;width:100%;max-width:520px;aspect-ratio:4/3;margin:24px auto 0;background:var(--tarjeta,var(--fondo));border:1px solid var(--linea);border-radius:6px;overflow:hidden;box-shadow:inset 0 0 0 6px var(--fondo2,transparent)}
.pl-el{position:absolute;display:flex;align-items:center;justify-content:center;border:1px dashed var(--linea);background:var(--fondo2,rgba(0,0,0,.04));color:var(--suave);font-family:var(--f-etiqueta);font-size:10px;letter-spacing:.2em;text-transform:uppercase;border-radius:4px}
.pl-pista{background:repeating-linear-gradient(45deg,var(--fondo2,#eee) 0 8px,var(--tarjeta,#fff) 8px 16px)}
.pl-novios{border-style:solid;border-color:var(--acento);color:var(--acento)}
.pl-mesa{position:absolute;width:9%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:1px solid var(--linea);background:var(--fondo);display:flex;align-items:center;justify-content:center;font-family:var(--f-etiqueta);font-size:clamp(8px,2.4vw,12px);color:var(--suave);transition:all .4s}
.pl-mesa.rect{width:15%;aspect-ratio:2.1;border-radius:4px}
.pl-mesa.tuya{background:var(--acento2);border-color:var(--acento2);color:var(--fondo);font-weight:600;z-index:2;animation:latido 1.6s ease-in-out infinite;box-shadow:0 0 0 0 var(--acento2)}
@keyframes latido{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--acento2) 60%,transparent)}70%{box-shadow:0 0 0 14px transparent}100%{box-shadow:0 0 0 0 transparent}}

/* Menú y botón para volver arriba */
.menu-btn,.arriba-btn{position:fixed;z-index:60;width:46px;height:46px;border-radius:50%;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;background:var(--acento2);color:var(--fondo);box-shadow:0 6px 16px rgba(0,0,0,.18);transition:opacity .3s,transform .3s}
.menu-btn{top:14px;right:14px}
.menu-btn svg,.arriba-btn svg{width:20px;height:20px}
.arriba-btn{left:16px;bottom:18px;opacity:0;pointer-events:none;transform:translateY(10px)}
.arriba-btn.ver{opacity:.9;pointer-events:auto;transform:none}
.menu{position:fixed;inset:0;z-index:70;background:var(--fondo);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;opacity:0;pointer-events:none;transition:opacity .35s;overflow-y:auto;padding:70px 20px}
.menu a{display:inline-block;padding:8px 6px;font-family:var(--f-texto);font-size:20px;letter-spacing:.18em;text-transform:uppercase;color:var(--titulo,var(--tinta));text-decoration:none}
.menu-abierto .menu{opacity:1;pointer-events:auto}
.menu-cerrar{position:absolute;top:14px;right:14px}
.bloqueado .menu-btn{display:none}

/* Cierre */
.hashtag{font-family:var(--f-etiqueta);font-size:clamp(15px,4.4vw,22px);letter-spacing:.18em;color:var(--acento2);word-break:break-word}
.firma-tf{position:relative;z-index:3;color:var(--sobre-oscuro);text-align:center;padding:0 20px 26px;margin-top:-84px;min-height:84px;box-sizing:border-box;font-family:var(--f-etiqueta);font-size:11px;letter-spacing:.12em;line-height:1.7}
.firma-tf a,.firma-tf span{color:inherit;text-decoration:none;opacity:.62;transition:opacity .2s ease;display:inline-block}
.firma-tf a:hover{opacity:1}
.firma-tf b{font-weight:600}
.firma-tf em{display:block;font-style:normal;letter-spacing:.08em;text-decoration:underline;text-underline-offset:3px}
.pie{padding:90px 24px 110px;text-align:center;background:var(--oscuro);color:var(--sobre-oscuro);position:relative;overflow:hidden}
.pie>p{font-style:italic;opacity:.85;position:relative;z-index:2}
.pie .nombres{color:var(--sobre-oscuro);font-size:clamp(40px,11.5vw,80px);margin:12px 0;position:relative;z-index:2}
.pie .nombres{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline}.pie .nombres span{display:inline}
.pie .nombres .amp{margin:0 10px;color:var(--acento)}
.pie .pie-fecha{font-family:var(--f-etiqueta);font-style:normal;font-size:11px;letter-spacing:.3em;color:var(--acento-claro,var(--acento));margin-top:20px;opacity:1}

.aviso{position:fixed;left:50%;bottom:28px;transform:translate(-50%,140px);z-index:300;background:var(--oscuro);color:var(--sobre-oscuro);padding:12px 24px;border-radius:30px;font-family:var(--f-etiqueta);font-size:12px;letter-spacing:.08em;transition:transform .4s ease}
.aviso.ver{transform:translate(-50%,0)}

/* Efectos que caen (pétalos, hojas, destellos) */
.efecto{position:fixed;inset:0;pointer-events:none;z-index:40;overflow:hidden}
.efecto i{position:absolute;top:-40px;display:block;animation:caer linear forwards}
@keyframes caer{to{transform:translate(var(--dx),110vh) rotate(var(--rot))}}

@media (max-width:640px){
  body{font-size:18px}
  .sec{padding:76px 18px}
  .padres{grid-template-columns:1fr;gap:22px}
  .fecha-bloque{gap:12px}.fecha-bloque .lado{width:80px;font-size:10px;letter-spacing:.2em}
  .reloj small{font-size:10px;letter-spacing:.08em}
  .evento{grid-template-columns:1fr 58px 1fr;column-gap:12px}.evento .hora{font-size:24px}.evento .que{font-size:17px}
  .galeria{gap:6px}.foto figcaption{font-size:18px}
  .galeria.g3:not(.collage):not(.polaroid){grid-template-columns:repeat(2,1fr)}.galeria.g3:not(.collage):not(.polaroid) .foto:first-child{grid-column:span 2;aspect-ratio:4/3}
  .galeria.collage{grid-auto-rows:110px;gap:6px}.galeria.polaroid{gap:20px 12px}.galeria.polaroid .foto{padding:7px 7px 32px}.galeria.polaroid .foto figcaption{font-size:16px}
  .galeria.carrusel .foto{flex-basis:84%}.car-btn{display:none}
  .pelicula{margin-left:-6px;margin-right:-6px}.pelicula .pel-pista .foto{width:124px}
  .figuras{gap:30px}
}
/* Revelación de sexo: Team Niño / Team Niña */
body .nombres.nombre-papas{font-size:clamp(38px,10.5vw,62px);line-height:1.1}
.equipos-caja{max-width:560px;margin:26px auto 0}
.equipos{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.equipo{--c:var(--nino,#7fb0dc);position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:22px 12px 18px;border-radius:22px;border:2px solid color-mix(in srgb,var(--c) 55%,transparent);background:color-mix(in srgb,var(--c) 13%,var(--tarjeta,#fff));color:var(--tinta);font:inherit;cursor:pointer;transition:transform .25s,box-shadow .25s,background .25s}
.eq-nina{--c:var(--nina,#ee9fb6)}
.equipo:hover{transform:translateY(-3px)}
.equipo.mio{background:var(--c);border-color:var(--c);color:#fff;box-shadow:0 12px 26px color-mix(in srgb,var(--c) 45%,transparent)}
.eq-ico svg{display:block;width:60px;height:38px;color:var(--c)}.equipo.mio .eq-ico svg{color:#fff}
.eq-team{font-family:var(--f-etiqueta);font-size:11px;letter-spacing:.3em;text-transform:uppercase;opacity:.75;margin-top:6px}
.eq-nom{font-family:var(--f-titulo);font-size:42px;line-height:1.05}
.eq-txt{font-size:13.5px;line-height:1.35;opacity:.85;margin-top:4px}
.eq-barra{width:100%;height:8px;border-radius:6px;background:color-mix(in srgb,var(--c) 22%,transparent);overflow:hidden;margin-top:12px}
.eq-barra i{display:block;height:100%;width:0;background:var(--c);border-radius:6px;transition:width .8s}
.equipo.mio .eq-barra{background:rgba(255,255,255,.35)}.equipo.mio .eq-barra i{background:#fff}
.eq-votos{font-size:13px;margin-top:4px}.eq-votos b{font-size:19px}
.eq-mio{display:none;font-size:12px;font-weight:700;margin-top:2px}.equipo.mio .eq-mio{display:block}
.eq-nombre{display:block;width:100%;max-width:340px;margin:0 auto 14px;padding:12px 16px;border:1px solid var(--linea);border-radius:30px;background:var(--tarjeta,#fff);font:inherit;font-size:17px;text-align:center;color:var(--tinta)}
.eq-nombre[hidden]{display:none}
.eq-pie{margin-top:14px;font-size:14px;color:var(--suave)}
.equipos-caja.cerrada .equipo{cursor:default}.equipos-caja.cerrada .equipo:hover{transform:none}
.revelado{margin-top:22px;padding:22px;border-radius:22px;background:var(--rev,#ee9fb6);color:#fff}
.revelado[hidden]{display:none}
.rev-es{font-family:var(--f-titulo);font-size:48px;line-height:1.1}
.rev-atinaron{font-size:15px;margin-top:6px}
body.rev-nino{--rev:var(--nino,#7fb0dc)}body.rev-nina{--rev:var(--nina,#ee9fb6)}
.rev-capa{position:fixed;inset:0;z-index:300;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:var(--rev);color:#fff;padding:30px;cursor:pointer;overflow:hidden;animation:revIn .6s ease}
.rev-capa>*{position:relative;z-index:1}
.rev-capa small{font-family:var(--f-etiqueta);letter-spacing:.3em;text-transform:uppercase;font-size:13px}
.rev-capa h2{font-family:var(--f-titulo);font-size:clamp(70px,22vw,130px);line-height:1;margin:12px 0;font-weight:inherit}
.rev-capa p{font-size:17px;max-width:320px}
.rev-capa .rev-cerrar{margin-top:28px;font-size:13px;opacity:.85;text-decoration:underline}
.rev-capa .rev-globo{position:absolute;z-index:0;bottom:-110px;width:44px;height:56px;border-radius:50% 50% 46% 46%;animation:revSube linear infinite}
.rev-capa .rev-globo::after{content:"";position:absolute;left:50%;top:100%;width:1px;height:56px;background:rgba(255,255,255,.6)}
@keyframes revSube{to{translate:0 -135vh}}
@keyframes revIn{from{opacity:0}}
@media (max-width:420px){.equipos{gap:10px}.eq-nom{font-size:34px}.equipo{padding:18px 8px 16px}}
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation:none!important;transition-duration:.01ms!important;transition-delay:0s!important}
  .rv{opacity:1;transform:none}
  .efecto{display:none}
}`;

  // ---------------------------------------------------------------------------
  // Comportamiento de la página (sobre, cuenta regresiva, RSVP…).
  // IMPORTANTE: esta función debe ser autónoma (no usar nada de fuera), porque
  // el editor copia su código tal cual dentro del HTML que se descarga.
  // ---------------------------------------------------------------------------
  function runtime(d) {
    var W = window;
    (W.__inv || []).forEach(function (f) { try { f(); } catch (e) {} });
    var limpiar = W.__inv = [];
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

    // Personalización: ?invitado=Familia%20López&pases=4&mesa=5  (en el editor: d._prueba)
    var params = new URLSearchParams(location.search), prueba = d._prueba || {};
    var invitado = (params.get('invitado') || prueba.nombre || '').trim().slice(0, 60);
    var pasesDef = parseInt((d.rsvp && d.rsvp.pases) || 2, 10) || 2;
    var pases = Math.min(Math.max(parseInt(params.get('pases') || prueba.pases, 10) || pasesDef, 1), 30);
    var mesa = String(params.get('mesa') || prueba.mesa || '').trim().slice(0, 40);
    if (mesa && d.mesas && d.mesas.activo) {
      var mesasEl = $$('[data-mesa]').filter(function (e) { return e.getAttribute('data-mesa') === mesa; });
      if (mesasEl.length) {
        var etq = /^\d+$/.test(mesa) ? 'Mesa ' + mesa : mesa;
        mesasEl.forEach(function (e) { e.classList.add('tuya'); });
        $$('.sec-mesa').forEach(function (e) { e.classList.remove('sin-mesa'); });
        $$('[data-mesa-nombre]').forEach(function (e) { e.textContent = etq; });
        $$('[data-mesa-pase]').forEach(function (e) { e.textContent = etq; e.hidden = false; });
      }
    }
    if (invitado) $$('[data-invitado-nombre]').forEach(function (e) { e.textContent = invitado; });
    if (invitado) $$('[data-sobre-reserva]').forEach(function (e) { e.hidden = false; });
    $$('[data-pases]').forEach(function (e) { e.textContent = pases; });
    $$('[data-pases-palabra]').forEach(function (e) { e.textContent = pases === 1 ? 'lugar' : 'lugares'; });
    var sel = $('#f-pases');
    if (sel) for (var i = 1; i <= pases; i++) sel.add(new Option(i + (i === 1 ? ' persona' : ' personas'), i, false, i === pases));
    var fNombre = $('#f-nombre');
    if (fNombre && invitado) fNombre.value = invitado;

    // Aviso flotante
    var aviso = document.createElement('div'); aviso.className = 'aviso'; document.body.appendChild(aviso);
    function avisar(t) { aviso.textContent = t; aviso.classList.add('ver'); setTimeout(function () { aviso.classList.remove('ver'); }, 2400); }

    // Música: archivo de audio, o melodía suave generada por el navegador
    var btnM = $('#btn-musica'), sonando = false, audio = null, ctx = null, tmr = null;
    var acordes = [[293.66, 369.99, 440], [220, 277.18, 329.63], [246.94, 293.66, 369.99], [185, 220, 277.18], [196, 246.94, 293.66], [146.83, 185, 220], [196, 246.94, 293.66], [220, 277.18, 329.63]];
    function tocarAcorde(fs, t) {
      fs.forEach(function (f, k) {
        var o = ctx.createOscillator(), g = ctx.createGain(), s = t + k * 0.18;
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.05, s + 0.08); g.gain.exponentialRampToValueAtTime(0.0008, s + 2.6);
        o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + 2.7);
      });
    }
    function play() {
      if (!d.musica || !btnM) return;
      try {
        if (d.musica === 'melodia') {
          ctx = ctx || new (W.AudioContext || W.webkitAudioContext)(); ctx.resume();
          var n = 0, tick = function () { tocarAcorde(acordes[n++ % acordes.length], ctx.currentTime + 0.05); };
          tick(); tmr = setInterval(tick, 1900);
        } else {
          audio = audio || new Audio(d.musica); audio.loop = true;
          var p = audio.play(); if (p && p.catch) p.catch(function () {});
        }
        sonando = true; btnM.classList.add('sonando');
      } catch (e) {}
    }
    function pause() { clearInterval(tmr); if (audio) audio.pause(); sonando = false; if (btnM) btnM.classList.remove('sonando'); }
    if (btnM) btnM.addEventListener('click', function () { sonando ? pause() : play(); });
    limpiar.push(pause);

    // Animaciones al aparecer
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    function observar() { $$('.rv').forEach(function (e) { io.observe(e); }); }
    limpiar.push(function () { io.disconnect(); });

    // Sobre
    var pantalla = $('#sobre');
    function abrir() {
      if (!pantalla || pantalla.classList.contains('abierto')) return;
      var quieto = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
      pantalla.classList.add('abierto');
      if (navigator.vibrate) try { navigator.vibrate(25); } catch (e) {}
      // Chispas al romper el sello
      var sobreEl = $('.sobre', pantalla);
      for (var c = 0; c < 14 && !quieto; c++) {
        var ch = document.createElement('span'), ang = Math.random() * Math.PI * 2, dist = 50 + Math.random() * 70;
        ch.className = 'chispa';
        ch.style.setProperty('--x', Math.cos(ang) * dist + 'px'); ch.style.setProperty('--y', Math.sin(ang) * dist + 'px');
        ch.style.animationDelay = (0.22 + Math.random() * 0.1) + 's';
        sobreEl.appendChild(ch);
      }
      play();
      if (!quieto) setTimeout(function () { lluviaDelSobre(sobreEl); }, 1150);
      setTimeout(function () {
        document.body.classList.remove('bloqueado');
        if (btnM && d.musica) btnM.classList.add('ver');
        observar(); iniciarEfecto();
      }, quieto ? 0 : 3000);
      if (!enPortada) setTimeout(function () { pantalla.classList.add('fin'); }, quieto ? 0 : 3800);
    }
    var enPortada = pantalla && pantalla.classList.contains('en-portada');
    if (enPortada && document.body.classList.contains('sin-sobre')) pantalla.classList.add('abierto', 'ya');
    if (pantalla && !document.body.classList.contains('sin-sobre')) {
      document.body.classList.add('bloqueado');
      var s = $('.sobre', pantalla);
      s.addEventListener('click', abrir);
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } });
    } else {
      if (btnM && d.musica) btnM.classList.add('ver');
      observar(); iniciarEfecto();
    }

    // Cuenta regresiva
    var meta = new Date(d.fecha + 'T' + (d.hora || '17:00') + ':00' + (d.zonaHoraria || '-06:00')).getTime();
    var cd = { d: $$('[data-cd=d]'), h: $$('[data-cd=h]'), m: $$('[data-cd=m]'), s: $$('[data-cd=s]') };
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function reloj() {
      var x = Math.max(0, meta - Date.now()) || 0;
      var v = { d: Math.floor(x / 864e5), h: Math.floor(x / 36e5) % 24, m: Math.floor(x / 6e4) % 60, s: Math.floor(x / 1e3) % 60 };
      for (var k in cd) cd[k].forEach(function (e) { e.textContent = k === 'd' ? v[k] : pad(v[k]); });
    }
    reloj(); var tReloj = setInterval(reloj, 1000);
    limpiar.push(function () { clearInterval(tReloj); });

    // Forma de cada partícula según la plantilla
    function forma(e, tipo, c, sz) {
      e.style.background = c;
      if (tipo === 'petalos') { e.style.width = sz + 'px'; e.style.height = sz * 0.8 + 'px'; e.style.borderRadius = '80% 0 80% 0'; }
      else if (tipo === 'hojas') { e.style.width = sz * 0.6 + 'px'; e.style.height = sz + 'px'; e.style.borderRadius = '0 100% 0 100%'; }
      else if (tipo === 'destellos') { sz = 3 + Math.random() * 4; e.style.width = e.style.height = sz + 'px'; e.style.borderRadius = '50%'; e.style.boxShadow = '0 0 ' + sz * 2 + 'px ' + c; }
      else if (tipo === 'mariposas') { e.style.width = sz * 1.3 + 'px'; e.style.height = sz + 'px'; e.style.clipPath = 'polygon(50% 28%,64% 2%,92% 0,100% 22%,84% 50%,98% 76%,78% 100%,56% 80%,50% 62%,44% 80%,22% 100%,2% 76%,16% 50%,0 22%,8% 0,36% 2%)'; e.style.opacity = '.85'; }
      else if (tipo === 'estrellas') { sz = 7 + Math.random() * 9; e.style.width = e.style.height = sz + 'px'; e.style.clipPath = 'polygon(50% 0,61% 38%,100% 50%,61% 62%,50% 100%,39% 62%,0 50%,39% 38%)'; e.style.filter = 'drop-shadow(0 0 3px ' + c + ')'; }
      else { e.style.width = sz * 0.5 + 'px'; e.style.height = sz * 0.9 + 'px'; }
    }

    // Pétalos que salen disparados del sobre al abrirse
    function lluviaDelSobre(sobreEl) {
      if (!sobreEl.animate) return;
      var r = sobreEl.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height * 0.12;
      var tipo = d._efecto || 'hojas';
      var cols = d._efectoColores || ['#8a9a7b', '#b9c4a7', '#d8c08f'];
      var capa = document.createElement('div'); capa.className = 'efecto'; capa.style.zIndex = 150; document.body.appendChild(capa);
      for (var i = 0; i < 40; i++) {
        var e = document.createElement('i'), c = cols[i % cols.length];
        // En la plantilla dorada se mezclan confeti y destellos
        forma(e, tipo === 'destellos' && i % 2 ? 'confeti' : tipo, c, 12 + Math.random() * 14);
        e.style.left = ox + 'px'; e.style.top = oy + 'px'; e.style.animation = 'none';
        capa.appendChild(e);
        var ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, fuerza = 140 + Math.random() * 220;
        var x1 = Math.cos(ang) * fuerza, y1 = Math.sin(ang) * fuerza, x2 = x1 * 1.5 + (Math.random() - 0.5) * 120, y2 = y1 + 420 + Math.random() * 260;
        var giro = (Math.random() - 0.5) * 900, dur = 2600 + Math.random() * 1400;
        e.animate([
          { transform: 'translate(0,0) rotate(0deg) scale(.3)', opacity: 0 },
          { transform: 'translate(' + x1 * 0.6 + 'px,' + y1 * 0.6 + 'px) rotate(' + giro * 0.2 + 'deg) scale(1)', opacity: 1, offset: 0.12 },
          { transform: 'translate(' + x1 + 'px,' + y1 + 'px) rotate(' + giro * 0.45 + 'deg) scale(1)', opacity: 1, offset: 0.35, easing: 'ease-in' },
          { transform: 'translate(' + x2 + 'px,' + y2 + 'px) rotate(' + giro + 'deg) scale(.9)', opacity: 0 }
        ], { duration: dur, delay: Math.random() * 350, easing: 'cubic-bezier(.15,.7,.35,1)', fill: 'both' });
      }
      var t = setTimeout(function () { capa.remove(); }, 4600);
      limpiar.push(function () { clearTimeout(t); capa.remove(); });
    }

    // Efecto que cae (pétalos, hojas, destellos, confeti dorado)
    function iniciarEfecto() {
      var tipo = d._efecto; if (!tipo || (W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      var capa = document.createElement('div'); capa.className = 'efecto'; document.body.appendChild(capa);
      var cols = d._efectoColores || ['#e8b4b8'], total = 0;
      function uno() {
        if (total > 70 || document.hidden) return;
        var e = document.createElement('i'), t = 9 + Math.random() * 9, sz = 8 + Math.random() * 12;
        var c = cols[Math.floor(Math.random() * cols.length)];
        e.style.left = Math.random() * 100 + 'vw';
        e.style.setProperty('--dx', (Math.random() * 30 - 15) + 'vw');
        e.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
        e.style.animationDuration = t + 's';
        e.style.opacity = 0.5 + Math.random() * 0.4;
        forma(e, tipo, c, sz);
        capa.appendChild(e); total++;
        setTimeout(function () { e.remove(); total--; }, t * 1000);
      }
      var tEf = setInterval(uno, 650);
      limpiar.push(function () { clearInterval(tEf); capa.remove(); });
    }

    // Copiar CLABE
    $$('[data-copiar]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-copiar');
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { avisar('CLABE copiada ✓'); }, function () { avisar(t); });
        else avisar(t);
      });
    });

    // Galería en carrusel: puntos, flechas y avance solo (se detiene si la persona la toca)
    $$('.carrusel-caja').forEach(function (caja) {
      var pista = $('.carrusel', caja), fotos = $$('.foto', pista), puntos = $$('.car-puntos span', caja), auto = null, i = 0;
      if (fotos.length < 2) return;
      function ir(n) { i = (n + fotos.length) % fotos.length; var f = fotos[i]; pista.scrollTo({ left: f.offsetLeft - (pista.clientWidth - f.clientWidth) / 2, behavior: 'smooth' }); }
      pista.addEventListener('scroll', function () {
        var c = pista.scrollLeft + pista.clientWidth / 2, mejor = 0, dist = Infinity;
        fotos.forEach(function (f, k) { var x = Math.abs(f.offsetLeft + f.clientWidth / 2 - c); if (x < dist) { dist = x; mejor = k; } });
        i = mejor; puntos.forEach(function (p, k) { p.classList.toggle('on', k === mejor); });
      }, { passive: true });
      var parar = function () { clearInterval(auto); auto = null; };
      ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (t) { pista.addEventListener(t, parar, { passive: true }); });
      var pr = $('.car-prev', caja), nx = $('.car-next', caja);
      if (pr) pr.addEventListener('click', function () { parar(); ir(i - 1); });
      if (nx) nx.addEventListener('click', function () { parar(); ir(i + 1); });
      if (!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches)) auto = setInterval(function () { if (!document.hidden) ir(i + 1); }, 4500);
      limpiar.push(parar);
    });

    // Fotos en grande
    $$('[data-zoom]').forEach(function (f) {
      f.addEventListener('click', function () {
        var z = document.createElement('div'); z.className = 'zoom';
        var im = document.createElement('img'); im.src = f.getAttribute('data-zoom'); z.appendChild(im);
        z.addEventListener('click', function () { z.remove(); }); document.body.appendChild(z);
      });
    });

    // Confirmaciones automáticas: se guardan en la hoja de Google Sheets de los novios
    var C = d.confirmaciones || {}, numWa = String((d.rsvp && d.rsvp.whatsapp) || '').replace(/\D/g, '');
    var usarHoja = !!(C.url && C.boda), usarWa = !!numWa && (!usarHoja || C.whatsapp);
    function aHoja(obj) {
      if (!usarHoja || d._prueba || /[?&]preview/.test(location.search)) return Promise.resolve(!usarHoja ? false : true);
      obj.boda = C.boda;
      var tr = document.getElementById('inv-trampa'); if (tr && tr.value) obj.trampa = tr.value; // antispam
      return fetch(C.url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(obj) })
        .then(function () { return true; }, function () { return false; });
    }
    function abrirWa(txt) { if (numWa) W.open('https://wa.me/' + numWa + '?text=' + encodeURIComponent(txt), '_blank'); }
    function gracias(form, titulo, texto) {
      var g = document.createElement('div'); g.className = 'gracias';
      g.innerHTML = '<span class="gracias-ico">✓</span><strong></strong><p></p><button type="button" class="gracias-otra">Enviar otra respuesta</button>';
      g.querySelector('strong').textContent = titulo; g.querySelector('p').textContent = texto;
      g.querySelector('button').addEventListener('click', function () { g.remove(); form.style.display = ''; });
      form.style.display = 'none'; form.parentNode.insertBefore(g, form.nextSibling);
    }
    var EV = d._ev || {}, xv = !!EV.uno, quien = EV.quien || (d.novia + ' & ' + d.novio), delEv = EV.del || 'la boda de ' + quien;
    var aDel = /^el /.test(delEv) ? 'al ' + delEv.slice(3) : 'a ' + delEv; // "al bautizo", "a la boda"
    var claveLocal = 'inv-rsvp:' + (C.boda || quien) + ':' + (invitado || '');
    function recordar(v) { try { localStorage.setItem(claveLocal, JSON.stringify(v)); } catch (e) {} }
    function recordado() { try { return JSON.parse(localStorage.getItem(claveLocal)); } catch (e) { return null; } }

    // ¿Quién abrió su invitación? Se avisa a la hoja una vez por visita (no en vistas previas ni en "Aparta la fecha")
    if (usarHoja && invitado && !d._aparta) {
      var claveVista = 'inv-vista:' + C.boda + ':' + invitado, yaVista = false;
      try { yaVista = !!sessionStorage.getItem(claveVista); sessionStorage.setItem(claveVista, '1'); } catch (e) {}
      if (!yaVista) aHoja({ accion: 'vista', nombre: invitado });
    }

    // Pase de entrada con QR (necesita la librería de QR incluida en la página)
    var acc = $('[data-acceso-qr]');
    if (acc && invitado && C.boda && W.qrcode) {
      var codigo = 'INV1:' + encodeURIComponent(C.boda) + ':' + encodeURIComponent(invitado);
      var qr = W.qrcode(0, 'M'); qr.addData(codigo); qr.make();
      var nm = qr.getModuleCount(), qrRuta = '';
      for (var qy = 0; qy < nm; qy++) for (var qx = 0; qx < nm; qx++) if (qr.isDark(qy, qx)) qrRuta += 'M' + qx + ' ' + qy + 'h1v1h-1z';
      acc.innerHTML = '<svg viewBox="-1 -1 ' + (nm + 2) + ' ' + (nm + 2) + '" shape-rendering="crispEdges"><rect x="-1" y="-1" width="' + (nm + 2) + '" height="' + (nm + 2) + '" fill="#fff"/><path d="' + qrRuta + '" fill="#111"/></svg>';
      var etqMesa = mesa && d.mesas && d.mesas.activo ? (/^\d+$/.test(mesa) ? 'Mesa ' + mesa : mesa) : '';
      $$('[data-acceso-mesa]').forEach(function (e) { e.textContent = etqMesa ? ' · ' + etqMesa : ''; });
      $$('.sec-acceso').forEach(function (e) { e.classList.remove('sin-acceso'); });
      var bG = $('[data-acceso-guardar]');
      if (bG) bG.addEventListener('click', function () {
        // Dibuja el pase como imagen para guardarlo en el celular
        var cs = getComputedStyle(document.body), v = function (k, def) { return (cs.getPropertyValue(k) || '').trim() || def; };
        var cv = document.createElement('canvas'), W2 = 720, H2 = 1080; cv.width = W2; cv.height = H2;
        var g = cv.getContext('2d'), fondo = v('--fondo', '#fff'), tinta = v('--tinta', '#222'), acento = v('--acento', '#b8955a'), tit = v('--titulo', tinta);
        var fT = v('--f-titulo', 'serif'), fE = v('--f-etiqueta', 'sans-serif'), fX = v('--f-texto', 'serif');
        g.fillStyle = fondo; g.fillRect(0, 0, W2, H2);
        g.strokeStyle = acento; g.lineWidth = 3; g.strokeRect(28, 28, W2 - 56, H2 - 56); g.lineWidth = 1; g.strokeRect(40, 40, W2 - 80, H2 - 80);
        g.textAlign = 'center'; g.fillStyle = acento; g.font = '600 22px ' + fE; g.fillText('PASE DE ENTRADA', W2 / 2, 120);
        var quien = EV.cabecera || (d.novia + ' & ' + d.novio);
        g.fillStyle = tinta; g.font = 'italic 30px ' + fX; g.fillText(quien, W2 / 2, 172);
        var p2 = String(d.fecha || '').split('-'); if (p2.length === 3) { g.font = '22px ' + fE; g.fillText(p2[2] + ' · ' + p2[1] + ' · ' + p2[0], W2 / 2, 212); }
        g.fillStyle = tit; var tam = 64; g.font = tam + 'px ' + fT; while (g.measureText(invitado).width > W2 - 120 && tam > 30) { tam -= 4; g.font = tam + 'px ' + fT; }
        g.fillText(invitado, W2 / 2, 310);
        g.fillStyle = tinta; g.font = '28px ' + fX; g.fillText(pases + (pases === 1 ? ' lugar' : ' lugares') + (etqMesa ? ' · ' + etqMesa : ''), W2 / 2, 362);
        var lado = 440, x0 = (W2 - lado) / 2, y0 = 410, c = lado / (nm + 2);
        g.fillStyle = '#fff'; g.fillRect(x0 - 10, y0 - 10, lado + 20, lado + 20); g.fillStyle = '#111';
        for (var yy = 0; yy < nm; yy++) for (var xx = 0; xx < nm; xx++) if (qr.isDark(yy, xx)) g.fillRect(Math.floor(x0 + (xx + 1) * c), Math.floor(y0 + (yy + 1) * c), Math.ceil(c), Math.ceil(c));
        g.fillStyle = tinta; g.font = '22px ' + fE; g.fillText((d.acceso && d.acceso.texto) || 'Presenta este código en la entrada', W2 / 2, y0 + lado + 70);
        cv.toBlob(function (b) {
          var a = document.createElement('a'); a.href = URL.createObjectURL(b);
          a.download = 'pase-' + invitado.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').toLowerCase() + '.png';
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        }, 'image/png');
      });
    }

    // Formularios cortos (buenos deseos, canciones)
    $$('[data-whats]').forEach(function (f) {
      var n = $('[name=nombre]', f); if (invitado && n) n.value = invitado;
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var tipo = f.getAttribute('data-whats'), nom = $('[name=nombre]', f).value.trim(), txt = $('[name=texto]', f).value.trim();
        if (!txt) { avisar(tipo === 'cancion' ? 'Escribe una canción' : 'Escribe tu mensaje'); return; }
        var msg = tipo === 'cancion'
          ? '🎵 Sugerencia de canción para ' + delEv + ':\n' + txt + (nom ? '\n— ' + nom : '')
          : '💌 Buenos deseos para ' + quien + ':\n' + txt + (nom ? '\n— ' + nom : '');
        if (usarWa) abrirWa(msg);
        if (!usarHoja) return;
        aHoja({ tipo: tipo, nombre: nom || invitado, mensaje: txt }).then(function (ok) {
          if (ok) { gracias(f, tipo === 'cancion' ? '¡Anotada!' : '¡Gracias por tus palabras!', tipo === 'cancion' ? 'La pondremos en la lista para la pista.' : (EV.msgRecibe || 'Los novios recibirán tu mensaje.')); $('[name=texto]', f).value = ''; }
          else if (!usarWa) { avisar('Sin conexión; te abrimos WhatsApp'); abrirWa(msg); }
        });
      });
    });

    // Tarjetas que se voltean y bloques que se despliegan
    $$('[data-voltear]').forEach(function (e) {
      e.addEventListener('click', function () { e.classList.toggle('volteada'); });
      e.addEventListener('keydown', function (k) { if (k.key === 'Enter') e.classList.toggle('volteada'); });
    });
    $$('[data-desplegar]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = document.getElementById(b.getAttribute('data-desplegar')); if (!c) return;
        var abrirlo = c.hasAttribute('hidden');
        if (abrirlo) { c.removeAttribute('hidden'); $$('.rv', c).forEach(function (x) { x.classList.add('vis'); }); setTimeout(function () { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50); }
        else c.setAttribute('hidden', '');
        b.setAttribute('aria-expanded', abrirlo);
      });
    });

    // Menú de secciones y botón para volver arriba
    $$('[data-menu]').forEach(function (b) { b.addEventListener('click', function () { document.body.classList.toggle('menu-abierto'); }); });
    $$('.menu a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('menu-abierto'); }); });
    var arriba = $('[data-arriba]');
    if (arriba) {
      arriba.addEventListener('click', function () { W.scrollTo({ top: 0, behavior: 'smooth' }); });
      var alScroll = function () { arriba.classList.toggle('ver', W.scrollY > 700); };
      W.addEventListener('scroll', alScroll, { passive: true });
      limpiar.push(function () { W.removeEventListener('scroll', alScroll); });
    }

    // Revelación de sexo: votación Team Niño / Team Niña y revelación en vivo (los papás la activan desde su panel)
    var R = d.revelacion || {}, claveVoto = 'inv-voto:' + (C.boda || quien) + ':' + (invitado || '');
    function miVoto() { try { return localStorage.getItem(claveVoto) || ''; } catch (e) { return ''; } }
    var eqCaja = $('[data-equipos]');
    if (eqCaja) {
      var cuentas = { nino: 0, nina: 0 }, ej = !usarHoja && R.ejemplo ? R.ejemplo : null, revelado = '';
      if (ej) { cuentas.nino = +ej.nino || 0; cuentas.nina = +ej.nina || 0; }
      var fVoto = $('[data-voto-nombre]', eqCaja);
      if (usarHoja && !invitado && fVoto) fVoto.hidden = false;
      var equipo = function (k) { return k === 'nino' ? 'Niño' : 'Niña'; };
      var pintarEq = function () {
        var tot = cuentas.nino + cuentas.nina, mio = miVoto();
        ['nino', 'nina'].forEach(function (k) {
          var b = $('[data-voto="' + k + '"]', eqCaja);
          $('[data-cuenta="' + k + '"]', eqCaja).textContent = cuentas[k];
          $('[data-votos-palabra="' + k + '"]', eqCaja).textContent = cuentas[k] === 1 ? 'voto' : 'votos';
          $('[data-barra="' + k + '"]', eqCaja).style.width = (tot ? Math.round(cuentas[k] / tot * 100) : 0) + '%';
          b.classList.toggle('mio', mio === k); b.setAttribute('aria-pressed', mio === k ? 'true' : 'false');
        });
        var pie = $('[data-eq-pie]', eqCaja);
        if (pie && !revelado) pie.textContent = mio ? 'Votaste por Team ' + equipo(mio) + '. Puedes cambiar tu voto antes de la revelación.' : 'Toca un equipo para votar';
      };
      $$('[data-voto]', eqCaja).forEach(function (b) {
        b.addEventListener('click', function () {
          if (revelado) { avisar('¡Ya se reveló: es ' + equipo(revelado).toLowerCase() + '!'); return; }
          var k = b.getAttribute('data-voto'), antes = miVoto();
          if (k === antes) return;
          var nom = invitado || (fVoto && fVoto.value.trim()) || (fNombre && fNombre.value.trim()) || '';
          if (usarHoja && !nom) { avisar('Escribe tu nombre para votar'); if (fVoto) { fVoto.hidden = false; fVoto.focus(); } return; }
          if (antes) cuentas[antes] = Math.max(0, cuentas[antes] - 1);
          cuentas[k]++;
          try { localStorage.setItem(claveVoto, k); } catch (e) {}
          pintarEq();
          if (usarHoja) aHoja({ tipo: 'voto', nombre: nom, mensaje: k });
          avisar('¡Voto registrado: Team ' + equipo(k) + '!');
        });
      });
      var revelar = function (res, atinaron) {
        if ((res !== 'nino' && res !== 'nina') || revelado === res) return;
        revelado = res;
        document.body.classList.remove('rev-nino', 'rev-nina'); document.body.classList.add('rev-' + res);
        var caja = $('[data-revelado]', eqCaja); caja.hidden = false;
        $('[data-rev-sexo]', caja).textContent = equipo(res).toLowerCase();
        var mio = miVoto(), txt = mio ? (mio === res ? '¡Le atinaste! ' : 'Esta vez no le atinaste. ') : '';
        if (atinaron != null && atinaron !== '') txt += atinaron + (+atinaron === 1 ? ' invitado le atinó.' : ' invitados le atinaron.');
        $('[data-atinaron]', caja).textContent = txt;
        var pie = $('[data-eq-pie]', eqCaja); if (pie) pie.textContent = 'La votación ya cerró';
        eqCaja.classList.add('cerrada');
        // La pantalla completa sale una sola vez por celular
        var claveRev = 'inv-revelado:' + (C.boda || quien), visto = '';
        try { visto = localStorage.getItem(claveRev) || ''; localStorage.setItem(claveRev, res); } catch (e) {}
        if (visto === res && !params.get('revelado')) return;
        var capa = document.createElement('div'); capa.className = 'rev-capa'; capa.setAttribute('role', 'dialog');
        var g = '', tonos = ['rgba(255,255,255,.9)', 'rgba(255,255,255,.55)', 'rgba(255,255,255,.75)'];
        for (var gi = 0; gi < 14; gi++) g += '<span class="rev-globo" style="left:' + (Math.random() * 94).toFixed(1) + '%;background:' + tonos[gi % 3] + ';animation-duration:' + (7 + Math.random() * 6).toFixed(1) + 's;animation-delay:-' + (Math.random() * 9).toFixed(1) + 's;scale:' + (.6 + Math.random() * .7).toFixed(2) + '"></span>';
        capa.innerHTML = g + '<small>Nuestro bebé es</small><h2>¡' + equipo(res) + '!</h2><p></p><span class="rev-cerrar">Toca para ver la invitación</span>';
        capa.querySelector('p').textContent = txt;
        capa.addEventListener('click', function () { capa.remove(); });
        document.body.appendChild(capa);
      };
      pintarEq();
      var forzado = params.get('revelado') || R.resultado;
      if (forzado) revelar(forzado, ej ? ej[forzado] : null);
      if (usarHoja && !d._prueba) {
        var leerMarcador = function () {
          if (document.hidden || revelado) return;
          fetch(C.url + (C.url.indexOf('?') < 0 ? '?' : '&') + 'accion=marcador&boda=' + encodeURIComponent(C.boda) + '&t=' + Date.now())
            .then(function (r) { return r.json(); }).then(function (j) {
              if (!j || !j.ok) return;
              cuentas.nino = +j.nino || 0; cuentas.nina = +j.nina || 0;
              pintarEq();
              if (j.resultado) revelar(j.resultado, j.atinaron);
            }).catch(function () {});
        };
        leerMarcador();
        var tMarcador = setInterval(leerMarcador, 30000);
        limpiar.push(function () { clearInterval(tMarcador); });
      }
    }

    // Confirmación por WhatsApp
    var form = $('#form-rsvp');
    if (form) {
      var caja = $('#caja-pases');
      $$('input[name=asiste]').forEach(function (r) { r.addEventListener('change', function () { caja.style.display = $('#asiste-si').checked ? '' : 'none'; }); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var nom = fNombre.value.trim();
        if (!nom) { avisar('Escribe tu nombre, por favor'); fNombre.focus(); return; }
        var si = $('#asiste-si').checked, msg = $('#f-msg').value.trim();
        var txt = si ? '¡Hola! Soy ' + nom + ' y confirmo mi asistencia ' + aDel + ' ' + (EV.emoji || '💍') + '\nAsistentes: ' + sel.value
                     : 'Hola, soy ' + nom + '. Lamentablemente no podré asistir ' + aDel + ', ¡pero ' + (EV.les || 'les') + ' deseo lo mejor! 🤍';
        if (msg) txt += '\n\nMensaje: ' + msg;
        if (miVoto()) txt += '\nMi voto: Team ' + (miVoto() === 'nino' ? 'Niño 💙' : 'Niña 💗');
        if (!usarHoja && !numWa) { avisar('Falta configurar el número de WhatsApp'); return; }
        if (usarWa) abrirWa(txt);
        if (!usarHoja) return;
        var personas = si ? parseInt(sel.value, 10) || 1 : 0;
        aHoja({ tipo: 'rsvp', nombre: nom, asiste: si, personas: personas, mensaje: msg, pases: pases, mesa: mesa }).then(function (ok) {
          if (ok) {
            recordar({ si: si, personas: personas });
            gracias(form, si ? '¡Gracias, ' + nom + '!' : 'Gracias por avisarnos', si ? 'Registramos tu confirmación para ' + personas + (personas === 1 ? ' persona' : ' personas') + '. ¡Nos vemos en ' + (EV.fiesta || 'la boda') + '!' : 'Te vamos a extrañar. Tu respuesta quedó registrada.');
          } else if (!usarWa) { avisar('Sin conexión; te abrimos WhatsApp'); abrirWa(txt); }
        });
      });
      // Si ya respondió desde este celular, se lo recordamos
      var previa = usarHoja && recordado();
      if (previa) {
        var aviso2 = document.createElement('p'); aviso2.className = 'ya-respondio';
        aviso2.textContent = previa.si ? '✓ Ya confirmaste tu asistencia (' + previa.personas + (previa.personas === 1 ? ' persona' : ' personas') + '). Si necesitas cambiarla, envía de nuevo.' : '✓ Ya nos avisaste que no podrás asistir. Si cambian tus planes, envía de nuevo.';
        form.parentNode.insertBefore(aviso2, form);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Construir y montar
  // ---------------------------------------------------------------------------
  function construir(datos, opciones = {}) {
    let d = normalizar(datos);
    // "Aparta la fecha": la misma plantilla, solo con la portada, el aviso, la cuenta regresiva y el cierre
    const aparta = !!opciones.aparta;
    if (aparta) {
      const oc = {}; SECCIONES.forEach(k => { oc[k] = true; });
      oc.cuenta = !!d.ocultar.cuenta; oc.cierre = false;
      d = Object.assign(d, { ocultar: oc, introPortada: 'Aparta la fecha', hashtag: '', nota: '', despedida: 'Muy pronto, la invitación formal',
        mesas: Object.assign({}, d.mesas, { activo: false }), acceso: { activo: false, texto: '' }, invitados: [], _aparta: true });
    }
    const p = Plantillas[d.plantilla] || Plantillas[Object.keys(Plantillas)[0]];
    d.plantilla = p.id;
    // null = no buscar PNG de adornos (archivo publicado: se usan los dibujos incluidos)
    d._rutaAdornos = 'rutaAdornos' in opciones ? opciones.rutaAdornos : 'plantillas/adornos/';
    d._efecto = p.efecto || null;
    d._efectoColores = p.efectoColores || null;
    // Textos del tipo de evento que usa la página ya publicada (runtime no puede leer EVENTOS)
    const E = ev(d), recibe = conNombre(E.recibe, d), plural = /^los |^las | y /i.test(recibe);
    d._ev = { uno: unNombre(d), quien: titular(d), del: delEvento(d), cabecera: cabecera(d), emoji: E.emoji, fiesta: E.fiesta, les: E.voz === 'nos' ? 'les' : 'le',
      msgRecibe: recibe.charAt(0).toUpperCase() + recibe.slice(1) + (plural ? ' recibirán' : ' recibirá') + ' tu mensaje.' };
    d.confirmaciones = { url: d.confirmaciones.url || '', boda: d.confirmaciones.boda || '', whatsapp: !!d.confirmaciones.whatsapp };
    let html = p.render(d, S);
    if (aparta) {
      const aviso = seccion('aparta', `<p class="eyebrow rv">Save the date</p><h2 class="titulo rv">${esc(fechaInfo(d).larga)}</h2>
        <p class="lead rv">${br(apartaTexto(d))}</p>
        ${d.ocultar.cuenta ? `<a class="btn solido rv" target="_blank" rel="noopener" href="${esc(enlaceCalendario(d))}">${ICONOS.calendario}Agendar en calendario</a>` : ''}
        <p class="aparta-pronto rv">${ICONOS.sobre}Invitación formal próximamente</p>`, {});
      const i = html.search(/<section id="cuenta"|<footer class="pie/);
      html = i < 0 ? html + aviso : html.slice(0, i) + aviso + html.slice(i);
    }
    // Encuadre de fotos: posición (x, y en %) y zoom elegidos en el editor
    const enc = d.encuadres || {};
    if (Object.keys(enc).length) {
      html = html.replace(/<img\b[^>]*?\bsrc="([^"]+)"[^>]*>/g, (tag, src) => {
        const e = enc[huella(desesc(src))];
        if (!e) return tag;
        const x = +e.x || 50, y = +e.y || 50, z = Math.min(Math.max(+e.z || 1, 1), 4);
        return `<span class="encuadre">${tag.replace('<img', `<img style="object-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%"`)}</span>`;
      });
    }
    // Firma del negocio al final ("Invitación hecha por Tu Fecha"): publicidad en cada invitación; se quita con d.sinFirma
    const N = (typeof window !== 'undefined' && window.NEGOCIO) || {};
    if (N.marca && !d.sinFirma) {
      const sitio = String(N.sitio || '').replace(/\/?$/, '/');
      const a = N.sitio ? `<a href="${esc(sitio)}?de=invitacion" target="_blank" rel="noopener">` : '<span>';
      html += `<div class="firma-tf">${a}Invitación hecha por <b>${esc(N.marca)}</b>${N.sitio ? '<em>¿Quieres una así? →</em></a>' : '</span>'}</div>`;
    }
    const titulo = aparta ? `${titular(d)} · Aparta la fecha` : conNombre(ev(d).titulo, d);
    // Letra manuscrita del nombre en el sobre: se agrega Great Vibes a las fuentes del diseño
    let fuentes = p.fuentes || '';
    if (d.letraSobre === 'manuscrita' && !/Great\+Vibes/.test(fuentes)) fuentes = /fonts\.googleapis\.com\/css2\?/.test(fuentes) ? fuentes.replace('css2?', 'css2?family=Great+Vibes&') : 'https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap';
    return { d, p, html, aparta, css: CSS_BASE + '\n' + (p.css || ''), fuentes, titulo, descripcion: `${fechaInfo(d).larga}${d.ciudad ? ' — ' + d.ciudad : ''}` };
  }

  function montar(datos, opciones = {}) {
    const r = construir(datos, opciones);
    const head = document.head;
    let st = document.getElementById('inv-css');
    if (!st) { st = document.createElement('style'); st.id = 'inv-css'; head.appendChild(st); }
    st.textContent = r.css;
    let fl = document.getElementById('inv-fuentes');
    if (r.fuentes) {
      if (!fl) { fl = document.createElement('link'); fl.id = 'inv-fuentes'; fl.rel = 'stylesheet'; head.appendChild(fl); }
      if (fl.href !== r.fuentes) fl.href = r.fuentes;
    }
    document.title = r.titulo;
    document.body.className = `plantilla-${r.p.id}` + (r.aparta ? ' aparta' : '') + (opciones.sinSobre ? ' sin-sobre' : '') + (opciones.sinAnim ? ' sin-anim' : '');
    document.body.innerHTML = r.html;
    runtime(r.d);
    return r;
  }

  /** Color principal del diseño (para el ícono y la barra del navegador). */
  function colorTema(p) { return (p.colores && p.colores[1]) || '#8e3b4a'; }
  /** Dibujos del ícono de la pestaña según lo que se festeja (trazos sobre un círculo de 64×64). */
  const DIBUJOS_PESTANA = {
    boda: '<circle cx="25.5" cy="37" r="11"/><circle cx="38.5" cy="37" r="11"/><path d="M21 19.5l4.5-5 4.5 5-4.5 6z" fill="currentColor" stroke-width="1.6"/>',
    xv: '<path d="M16 43l2-19 8.5 9.5L32 19l5.5 14.5L46 24l2 19z" stroke-linejoin="round"/><path d="M17 48.5h30"/><circle cx="32" cy="15.5" r="2.2" fill="currentColor" stroke="none"/><circle cx="17.8" cy="21" r="1.8" fill="currentColor" stroke="none"/><circle cx="46.2" cy="21" r="1.8" fill="currentColor" stroke="none"/>',
    bautizo: '<path d="M14 31.5l4.6-2.6c1.9-3 6-3.4 8.4-.8 2.8-5.6 7.4-11.6 15.5-15.6-1.4 6.2-2.6 11.3-5.6 16.4 4.6.4 9-.6 13.6-3.4l-2.6 6.4 4.2 4.4c-7 1.8-12.6 4.4-19.6 3.8-6-.5-10.6-3.4-12.8-7.4z" fill="currentColor" stroke="none"/><path d="M15.6 33c-1.8 3-2.2 6.4-.8 10" stroke-width="1.6"/><g fill="currentColor" stroke="none"><ellipse cx="11.6" cy="37.2" rx="2.9" ry="1.3" transform="rotate(25 11.6 37.2)"/><ellipse cx="17.8" cy="39.6" rx="2.9" ry="1.3" transform="rotate(-30 17.8 39.6)"/><ellipse cx="12.2" cy="42.6" rx="2.7" ry="1.2" transform="rotate(30 12.2 42.6)"/></g>',
    comunion: '<circle cx="32" cy="12.5" r="4.5"/><path d="M21 21h22c0 11-4.5 15.5-11 15.5S21 32 21 21zM32 36.5V46M24 48.5h16" stroke-linejoin="round"/>',
    babyshower: '<path d="M25 27h14v18.5a4.5 4.5 0 0 1-4.5 4.5h-5a4.5 4.5 0 0 1-4.5-4.5zM27.5 27v-4h9v4M29.5 23c0-6 5-6 5 0M25 34h6M25 40h6" stroke-linejoin="round"/>',
    revelacion: '<path d="M32 13c-8.5 0-14 6-14 13.5 0 8 8 13.5 12 16h4c4-2.5 12-8 12-16C46 19 40.5 13 32 13z" stroke-linejoin="round"/><path d="M30 42.5l2 3 2-3M32 45.5c-2 3 1 5-1 8"/><path d="M28.5 24a3.6 3.6 0 1 1 5 3.3c-1 .5-1.5 1.2-1.5 2.4" /><circle cx="32" cy="33.6" r=".6" fill="currentColor"/>',
    cumple: '<path d="M17 47h30V35H17zM20 35v-6h24v6M17 41c4 2.5 7.5 2.5 10 0s7.5-2.5 10 0 7.5 2.5 10 0M32 29v-7" stroke-linejoin="round"/><path d="M32 12.5c-3 3.2-2.4 6.5 0 6.5s3-3.3 0-6.5z" fill="currentColor" stroke="none"/>'
  };
  /** Ícono de la pestaña (y del acceso directo): dibujo de lo que se festeja en los colores del diseño;
   *  si el tipo de evento no tiene dibujo, las iniciales. */
  function iconoPestana(d, p) { return iconoIniciales(d, p, DIBUJOS_PESTANA[EVENTOS[d.evento] ? d.evento : 'boda']); }
  function iconoIniciales(d, p, dibujo) {
    const ini = String(iniciales(d) || '').replace(/\s+/g, '').replace(/&amp;|&/g, '&').slice(0, 3);
    // Diseños oscuros (Dorada, Confeti…): círculo oscuro con letras del color del diseño
    // Diseños claros (Nube, Globos…): letras/dibujo en el tono más oscuro del diseño para que se lean
    const luz = (h) => { if (!/^#[0-9a-f]{6}$/i.test(h || '')) return 128; const n = parseInt(h.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000; };
    const cols = (p.colores || []).filter(h => /^#[0-9a-f]{6}$/i.test(h)), f0 = cols[0] || '', oscuro = f0 && luz(f0) < 60;
    const fuerte = cols.slice().sort((x, z) => luz(x) - luz(z))[0];
    const c = oscuro ? f0 : colorTema(p), tinta = oscuro ? colorTema(p) : luz(c) > 165 ? (fuerte && luz(fuerte) < 125 ? fuerte : '#4a4a4a') : '#fff', [a, y, b] = ini.length === 3 && ini[1] === '&' ? ini : [ini, '', ''];
    const letras = y ? `<tspan>${esc(a)}</tspan><tspan font-size="16" dy="-2" dx="1">&amp;</tspan><tspan dy="2" dx="1">${esc(b)}</tspan>` : esc(ini);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".78"/></linearGradient></defs>`
      + `<circle cx="32" cy="32" r="31" fill="url(#g)"/><circle cx="32" cy="32" r="27" fill="none" stroke="${tinta}" stroke-opacity=".7" stroke-width="1.2"/>`
      + (dibujo ? `<g fill="none" stroke="${tinta}" stroke-width="2.6" stroke-linecap="round" color="${tinta}">${dibujo}</g></svg>` : `<text x="32" y="40.5" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-style="italic" font-size="${y || ini.length < 3 ? 25 : 20}" fill="${tinta}">${letras}</text></svg>`);
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  /** HTML final de un solo archivo, listo para subir a cualquier hosting. */
  function exportarHTML(datos, opciones = {}) {
    const r = construir(datos, Object.assign({ rutaAdornos: null }, opciones));
    // La página publicada no lleva datos privados: ni la lista de invitados (nombres y teléfonos) ni datos del editor.
    // Cada familia recibe su nombre, lugares y mesa en su propio enlace (?invitado=…&pases=…&mesa=…).
    const pub = Object.assign({}, r.d, { invitados: [], publicado: undefined, encuadres: undefined });
    const dJson = JSON.stringify(pub).replace(/</g, '\\u003c');
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(r.titulo)}</title>
<meta name="description" content="${esc(r.descripcion)}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="${esc(colorTema(r.p))}">
<link rel="icon" href="${esc(iconoPestana(r.d, r.p))}">
<link rel="apple-touch-icon" href="${esc(iconoPestana(r.d, r.p))}">
<meta property="og:title" content="${esc(r.aparta ? `${ev(r.d).emoji} ¡Aparta la fecha! · ${titular(r.d)}` : conNombre(ev(r.d).og, r.d))}">
<meta property="og:description" content="${esc(r.descripcion)}">
${r.d.fotoPortada && !/^data:/.test(r.d.fotoPortada) ? `<meta property="og:image" content="${esc(r.d.fotoPortada)}">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${r.fuentes ? `<link rel="stylesheet" href="${esc(r.fuentes)}">` : ''}
<style>${r.css}</style>
</head>
<body class="plantilla-${r.p.id}${r.aparta ? ' aparta' : ''}">
<input type="text" id="inv-trampa" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
${r.html}
${r.d.acceso && r.d.acceso.activo && window.QR_FUENTE ? `<script>${window.QR_FUENTE.replace(/<\//g, '<\\/')}<\/script>` : ''}
<script>(${runtime.toString()})(${dJson});<\/script>
</body>
</html>`;
  }

  window.Invitacion = {
    registrar(p) { Plantillas[p.id] = p; },
    plantillas: Plantillas,
    construir, montar, exportarHTML, normalizar,
    ICONOS, ICONOS_EVENTO, ICONOS_REGALO, SECCIONES, EVENTOS, fechaInfo, huella, titular, cabecera, delEvento, esXV, unNombre, S,
    /** ¿Esta plantilla sirve para este tipo de evento? */
    sirvePara: (p, e) => (p.eventos || [p.evento || 'boda']).includes(e || 'boda')
  };
})();
