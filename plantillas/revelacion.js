/* Plantillas de revelación de sexo (¿Niño o niña?): Ositos y Globos, Lazos Rosa y Azul, Arena y Ositos.
   Comparten estructura; cambian colores, letras e ilustraciones. La votación Team Niño / Team Niña
   (S.equipos) va justo después del texto de bienvenida. */
(function () {
  let nUid = 0;
  const uniq = (svg) => { nUid++; return svg.replace(/(id="|url\(#)([\w-]+)/g, (m, a, id) => a + id + '-' + nUid); };

  // ---------- Piezas de dibujo ----------
  /** Osito sentado, de frente, con el brazo derecho levantado (la pata queda en x+42, y-10). */
  const osito = (x, y, k, f, l, o) => `<g transform="translate(${x} ${y}) scale(${k})">
    <ellipse cx="0" cy="60" rx="46" ry="8" fill="#000" opacity=".06"/>
    <ellipse cx="0" cy="22" rx="36" ry="34" fill="${f}" stroke="${o}" stroke-width="2"/>
    <ellipse cx="0" cy="28" rx="20" ry="19" fill="${l}"/>
    <ellipse cx="-24" cy="50" rx="15" ry="11" fill="${f}" stroke="${o}" stroke-width="2"/><ellipse cx="24" cy="50" rx="15" ry="11" fill="${f}" stroke="${o}" stroke-width="2"/>
    <ellipse cx="-24" cy="51" rx="8" ry="6.5" fill="${l}"/><ellipse cx="24" cy="51" rx="8" ry="6.5" fill="${l}"/>
    <ellipse cx="-35" cy="20" rx="10" ry="16" transform="rotate(28 -35 20)" fill="${f}" stroke="${o}" stroke-width="2"/>
    <ellipse cx="36" cy="2" rx="10" ry="17" transform="rotate(-38 36 2)" fill="${f}" stroke="${o}" stroke-width="2"/>
    <circle cx="-26" cy="-44" r="13" fill="${f}" stroke="${o}" stroke-width="2"/><circle cx="26" cy="-44" r="13" fill="${f}" stroke="${o}" stroke-width="2"/>
    <circle cx="-26" cy="-44" r="6.5" fill="${l}"/><circle cx="26" cy="-44" r="6.5" fill="${l}"/>
    <circle cx="0" cy="-22" r="34" fill="${f}" stroke="${o}" stroke-width="2"/>
    <ellipse cx="0" cy="-11" rx="15" ry="12" fill="${l}"/>
    <ellipse cx="0" cy="-16" rx="5.6" ry="4" fill="#4a3a33"/>
    <path d="M0 -12v4M-5 -5.5q5 4 10 0" stroke="#4a3a33" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <circle cx="-12" cy="-28" r="3.4" fill="#4a3a33"/><circle cx="12" cy="-28" r="3.4" fill="#4a3a33"/>
    <circle cx="-11" cy="-29.2" r="1" fill="#fff"/><circle cx="13" cy="-29.2" r="1" fill="#fff"/>
    <circle cx="-21" cy="-14" r="5" fill="#f2a0a6" opacity=".4"/><circle cx="21" cy="-14" r="5" fill="#f2a0a6" opacity=".4"/>
  </g>`;
  /** Globo con brillo; el hilo termina en (hx, hy). */
  const globo = (cx, cy, r, c, hx, hy, cuerda) => {
    const b = cy + r * 1.05;
    return `<path d="M${cx} ${b + 3}Q${(cx + hx) / 2 + (cx < hx ? -12 : 12)} ${(b + hy) / 2} ${hx} ${hy}" stroke="${cuerda || '#c9b8aa'}" stroke-width="1.3" fill="none"/>
      <path d="M${cx} ${cy - r * 1.12}C${cx + r * 1.02} ${cy - r * 1.12} ${cx + r * 1.08} ${cy + r * .25} ${cx} ${b}C${cx - r * 1.08} ${cy + r * .25} ${cx - r * 1.02} ${cy - r * 1.12} ${cx} ${cy - r * 1.12}Z" fill="${c}"/>
      <path d="M${cx - 3.5} ${b + 4}L${cx + 3.5} ${b + 4}L${cx} ${b - 1}Z" fill="${c}"/>
      <ellipse cx="${cx - r * .38}" cy="${cy - r * .45}" rx="${r * .17}" ry="${r * .32}" transform="rotate(-24 ${cx - r * .38} ${cy - r * .45})" fill="#fff" opacity=".5"/>`;
  };
  const nube = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${c || '#fff'}"><circle cx="-30" cy="8" r="18"/><circle cx="-6" cy="-6" r="26"/><circle cx="24" cy="2" r="21"/><circle cx="44" cy="12" r="13"/><rect x="-46" y="8" width="102" height="18" rx="9"/></g>`;
  const estrella = (x, y, r, c) => `<path transform="translate(${x} ${y})" d="M0 ${-r}L${r * .3} ${-r * .3}L${r} 0L${r * .3} ${r * .3}L0 ${r}L${-r * .3} ${r * .3}L${-r} 0L${-r * .3} ${-r * .3}Z" fill="${c}"/>`;
  /** Osito sosteniendo un ramo de globos. */
  const ramo = (tonos, oso, cuerda) => {
    const px = 176, py = 248, B = [[118, 66, 34], [186, 42, 38], [248, 88, 32], [148, 134, 30], [224, 150, 28], [86, 140, 24], [276, 160, 22]];
    return `<svg viewBox="0 0 330 360">${B.map(([x, y, r], i) => globo(x, y, r, tonos[i % tonos.length], px, py, cuerda)).join('')}
      ${osito(123.5, 260.5, 1.25, oso[0], oso[1], oso[2])}</svg>`;
  };
  /** Moño grande de listón (Lazos). */
  const lazo = (c, s) => `<svg viewBox="0 0 200 165">
    <path d="M94 64C84 92 70 120 56 154L75 146 84 162C93 128 99 96 105 66Z" fill="${c}"/><path d="M106 64C116 92 130 120 144 154L125 146 116 162C107 128 101 96 95 66Z" fill="${c}"/>
    <path d="M94 64C88 82 80 100 72 120" stroke="${s}" stroke-width="2" opacity=".35" fill="none"/><path d="M106 64C112 82 120 100 128 120" stroke="${s}" stroke-width="2" opacity=".35" fill="none"/>
    <path d="M100 58C70 18 16 6 10 36C4 66 60 80 100 62Z" fill="${c}"/><path d="M100 58C130 18 184 6 190 36C196 66 140 80 100 62Z" fill="${c}"/>
    <path d="M100 59C78 34 40 26 32 40C26 52 58 62 100 61Z" fill="${s}" opacity=".3"/><path d="M100 59C122 34 160 26 168 40C174 52 142 62 100 61Z" fill="${s}" opacity=".3"/>
    <path d="M24 30C34 20 56 22 76 36M176 30C166 20 144 22 124 36" stroke="#fff" stroke-width="2.4" opacity=".45" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="60" rx="14" ry="12.5" fill="${c}" stroke="${s}" stroke-width="1.4"/><path d="M93 54q7 4 14 0" stroke="#fff" stroke-width="1.6" opacity=".5" fill="none"/>
  </svg>`;
  /** Globo aerostático con un osito en la canasta (Arena). */
  const aerostatico = (c1, c2, oso) => `<svg viewBox="0 0 220 300">
    <defs><clipPath id="rv-ga"><path d="M110 10C58 10 24 50 24 98c0 46 40 84 64 108h44c24-24 64-62 64-108C196 50 162 10 110 10z"/></clipPath></defs>
    <g clip-path="url(#rv-ga)"><rect width="220" height="220" fill="${c1}"/>
      <path d="M110 0C82 50 80 150 96 220H124C140 150 138 50 110 0z" fill="${c2}"/>
      <path d="M44 0C26 70 40 170 80 220H62C28 170 12 70 44 0z" fill="${c2}"/><path d="M176 0C194 70 180 170 140 220H158C192 170 208 70 176 0z" fill="${c2}"/>
      <path d="M10 118Q110 140 210 118" stroke="#fff" stroke-width="4" fill="none" opacity=".45"/></g>
    <path d="M90 206L96 236M130 206L124 236" stroke="#9c7b62" stroke-width="2.2"/>
    ${osito(110, 238, .42, oso[0], oso[1], oso[2])}
    <path d="M84 236h52l-6 34H90z" fill="#c69a6d" stroke="#9c7b62" stroke-width="2"/><path d="M86 248h48M88 260h44" stroke="#9c7b62" stroke-width="1.4"/>
  </svg>`;

  // ---------- Diseños ----------
  const DIS = {
    ositos: {
      nombre: 'Ositos y Globos', descripcion: 'Osito con globos rosa y azul, nubes y estrellas en tonos pastel.',
      colores: ['#fffaf6', '#f2a7bf', '#8fb9e3', '#6b5a7a'], efecto: 'estrellas', efectoColores: ['#f6c6d4', '#bcd8f0', '#f7e2a8'],
      fuentes: 'https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600;700&family=Nunito:ital,wght@0,400;0,600;0,700;1,400&family=Quicksand:wght@500;600;700&display=swap',
      arte: () => ramo(['#f4b6c8', '#a9cdec', '#f7cbd8', '#bcd9f1', '#f2a3bb', '#98c1e6', '#fbd9e3'], ['#d9a679', '#f3dcc3', '#b98557']),
      deco: () => `<svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMid slice">${nube(70, 60, .9)}${nube(330, 90, .7)}${estrella(170, 30, 7, '#f7d98a')}${estrella(250, 60, 5, '#f4b6c8')}${estrella(30, 110, 5, '#a9cdec')}${estrella(380, 30, 6, '#f7d98a')}</svg>`,
      forro: `<svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 60"><defs><pattern id="rv-fo" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="2.2" fill="#f4b6c8"/><circle cx="10.5" cy="10.5" r="2.2" fill="#a9cdec"/></pattern></defs><rect width="100" height="60" fill="#fff6f2"/><rect width="100" height="60" fill="url(#rv-fo)"/></svg>`,
      css: `
body.plantilla-ositos{--fondo:#fffaf6;--fondo2:#fdf0f2;--tinta:#4d4258;--suave:#6f6579;--acento:#e7a3b7;--acento-texto:#9b4a66;--acento2:#7b6b9a;--linea:#f0e0e4;--oscuro:#5c4f74;--sobre-oscuro:#fffaf6;--titulo:#6b5a7a;--tarjeta:#fff;--radio-btn:40px;
  --nino:#7fb0de;--nina:#ee9db8;
  --f-titulo:'Dancing Script',cursive;--f-texto:'Nunito',system-ui,sans-serif;--f-etiqueta:'Quicksand',system-ui,sans-serif;
  --fondo-sobre:linear-gradient(120deg,#dcecfa 0%,#fff6f4 50%,#fbe0e8 100%);--sobre-c1:#f6c9d6;--sobre-c2:#f9d8e1;--sobre-c3:#fbe3ea;--sello:radial-gradient(circle at 35% 30%,#cfe3f6,#8fb9e3 55%,#5f8fbf);--sello-texto:#fff;--sello-borde:#6f9cc9}
body.plantilla-ositos{font-size:18px}
.plantilla-ositos .portada{background:linear-gradient(115deg,#dcecfa 0%,#f4f6fb 45%,#fdeef2 70%,#fbe0e8 100%)}
.plantilla-ositos .alt{background:var(--fondo2)}
.plantilla-ositos .sec-equipos{background:linear-gradient(115deg,#e7f1fb,#fdf0f4)}
.plantilla-ositos .titulo{font-size:clamp(46px,11vw,64px);font-weight:700}
.plantilla-ositos .eyebrow{font-weight:700;letter-spacing:.22em}
.plantilla-ositos .btn{border-radius:30px}.plantilla-ositos .btn.solido{background:var(--acento2);border:none}
.plantilla-ositos .pie{background:linear-gradient(135deg,#7f9fca,#b7889f)}`
    },
    lazos: {
      nombre: 'Lazos Rosa y Azul', descripcion: 'Elegante en crema, con un moño rosa y uno azul y letra manuscrita.',
      colores: ['#fbf7f1', '#e9a6b5', '#8fb0cf', '#5b4e4a'], efecto: 'petalos', efectoColores: ['#f3c6d0', '#c9dbec', '#f6dfe4'],
      fuentes: 'https://fonts.googleapis.com/css2?family=Pinyon+Script&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Montserrat:wght@400;500;600&display=swap',
      arte: () => '',
      lazoRosa: () => lazo('#eaa5b6', '#c47b8f'), lazoAzul: () => lazo('#93b6d6', '#5f86ab'),
      forro: `<svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 60"><defs><pattern id="rv-fl" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="10" fill="#f7dfe5"/><rect x="5" width="5" height="10" fill="#e2ecf6"/></pattern></defs><rect width="100" height="60" fill="url(#rv-fl)"/></svg>`,
      css: `
body.plantilla-lazos{--fondo:#fbf7f1;--fondo2:#f5eee5;--tinta:#4f4441;--suave:#76695f;--acento:#c9a27a;--acento-texto:#8a6a47;--acento2:#a86c7c;--linea:#e8dccd;--oscuro:#4f4441;--sobre-oscuro:#fbf7f1;--titulo:#5b4e4a;--tarjeta:#fffdf9;
  --nino:#84a9cc;--nina:#e39aad;
  --f-titulo:'Pinyon Script',cursive;--f-texto:'Cormorant Garamond',Georgia,serif;--f-etiqueta:'Montserrat',system-ui,sans-serif;
  --fondo-sobre:radial-gradient(ellipse at 50% 30%,#fffdf9 0%,#efe4d6 100%);--sobre-c1:#efe3d3;--sobre-c2:#f4ebdf;--sobre-c3:#f8f1e8;--sello:radial-gradient(circle at 35% 30%,#f3c9d3,#e39aad 55%,#b86c80);--sello-texto:#fff;--sello-borde:#c98393}
body.plantilla-lazos{font-size:20px}
.plantilla-lazos .portada{background:var(--fondo)}
.plantilla-lazos .marco{position:relative;z-index:2;width:min(460px,100%);padding:110px 30px 54px;border:1px solid var(--acento);border-radius:220px 220px 6px 6px;background:var(--tarjeta);box-shadow:0 24px 60px rgba(91,78,74,.1)}
.plantilla-lazos .marco::before{content:"";position:absolute;inset:8px;border:1px solid var(--linea);border-radius:212px 212px 3px 3px;pointer-events:none}
.plantilla-lazos .lz{position:absolute;width:150px;z-index:3}
.plantilla-lazos .lz-r{top:-30px;left:-34px;rotate:-16deg}.plantilla-lazos .lz-a{top:-30px;right:-34px;rotate:16deg}
.plantilla-lazos .pregunta .n,.plantilla-lazos .pregunta .a{font-size:clamp(70px,19vw,104px)}
.plantilla-lazos .pregunta .o{font-family:'Cormorant Garamond',serif;font-style:italic;font-size:30px;color:var(--suave);margin:-6px 0}
.plantilla-lazos .alt{background:var(--fondo2)}
.plantilla-lazos .sec-equipos{background:linear-gradient(115deg,#eef3f8,#fbf7f1 50%,#f9eef1)}
.plantilla-lazos .titulo{font-size:clamp(50px,12vw,72px);font-weight:400}
.plantilla-lazos .eyebrow{letter-spacing:.32em;font-size:11px}
.plantilla-lazos .lugar,.plantilla-lazos .foto{border-radius:4px}
.plantilla-lazos .btn.solido{background:var(--acento2);border:none}
.plantilla-lazos .pie{background:#4f4441}
@media (max-width:640px){.plantilla-lazos .lz{width:118px}.plantilla-lazos .lz-r{left:-18px}.plantilla-lazos .lz-a{right:-18px}.plantilla-lazos .marco{padding:96px 18px 46px}}`
    },
    arena: {
      nombre: 'Arena y Ositos', descripcion: 'Neutro en beige y caramelo: globo aerostático, osito y globos cafés.',
      colores: ['#f4ece1', '#c9a27e', '#a67c5b', '#6b5444'], efecto: 'estrellas', efectoColores: ['#e8d3b4', '#d9b994', '#fff4e3'],
      fuentes: 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;1,500&family=Great+Vibes&family=Nunito:ital,wght@0,400;0,600;1,400&display=swap',
      arte: () => aerostatico('#e8d6c0', '#c9a27e', ['#c9955f', '#f1dcc0', '#9c6f45']),
      deco: () => `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${globo(48, 60, 22, '#d9b994', 40, 190, '#c4ab93')}${globo(84, 92, 17, '#f0e2cf', 40, 190, '#c4ab93')}${globo(352, 70, 20, '#b88d68', 360, 200, '#c4ab93')}${globo(318, 104, 15, '#e6cfb2', 360, 200, '#c4ab93')}${estrella(150, 40, 6, '#d9b994')}${estrella(260, 30, 5, '#d9b994')}</svg>`,
      forro: `<svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 60"><defs><pattern id="rv-fa" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M8 2l1.4 4.6L14 8l-4.6 1.4L8 14l-1.4-4.6L2 8l4.6-1.4z" fill="#d9b994" opacity=".7"/></pattern></defs><rect width="100" height="60" fill="#efe2d1"/><rect width="100" height="60" fill="url(#rv-fa)"/></svg>`,
      css: `
body.plantilla-arena{--fondo:#f6efe6;--fondo2:#efe4d6;--tinta:#5a4638;--suave:#7c6757;--acento:#c9a27e;--acento-texto:#86603f;--acento2:#a67c5b;--linea:#e4d4c1;--oscuro:#6b5444;--sobre-oscuro:#f6efe6;--titulo:#6b5444;--tarjeta:#fffaf3;
  --nino:#8eaec6;--nina:#d79fa6;
  --f-titulo:'Playfair Display',Georgia,serif;--f-texto:'Nunito',system-ui,sans-serif;--f-etiqueta:'Nunito',system-ui,sans-serif;
  --fondo-sobre:radial-gradient(ellipse at 50% 30%,#fbf6ef 0%,#e9dccb 100%);--sobre-c1:#dcc7ad;--sobre-c2:#e6d5bf;--sobre-c3:#eee1cf;--sello:radial-gradient(circle at 35% 30%,#e2c49f,#b88d68 55%,#8a6442);--sello-texto:#fff8ef;--sello-borde:#9c7552}
body.plantilla-arena{font-size:18px}
.plantilla-arena .portada{background:radial-gradient(ellipse at 50% 20%,#fbf6ef 0%,var(--fondo) 60%,#ecdfcd 100%)}
.plantilla-arena .pregunta .n,.plantilla-arena .pregunta .a{font-family:'Great Vibes',cursive;font-size:clamp(62px,17vw,92px)}
.plantilla-arena .alt{background:var(--fondo2)}
.plantilla-arena .sec-equipos{background:linear-gradient(115deg,#eef1f2,#f6efe6 50%,#f5e9e6)}
.plantilla-arena .titulo{font-size:clamp(36px,8.5vw,50px);font-style:italic;font-weight:500}
.plantilla-arena .eq-nom{font-style:italic}
.plantilla-arena .eyebrow{letter-spacing:.3em;font-weight:600}
.plantilla-arena .btn{border-radius:30px}.plantilla-arena .btn.solido{background:var(--acento2);border:none}
.plantilla-arena .pie{background:linear-gradient(180deg,#8a6a55,#6b5444)}`
    }
  };

  // CSS común a los tres diseños de revelación
  const COMUN = (id) => `
.plantilla-${id} .portada{position:relative;overflow:hidden}
.plantilla-${id} .pc{position:relative;z-index:2;width:min(460px,100%)}
.plantilla-${id} .arte{display:block;width:min(250px,64vw);margin:0 auto 4px;animation:flotaRv 6s ease-in-out infinite}
@keyframes flotaRv{0%,100%{translate:0 0}50%{translate:0 -12px}}
.plantilla-${id} .deco{position:absolute;inset:0;z-index:1;pointer-events:none}
.plantilla-${id} .deco svg{width:100%;height:100%}
.plantilla-${id} .deco-arriba{top:0;bottom:auto;height:150px}
.plantilla-${id} .burbuja{width:min(220px,60vw);aspect-ratio:1;margin:0 auto 16px;border-radius:50%;overflow:hidden;border:7px solid #fff;box-shadow:-6px 0 0 3px var(--nino),6px 0 0 3px var(--nina)}
.plantilla-${id} .burbuja img{width:100%;height:100%;object-fit:cover}
.plantilla-${id} .intro-extra{font-family:var(--f-etiqueta);font-size:13px;letter-spacing:.25em;text-transform:uppercase;color:var(--acento-texto);margin-bottom:4px}
.plantilla-${id} .pregunta{display:flex;flex-direction:column;align-items:center;font-family:var(--f-titulo);line-height:.95;margin:6px 0 8px}
.plantilla-${id} .pregunta .n{color:var(--nino);font-size:clamp(64px,18vw,96px)}
.plantilla-${id} .pregunta .a{color:var(--nina);font-size:clamp(64px,18vw,96px)}
.plantilla-${id} .pregunta .o{font-family:var(--f-etiqueta);font-size:18px;letter-spacing:.2em;text-transform:uppercase;color:var(--suave);margin:2px 0}
.plantilla-${id} .de{font-family:var(--f-etiqueta);font-size:13px;letter-spacing:.24em;text-transform:uppercase;color:var(--suave);margin-top:12px}
.plantilla-${id} .nombres{color:var(--titulo);margin:4px 0 8px}
.plantilla-${id} .fecha-rv{display:inline-flex;align-items:center;gap:14px;margin-top:10px;font-family:var(--f-etiqueta);text-transform:uppercase;letter-spacing:.14em;font-size:13px;color:var(--tinta)}
.plantilla-${id} .fecha-rv b{font-family:var(--f-titulo);font-size:52px;line-height:1;letter-spacing:0;color:var(--titulo);padding:0 16px;border-left:1.5px solid var(--nino);border-right:1.5px solid var(--nina)}
.plantilla-${id} .fecha-rv span{display:flex;flex-direction:column;align-items:center;gap:2px}
.plantilla-${id} .ciudad{margin-top:14px;font-style:italic;color:var(--suave)}
.plantilla-${id} .separador-rv{display:flex;justify-content:center;gap:8px;margin:0 auto 18px}
.plantilla-${id} .separador-rv i{width:9px;height:9px;border-radius:50%;background:var(--nino)}.plantilla-${id} .separador-rv i:nth-child(2){background:var(--nina)}.plantilla-${id} .separador-rv i:nth-child(3){background:var(--acento)}
.plantilla-${id} .pie .nombres{color:#fff}
@media (max-width:640px){.plantilla-${id} .fecha-rv b{font-size:44px;padding:0 12px}}`;

  Object.keys(DIS).forEach(id => {
    const C = DIS[id];
    window.Invitacion.registrar({
      id, eventos: ['revelacion'], nombre: C.nombre, descripcion: C.descripcion, colores: C.colores,
      efecto: C.efecto, efectoColores: C.efectoColores, fuentes: C.fuentes,
      adornos: id === 'lazos'
        ? [{ id: 'lazo-rosa', nombre: 'Moño rosa', ayuda: 'PNG transparente (~600×500 px)' }, { id: 'lazo-azul', nombre: 'Moño azul', ayuda: 'PNG transparente (~600×500 px)' }]
        : [{ id: 'arte', nombre: id === 'arena' ? 'Globo aerostático con osito' : 'Osito con globos', ayuda: 'PNG transparente vertical (~700×800 px)' }],
      pdf: id === 'lazos' ? { slot: 'lazo-rosa', svg: C.lazoRosa(), modo: 'esquinas' } : { slot: 'arte', svg: C.arte(), modo: 'esquinas' },

      render(d, S) {
        const f = S.fechaInfo(d), foto = d.fotoPortada;
        const sep = '<div class="separador-rv rv" aria-hidden="true"><i></i><i></i><i></i></div>';
        const intro = S.hay(d.introPortada) && !/^¿?niño o niña\??$/i.test(d.introPortada.trim()) ? `<p class="intro-extra">${S.esc(d.introPortada)}</p>` : '';
        const centro = `
          ${intro}
          <h1 class="pregunta"><span class="n">¿Niño</span><span class="o">o</span><span class="a">Niña?</span></h1>
          <p class="de">La revelación del bebé de</p>
          ${S.nombres(d, 'p')}
          <div class="fecha-rv"><span>${f.diaSemana}</span><b>${f.dia}</b><span>${f.mes}<br>${f.anio}</span></div>
          ${d.ciudad ? `<p class="ciudad">${S.esc(d.ciudad)}</p>` : ''}`;
        const portada = id === 'lazos'
          ? `<div class="marco rv">${S.adorno(d, 'lazo-rosa', C.lazoRosa(), 'lz lz-r')}${S.adorno(d, 'lazo-azul', C.lazoAzul(), 'lz lz-a')}
              ${foto ? `<div class="burbuja"><img src="${S.esc(foto)}" alt=""></div>` : ''}${centro}</div>`
          : `<span class="deco ${id === 'ositos' ? 'deco-arriba' : ''}" aria-hidden="true">${C.deco()}</span>
             <div class="pc rv">${foto ? `<div class="burbuja"><img src="${S.esc(foto)}" alt=""></div>` : S.adorno(d, 'arte', uniq(C.arte()), 'arte')}${centro}</div>`;
        return `
${S.sobre(d, { forro: uniq(C.forro), carta: `<small>¿Niño o niña?</small><span>?</span><small>${f.corta}</small>` })}
<main>
  <section class="portada">
    ${portada}
    <a href="#frase" class="bajar" aria-label="Bajar">${S.ICONOS.flecha}</a>
  </section>
  ${S.frase(d, { clase: 'alt', arriba: sep })}
  ${S.familia(d, { arriba: sep })}
  ${S.equipos(d, { eyebrow: '¿Tú qué crees?', titulo: 'Team Niño o Team Niña' })}
  ${S.cuenta(d, { clase: 'alt' })}
  ${S.itinerario(d)}
  ${S.ubicacion(d, { clase: 'alt' })}
  ${S.vestimenta(d)}
  ${S.historia(d, { clase: 'alt' })}
  ${S.regalos(d)}
  ${S.rsvp(d, { clase: 'alt' })}
  ${S.extras(d)}
  ${S.cierre(d, { separador: sep })}
</main>`;
      },
      css: C.css + COMUN(id)
    });
  });
})();
