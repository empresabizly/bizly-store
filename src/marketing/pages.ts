/**
 * Páginas para quien busca en Google. Cada una contesta una búsqueda distinta con
 * contenido propio. Se escriben como HTML al compilar (scripts/prerender.mjs) y
 * entran solas al sitemap. Si agregas una, súmala a RESERVED (site.ts),
 * firestore.rules y public/_routes.json.
 */
export interface GuidePage {
  slug: string;
  title: string; // pestaña y Google
  description: string;
  h1: string;
  intro: string;
  demo: string; // tienda de ejemplo que la acompaña
  blocks: { h: string; p?: string[]; list?: string[] }[];
  faq: { q: string; a: string }[];
  link: string; // cómo la nombran las otras páginas
}

export const PAGES: GuidePage[] = [
  {
    slug: 'crear-tienda-online-gratis',
    link: 'Crear una tienda gratis',
    title: 'Crear tienda online gratis en México | Bizly Store',
    description: 'Crea tu tienda online gratis: hasta 10 productos, carrito y pedidos por WhatsApp. Sin tarjeta y desde el celular.',
    h1: 'Crea tu tienda online gratis',
    intro: 'Hasta 10 productos, carrito, cupones y enlace propio. No pide tarjeta y la armas desde el celular.',
    demo: 'emprende',
    blocks: [
      {
        h: 'Qué incluye gratis y qué no',
        p: ['Lo gratis es una tienda completa, no una demostración. Tus clientes entran, llenan su carrito y te mandan el pedido.'],
        list: [
          'Sí incluye: 10 productos con 2 fotos cada uno, enlace propio, código QR, carrito, cupones y 4 plantillas.',
          'No incluye: foto de portada, quitar la marca Bizly ni dominio propio. Eso viene en los planes de pago.',
        ],
      },
      {
        h: 'Cuánto cuesta crecer',
        p: [
          'Cuando 10 productos ya no te alcancen, el plan Básico cuesta $49 MXN al mes y llega a 60. Se paga por mes y no se renueva solo, así que nunca hay un cargo que no pediste.',
          'Si un mes no pagas, la tienda sigue abierta en el plan Gratis y conservas lo que ya tenías.',
        ],
      },
      {
        h: 'Lo que necesitas para empezar hoy',
        list: ['El nombre de tu negocio.', 'Tu número de WhatsApp.', 'Una foto y el precio de tu primer producto.'],
      },
    ],
    faq: [
      { q: '¿Me van a pedir tarjeta después?', a: 'No. Solo pagas si tú eliges un plan de pago.' },
      { q: '¿Cobran comisión por cada venta?', a: 'No. El pago lo acuerdas tú con tu cliente y es completo para ti.' },
    ],
  },
  {
    slug: 'tienda-online-para-emprendedores',
    link: 'Para emprendedores',
    title: 'Tienda online para emprendedores | Bizly Store',
    description: 'Cómo pasar de vender por mensajes a tener tu propia tienda online, sin programar y sin gastar antes de vender.',
    h1: 'Tienda online para emprendedores que hacen de todo',
    intro: 'Vendes, empacas, contestas y entregas. La tienda se encarga de enseñar tus productos y juntar el pedido.',
    demo: 'belleza',
    blocks: [
      {
        h: 'Cuándo ya te conviene tener tienda',
        list: [
          'Contestas "¿precio?" y "¿todavía hay?" varias veces al día.',
          'Tus productos se pierden entre publicaciones viejas.',
          'Has confundido un pedido porque estaba regado en diez mensajes.',
        ],
      },
      {
        h: 'Tu primera semana, sin complicarte',
        list: [
          'Día 1: crea la tienda y sube los 3 productos que más vendes.',
          'Día 2: agrega tu logo y la frase de tu portada.',
          'Día 3: pon el enlace en tu perfil de Instagram y en tu estado de WhatsApp.',
          'Días 4 a 7: mándalo cada vez que alguien pregunte un precio y revisa qué te piden más.',
        ],
      },
      {
        h: 'Que parezca tu marca y no una plantilla',
        p: [
          'Cada giro tiene una plantilla con su propia composición. Con BIZLY STUDIO, del plan Negocio, además mueves secciones, cambias letras y acomodas todo a tu gusto.',
        ],
      },
    ],
    faq: [
      { q: '¿Sirve si todavía no tengo empresa registrada?', a: 'Sí. Para crear tu tienda solo necesitas tu correo y tu WhatsApp.' },
      { q: '¿Y si vendo un servicio?', a: 'También funciona: publicas tus servicios con precio y te piden por WhatsApp.' },
    ],
  },
  {
    slug: 'catalogo-digital-whatsapp',
    link: 'Catálogo para WhatsApp',
    title: 'Catálogo digital para WhatsApp con carrito | Bizly Store',
    description: 'Un catálogo digital que se manda por WhatsApp y te regresa el pedido completo: productos, cantidades, total y entrega.',
    h1: 'Un catálogo digital que te regresa el pedido hecho',
    intro: 'Mandas un enlace. Tu cliente escoge, y a tu WhatsApp llega un solo mensaje con todo.',
    demo: 'comida',
    blocks: [
      {
        h: 'Por qué no basta un PDF',
        p: [
          'Un PDF se queda viejo el día que cambias un precio, pesa en el celular y el cliente te contesta con capturas de pantalla.',
          'Con un enlace, cambias el precio una vez y todos ven el nuevo, incluso quien guardó el enlace hace meses.',
        ],
      },
      {
        h: 'Qué trae el mensaje del pedido',
        list: ['Nombre de tu cliente y su teléfono, si lo escribió.', 'Cada producto con talla o sabor, cantidad e importe.', 'El total, con el cupón ya descontado.', 'Notas de entrega.'],
      },
      {
        h: 'Dónde ponerlo',
        list: ['En la descripción de tu WhatsApp Business.', 'Como respuesta rápida para cuando preguntan precios.', 'En un código QR sobre tu mostrador o en tus bolsas.'],
      },
      {
        h: 'Un enlace para todo y uno para cada producto',
        p: ['Si alguien pregunta por algo en particular, abre ese producto en tu tienda y manda esa dirección. En el chat aparece con su foto, su nombre y su precio, y desde ahí puede ver el resto del catálogo.'],
      },
    ],
    faq: [
      { q: '¿Necesito WhatsApp Business?', a: 'No, funciona con cualquier número de WhatsApp.' },
      { q: '¿El cliente tiene que instalar algo?', a: 'No. Abre el enlace en su navegador y pide.' },
    ],
  },
  {
    slug: 'crear-catalogo-de-productos',
    link: 'Cómo armar tu catálogo',
    title: 'Cómo crear un catálogo de productos que venda | Bizly Store',
    description: 'Guía corta para armar tu catálogo: qué productos subir primero, cómo tomar las fotos y qué escribir en cada uno.',
    h1: 'Cómo crear un catálogo de productos que sí venda',
    intro: 'Qué subir primero, cómo tomar las fotos con tu celular y qué escribir para que no te pregunten lo mismo.',
    demo: 'tecnologia',
    blocks: [
      {
        h: '1. Empieza con pocos productos',
        p: ['Tres productos bien presentados venden más que treinta a medias. Sube primero los que más te piden y los que tienes listos para entregar.'],
      },
      {
        h: '2. Toma las fotos junto a una ventana',
        list: [
          'Luz de día, sin flash y sin sol directo.',
          'Un fondo liso: una cartulina, una pared o la mesa limpia.',
          'La primera foto, el producto completo. La segunda, un detalle o su tamaño real.',
          'Usa el mismo fondo en todas para que tu catálogo se vea parejo.',
        ],
      },
      {
        h: '3. Escribe lo que la gente pregunta',
        p: ['Material, medidas, para quién es y en cuánto tiempo lo entregas. Dos renglones bastan. Si tiene tallas, colores o sabores, agrégalos como opciones para que el cliente escoja.'],
      },
      {
        h: '4. Ordena por categorías',
        p: ['Usa nombres que tu cliente usaría: "Bolsas" es mejor que "Línea Premium". Con más de seis productos, las categorías le ahorran tiempo a todos.'],
      },
    ],
    faq: [
      { q: '¿Pongo el precio o que me pregunten?', a: 'Ponlo. Quien no ve el precio muchas veces se va sin preguntar.' },
      { q: '¿Qué hago cuando algo se agota?', a: 'Márcalo como agotado con un toque. No tienes que borrarlo ni volver a subir las fotos.' },
    ],
  },
  {
    slug: 'tienda-online-de-ropa',
    link: 'Vender ropa',
    title: 'Tienda online para vender ropa y accesorios | Bizly Store',
    description: 'Vende ropa en línea con tallas, colores, ofertas y fotos altas. Tus clientas piden por WhatsApp sin preguntar si hay su talla.',
    h1: 'Tu tienda online para vender ropa',
    intro: 'Tallas y colores para escoger, fotos altas que lucen la prenda y ofertas con el precio anterior tachado.',
    demo: 'moda',
    blocks: [
      {
        h: 'Hecha para prendas, no para tornillos',
        list: [
          'Opciones de talla y color en cada prenda.',
          'Existencias: cuando se acaba, aparece como agotada.',
          'Fotos en formato vertical para que se vea completa.',
          'Etiquetas de "Nuevo" y "Promoción" para tus lanzamientos.',
        ],
      },
      {
        h: 'Evita cambios y devoluciones',
        p: [
          'Escribe las medidas en centímetros además de la talla: una M cambia mucho entre marcas. Agrega qué talla usa la persona de la foto y si la tela estira.',
        ],
      },
      {
        h: 'Cómo mover una colección nueva',
        p: ['Sube las prendas marcadas como nuevas, crea un cupón que dure el fin de semana y comparte el enlace de una sola prenda en tus historias. Quien entre por ella ve también el resto.'],
      },
    ],
    faq: [
      { q: '¿Puedo vender ropa de segunda mano?', a: 'Sí. Pon 1 en existencias y, cuando la entregues, márcala como agotada con un toque.' },
      { q: '¿Cuántas fotos por prenda puedo subir?', a: 'Dos en el plan Gratis, 5 en el Básico y hasta 8 en el plan Negocio.' },
    ],
  },
  {
    slug: 'tienda-online-de-comida',
    link: 'Vender comida',
    title: 'Tienda online para negocios de comida y postres | Bizly Store',
    description: 'Menú en línea con fotos, precios y pedidos por WhatsApp para postres, antojos y cocinas en casa. Sin comisión por pedido.',
    h1: 'Tu menú en línea, con pedidos por WhatsApp',
    intro: 'Tus clientes ven la foto, agregan lo que se les antoja y te mandan el pedido con su dirección. Sin comisión por pedido.',
    demo: 'comida',
    blocks: [
      {
        h: 'Lo que cambia frente a una app de reparto',
        p: ['Aquí no pagas porcentaje por pedido y el cliente es tuyo: te escribe a ti, guarda tu número y vuelve a pedirte directo. A cambio, tú organizas la entrega.'],
      },
      {
        h: 'Un menú que se antoja',
        list: [
          'Foto desde arriba para platos y de lado para pasteles o vasos.',
          'Sabores y tamaños como opciones, no como productos separados.',
          'Tu horario a la vista, para que no pidan cuando ya cerraste.',
          'Marca agotado lo que se acabó hoy y vuelve a encenderlo mañana.',
        ],
      },
      {
        h: 'Pon el código QR a trabajar',
        p: ['Descarga el cartel con tu código y pégalo en el mostrador, en las mesas y en tus empaques. Quien ya te compró es quien más fácil vuelve a pedir.'],
      },
    ],
    faq: [
      { q: '¿Cómo cobro los pedidos?', a: 'Como ya lo haces: efectivo, transferencia o tu terminal. Lo acuerdas con tu cliente por WhatsApp.' },
      { q: '¿Sirve para restaurante con carta?', a: 'Sí. Hay una plantilla para restaurantes con portada, especialidades, carta y horarios.' },
    ],
  },
];

export const FAQ: { q: string; a: string }[] = [
  { q: '¿De verdad es gratis?', a: 'Sí. El plan Gratis incluye 10 productos, carrito, cupones y pedidos por WhatsApp. No pide tarjeta y no se convierte en pago solo.' },
  { q: '¿Cobran comisión por mis ventas?', a: 'No. Bizly Store no toca tu dinero: el pago lo acuerdas con tu cliente y es completo para ti.' },
  { q: '¿Cómo me pagan mis clientes?', a: 'Como tú prefieras: efectivo, transferencia o tu terminal. El pedido llega a tu WhatsApp y ahí se ponen de acuerdo.' },
  { q: '¿Necesito computadora o saber de diseño?', a: 'No. Todo se hace desde el celular: escoges una plantilla, subes fotos y listo.' },
  { q: '¿Tiene app?', a: 'Sí. La instalas gratis desde store.bizlystudio.com/app, en Android o iPhone. Todavía no está en Google Play.' },
  { q: '¿Los planes se renuevan solos?', a: 'No. Pagas por mes cuando tú quieras. Si no renuevas, tu tienda sigue abierta en el plan Gratis y conservas tus productos y tu diseño guardado.' },
  { q: '¿Puedo usar mi propio dominio?', a: 'Sí, en el plan Negocio. El dominio se compra aparte y te ayudamos a conectarlo.' },
];
