// Datos de ejemplo de los demás tipos de evento (ficticios). La boda está en ejemplo.js y los XV en ejemplo-xv.js.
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
    })

  };
  /** Ejemplo para cualquier tipo de evento */
  window.ejemploDe = (ev) => ev === 'xv' ? window.INVITACION_XV : ev && ev !== 'boda' ? window.EJEMPLOS[ev] : window.INVITACION;
})();
