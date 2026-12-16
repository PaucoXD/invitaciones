// Datos de ejemplo de los demás tipos de evento (ficticios). La boda está en ejemplo.js.
(function () {
  const lugar = (tipo, hora, nombre, direccion, icono) => ({ tipo, hora, nombre, direccion, mapa: '', icono });
  const it = (l) => l.map(([hora, evento, icono, detalle]) => ({ hora, evento, detalle: detalle || '', icono }));
  const base = {
    zonaHoraria: '-06:00', iniciales: '', fotoPortada: '', fraseAutor: '', padresNovio: '', hospedaje: [], musica: 'melodia', adornos: {}, ocultar: {},
    mesas: { activo: false, texto: '', lista: [], elementos: [] },
    invitados: [{ nombre: 'Familia López', pases: 4, mesa: '' }, { nombre: 'Tía Carmen', pases: 1, mesa: '' }, { nombre: 'Familia Ortiz', pases: 3, mesa: '' }]
  };
  window.EJEMPLOS = {
    babyshower: Object.assign({}, base, {
      evento: 'babyshower', plantilla: 'globos', festejada: 'Emilia', fecha: '2027-02-13', hora: '16:00', ciudad: 'Monterrey, Nuevo León',
      introPortada: 'Baby shower', frase: 'Un pedacito de cielo está por llegar.',
      tituloFamilia: 'Con mucha ilusión', textoFamilia: 'te invitamos a celebrar la próxima llegada de nuestro bebé',
      padresNovia: 'Carla Rivera\nAlejandro Núñez', padrinos: [],
      itinerario: it([['16:00', 'Bienvenida', 'copa'], ['17:00', 'Juegos', 'corazon'], ['18:00', 'Abrir regalos', 'regalo'], ['18:30', 'Pastel', 'pastel']]),
      lugares: [lugar('Lugar', '16:00', 'Casa de la familia Núñez', 'Río Danubio 230, Del Valle\nSan Pedro Garza García, N.L.', 'hacienda')],
      vestimenta: { tipo: '', texto: '', colores: [], nota: '' },
      historia: { titulo: 'Esperándote', texto: '', fotos: [] },
      regalos: { titulo: 'Tu presencia es nuestro mejor regalo', texto: 'pero si deseas obsequiarnos algo, aquí algunas opciones', opciones: [{ nombre: 'Amazon', detalle: 'Lista “Bebé Emilia”', enlace: '', icono: 'bolsa' }, { nombre: 'Pañales', detalle: 'Etapa 1 y 2', enlace: '', icono: 'regalo' }], banco: '', titular: '', clabe: '' },
      rsvp: { whatsapp: '5218112345678', fechaLimite: '2027-02-06', pases: 1, texto: '' },
      contactos: { novia: '5218112345678', novio: '' }, hashtag: '#BabyEmilia', nota: '', despedida: 'Gracias por celebrar con nosotros la llegada de nuestro bebé'
    }),
    revelacion: Object.assign({}, base, {
      evento: 'revelacion', plantilla: 'ositos', festejada: 'Carla & Alejandro', fecha: '2027-04-17', hora: '16:00', ciudad: 'Monterrey, Nuevo León',
      introPortada: '¿Niño o niña?', frase: 'Muy pronto sabremos si llenarás nuestra casa de azul o de rosa.',
      tituloFamilia: 'Con mucha ilusión', textoFamilia: 'te invitamos a descubrir junto a nosotros si nuestro bebé es niño o niña',
      padresNovia: '', padrinos: [],
      itinerario: it([['16:00', 'Bienvenida', 'copa'], ['17:00', 'Juegos y votación', 'corazon'], ['18:00', '¡La gran revelación!', 'estrella'], ['18:30', 'Pastel', 'pastel']]),
      lugares: [lugar('Lugar', '16:00', 'Jardín Los Encinos', 'Av. del Valle 410, Del Valle\nSan Pedro Garza García, N.L.', 'copa')],
      vestimenta: { tipo: '', texto: '', colores: [], nota: '' },
      historia: { titulo: 'Esperándote', texto: '', fotos: [] },
      regalos: { titulo: 'Tu presencia es nuestro mejor regalo', texto: 'y si quieres traer algo, según tu equipo:', opciones: [{ nombre: 'Team Niño', detalle: 'Toallitas húmedas', enlace: '', icono: 'regalo' }, { nombre: 'Team Niña', detalle: 'Pañales etapa 1 o 2', enlace: '', icono: 'regalo' }], banco: '', titular: '', clabe: '' },
      revelacion: { votacion: true, texto: '', nino: 'Viste de azul', nina: 'Viste de rosa', resultado: '', ejemplo: { nino: 14, nina: 17 } },
      rsvp: { whatsapp: '5218112345678', fechaLimite: '2027-04-10', pases: 1, texto: '' },
      contactos: { novia: '5218112345678', novio: '' }, hashtag: '#NiñoONiña', nota: '', despedida: 'Gracias por descubrir con nosotros a nuestro bebé'
    })

  };
  /** Ejemplo para cualquier tipo de evento */
  window.ejemploDe = (ev) => ev && ev !== 'boda' ? window.EJEMPLOS[ev] : window.INVITACION;
})();
