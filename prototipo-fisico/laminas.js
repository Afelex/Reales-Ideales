(() => {
  'use strict';

  const { CELLS, ROSTER, STARS } = window.RealesIdeales;
  const target = document.querySelector('#sheets');
  const size = { width: 210, height: 297 };
  const faction = {
    I: { name: 'Idealistas', dark: '#213e5b', light: '#6285a4', portrait: 'idealista' },
    R: { name: 'Realistas', dark: '#702d28', light: '#b55743', portrait: 'realista' },
    N: { dark: '#3c4c30', light: '#87915d' },
  };
  const bodies = {
    I: { cuy: 'cuy-idealista-cuerpo', gallo: 'gallo', gato: 'gato-idealista', guacamayo: 'guacamayo',
      llama: 'llama-idealista', mono: 'mono', rana: 'rana', tigrillo: 'tigrillo-idealista' },
    R: { cuy: 'cuy-realista', gallo: 'gallo', gato: 'gato-realista', guacamayo: 'guacamayo',
      llama: 'llama', mono: 'mono', rana: 'rana', tigrillo: 'tigrillo-realista' },
  };
  const pieces = ['I', 'R'].flatMap(side => [
    ...ROSTER[side].map(animal => ({ side, animal })),
    { side, animal: 'cañón' },
    { side, animal: 'cañón' },
  ]);

  function sheet(id, title, markup) {
    target.insertAdjacentHTML('beforeend', `
      <section id="${id}" class="sheet" aria-labelledby="${id}-title">
        <h2 id="${id}-title">${title}</h2>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size.width} ${size.height}"
          width="${size.width}mm" height="${size.height}mm" role="img" aria-labelledby="${id}-svg-title">
          <title id="${id}-svg-title">${title}</title>
          ${markup}
        </svg>
      </section>`);
  }

  function star(radius, inner = radius * .45) {
    return Array.from({ length: 10 }, (_, index) => {
      const angle = index * Math.PI / 5 - Math.PI / 2;
      const r = index % 2 ? inner : radius;
      return `${r * Math.cos(angle)},${r * Math.sin(angle)}`;
    }).join(' ');
  }

  function scale(y, note) {
    return `<g fill="#2c2922" font-family="sans-serif" font-size="3">
      <path d="M 10 ${y} h 50 m -50 -1.5 v 3 m 50 -3 v 3" stroke="#2c2922" stroke-width=".3" fill="none"/>
      <text x="62" y="${y + 1}">50 mm · ${note}</text>
    </g>`;
  }

  function board() {
    const width = 205;
    const height = 270;
    const diameter = 48;
    const betweenFlats = diameter * Math.sqrt(3) / 2;
    const left = (size.width - width) / 2;
    const top = (size.height - height) / 2;
    const points = radius => Array.from({ length: 6 }, (_, index) => {
      const angle = index * Math.PI / 3;
      return [radius * Math.cos(angle), radius * Math.sin(angle)];
    });
    const polygon = radius => points(radius).map(point => point.join(',')).join(' ');
    const colorsByZone = { I: ['#466985', '#3f5e79'], N: ['#66724d', '#5b6946'], R: ['#984e41', '#8d4438'] };
    const bevels = points(24).map(([x, y], i, all) => {
      const [nextX, nextY] = all[(i + 1) % all.length];
      return `<polygon points="${x},${y} ${nextX},${nextY} ${nextX * .91},${nextY * .91} ${x * .91},${y * .91}"
        fill="${i >= 3 ? '#f2e2be' : '#181b17'}" opacity="${i >= 3 ? '.21' : '.44'}"/>`;
    }).join('');
    const texture = Array.from({ length: 105 }, (_, i) => {
      const x = (i * 71 % 113) / 2 - 28;
      const y = (i * 29 % 97) / 2 - 24;
      if (Math.abs(y) > 17 || Math.abs(x) > 20 - Math.abs(y) / Math.sqrt(3)) return '';
      const opacity = (i % 5 + 2) / 38;
      return `<ellipse cx="${x}" cy="${y}" rx="${.24 + i % 4 * .19}" ry="${.13 + i % 3 * .16}"
        fill="${i % 2 ? '#ebe4cf' : '#151a16'}" opacity="${opacity}"/>`;
    }).join('');
    const stars = new Set([...STARS.I, ...STARS.R]);
    const cells = Object.values(CELLS).map(cell => {
      const x = size.width / 2 + (cell.col - 2) * diameter * .75;
      const y = size.height / 2 + (cell.row - 6) * betweenFlats / 2;
      const color = colorsByZone[cell.zone][(cell.col + cell.row) % 2];
      return `<g data-cell="${cell.id}" data-zone="${cell.zone}" transform="translate(${x} ${y})">
        <polygon points="${polygon(24)}" fill="${color}"/>
        <use href="#grain" transform="rotate(${(cell.col * 3 + cell.row) * 60})"
          clip-path="url(#tile-faces)"/>
        <use href="#bevels"/>
        <polygon points="${polygon(24)}" fill="none" stroke="#292922" stroke-width=".48"/>
        ${stars.has(cell.id) ? `<polygon class="rescue" points="${star(5.2)}" fill="#efc05c"
          stroke="#513b26" stroke-width=".55"/>` : ''}
      </g>`;
    }).join('');
    const corners = [
      [left + 4, top + 4, 1, 1], [left + width - 4, top + 4, -1, 1],
      [left + 4, top + height - 4, 1, -1], [left + width - 4, top + height - 4, -1, -1],
    ].map(([x, y, sx, sy]) => `<use href="#corner" transform="translate(${x} ${y}) scale(${sx} ${sy})"/>`).join('');
    return `<defs>
      <clipPath id="tile-faces"><polygon points="${polygon(22)}"/></clipPath>
      <g id="grain">${texture}</g><g id="bevels">${bevels}</g>
      <path id="corner" d="M0 7 V0 H7 M2 7 V2 H7 M4 7 V4 H7" fill="none"
        stroke="#b89a64" stroke-width=".65"/>
    </defs>
    ${scale(8, 'Tablero plano · 205 × 270 mm')}
    <rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#33302a"/>
    <rect x="${left + 1}" y="${top + 1}" width="${width - 2}" height="${height - 2}"
      fill="none" stroke="#9c8056" stroke-width=".35"/>
    ${corners}${cells}`;
  }

  function registration() {
    return [[6, 14], [204, 14], [6, 282], [204, 282]].map(([x, y]) =>
      `<path d="M${x - 2} ${y}h4m-2 -2v4" stroke="#6c655c" stroke-width=".25" fill="none"/>`).join('');
  }

  function uprightSheet(back) {
    // El contorno simétrico permite repetir el corte y registrar frente y dorso.
    // La pestaña mide 10 mm de ancho y 1,5 mm de alto para la capa superior de la base.
    const outline = 'M-5 44H-11Q-16.5 44 -16.5 38V27Q-16.5 21 -13 17L-11 8Q-10 1 0 1Q10 1 11 8L13 17Q16.5 21 16.5 27V38Q16.5 44 11 44H5V45.5H-5Z';
    const prefix = back ? 'back' : 'front';
    const art = pieces.map(({ side, animal }, i) => {
      const colors = faction[side];
      const x = 37.5 + (back ? 3 - i % 4 : i % 4) * 45;
      const y = 21 + Math.floor(i / 4) * 51;
      const cannon = animal === 'cañón';
      const file = cannon
        ? `../assets/v014/canon${side === 'I' ? '-idealista' : ''}.webp`
        : back
          ? `../assets/clay/fichas/${colors.portrait}-${animal}.webp`
          : `../marketing/media/${bodies[side][animal]}.webp`;
      return `<g class="upright" data-faction="${side}" data-animal="${animal}" transform="translate(${x} ${y})">
        <path d="${outline}" fill="#f2e7cf" stroke="#44382b" stroke-width=".25"/>
        <g clip-path="url(#${prefix}-shape)">
          <path d="M-16.5 38H16.5V43.8H-16.5Z" fill="${colors.dark}"/>
          <image x="${cannon || back ? -12.5 : -11.5}" y="${cannon || back ? 8 : 3}"
            width="${cannon || back ? 25 : 23}" height="${cannon || back ? 29 : 35}"
            href="${file}" preserveAspectRatio="xMidYMax meet"/>
          <text x="0" y="42" text-anchor="middle" fill="#fff2d5" font-family="sans-serif"
            font-size="2.95" font-weight="700">${animal.toUpperCase()}</text>
        </g>
        <path d="M-5 44H5" fill="none" stroke="#ead5a0" stroke-width=".2"/>
      </g>`;
    }).join('');
    return `<defs><clipPath id="${prefix}-shape"><path d="${outline}"/></clipPath></defs>
      ${scale(8, back ? 'Dorsos a color' : 'Frentes a color')}${registration()}${art}`;
  }

  function bases(bottom) {
    const disks = pieces.map(({ side }, i) => {
      const colors = faction[side];
      const x = 37.5 + i % 4 * 45;
      const y = 40 + Math.floor(i / 4) * 44;
      return `<g class="base" data-faction="${side}" transform="translate(${x} ${y})">
        <circle r="17.5" fill="${colors.dark}" stroke="#312923" stroke-width=".25"/>
        <circle r="15.7" fill="none" stroke="${colors.light}" stroke-width=".55"/>
        ${bottom ? '' : '<rect class="slot" x="-5" y="-.75" width="10" height="1.5" fill="#fff" stroke="#2c2922" stroke-width=".2"/>'}
      </g>`;
    }).join('');
    const skills = bottom ? '' : ['I', 'R'].flatMap(side => ['FUEGO', 'RAYO', 'HIELO'].map(name => ({ side, name })))
      .map(({ side, name }, i) => `<g class="skill" transform="translate(${35 + i * 28} 261)">
        <circle r="11" fill="${faction[side].dark}" stroke="#312923" stroke-width=".25"/>
        <polygon points="${star(4.5)}" transform="translate(0 -2)" fill="#e8b763"/>
        <text y="6" text-anchor="middle" fill="#ffefd3" font-family="sans-serif"
          font-size="2.7" font-weight="700">${name}</text>
      </g>`).join('');
    return `${scale(8, bottom ? 'Bases inferiores · Ø35 mm' : 'Bases ranuradas · Ø35 mm')}${disks}${skills}`;
  }

  sheet('tablero', 'Tablero de 27 casillas', board());
  sheet('frentes', 'Frentes de las 20 fichas de pie', uprightSheet(false));
  sheet('dorsos', 'Dorsos de las 20 fichas de pie', uprightSheet(true));
  sheet('bases', 'Bases ranuradas y marcadores de habilidades', bases(false));
  sheet('soportes', 'Discos inferiores de las bases', bases(true));

  const printButton = document.querySelector('#print');
  // Espera las caras de las fichas antes de ofrecer imprimir.
  Promise.all([...new Set([...target.querySelectorAll('image')].map(img => img.getAttribute('href')))]
    .map(src => new Promise(resolve => {
      const probe = new Image();
      probe.onload = probe.onerror = resolve;
      probe.src = src;
    }))).then(() => { printButton.disabled = false; });
  printButton.addEventListener('click', () => window.print());
})();
