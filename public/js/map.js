// =====================================================================
// AMONG TERROR — Mapas (metros). X derecha, Z hacia el sur.
// Tres mapas: Mansión, Hospital Psiquiátrico y Circo Abandonado.
// =====================================================================
// wall: tipo de pared · open: sala al aire libre (sin techo ni paredes con otras abiertas)
// amb: sonidos de ambiente de la sala

// ------------------------------- MANSIÓN -------------------------------
const MANSION = {
  id: 'mansion', name: 'La Mansión', desc: 'Una mansión victoriana en plena tormenta.', W: 68, H: 58, WALL_H: 3.6, sky: false, rainOut: true,
  ROOMS: [
    { id: 'bodega', name: 'Bodega', rects: [[0, 0, 18, 14]], floor: 'stone', paper: ['#2a2420', 'rgba(150,120,90,.08)'], amb: ['goteo'] },
    { id: 'galeria', name: 'Galería', rects: [[18, 0, 34, 14]], floor: 'marble', paper: ['#22202e', 'rgba(200,180,140,.10)'], amb: ['viento'] },
    { id: 'estudio', name: 'Estudio', rects: [[34, 0, 50, 14]], floor: 'wood', paper: ['#1d2a22', 'rgba(210,180,110,.10)'], amb: ['reloj', 'fuego'] },
    { id: 'electrico', name: 'Cuarto Eléctrico', rects: [[50, 0, 68, 14]], floor: 'metal', paper: ['#23272a', 'rgba(140,160,170,.06)'], amb: ['zumbido', 'caldera'] },
    { id: 'biblioteca', name: 'Biblioteca', rects: [[0, 14, 18, 28]], floor: 'wood', paper: ['#2e1a10', 'rgba(220,170,90,.10)'], amb: ['viento'] },
    { id: 'invernadero', name: 'Invernadero', rects: [[0, 28, 18, 42]], floor: 'tiles', paper: ['#1b261c', 'rgba(150,200,140,.08)'], amb: ['lluvia', 'goteo'] },
    { id: 'cocina', name: 'Cocina', rects: [[50, 14, 68, 28]], floor: 'tiles', paper: ['#2c2a20', 'rgba(220,200,140,.08)'], amb: ['goteo'] },
    { id: 'dormitorio', name: 'Dormitorio', rects: [[50, 28, 68, 42]], floor: 'carpet', paper: ['#1c1f33', 'rgba(170,170,230,.09)'], amb: ['viento', 'reloj'] },
    { id: 'pasillo', name: 'Pasillo', rects: [[18, 14, 50, 18], [18, 38, 50, 42], [18, 18, 22, 38], [46, 18, 50, 38]], floor: 'wood2', paper: ['#2a1418', 'rgba(220,160,100,.09)'], corridor: true, amb: ['viento'] },
    { id: 'salon', name: 'Salón de Baile', rects: [[22, 18, 46, 38]], floor: 'parquet', paper: ['#3b0d16', 'rgba(220,170,90,.13)'], meeting: true, amb: ['fuego'] },
    { id: 'capilla', name: 'Capilla', rects: [[10, 42, 26, 58]], floor: 'stone', paper: ['#1e1e22', 'rgba(200,200,220,.06)'], stained: true, amb: ['viento'] },
    { id: 'vestibulo', name: 'Vestíbulo', rects: [[26, 42, 42, 58]], floor: 'checker', paper: ['#2e2622', 'rgba(220,190,140,.10)'], amb: ['reloj', 'lluvia'] },
    { id: 'comedor', name: 'Comedor', rects: [[42, 42, 58, 58]], floor: 'wood2', paper: ['#3a1018', 'rgba(230,180,100,.12)'], amb: ['viento'] },
  ],
  DOORS: [
    ['z', 18, 32, 36], ['z', 38, 32, 36], ['x', 22, 26, 30], ['x', 46, 26, 30],
    ['z', 14, 24, 28], ['z', 14, 40, 44], ['z', 42, 32, 36], ['z', 42, 19, 23], ['z', 42, 45, 49],
    ['x', 18, 20, 24], ['x', 18, 32, 36], ['x', 50, 20, 24], ['x', 50, 32, 36],
    ['z', 14, 7, 11], ['x', 18, 5, 9], ['x', 50, 5, 9], ['z', 14, 57, 61],
    ['z', 28, 7, 11], ['z', 28, 57, 61], ['x', 26, 48, 52], ['x', 42, 48, 52], ['x', 34, 5, 9],
  ],
  TASKS: {
    libros: { name: 'Ordenar los libros', type: 'arrastrar', x: 1.9, z: 21, look: [0, 21], theme: 'libros' },
    velasBib: { name: 'Encender las velas', type: 'velas', x: 11, z: 22.6, look: [11, 21] },
    regar: { name: 'Regar las plantas', type: 'regar', x: 5, z: 33.4, look: [5, 32] },
    barril: { name: 'Etiquetar los barriles', type: 'secuencia', x: 9, z: 3.2, look: [9, 1] },
    limpiar: { name: 'Limpiar el retrato', type: 'limpiar', x: 26, z: 1.6, look: [26, 0], theme: 'retrato' },
    caja: { name: 'Abrir la caja fuerte', type: 'codigo', x: 47.6, z: 12.4, look: [48.7, 12.7] },
    reloj: { name: 'Dar cuerda al reloj', type: 'mantener', x: 36.2, z: 11.6, look: [35.4, 12.8], theme: 'reloj' },
    cables: { name: 'Reparar el cableado', type: 'cables', x: 66.4, z: 10, look: [68, 10] },
    estufa: { name: 'Encender la estufa', type: 'mantener', x: 53.5, z: 16.4, look: [53.5, 14.6], theme: 'estufa' },
    frascos: { name: 'Ordenar las especias', type: 'arrastrar', x: 65.8, z: 24, look: [68, 24], theme: 'frascos' },
    espejo: { name: 'Limpiar el espejo', type: 'limpiar', x: 55, z: 40.2, look: [55, 42], theme: 'espejo' },
    lamparas: { name: 'Encender las lámparas', type: 'velas', x: 58.4, z: 33.6, look: [59.6, 34.5] },
    velasCap: { name: 'Velas del altar', type: 'velas', x: 18, z: 55.2, look: [18, 57] },
    organo: { name: 'Tocar el órgano', type: 'simon', x: 12.6, z: 55, look: [11, 56], theme: 'organo' },
    relojPie: { name: 'Ajustar el reloj de pie', type: 'mantener', x: 39.6, z: 44.6, look: [40.9, 43.4], theme: 'reloj' },
    mesa: { name: 'Poner la mesa', type: 'arrastrar', x: 50, z: 52, look: [50, 50], theme: 'platos' },
    piano: { name: 'Afinar el piano', type: 'simon', x: 44, z: 32.6, look: [44, 34.4] },
    aplique: { name: 'Reparar el aplique', type: 'cables', x: 18.9, z: 28, look: [18, 28] },
  },
  BELL: { x: 34, z: 28 }, TABLE_R: 2.4, SEAT_R: 3.45, bellName: 'la campana',
  FUSE: { x: 60, z: 1.3, look: [60, 0], room: 'Cuarto Eléctrico' },
  FIRE: { room: 'Cocina', pts: [{ x: 58.5, z: 18.6 }, { x: 64.5, z: 25.6 }] },
  VENTS: [
    { g: 0, x: 15.5, z: 12, room: 'Bodega' }, { g: 0, x: 32, z: 12, room: 'Galería' }, { g: 0, x: 36.2, z: 2, room: 'Estudio' },
    { g: 1, x: 16.6, z: 15.8, room: 'Biblioteca' }, { g: 1, x: 16.6, z: 38, room: 'Invernadero' }, { g: 1, x: 12.2, z: 44.2, room: 'Capilla' },
    { g: 2, x: 52.2, z: 26.2, room: 'Cocina' }, { g: 2, x: 52.2, z: 40, room: 'Dormitorio' }, { g: 2, x: 56, z: 56, room: 'Comedor' },
    { g: 3, x: 52.2, z: 12, room: 'Cuarto Eléctrico' }, { g: 3, x: 40, z: 56.4, room: 'Vestíbulo' },
  ],
  SECURITY: { x: 41.3, z: 2.05, ry: Math.PI, room: 'Estudio', desk: { x: 41.3, z: .65, ry: 0 }, name: 'Vigilancia' },
  RACK: { x: 54, z: .6, ry: 0, room: 'Cuarto Eléctrico' },
  CAMS: [
    { name: 'Salón de Baile', x: 22.5, z: 18.5, look: [34, 28] }, { name: 'Pasillo Norte', x: 18.4, z: 14.4, look: [40, 16.5] },
    { name: 'Pasillo Sur', x: 49.6, z: 41.6, look: [26, 39.5] }, { name: 'Vestíbulo', x: 26.4, z: 57.6, look: [34, 47] },
    { name: 'Cocina', x: 50.4, z: 14.4, look: [62, 24] }, { name: 'Biblioteca', x: 17.6, z: 14.4, look: [6, 24] },
    { name: 'Galería', x: 33.6, z: .4, look: [23, 10] }, { name: 'Dormitorio', x: 67.6, z: 41.6, look: [56, 31] },
  ],
  CLOSETS: [
    { x: 13.8, z: 13.47, ry: 3.1416, room: 'Bodega' }, { x: 17.48, z: 19.3, ry: -1.5708, room: 'Biblioteca' }, { x: 63.05, z: 41.48, ry: 3.1416, room: 'Dormitorio' },
    { x: 64.05, z: 27.48, ry: 3.1416, room: 'Cocina' }, { x: 36.3, z: 57.48, ry: 3.1416, room: 'Vestíbulo' }, { x: 28.55, z: 13.47, ry: 3.1416, room: 'Galería' },
    { x: 52.55, z: 57.48, ry: 3.1416, room: 'Comedor' },
  ], closetKind: 'armario',
  menuCam: { x: 34, z: 28, r: 7, y: 2.1 },
};

// ------------------------------- HOSPITAL -------------------------------
const HW = ['#c9cbbd', '#5f7a6a']; // pared de azulejos (arriba / abajo)
const HOSPITAL = {
  id: 'hospital', name: 'Hospital Psiquiátrico', desc: 'Un manicomio abandonado desde 1962. Las luces aún parpadean.', W: 72, H: 48, WALL_H: 3.3, sky: false, rainOut: true,
  ROOMS: [
    { id: 'recepcion', name: 'Recepción', rects: [[0, 6, 14, 20]], floor: 'linoleum', wall: 'tile', tile: HW, amb: ['zumbido', 'lluvia'] },
    { id: 'celdas', name: 'Celdas Acolchadas', rects: [[14, 4, 30, 20]], floor: 'linoleum', wall: 'padded', amb: ['zumbido'] },
    { id: 'quirofano', name: 'Quirófano', rects: [[30, 4, 44, 20]], floor: 'tilesG', wall: 'tile', tile: ['#b9c9c2', '#3f6a5f'], amb: ['zumbido', 'goteo'] },
    { id: 'farmacia', name: 'Farmacia', rects: [[44, 8, 56, 20]], floor: 'linoleum', wall: 'tile', tile: HW, amb: ['zumbido'] },
    { id: 'rayos', name: 'Rayos X', rects: [[56, 4, 72, 20]], floor: 'linoleum', wall: 'tile', tile: ['#bfc3c8', '#45505e'], amb: ['zumbido'] },
    { id: 'pasillo', name: 'Pasillo Principal', rects: [[0, 20, 72, 26]], floor: 'linoleum', wall: 'tile', tile: HW, corridor: true, amb: ['zumbido', 'viento'] },
    { id: 'morgue', name: 'Morgue', rects: [[0, 26, 14, 42]], floor: 'tilesW', wall: 'tile', tile: ['#a9b3b0', '#4c5552'], amb: ['goteo', 'zumbido'] },
    { id: 'duchas', name: 'Duchas', rects: [[14, 26, 28, 38]], floor: 'tilesW', wall: 'tile', tile: ['#c4d0cf', '#6b8c8a'], amb: ['goteo'] },
    { id: 'comun', name: 'Sala Común', rects: [[28, 26, 44, 42]], floor: 'linoleum', wall: 'tile', tile: ['#c8b9a0', '#7a5a40'], meeting: true, amb: ['lluvia', 'reloj'] },
    { id: 'direccion', name: 'Dirección', rects: [[44, 26, 58, 38]], floor: 'wood', paper: ['#2a2620', 'rgba(200,180,140,.08)'], amb: ['reloj', 'lluvia'] },
    { id: 'calderas', name: 'Sala de Calderas', rects: [[58, 26, 72, 42]], floor: 'metal', wall: 'brick', amb: ['caldera', 'zumbido'] },
    { id: 'pabellon', name: 'Pabellón', rects: [[14, 38, 28, 48]], floor: 'linoleum', wall: 'tile', tile: HW, amb: ['viento', 'lluvia'] },
    { id: 'infantil', name: 'Pabellón Infantil', rects: [[44, 38, 58, 48]], floor: 'linoleum', wall: 'tile', tile: ['#d8c8c8', '#8a6a7a'], amb: ['viento'] },
  ],
  DOORS: [
    ['z', 20, 5, 9], ['z', 20, 20, 24], ['z', 20, 35, 39], ['z', 20, 48, 52], ['z', 20, 62, 66],
    ['z', 26, 5, 9], ['z', 26, 19, 23], ['z', 26, 30, 33], ['z', 26, 39, 42], ['z', 26, 49, 53], ['z', 26, 63, 67],
    ['z', 38, 19, 23], ['z', 38, 49, 53], ['x', 28, 38, 41], ['x', 44, 38, 41],
    ['x', 30, 8, 11], ['x', 44, 12, 15], ['x', 14, 10, 13], ['x', 56, 12, 15], ['x', 14, 30, 33], ['x', 58, 30, 33],
  ],
  TASKS: {
    expedientes: { name: 'Ordenar los expedientes', type: 'arrastrar', x: 1.3, z: 12, look: [0, 12], theme: 'expedientes' },
    centralita: { name: 'Reparar la centralita', type: 'cables', x: 12.7, z: 16.5, look: [14, 16.5] },
    celdas: { name: 'Revisar las celdas', type: 'secuencia', x: 22, z: 5.3, look: [22, 4] },
    esterilizar: { name: 'Esterilizar el instrumental', type: 'mantener', x: 37, z: 5.3, look: [37, 4], theme: 'estufa' },
    lampara: { name: 'Reparar la lámpara quirúrgica', type: 'cables', x: 42.7, z: 16, look: [44, 16] },
    medicinas: { name: 'Clasificar las medicinas', type: 'arrastrar', x: 50, z: 9.3, look: [50, 8], theme: 'frascos' },
    radiografia: { name: 'Revelar la radiografía', type: 'limpiar', x: 64, z: 5.3, look: [64, 4], theme: 'radiografia' },
    cajones: { name: 'Etiquetar los cajones', type: 'secuencia', x: 1.3, z: 34, look: [0, 34] },
    llaves: { name: 'Cerrar las llaves de agua', type: 'mantener', x: 26.7, z: 31, look: [28, 31], theme: 'reloj' },
    espejo: { name: 'Limpiar el espejo', type: 'limpiar', x: 15.3, z: 27.6, look: [14, 27.6], theme: 'espejo' },
    piano: { name: 'Tocar el piano viejo', type: 'simon', x: 33, z: 40.6, look: [33, 42] },
    tele: { name: 'Arreglar el televisor', type: 'cables', x: 42.7, z: 30, look: [44, 30] },
    caja: { name: 'Abrir la caja fuerte', type: 'codigo', x: 45.9, z: 30, look: [44, 30] },
    calderaCables: { name: 'Reparar el cableado', type: 'cables', x: 70.7, z: 38, look: [72, 38] },
    lamparasP: { name: 'Encender las lámparas de aceite', type: 'velas', x: 15.3, z: 44, look: [14, 44] },
    cajaMusica: { name: 'Dar cuerda a la caja de música', type: 'mantener', x: 51, z: 46.7, look: [51, 48], theme: 'reloj' },
    fluorescente: { name: 'Cambiar el fluorescente', type: 'cables', x: 12, z: 25.3, look: [12, 26] },
  },
  BELL: { x: 36, z: 34 }, TABLE_R: 2.2, SEAT_R: 3.3, bellName: 'el timbre de enfermería',
  FUSE: { x: 70.7, z: 30, look: [72, 30], room: 'Sala de Calderas' },
  FIRE: { room: 'Quirófano', pts: [{ x: 33, z: 8 }, { x: 41, z: 17 }] },
  VENTS: [
    { g: 0, x: 2, z: 18, room: 'Recepción' }, { g: 0, x: 2, z: 28.5, room: 'Morgue' }, { g: 0, x: 16.5, z: 46.5, room: 'Pabellón' },
    { g: 1, x: 28.5, z: 6, room: 'Celdas' }, { g: 1, x: 31.5, z: 18.5, room: 'Quirófano' }, { g: 1, x: 26.5, z: 36.5, room: 'Duchas' },
    { g: 2, x: 54.5, z: 18.5, room: 'Farmacia' }, { g: 2, x: 56.5, z: 36.5, room: 'Dirección' }, { g: 2, x: 56.5, z: 46.5, room: 'Pabellón Infantil' },
    { g: 3, x: 70.5, z: 6, room: 'Rayos X' }, { g: 3, x: 70.5, z: 40.5, room: 'Sala de Calderas' },
  ],
  SECURITY: { x: 47.3, z: 36.0, ry: 0, room: 'Dirección', desk: { x: 47.3, z: 37.35, ry: 3.1416 }, name: 'Sala de Seguridad' },
  RACK: { x: 60.5, z: .6 + 26, ry: 0, room: 'Sala de Calderas' },
  CAMS: [
    { name: 'Pasillo Oeste', x: .4, z: 20.4, look: [36, 24] }, { name: 'Pasillo Este', x: 71.6, z: 25.6, look: [36, 22] },
    { name: 'Celdas', x: 14.4, z: 4.4, look: [24, 16] }, { name: 'Quirófano', x: 43.6, z: 4.4, look: [34, 15] },
    { name: 'Morgue', x: 13.6, z: 26.4, look: [4, 36] }, { name: 'Sala Común', x: 28.4, z: 26.4, look: [38, 36] },
    { name: 'Calderas', x: 71.6, z: 41.6, look: [62, 30] }, { name: 'Pabellón Infantil', x: 57.6, z: 47.6, look: [48, 40] },
  ],
  CLOSETS: [
    { x: 8.55, z: 41.48, ry: 3.1416, room: 'Morgue' }, { x: 27.55, z: 19.48, ry: 3.1416, room: 'Celdas' }, { x: 44.52, z: 16.55, ry: 1.5708, room: 'Farmacia' },
    { x: 18.8, z: 37.48, ry: 3.1416, room: 'Duchas' }, { x: 20.8, z: 47.48, ry: 3.1416, room: 'Pabellón' }, { x: 53.8, z: 47.48, ry: 3.1416, room: 'Pabellón Infantil' },
    { x: 9.55, z: 19.48, ry: 3.1416, room: 'Recepción' },
  ], closetKind: 'taquilla',
  menuCam: { x: 36, z: 34, r: 5.6, y: 2 },
};

// ------------------------------- CIRCO -------------------------------
const CIRCO = {
  id: 'circo', name: 'Circo Abandonado', desc: 'El circo cerró una noche y nadie volvió a salir.', W: 70, H: 60, WALL_H: 3.4, sky: true, rainOut: false,
  ROOMS: [
    { id: 'carpa', name: 'Carpa Principal', rects: [[22, 18, 48, 42]], floor: 'sawdust', wall: 'tent', meeting: true, H: 7, amb: ['feria'] },
    { id: 'feria', name: 'Feria', rects: [[16, 12, 54, 18], [16, 42, 54, 48], [16, 18, 22, 42], [48, 18, 54, 42]], floor: 'dirt', open: true, corridor: true, amb: ['viento', 'feria'] },
    { id: 'carrusel', name: 'Carrusel', rects: [[0, 0, 16, 20]], floor: 'dirt', open: true, amb: ['viento', 'feria'] },
    { id: 'espejos', name: 'Casa de Espejos', rects: [[0, 20, 16, 36]], floor: 'checker', wall: 'mirror', amb: ['zumbido'] },
    { id: 'jaulas', name: 'Jaulas', rects: [[0, 36, 16, 52]], floor: 'hay', open: true, amb: ['viento'] },
    { id: 'noria', name: 'Noria', rects: [[16, 0, 36, 12]], floor: 'dirt', open: true, amb: ['viento'] },
    { id: 'taquilla', name: 'Taquilla', rects: [[36, 0, 54, 12]], floor: 'wood2', wall: 'wood', amb: ['viento'] },
    { id: 'comida', name: 'Puesto de Comida', rects: [[54, 0, 70, 18]], floor: 'dirt', open: true, amb: ['viento', 'feria'] },
    { id: 'camerinos', name: 'Camerinos', rects: [[54, 18, 70, 34]], floor: 'wood', wall: 'wood', amb: ['reloj'] },
    { id: 'terror', name: 'Casa del Terror', rects: [[54, 34, 70, 52]], floor: 'stone', wall: 'brick', amb: ['zumbido', 'goteo'] },
    { id: 'caravanas', name: 'Caravanas', rects: [[16, 48, 36, 60]], floor: 'dirt', open: true, amb: ['viento'] },
    { id: 'generador', name: 'Generador', rects: [[36, 48, 54, 60]], floor: 'metal', wall: 'wood', amb: ['caldera', 'zumbido'] },
  ],
  DOORS: [
    ['z', 18, 33, 37], ['z', 42, 33, 37], ['x', 22, 28, 32], ['x', 48, 28, 32],
    ['z', 20, 6, 10], ['z', 36, 6, 10], ['x', 16, 26, 30],
    ['z', 12, 43, 47], ['x', 36, 4, 8], ['x', 54, 4, 8],
    ['x', 54, 24, 28], ['z', 18, 60, 64], ['z', 34, 60, 64], ['x', 54, 43, 47],
    ['z', 48, 43, 47], ['x', 36, 52, 56],
  ],
  TASKS: {
    cuerdaCarrusel: { name: 'Dar cuerda al carrusel', type: 'mantener', x: 8, z: 15.4, look: [8, 10], theme: 'reloj' },
    lucesCarrusel: { name: 'Reparar las luces del carrusel', type: 'cables', x: 1.4, z: 3, look: [0, 3] },
    espejos: { name: 'Limpiar los espejos', type: 'limpiar', x: 1.3, z: 31, look: [0, 31], theme: 'espejo' },
    alimentar: { name: 'Alimentar a los animales', type: 'regar', x: 4.6, z: 44, look: [2, 44], theme: 'comida' },
    noria: { name: 'Encender la noria', type: 'mantener', x: 26, z: 10.2, look: [26, 6], theme: 'estufa' },
    boletos: { name: 'Contar los boletos', type: 'secuencia', x: 45, z: 1.4, look: [45, 0] },
    palomitas: { name: 'Hacer palomitas', type: 'mantener', x: 62, z: 8.4, look: [62, 7], theme: 'estufa' },
    dulces: { name: 'Ordenar los dulces', type: 'arrastrar', x: 68.6, z: 13, look: [70, 13], theme: 'dulces' },
    maquillaje: { name: 'Limpiar el espejo del camerino', type: 'limpiar', x: 68.7, z: 27, look: [70, 27], theme: 'espejo' },
    sustos: { name: 'Reparar los sustos mecánicos', type: 'cables', x: 68.7, z: 44, look: [70, 44] },
    faroles: { name: 'Encender los faroles', type: 'velas', x: 26, z: 58.4, look: [26, 60] },
    combustible: { name: 'Cargar combustible', type: 'mantener', x: 39, z: 49.7, look: [39, 48.5], theme: 'reloj' },
    organo: { name: 'Tocar el órgano del circo', type: 'simon', x: 45.2, z: 40, look: [46.7, 41.2], theme: 'organo' },
    trapecio: { name: 'Ajustar el trapecio', type: 'codigo', x: 24.6, z: 19.6, look: [23.6, 18.4] },
    guirnaldas: { name: 'Reparar las guirnaldas', type: 'cables', x: 17.2, z: 23, look: [16, 23] },
  },
  BELL: { x: 35, z: 30 }, TABLE_R: 2.4, SEAT_R: 3.6, bellName: 'la campana del presentador',
  FUSE: { x: 45, z: 58.8, look: [45, 60], room: 'Generador' },
  FIRE: { room: 'Puesto de Comida', pts: [{ x: 58, z: 4.5 }, { x: 66.5, z: 15 }] },
  VENTS: [
    { g: 0, x: 2, z: 2, room: 'Carrusel' }, { g: 0, x: 14, z: 34, room: 'Casa de Espejos' }, { g: 0, x: 2, z: 50, room: 'Jaulas' },
    { g: 1, x: 18, z: 2, room: 'Noria' }, { g: 1, x: 52, z: 2, room: 'Taquilla' }, { g: 1, x: 68, z: 20, room: 'Camerinos' },
    { g: 2, x: 68, z: 2, room: 'Puesto de Comida' }, { g: 2, x: 68, z: 50, room: 'Casa del Terror' },
    { g: 3, x: 18, z: 58, room: 'Caravanas' }, { g: 3, x: 38, z: 58, room: 'Generador' },
  ],
  SECURITY: { x: 39.3, z: 2.05, ry: Math.PI, room: 'Taquilla', desk: { x: 39.3, z: .65, ry: 0 }, name: 'Caseta de Seguridad' },
  RACK: { x: 49, z: 48.6, ry: 0, room: 'Generador' },
  CAMS: [
    { name: 'Carpa', x: 22.5, z: 18.5, look: [35, 30], y: 4.2 }, { name: 'Feria Norte', x: 16.4, z: 12.4, look: [40, 16], pole: true },
    { name: 'Carrusel', x: 15.6, z: 19.6, look: [6, 8], pole: true }, { name: 'Casa de Espejos', x: .4, z: 20.4, look: [10, 30] },
    { name: 'Jaulas', x: 15.6, z: 36.6, look: [6, 46], pole: true }, { name: 'Puesto de Comida', x: 54.4, z: 17.6, look: [62, 8], pole: true },
    { name: 'Camerinos', x: 69.6, z: 18.4, look: [60, 28] }, { name: 'Casa del Terror', x: 54.4, z: 51.6, look: [62, 42] },
  ],
  CLOSETS: [
    { x: 54.52, z: 19.8, ry: 1.5708, room: 'Camerinos' }, { x: 54.52, z: 36.55, ry: 1.5708, room: 'Casa del Terror' }, { x: 12.05, z: 35.48, ry: 3.1416, room: 'Casa de Espejos' },
    { x: 42.8, z: 11.47, ry: 3.1416, room: 'Taquilla' }, { x: 22.55, z: 59.48, ry: 3.1416, room: 'Caravanas', kind: 'baul' }, { x: 12.3, z: 51.48, ry: 3.1416, room: 'Jaulas', kind: 'baul' },
  ], closetKind: 'armario',
  menuCam: { x: 35, z: 30, r: 8, y: 2.6 },
};

export const MAPS = { mansion: MANSION, hospital: HOSPITAL, circo: CIRCO };
export const MAP_LIST = [MANSION, HOSPITAL, CIRCO];
// Mesa para cambiar las pilas del farol + sitios donde aparecen pilas (calculados para que no choquen con nada)
const BATT_DATA = {"mansion":{"station":{"x":6.1,"z":13.4,"ry":3.141592653589793,"room":"Bodega"},"batt":[{"x":15.82,"z":4.43},{"x":12.72,"z":7.4},{"x":28.62,"z":8.66},{"x":28.81,"z":1.56},{"x":41.54,"z":12.15},{"x":44.68,"z":8.75},{"x":65.67,"z":11.98},{"x":56.33,"z":11.11},{"x":3.37,"z":18.53},{"x":5.68,"z":26.33},{"x":5.33,"z":35.74},{"x":1.79,"z":33.36},{"x":61.66,"z":26.18},{"x":53.58,"z":19.85},{"x":56.8,"z":34.07},{"x":65.59,"z":34.49},{"x":48.3,"z":30.45},{"x":20.01,"z":31.44},{"x":36.62,"z":39.67},{"x":31.59,"z":33.36},{"x":31.93,"z":21.7},{"x":25.05,"z":46.02},{"x":12.95,"z":49.39},{"x":28.86,"z":55.99},{"x":37.71,"z":46.81},{"x":46.43,"z":43.98},{"x":51.66,"z":46.19}]},"hospital":{"station":{"x":19.1,"z":47.4,"ry":3.141592653589793,"room":"Pabell\u00f3n"},"batt":[{"x":6.87,"z":15.29},{"x":11.66,"z":9.77},{"x":14.94,"z":17.86},{"x":17.87,"z":12.91},{"x":40.29,"z":14.85},{"x":42.11,"z":6.76},{"x":54.01,"z":9.28},{"x":52.7,"z":13.18},{"x":67.23,"z":17.43},{"x":60.23,"z":10.65},{"x":40.13,"z":22.38},{"x":52.49,"z":22.31},{"x":30.58,"z":21.73},{"x":11.54,"z":39.94},{"x":8.77,"z":28.82},{"x":21.7,"z":34.77},{"x":20.78,"z":28.81},{"x":31.26,"z":36.31},{"x":39.87,"z":38.58},{"x":56,"z":33.85},{"x":45.21,"z":34.67},{"x":67.73,"z":39.65},{"x":61.37,"z":36.48},{"x":23.12,"z":45.25},{"x":19.98,"z":39.4},{"x":56.19,"z":43.07},{"x":47.46,"z":43.84}]},"circo":{"station":{"x":55.6,"z":33.4,"ry":3.141592653589793,"room":"Camerinos"},"batt":[{"x":24.79,"z":24.95},{"x":41.71,"z":35.86},{"x":47.85,"z":46.94},{"x":51.68,"z":31.6},{"x":31.63,"z":44.99},{"x":9.89,"z":14.17},{"x":12.9,"z":18.89},{"x":7.82,"z":34.49},{"x":5.98,"z":22.02},{"x":13.43,"z":46.96},{"x":4.28,"z":48.24},{"x":33.56,"z":9.06},{"x":29.85,"z":6.37},{"x":41.28,"z":7.9},{"x":43.3,"z":2.81},{"x":58.19,"z":15.46},{"x":56.55,"z":5.88},{"x":55.21,"z":28.74},{"x":57.36,"z":21.91},{"x":64.84,"z":37.74},{"x":63.3,"z":47.07},{"x":22.93,"z":56.19},{"x":26.87,"z":54.9},{"x":48.28,"z":56.38},{"x":40.54,"z":54.83}]}};
for (const m of [MANSION, HOSPITAL, CIRCO]) { m.STATION = BATT_DATA[m.id].station; m.BATT = BATT_DATA[m.id].batt; }
for (const m of MAP_LIST) {
  m.VENTS.forEach((v, i) => v.id = i);
  m.idx = new Int16Array(m.W * m.H).fill(-1);
  m.ROOMS.forEach((r, i) => r.rects.forEach(([x0, z0, x1, z1]) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) m.idx[z * m.W + x] = i; }));
}
// Mapa actual (el cliente lo cambia al empezar la partida)
export let MAP = MANSION;
export function setMap(id) { MAP = MAPS[id] || MANSION; return MAP; }

export const cellRoom = (i, j, m = MAP) => (i < 0 || j < 0 || i >= m.W || j >= m.H) ? -1 : m.idx[j * m.W + i];
export function roomAt(x, z, m = MAP) { const i = cellRoom(Math.floor(x), Math.floor(z), m); return i < 0 ? null : m.ROOMS[i]; }
export const isDoor = (axis, at, k, m = MAP) => m.DOORS.some(([a, t, f, to]) => a === axis && t === at && k >= f && k < to);
export const isOpen = (ri, m = MAP) => ri >= 0 && !!m.ROOMS[ri].open;

// Segmentos de pared: {axis, at, from, to, a, b, kind}
// kind: 'wall' (pared completa) · 'fence' (valla exterior al aire libre) — entre dos zonas abiertas no hay pared
export function buildWalls(m = MAP) {
  const out = [];
  const kindOf = (a, b) => { if (a === b) return null; const oa = a < 0 || isOpen(a, m), ob = b < 0 || isOpen(b, m); if (oa && ob) return (a < 0 || b < 0) ? 'fence' : null; return 'wall'; };
  const scan = (axis) => {
    const N = axis === 'x' ? m.W : m.H, L = axis === 'x' ? m.H : m.W;
    for (let i = 0; i <= N; i++) { let run = null;
      for (let j = 0; j <= L; j++) {
        let a = -1, b = -1, kind = null;
        if (j < L) { a = axis === 'x' ? cellRoom(i - 1, j, m) : cellRoom(j, i - 1, m); b = axis === 'x' ? cellRoom(i, j, m) : cellRoom(j, i, m); kind = kindOf(a, b); if (kind && isDoor(axis, i, j, m)) kind = null; }
        const key = kind ? a + ',' + b + kind : null;
        if (run && run.key !== key) { out.push({ axis, at: i, from: run.s, to: j, a: run.a, b: run.b, kind: run.kind }); run = null; }
        if (kind && !run) run = { key, s: j, a, b, kind };
      } }
  };
  scan('x'); scan('z');
  return out;
}
// Asientos alrededor de la mesa de reuniones
// misiones en pareja: necesitan a otro jugador al lado (≈1 de cada 5 misiones de cada mapa)
export const pairTask = (m, id) => (m.PAIR ||= Object.keys(m.TASKS).filter((_, i) => i % 5 === 2)).includes(id);
export const seat = (i, n, m = MAP) => { const a = i / Math.max(n, 1) * Math.PI * 2 - Math.PI / 2; return { x: m.BELL.x + Math.cos(a) * m.SEAT_R, z: m.BELL.z + Math.sin(a) * m.SEAT_R, ry: Math.atan2(-Math.cos(a), -Math.sin(a)) }; };
// Habitaciones de cada puerta (para el sabotaje de cerrar puertas)
export function doorRooms(d, m = MAP) { const [axis, at, a, b] = d, k = Math.floor((a + b) / 2); return axis === 'x' ? [cellRoom(at - 1, k, m), cellRoom(at, k, m)] : [cellRoom(k, at - 1, m), cellRoom(k, at, m)]; }

// Sala de espera (jardín con portón), aparte de los mapas
export const LOBBY = { x0: 200, z0: 0, x1: 220, z1: 18, spawn: { x: 210, z: 7 }, book: { x: 204.5, z: 2.2 }, board: { x: 215.5, z: 2.2 }, fountain: { x: 210, z: 11.5, r: 1.7 } };
