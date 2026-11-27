/**
 * Animal Art & Silhouette Graphics Module
 * Provides bespoke vector silhouettes and high-quality vibrant illustrations
 * for all 10 predefined Quest target animals.
 */

const FIGMA_ANIMAL_ASSETS = {
  iguana: 'iguana',
  'green iguana': 'iguana',
  goose: 'goose',
  swan: 'goose',
  angsa: 'goose',
  'angsa putih': 'goose',
  duck: 'duck',
  mallard: 'duck',
  bebek: 'duck',
  pigeon: 'pigeon',
  dove: 'pigeon',
  merpati: 'pigeon',
  'burung dara': 'pigeon',
  burung_dara: 'pigeon',
  peacock: 'peacock',
  merak: 'peacock',
  'green peacock': 'peacock',
  'white peacock': 'peacock',
  'merak hijau': 'peacock',
  'merak putih': 'peacock',
  merak_hijau: 'peacock',
  merak_putih: 'peacock',
  spotted_deer: 'spotted_deer',
  'spotted-deer': 'spotted_deer',
  'spotted deer': 'spotted_deer',
  'rusa tutul': 'spotted_deer',
  rusa_tutul: 'spotted_deer',
  chital: 'spotted_deer',
  'axis deer': 'spotted_deer',
  muntjac: 'spotted_deer',
  kijang: 'spotted_deer',
  deer: 'deer',
  rusa: 'deer',
  chicken: 'chicken',
  rooster: 'chicken',
  hen: 'chicken',
  ayam: 'chicken',
  'ayam jago': 'chicken',
  'ayam betina': 'chicken',
};

export function getAnimalSilhouette(animalId, size = 180) {
  const s = size;
  const id = (animalId || '').toLowerCase().replace(/^(art-|silhouette-)/, '').trim();

  const figmaKey = FIGMA_ANIMAL_ASSETS[id];
  if (figmaKey) {
    return `<img src="assets/images/silhouettes/${figmaKey}.png?v=20261122c" alt="Siluet ${figmaKey}" class="silhouette-figma-img" />`;
  }

  // Common wrapper styling: dark charcoal silhouette on clean yellow backdrop (fallback for SVG-only species)
  const wrap = (content) => `
    <svg width="${s}" height="${s}" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" class="silhouette-svg" aria-label="Siluet Hewan">
      <g filter="drop-shadow(0px 4px 6px rgba(0,0,0,0.22))">
        ${content}
      </g>
    </svg>
  `;

  switch (id) {
    // 1. RUSA (DEER) — majestic branching antlers, alert posture
    case 'deer':
    case 'rusa':
      return wrap(`
        <!-- Branching Antlers -->
        <path d="M68 44 C62 30 52 24 44 26 C46 32 50 36 58 40 C52 32 46 30 40 32 M92 44 C98 30 108 24 116 26 C114 32 110 36 102 40 C108 32 114 30 120 32" stroke="#212121" stroke-width="4" stroke-linecap="round"/>
        <!-- Head & Ears -->
        <ellipse cx="60" cy="48" rx="8" ry="4" fill="#212121" transform="rotate(-30 60 48)"/>
        <ellipse cx="100" cy="48" rx="8" ry="4" fill="#212121" transform="rotate(30 100 48)"/>
        <path d="M72 46 C72 40 88 40 88 46 L85 64 C85 68 75 68 75 64 Z" fill="#212121"/>
        <!-- Slender Neck & Torso -->
        <path d="M75 62 L66 84 C62 90 60 98 62 108 L66 138 H74 L72 112 L88 112 L86 138 H94 L98 106 C100 96 96 88 94 84 L85 62 Z" fill="#212121"/>
        <!-- White highlight hint on ear tip -->
        <circle cx="60" cy="46" r="1.5" fill="#58CC02"/>
      `);

    // 2. RUSA TUTUL (SPOTTED DEER / CHITAL) — slender deer with white spots
    case 'spotted_deer':
    case 'spotted-deer':
    case 'spotted deer':
    case 'rusa tutul':
    case 'rusa_tutul':
      return wrap(`
        <!-- Graceful Chital Antlers -->
        <path d="M70 42 C64 26 50 20 40 24 C44 30 52 34 60 38 M60 28 C52 22 42 22 36 28 M90 42 C96 26 110 20 120 24 C116 30 108 34 100 38 M100 28 C108 22 118 22 124 28" stroke="#212121" stroke-width="3.5" stroke-linecap="round"/>
        <!-- Ears -->
        <ellipse cx="62" cy="46" rx="7" ry="4" fill="#212121" transform="rotate(-35 62 46)"/>
        <ellipse cx="98" cy="46" rx="7" ry="4" fill="#212121" transform="rotate(35 98 46)"/>
        <!-- Head & Muzzle -->
        <path d="M72 44 C72 38 88 38 88 44 L86 64 C86 70 74 70 74 64 Z" fill="#212121"/>
        <!-- Graceful Neck & Body -->
        <path d="M75 64 L65 84 C60 92 58 102 60 112 L64 138 H72 L70 114 L90 114 L88 138 H96 L100 110 C102 98 98 88 95 84 L85 64 Z" fill="#212121"/>
        <!-- Distinctive Glowing Spots Cutout on Silhouette -->
        <circle cx="72" cy="94" r="2.5" fill="#D7FFB8"/>
        <circle cx="80" cy="90" r="2.5" fill="#D7FFB8"/>
        <circle cx="88" cy="94" r="2.5" fill="#D7FFB8"/>
        <circle cx="70" cy="102" r="2" fill="#D7FFB8"/>
        <circle cx="78" cy="100" r="2.5" fill="#D7FFB8"/>
        <circle cx="88" cy="102" r="2" fill="#D7FFB8"/>
        <circle cx="74" cy="108" r="1.8" fill="#D7FFB8"/>
        <circle cx="84" cy="108" r="1.8" fill="#D7FFB8"/>
      `);

    // 2. WALABI (WALLABY) — marsupial kangaroo posture, large feet, muscular tail
    case 'wallaby':
    case 'walabi':
      return wrap(`
        <!-- Tall Ears -->
        <ellipse cx="64" cy="38" rx="4" ry="12" fill="#212121" transform="rotate(-15 64 38)"/>
        <ellipse cx="76" cy="36" rx="4" ry="12" fill="#212121" transform="rotate(10 76 36)"/>
        <!-- Head & Muzzle -->
        <ellipse cx="74" cy="48" rx="10" ry="8" fill="#212121"/>
        <path d="M78 48 L90 52 C90 55 86 57 82 56 Z" fill="#212121"/>
        <!-- Upright Sloping Body & Pouch -->
        <path d="M68 54 C62 66 58 78 60 96 C62 110 72 120 86 122 C96 120 102 110 100 98 C96 82 82 66 74 54 Z" fill="#212121"/>
        <!-- Little folded forearms -->
        <path d="M84 76 L94 80 L92 84 L80 82" stroke="#212121" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Large Hind Leg & Long Foot -->
        <ellipse cx="88" cy="112" rx="16" ry="10" fill="#212121" transform="rotate(-15 88 112)"/>
        <path d="M80 120 L110 128 C112 128 112 132 108 132 L74 128 Z" fill="#212121"/>
        <!-- Long Thick Tail -->
        <path d="M60 104 C48 110 38 122 34 136 C38 136 50 128 66 118 Z" fill="#212121"/>
      `);

    // 3. ANGSA (GOOSE / SWAN) — tall graceful curved S-neck, large body, paddle feet
    case 'goose':
    case 'swan':
    case 'angsa':
    case 'angsa putih':
    case 'waterfowl':
    case 'goose_duck':
      return wrap(`
        <!-- Head & Bill -->
        <circle cx="94" cy="40" r="8" fill="#212121"/>
        <path d="M100 38 L116 42 L100 45 Z" fill="#212121"/>
        <!-- Long Elegant Curved S-Neck -->
        <path d="M92 44 C82 54 80 66 86 78 C90 85 90 92 84 98 L74 98 C80 88 80 78 76 68 C72 56 76 48 88 40 Z" fill="#212121"/>
        <!-- Large Swan/Goose Body -->
        <ellipse cx="66" cy="106" rx="28" ry="18" fill="#212121"/>
        <!-- Tail Feathers point up -->
        <path d="M40 100 L30 90 C30 96 36 104 42 108 Z" fill="#212121"/>
        <!-- Folded Wing -->
        <path d="M80 100 C72 96 54 96 46 106 C58 110 70 108 80 100 Z" fill="#151515"/>
        <!-- Paddle Leg & Webbed Foot -->
        <line x1="68" y1="122" x2="68" y2="134" stroke="#212121" stroke-width="4" stroke-linecap="round"/>
        <path d="M62 134 L76 134 L72 138 L58 138 Z" fill="#212121"/>
      `);

    // 4. BEBEK (DUCK) — compact plump body, short neck, broad flat duck bill
    case 'duck':
    case 'mallard':
    case 'bebek':
      return wrap(`
        <!-- Compact Round Head & Broad Flat Duck Bill -->
        <circle cx="92" cy="58" r="10" fill="#212121"/>
        <path d="M100 57 L120 60 C121 63 118 65 113 65 L99 63 Z" fill="#212121"/>
        <!-- Short Sturdy Neck -->
        <path d="M85 64 C82 72 80 78 78 84 L96 86 C98 78 97 70 94 64 Z" fill="#212121"/>
        <!-- Plump Horizontal Duck Body -->
        <ellipse cx="68" cy="96" rx="28" ry="17" fill="#212121"/>
        <!-- Upturned Duck Tail -->
        <path d="M42 90 L28 80 C30 88 35 95 42 100 Z" fill="#212121"/>
        <!-- Wing Accent -->
        <path d="M80 90 C70 88 54 90 48 98 C58 102 72 100 80 92" stroke="#D7FFB8" stroke-width="2" stroke-linecap="round" fill="none"/>
        <!-- Short Webbed Legs -->
        <line x1="62" y1="111" x2="60" y2="128" stroke="#212121" stroke-width="4" stroke-linecap="round"/>
        <path d="M54 128 L70 128 L66 133 L52 133 Z" fill="#212121"/>
        <line x1="76" y1="111" x2="76" y2="128" stroke="#212121" stroke-width="4" stroke-linecap="round"/>
        <path d="M70 128 L86 128 L82 133 L68 133 Z" fill="#212121"/>
      `);

    // 4. IGUANA — long lizard tail, spines on back, dewlap
    case 'iguana':
      return wrap(`
        <!-- Iguana Head & Eye ridge -->
        <path d="M50 82 L34 76 C32 82 36 90 44 92 Z" fill="#212121"/>
        <!-- Dewlap under chin -->
        <path d="M44 88 C40 96 46 102 52 96 Z" fill="#212121"/>
        <!-- Robust body on branch -->
        <ellipse cx="70" cy="84" rx="24" ry="12" fill="#212121" transform="rotate(-8 70 84)"/>
        <!-- Dorsal Crest Spines along back -->
        <path d="M48 76 L50 68 L54 75 L58 66 L62 75 L66 65 L70 75 L74 66 L78 76 L82 68 L86 78 L90 72 L94 80" stroke="#212121" stroke-width="3" stroke-linecap="round" fill="none"/>
        <!-- Claws / Foreleg -->
        <path d="M54 90 L50 108 L42 112" stroke="#212121" stroke-width="4.5" stroke-linecap="round"/>
        <!-- Rear Leg -->
        <path d="M84 88 L88 106 L96 112" stroke="#212121" stroke-width="4.5" stroke-linecap="round"/>
        <!-- Long Curling Whip Tail -->
        <path d="M92 84 C110 82 128 88 132 102 C134 116 120 126 106 126 C96 126 94 118 102 116 C112 116 122 110 118 102 C114 94 102 92 92 88" stroke="#212121" stroke-width="5" stroke-linecap="round" fill="none"/>
      `);

    // 5. MERAK (PEACOCK) — crest plume, arched body, magnificent fan-shaped tail
    case 'peacock':
    case 'merak':
    case 'green peacock':
    case 'white peacock':
    case 'merak hijau':
    case 'merak putih':
    case 'merak_hijau':
    case 'merak_putih':
      return wrap(`
        <!-- Regal Crown Crest -->
        <path d="M56 42 L52 30 M58 42 L60 28 M60 42 L68 32" stroke="#212121" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="52" cy="28" r="2.5" fill="#212121"/>
        <circle cx="60" cy="26" r="2.5" fill="#212121"/>
        <circle cx="68" cy="30" r="2.5" fill="#212121"/>
        <!-- Head & Neck -->
        <circle cx="58" cy="46" r="7" fill="#212121"/>
        <path d="M52 46 L44 48 L52 50 Z" fill="#212121"/>
        <path d="M56 50 C54 62 60 74 68 84 L76 80 C70 72 64 60 62 50 Z" fill="#212121"/>
        <!-- Body -->
        <ellipse cx="76" cy="90" rx="16" ry="12" fill="#212121"/>
        <!-- Magnificent Arched Fan Tail Feathers -->
        <path d="M84 86 C98 70 120 62 136 72 C146 84 144 104 130 118 C116 128 98 126 86 102 Z" fill="#212121"/>
        <!-- Tail eyes (openings) -->
        <circle cx="126" cy="80" r="3.5" fill="#D7FFB8"/>
        <circle cx="134" cy="94" r="3.5" fill="#D7FFB8"/>
        <circle cx="124" cy="110" r="3.5" fill="#D7FFB8"/>
        <!-- Perch Legs -->
        <line x1="72" y1="102" x2="70" y2="128" stroke="#212121" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="78" y1="102" x2="78" y2="128" stroke="#212121" stroke-width="3.5" stroke-linecap="round"/>
      `);

    // 6. BURUNG DARA / MERPATI (PIGEON / DOVE) — compact dove silhouette, round chest, perched
    case 'pigeon':
    case 'dove':
    case 'merpati':
    case 'burung dara':
    case 'burung_dara':
      return wrap(`
        <!-- Round Head & Small Beak -->
        <circle cx="94" cy="50" r="9" fill="#212121"/>
        <path d="M102 50 L112 52 L102 54 Z" fill="#212121"/>
        <!-- Plump Pigeon Chest & Body -->
        <path d="M90 56 C82 64 62 66 52 74 C44 82 40 96 46 108 L34 116 L48 116 C58 116 70 114 82 106 C96 96 102 82 98 68 Z" fill="#212121"/>
        <!-- Perched tail -->
        <path d="M46 108 L28 126 L38 126 L52 114 Z" fill="#212121"/>
        <!-- Wing Fold line -->
        <path d="M84 72 C74 74 60 84 56 98" stroke="#D7FFB8" stroke-width="2" stroke-linecap="round"/>
        <!-- Legs & Perch -->
        <line x1="68" y1="112" x2="64" y2="130" stroke="#212121" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="78" y1="110" x2="76" y2="130" stroke="#212121" stroke-width="3.5" stroke-linecap="round"/>
      `);

    // 7. AYAM (CHICKEN / ROOSTER / HEN) — proud comb, wattle, arched tail feathers
    case 'chicken':
    case 'rooster':
    case 'hen':
    case 'ayam':
    case 'ayam jago':
    case 'ayam betina':
      return wrap(`
        <!-- Distinctive Comb (Jengger) -->
        <path d="M88 38 C88 30 94 28 96 34 C99 28 105 29 105 36 C109 32 114 35 112 42 Z" fill="#212121"/>
        <!-- Head, Beak & Wattle (Pial) -->
        <circle cx="100" cy="48" r="10" fill="#212121"/>
        <path d="M109 46 L122 50 L109 53 Z" fill="#212121"/>
        <ellipse cx="107" cy="58" rx="4" ry="5.5" fill="#212121"/>
        <!-- Neck & Plump Chicken Body -->
        <path d="M93 52 C88 64 78 70 64 72 C52 74 44 84 48 98 C52 112 70 116 86 112 C102 108 110 92 106 72 C105 64 104 56 100 50 Z" fill="#212121"/>
        <!-- Arched Rooster Tail Feathers -->
        <path d="M52 80 C38 64 26 62 20 76 C28 74 36 78 44 88 Z" fill="#212121"/>
        <path d="M50 86 C34 74 22 76 18 90 C28 86 38 88 46 94 Z" fill="#212121"/>
        <path d="M50 92 C36 86 28 92 26 102 C34 98 42 98 50 98 Z" fill="#212121"/>
        <!-- Wing Accent -->
        <path d="M86 82 C74 82 62 88 60 100 C70 104 82 102 90 92" stroke="#D7FFB8" stroke-width="2" stroke-linecap="round" fill="none"/>
        <!-- Scratching Legs & Claws -->
        <line x1="72" y1="112" x2="68" y2="132" stroke="#212121" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M62 134 L68 132 L76 135 M68 132 L68 137" stroke="#212121" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="86" y1="110" x2="86" y2="132" stroke="#212121" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M80 134 L86 132 L94 135 M86 132 L86 137" stroke="#212121" stroke-width="2.5" stroke-linecap="round"/>
      `);

    // 7. KUDA (HORSE) — proud standing/running stallion, arched neck, flowing tail
    case 'horse':
    case 'kuda':
      return wrap(`
        <!-- Alert Ears -->
        <polygon points="56,36 60,26 64,36" fill="#212121"/>
        <polygon points="62,36 66,28 70,36" fill="#212121"/>
        <!-- Arched Head & Muzzle -->
        <path d="M58 36 L72 44 L68 56 L54 52 L50 42 Z" fill="#212121"/>
        <path d="M68 54 L78 60 L74 66 L66 60 Z" fill="#212121"/>
        <!-- Powerful Muscular Neck & Mane -->
        <path d="M50 42 C40 50 36 66 38 78 L54 82 C56 68 58 52 54 42 Z" fill="#212121"/>
        <!-- Mane Spikes -->
        <path d="M44 44 L38 42 L42 50 L34 50 L40 58 L32 60 L38 68" stroke="#212121" stroke-width="3" stroke-linecap="round"/>
        <!-- Broad Back & Body -->
        <path d="M52 78 C64 74 84 74 98 80 C110 84 116 94 112 108 L98 108 C86 106 66 108 52 98 Z" fill="#212121"/>
        <!-- Front Legs -->
        <line x1="56" y1="94" x2="52" y2="136" stroke="#212121" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="66" y1="94" x2="64" y2="136" stroke="#212121" stroke-width="4.5" stroke-linecap="round"/>
        <!-- Hind Legs -->
        <path d="M104 96 L108 116 L104 136" stroke="#212121" stroke-width="5" stroke-linecap="round" fill="none"/>
        <path d="M112 96 L118 116 L116 136" stroke="#212121" stroke-width="5" stroke-linecap="round" fill="none"/>
        <!-- Flowing Tail -->
        <path d="M114 84 C126 90 134 104 132 124 C126 122 122 110 114 102 Z" fill="#212121"/>
      `);

    // 8. KUCING (CAT) — pointed ears, sleek arching back, curling tail, whiskers
    case 'cat':
    case 'kucing':
      return wrap(`
        <!-- Pointed Triangular Ears -->
        <polygon points="56,48 64,30 72,46" fill="#212121"/>
        <polygon points="84,46 92,30 100,48" fill="#212121"/>
        <!-- Round Head -->
        <circle cx="78" cy="54" r="18" fill="#212121"/>
        <!-- Whiskers silhouette -->
        <line x1="60" y1="58" x2="44" y2="54" stroke="#212121" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="60" y1="62" x2="44" y2="64" stroke="#212121" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="96" y1="58" x2="112" y2="54" stroke="#212121" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="96" y1="62" x2="112" y2="64" stroke="#212121" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Arching Body sitting proudly -->
        <path d="M68 68 C60 78 58 92 60 116 L96 116 C98 94 94 78 86 68 Z" fill="#212121"/>
        <!-- Paws -->
        <ellipse cx="68" cy="118" rx="7" ry="5" fill="#212121"/>
        <ellipse cx="88" cy="118" rx="7" ry="5" fill="#212121"/>
        <!-- Elegant Curling Tail -->
        <path d="M94 112 C110 110 120 98 118 84 C116 72 106 72 108 78 C110 84 112 88 108 94 C104 100 98 104 94 112" stroke="#212121" stroke-width="6" stroke-linecap="round" fill="none"/>
      `);

    // 9. IKAN (FISH) — streamlined body, dorsal fin, caudal fin, tail
    case 'fish':
    case 'ikan':
      return wrap(`
        <!-- Dorsal Fin -->
        <path d="M72 58 C80 44 94 48 104 56 Z" fill="#212121"/>
        <!-- Streamlined Fish Body -->
        <path d="M38 80 C48 64 74 60 106 70 C116 74 126 80 126 80 C126 80 116 86 106 90 C74 100 48 96 38 80 Z" fill="#212121"/>
        <!-- Caudal Tail Fin -->
        <path d="M122 80 L140 60 C136 74 136 86 140 100 Z" fill="#212121"/>
        <!-- Ventral / Pectoral Fin -->
        <path d="M64 88 C70 100 80 104 84 94 Z" fill="#212121"/>
        <!-- Fish Eye Cutout -->
        <circle cx="54" cy="76" r="3" fill="#D7FFB8"/>
      `);

    // 10. ELANG JAWA (JAVAN HAWK-EAGLE) — distinctive tall crest plume, sharp hooked beak, raptor claws
    case 'javan_eagle':
    case 'eagle':
    case 'elang jawa':
    default:
      return wrap(`
        <!-- Distinctive 12cm Tall Head Crest Feather -->
        <path d="M74 42 C72 26 78 18 86 14 C82 22 80 30 80 42 Z" fill="#212121"/>
        <path d="M70 42 C68 32 72 24 76 20 C74 28 74 34 74 42 Z" fill="#212121"/>
        <!-- Fierce Raptor Head & Hooked Sharp Beak -->
        <circle cx="78" cy="48" r="11" fill="#212121"/>
        <path d="M84 46 L98 50 C98 56 92 60 88 58 L86 54 Z" fill="#212121"/>
        <circle cx="76" cy="46" r="2.5" fill="#D7FFB8"/>
        <!-- Broad Shoulders & Folded Wings -->
        <path d="M68 56 C56 68 50 86 52 110 L94 110 C96 86 90 68 84 56 Z" fill="#212121"/>
        <!-- Wing Feather layers -->
        <path d="M52 110 L44 126 L56 120 L52 128 L64 120 L68 110 Z" fill="#212121"/>
        <path d="M94 110 L102 126 L90 120 L94 128 L82 120 L78 110 Z" fill="#212121"/>
        <!-- Fierce Talons Perched on Branch -->
        <line x1="68" y1="110" x2="66" y2="124" stroke="#212121" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="80" y1="110" x2="82" y2="124" stroke="#212121" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M60 124 Q66 128 72 124 M76 124 Q82 128 88 124" stroke="#212121" stroke-width="3.5" stroke-linecap="round" fill="none"/>
      `);
  }
}

/**
 * Returns full-color, high quality vector artwork for the Discovery Card and Journal.
 */
export function getAnimalIllustration(animalId, size = 140) {
  const s = size;
  const id = (animalId || '').toLowerCase().replace(/^(art-|silhouette-)/, '').trim();

  const figmaKey = FIGMA_ANIMAL_ASSETS[id];
  if (figmaKey) {
    return `<img src="assets/images/cards/${figmaKey}.png?v=20261122" alt="Ilustrasi Anatomi Pernapasan ${figmaKey}" class="discovery-card-figma-img" style="max-height:${Math.max(150, s)}px; max-width:100%; width:auto; height:auto; object-fit:contain;" />`;
  }

  const wrap = (bgCol, strokeCol, content) => `
    <svg width="${s}" height="${s}" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" class="animal-art-svg" aria-label="Ilustrasi Satwa">
      <circle cx="80" cy="80" r="74" fill="${bgCol}" stroke="${strokeCol}" stroke-width="4"/>
      ${content}
    </svg>
  `;

  switch (id) {
    case 'deer':
    case 'rusa':
      return wrap('#F1F8E9', '#C5E1A5', `
        <!-- Antlers -->
        <path d="M64 48 C56 30 44 24 36 26 C38 34 44 38 52 42 C44 32 36 30 30 34 M96 48 C104 30 116 24 124 26 C122 34 116 38 108 42 C116 32 124 30 130 34" stroke="#8D6E63" stroke-width="4.5" stroke-linecap="round"/>
        <!-- Ears -->
        <ellipse cx="54" cy="52" rx="10" ry="6" fill="#A1887F" transform="rotate(-30 54 52)"/>
        <ellipse cx="54" cy="52" rx="6" ry="3" fill="#D7CCC8" transform="rotate(-30 54 52)"/>
        <ellipse cx="106" cy="52" rx="10" ry="6" fill="#A1887F" transform="rotate(30 106 52)"/>
        <ellipse cx="106" cy="52" rx="6" ry="3" fill="#D7CCC8" transform="rotate(30 106 52)"/>
        <!-- Head -->
        <path d="M68 50 C68 44 92 44 92 50 L88 78 C88 86 72 86 72 78 Z" fill="#BCAAA4"/>
        <!-- White Muzzle -->
        <ellipse cx="80" cy="76" rx="9" ry="7" fill="#FFFFFF"/>
        <ellipse cx="80" cy="73" rx="4" ry="2.5" fill="#3E2723"/>
        <path d="M78 77 Q80 81 82 77" stroke="#3E2723" stroke-width="1.5" stroke-linecap="round"/>
        <!-- Big Gentle Eyes -->
        <circle cx="68" cy="58" r="4.5" fill="#3E2723"/>
        <circle cx="69.5" cy="56.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="92" cy="58" r="4.5" fill="#3E2723"/>
        <circle cx="93.5" cy="56.5" r="1.5" fill="#FFFFFF"/>
        <!-- Slender Body -->
        <path d="M74 82 L64 104 C60 112 58 124 60 136 H100 C102 124 100 112 96 104 L86 82 Z" fill="#A1887F"/>
        <ellipse cx="80" cy="116" rx="14" ry="18" fill="#FFF8E7"/>
        <circle cx="70" cy="112" r="2" fill="#FFFFFF"/>
        <circle cx="90" cy="112" r="2" fill="#FFFFFF"/>
      `);

    case 'spotted_deer':
    case 'spotted-deer':
    case 'spotted deer':
    case 'rusa tutul':
    case 'rusa_tutul':
      return wrap('#FFF8E1', '#FFE082', `
        <!-- Lyre Chital Antlers -->
        <path d="M68 46 C60 28 48 22 38 24 C40 32 48 36 56 40 M54 30 C46 22 36 24 30 28 M92 46 C100 28 112 22 122 24 C120 32 112 36 104 40 M106 30 C114 22 124 24 130 28" stroke="#795548" stroke-width="4" stroke-linecap="round"/>
        <!-- Ears -->
        <ellipse cx="54" cy="50" rx="9" ry="5.5" fill="#D48B38" transform="rotate(-35 54 50)"/>
        <ellipse cx="54" cy="50" rx="5" ry="3" fill="#FFF8E7" transform="rotate(-35 54 50)"/>
        <ellipse cx="106" cy="50" rx="9" ry="5.5" fill="#D48B38" transform="rotate(35 106 50)"/>
        <ellipse cx="106" cy="50" rx="5" ry="3" fill="#FFF8E7" transform="rotate(35 106 50)"/>
        <!-- Golden-chestnut Head -->
        <path d="M68 48 C68 42 92 42 92 48 L88 76 C88 84 72 84 72 76 Z" fill="#D48B38"/>
        <!-- White Muzzle -->
        <ellipse cx="80" cy="74" rx="9" ry="6.5" fill="#FFFFFF"/>
        <ellipse cx="80" cy="71" rx="3.5" ry="2" fill="#212121"/>
        <path d="M78 75 Q80 78 82 75" stroke="#212121" stroke-width="1.5" stroke-linecap="round"/>
        <!-- Alert Brown Eyes -->
        <circle cx="68" cy="56" r="4.5" fill="#3E2723"/>
        <circle cx="69.5" cy="54.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="92" cy="56" r="4.5" fill="#3E2723"/>
        <circle cx="93.5" cy="54.5" r="1.5" fill="#FFFFFF"/>
        <!-- Golden-Brown Body with White Spots -->
        <path d="M74 80 L62 104 C58 112 56 124 58 136 H102 C104 124 102 112 98 104 L86 80 Z" fill="#C67D34"/>
        <ellipse cx="80" cy="116" rx="14" ry="18" fill="#FFF8E7"/>
        <!-- Rows of Crisp White Spots (Axis axis signature) -->
        <circle cx="66" cy="98" r="2.2" fill="#FFFFFF"/>
        <circle cx="74" cy="94" r="2.2" fill="#FFFFFF"/>
        <circle cx="86" cy="94" r="2.2" fill="#FFFFFF"/>
        <circle cx="94" cy="98" r="2.2" fill="#FFFFFF"/>
        <circle cx="64" cy="108" r="2.2" fill="#FFFFFF"/>
        <circle cx="72" cy="104" r="2.2" fill="#FFFFFF"/>
        <circle cx="88" cy="104" r="2.2" fill="#FFFFFF"/>
        <circle cx="96" cy="108" r="2.2" fill="#FFFFFF"/>
        <circle cx="66" cy="118" r="2" fill="#FFFFFF"/>
        <circle cx="74" cy="114" r="2" fill="#FFFFFF"/>
        <circle cx="86" cy="114" r="2" fill="#FFFFFF"/>
        <circle cx="94" cy="118" r="2" fill="#FFFFFF"/>
      `);

    case 'wallaby':
    case 'walabi':
      return wrap('#FFF8E1', '#FFE082', `
        <!-- Tall Ears -->
        <ellipse cx="62" cy="42" rx="6" ry="16" fill="#A1887F" transform="rotate(-15 62 42)"/>
        <ellipse cx="62" cy="42" rx="3.5" ry="10" fill="#FFCCBC" transform="rotate(-15 62 42)"/>
        <ellipse cx="78" cy="38" rx="6" ry="16" fill="#A1887F" transform="rotate(10 78 38)"/>
        <ellipse cx="78" cy="38" rx="3.5" ry="10" fill="#FFCCBC" transform="rotate(10 78 38)"/>
        <!-- Head -->
        <ellipse cx="74" cy="54" rx="13" ry="11" fill="#BCAAA4"/>
        <path d="M80 54 L94 58 C94 62 88 65 84 64 Z" fill="#EFEBE9"/>
        <circle cx="92" cy="58" r="2.5" fill="#3E2723"/>
        <!-- Eye -->
        <circle cx="74" cy="50" r="4" fill="#3E2723"/>
        <circle cx="75" cy="49" r="1.5" fill="#FFFFFF"/>
        <!-- Body & Pouch -->
        <path d="M66 62 C58 76 54 92 56 112 C60 126 72 134 88 134 C100 132 108 122 104 106 C100 88 84 74 74 62 Z" fill="#A1887F"/>
        <!-- Cream Pouch Belly -->
        <path d="M68 96 C68 116 88 124 94 110 C94 102 88 94 76 92 Z" fill="#FFF8E7"/>
        <!-- Joey Pouch peek -->
        <path d="M72 104 Q80 108 88 104" stroke="#8D6E63" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Forepaws -->
        <path d="M84 82 L96 86 L92 90 L80 88" stroke="#8D6E63" stroke-width="4" stroke-linecap="round"/>
        <!-- Muscular Tail -->
        <path d="M56 118 C42 124 30 134 26 144 C34 144 48 136 64 126 Z" fill="#8D6E63"/>
      `);

    case 'goose':
    case 'swan':
    case 'angsa':
    case 'angsa putih':
    case 'waterfowl':
    case 'goose_duck':
      return wrap('#E0F7FA', '#80DEEA', `
        <!-- Elegant S-Neck -->
        <path d="M96 54 C88 64 86 74 92 84 C96 90 94 98 86 102 L76 102 C84 94 84 84 80 76 C76 66 78 58 92 48 Z" fill="#FFFFFF" stroke="#B0BEC5" stroke-width="1.5"/>
        <!-- Head -->
        <circle cx="98" cy="48" r="10" fill="#FFFFFF" stroke="#B0BEC5" stroke-width="1.5"/>
        <!-- Bright Orange Bill & Basal Knob -->
        <path d="M104 46 L122 50 L104 54 Z" fill="#FF9800"/>
        <circle cx="104" cy="46" r="3" fill="#E65100"/>
        <!-- Eye -->
        <circle cx="96" cy="46" r="2.5" fill="#263238"/>
        <circle cx="97" cy="45" r="0.8" fill="#FFFFFF"/>
        <!-- Plump White Body -->
        <ellipse cx="68" cy="110" rx="30" ry="20" fill="#FFFFFF" stroke="#B0BEC5" stroke-width="1.5"/>
        <path d="M40 104 L30 96 C30 102 36 110 42 114 Z" fill="#ECEFF1"/>
        <!-- Wing -->
        <path d="M84 104 C74 100 54 100 46 110 C58 116 72 114 84 104 Z" fill="#ECEFF1" stroke="#CFD8DC" stroke-width="1.5"/>
        <!-- Water ripple -->
        <path d="M30 128 Q50 124 70 128 Q90 132 110 128 Q130 124 140 128" stroke="#00BCD4" stroke-width="3" stroke-linecap="round" fill="none"/>
      `);

    case 'duck':
    case 'mallard':
    case 'bebek':
      return wrap('#E8F5E9', '#A5D6A7', `
        <!-- Short Neck & Chestnut Breast -->
        <path d="M84 68 C80 76 78 86 78 92 L98 94 C100 84 98 74 94 66 Z" fill="#795548"/>
        <!-- White Collar Ring -->
        <path d="M84 70 Q91 73 96 68" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" fill="none"/>
        <!-- Emerald Mallard Head -->
        <circle cx="92" cy="58" r="11" fill="#1B5E20"/>
        <path d="M86 52 Q92 48 98 53" stroke="#43A047" stroke-width="2" stroke-linecap="round" fill="none"/>
        <!-- Flat Golden-Yellow Duck Bill -->
        <path d="M101 56 L122 60 C123 63 119 66 114 66 L100 63 Z" fill="#FFB300"/>
        <!-- Eye -->
        <circle cx="94" cy="56" r="2.5" fill="#263238"/>
        <circle cx="95" cy="55" r="0.8" fill="#FFFFFF"/>
        <!-- Plump Duck Body -->
        <ellipse cx="66" cy="98" rx="30" ry="18" fill="#8D6E63"/>
        <path d="M38 92 L26 82 C28 90 34 98 42 102 Z" fill="#5D4037"/>
        <!-- Wing with Blue Speculum Accent -->
        <path d="M82 92 C70 88 52 90 46 100 C58 106 72 104 82 94 Z" fill="#A1887F"/>
        <path d="M56 96 L68 95 L66 100 L54 100 Z" fill="#1E88E5"/>
        <!-- Orange Webbed Feet & Water Ripple -->
        <line x1="60" y1="114" x2="58" y2="126" stroke="#FF6F00" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="76" y1="114" x2="76" y2="126" stroke="#FF6F00" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M28 128 Q50 124 72 128 Q94 132 116 128 Q130 125 140 128" stroke="#29B6F6" stroke-width="3" stroke-linecap="round" fill="none"/>
      `);

    case 'iguana':
      return wrap('#E8F5E9', '#A5D6A7', `
        <!-- Head -->
        <path d="M54 84 L36 78 C34 84 38 94 48 96 Z" fill="#66BB6A"/>
        <!-- Dewlap -->
        <path d="M48 92 C42 102 48 108 56 100 Z" fill="#FFA726"/>
        <!-- Big Eye -->
        <circle cx="44" cy="84" r="3.5" fill="#FFC800"/>
        <circle cx="44" cy="84" r="1.8" fill="#263238"/>
        <!-- Body with tiger stripes -->
        <ellipse cx="76" cy="86" rx="26" ry="14" fill="#4CAF50"/>
        <path d="M66 74 L68 96 M78 72 L80 98 M88 74 L90 96" stroke="#2E7D32" stroke-width="2.5"/>
        <!-- Dorsal Spines -->
        <path d="M52 78 L54 68 L58 76 L62 66 L66 76 L70 65 L74 76 L78 66 L82 76 L86 67 L90 78 L94 70 L98 80" stroke="#FF9800" stroke-width="3" stroke-linecap="round" fill="none"/>
        <!-- Legs & Claws -->
        <path d="M58 92 L54 112 L46 116" stroke="#388E3C" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M92 90 L96 110 L104 116" stroke="#388E3C" stroke-width="4.5" stroke-linecap="round"/>
        <!-- Striped Tail -->
        <path d="M98 86 C118 84 136 90 140 106 C142 120 126 130 110 130 C98 130 96 120 106 118" stroke="#4CAF50" stroke-width="6" stroke-linecap="round" fill="none"/>
      `);

    case 'peacock':
    case 'merak':
    case 'green peacock':
    case 'white peacock':
    case 'merak hijau':
    case 'merak putih':
    case 'merak_hijau':
    case 'merak_putih':
      return wrap('#E8EAF6', '#9FA8DA', `
        <!-- Fan Feathers -->
        <path d="M84 88 C100 68 126 60 142 72 C152 86 150 108 134 122 C118 132 98 128 86 104 Z" fill="#00897B"/>
        <!-- Ocelli Eyes -->
        <circle cx="130" cy="82" r="7" fill="#0288D1"/>
        <circle cx="130" cy="82" r="4.5" fill="#FFC800"/>
        <circle cx="130" cy="82" r="2.5" fill="#1A237E"/>
        <circle cx="140" cy="98" r="7" fill="#0288D1"/>
        <circle cx="140" cy="98" r="4.5" fill="#FFC800"/>
        <circle cx="140" cy="98" r="2.5" fill="#1A237E"/>
        <circle cx="128" cy="114" r="7" fill="#0288D1"/>
        <circle cx="128" cy="114" r="4.5" fill="#FFC800"/>
        <circle cx="128" cy="114" r="2.5" fill="#1A237E"/>
        <!-- Body -->
        <ellipse cx="74" cy="92" rx="16" ry="13" fill="#00897B"/>
        <!-- Shimmering Blue Neck & Head -->
        <path d="M56 50 C54 64 60 76 68 86 L76 82 C70 72 64 60 62 50 Z" fill="#1E88E5"/>
        <circle cx="58" cy="46" r="8" fill="#1E88E5"/>
        <path d="M52 46 L42 48 L52 50 Z" fill="#FFA000"/>
        <circle cx="56" cy="44" r="2.5" fill="#FFFFFF"/>
        <circle cx="56" cy="44" r="1.2" fill="#263238"/>
        <!-- Crest -->
        <path d="M56 40 L52 28 M58 40 L60 26 M60 40 L68 30" stroke="#00ACC1" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="52" cy="26" r="2.5" fill="#00ACC1"/>
        <circle cx="60" cy="24" r="2.5" fill="#00ACC1"/>
        <circle cx="68" cy="28" r="2.5" fill="#00ACC1"/>
      `);

    case 'pigeon':
    case 'dove':
    case 'merpati':
    case 'burung dara':
    case 'burung_dara':
      return wrap('#ECEFF1', '#CFD8DC', `
        <!-- Pigeon Body -->
        <path d="M90 56 C82 64 62 66 52 74 C44 82 40 96 46 108 L34 116 L48 116 C58 116 70 114 82 106 C96 96 102 82 98 68 Z" fill="#90A4AE"/>
        <!-- Iridescent Neck -->
        <path d="M84 62 C80 68 74 74 76 80 C82 82 90 76 92 68 Z" fill="#80CBC4"/>
        <!-- Head -->
        <circle cx="94" cy="50" r="10" fill="#78909C"/>
        <path d="M102 50 L114 52 L102 54 Z" fill="#FFA726"/>
        <circle cx="100" cy="49" r="2" fill="#FFFFFF"/>
        <!-- Ruby Orange Eye -->
        <circle cx="92" cy="48" r="3.5" fill="#FF5722"/>
        <circle cx="92" cy="48" r="1.8" fill="#263238"/>
        <circle cx="93" cy="47" r="0.6" fill="#FFFFFF"/>
        <!-- Wing with dual black bars -->
        <path d="M78 78 C68 80 52 90 48 104 C60 110 74 108 82 96 Z" fill="#607D8B"/>
        <line x1="58" y1="92" x2="68" y2="104" stroke="#263238" stroke-width="3" stroke-linecap="round"/>
        <line x1="64" y1="88" x2="74" y2="100" stroke="#263238" stroke-width="3" stroke-linecap="round"/>
        <!-- Pink Legs -->
        <line x1="68" y1="112" x2="64" y2="132" stroke="#E91E63" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="78" y1="110" x2="76" y2="132" stroke="#E91E63" stroke-width="3.5" stroke-linecap="round"/>
      `);

    case 'chicken':
    case 'rooster':
    case 'hen':
    case 'ayam':
    case 'ayam jago':
    case 'ayam betina':
      return wrap('#FFF8E1', '#FFE082', `
        <!-- Arched Iridescent Tail Feathers -->
        <path d="M52 80 C38 64 26 62 20 76 C28 74 36 78 44 88 Z" fill="#1B5E20"/>
        <path d="M50 86 C34 74 22 76 18 90 C28 86 38 88 46 94 Z" fill="#263238"/>
        <path d="M50 92 C36 86 28 92 26 102 C34 98 42 98 50 98 Z" fill="#00695C"/>
        <!-- Body (Rich Terracotta / Golden Brown) -->
        <path d="M93 54 C88 64 78 70 64 72 C52 74 44 84 48 98 C52 112 70 116 86 112 C102 108 110 92 106 72 C105 64 104 56 100 50 Z" fill="#D84315"/>
        <!-- Golden Hackle Neck Feathers -->
        <path d="M94 52 C88 62 84 72 88 80 C95 82 104 76 106 66 C105 58 103 52 99 48 Z" fill="#FF8F00"/>
        <!-- Red Comb (Jengger) -->
        <path d="M88 38 C88 30 94 28 96 34 C99 28 105 29 105 36 C109 32 114 35 112 42 Z" fill="#E53935"/>
        <!-- Head -->
        <circle cx="100" cy="48" r="10" fill="#FF6F00"/>
        <!-- Yellow Beak -->
        <path d="M109 46 L122 50 L109 53 Z" fill="#FFC107"/>
        <!-- Red Wattle (Pial) -->
        <ellipse cx="107" cy="58" rx="4" ry="5.5" fill="#E53935"/>
        <!-- Eye -->
        <circle cx="102" cy="46" r="3" fill="#263238"/>
        <circle cx="103" cy="45" r="1" fill="#FFFFFF"/>
        <!-- Wing -->
        <path d="M86 80 C74 80 58 88 56 102 C68 108 84 104 92 92 Z" fill="#BF360C"/>
        <path d="M82 86 C72 87 64 93 62 100" stroke="#FFAB40" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <!-- Golden Legs & Claws -->
        <line x1="72" y1="112" x2="68" y2="132" stroke="#FFA000" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M62 134 L68 132 L76 135 M68 132 L68 137" stroke="#FFA000" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="86" y1="110" x2="86" y2="132" stroke="#FFA000" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M80 134 L86 132 L94 135 M86 132 L86 137" stroke="#FFA000" stroke-width="2.5" stroke-linecap="round"/>
      `);

    case 'horse':
    case 'kuda':
      return wrap('#FBE9E7', '#FFCCBC', `
        <!-- Mane -->
        <path d="M46 44 L38 42 L42 52 L34 52 L40 60 L32 62 L38 72 L32 76" stroke="#4E342E" stroke-width="4.5" stroke-linecap="round"/>
        <!-- Stallion Head -->
        <path d="M58 36 L72 44 L68 56 L54 52 L50 42 Z" fill="#A1887F"/>
        <path d="M68 54 L80 60 L76 68 L66 62 Z" fill="#6D4C41"/>
        <circle cx="74" cy="62" r="1.5" fill="#263238"/>
        <!-- Ears -->
        <polygon points="56,36 60,26 64,36" fill="#8D6E63"/>
        <polygon points="62,36 66,28 70,36" fill="#8D6E63"/>
        <!-- Large Dark Eye -->
        <circle cx="60" cy="44" r="3.5" fill="#263238"/>
        <circle cx="61.5" cy="42.5" r="1.2" fill="#FFFFFF"/>
        <!-- Body -->
        <path d="M52 78 C64 74 84 74 98 80 C110 84 116 94 112 108 L98 108 C86 106 66 108 52 98 Z" fill="#8D6E63"/>
        <!-- Legs with Hooves -->
        <line x1="56" y1="94" x2="52" y2="134" stroke="#795548" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="49" y="132" width="7" height="5" rx="1.5" fill="#263238"/>
        <line x1="68" y1="94" x2="66" y2="134" stroke="#795548" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="63" y="132" width="7" height="5" rx="1.5" fill="#263238"/>
        <!-- Flowing Tail -->
        <path d="M114 84 C128 90 136 104 134 126 C128 124 122 112 114 102 Z" fill="#4E342E"/>
      `);

    case 'cat':
    case 'kucing':
      return wrap('#FFF3E0', '#FFE0B2', `
        <!-- Ears -->
        <polygon points="56,48 64,28 72,46" fill="#FFA726"/>
        <polygon points="58,44 64,32 70,44" fill="#FFCCBC"/>
        <polygon points="84,46 92,28 100,48" fill="#FFA726"/>
        <polygon points="86,44 92,32 98,44" fill="#FFCCBC"/>
        <!-- Head -->
        <circle cx="78" cy="54" r="18" fill="#FFA726"/>
        <!-- Tabby Stripes -->
        <path d="M78 38 V44 M72 40 L74 45 M84 40 L82 45" stroke="#E65100" stroke-width="2" stroke-linecap="round"/>
        <!-- Green Eyes with slit -->
        <ellipse cx="71" cy="52" rx="4" ry="5.5" fill="#4CAF50"/>
        <ellipse cx="71" cy="52" rx="1.8" ry="4.5" fill="#263238"/>
        <circle cx="72" cy="50" r="1.2" fill="#FFFFFF"/>
        <ellipse cx="85" cy="52" rx="4" ry="5.5" fill="#4CAF50"/>
        <ellipse cx="85" cy="52" rx="1.8" ry="4.5" fill="#263238"/>
        <circle cx="86" cy="50" r="1.2" fill="#FFFFFF"/>
        <!-- Pink Nose & Whiskers -->
        <polygon points="76,58 80,58 78,61" fill="#FF80AB"/>
        <path d="M74 62 Q78 66 78 62 Q78 66 82 62" stroke="#5D4037" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        <line x1="60" y1="58" x2="44" y2="56" stroke="#795548" stroke-width="1.5"/>
        <line x1="60" y1="62" x2="44" y2="64" stroke="#795548" stroke-width="1.5"/>
        <line x1="96" y1="58" x2="112" y2="56" stroke="#795548" stroke-width="1.5"/>
        <line x1="96" y1="62" x2="112" y2="64" stroke="#795548" stroke-width="1.5"/>
        <!-- Body -->
        <path d="M68 68 C60 78 58 92 60 116 L96 116 C98 94 94 78 86 68 Z" fill="#FB8C00"/>
        <ellipse cx="78" cy="94" rx="10" ry="14" fill="#FFF8E1"/>
        <!-- Tail -->
        <path d="M94 112 C110 110 120 98 118 84 C116 72 106 72 108 78 C110 84 112 88 108 94 C104 100 98 104 94 112" stroke="#FB8C00" stroke-width="6" stroke-linecap="round" fill="none"/>
      `);

    case 'fish':
    case 'ikan':
      return wrap('#E0F7FA', '#80DEEA', `
        <!-- Streamlined Orange Carp / Goldfish -->
        <path d="M72 58 C80 42 94 48 104 56 Z" fill="#FF7043"/>
        <path d="M38 80 C48 64 74 58 106 70 C116 74 126 80 126 80 C126 80 116 86 106 90 C74 102 48 96 38 80 Z" fill="#FF5722"/>
        <!-- White Belly -->
        <path d="M52 86 C74 96 98 90 106 86 C88 94 66 94 52 86 Z" fill="#FFE0B2"/>
        <!-- Shiny Scales -->
        <path d="M72 72 Q76 76 72 80 M80 72 Q84 76 80 80 M88 74 Q92 78 88 82" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.8"/>
        <!-- Flowing Tail Fin -->
        <path d="M122 80 L144 58 C138 74 138 86 144 102 Z" fill="#FF7043"/>
        <!-- Big Shiny Eye -->
        <circle cx="54" cy="76" r="4.5" fill="#FFFFFF"/>
        <circle cx="54" cy="76" r="2.8" fill="#263238"/>
        <circle cx="55" cy="75" r="1.2" fill="#FFFFFF"/>
        <!-- Air Bubbles -->
        <circle cx="34" cy="68" r="3" stroke="#00BCD4" stroke-width="1.5" fill="none"/>
        <circle cx="28" cy="58" r="2" stroke="#00BCD4" stroke-width="1.5" fill="none"/>
      `);

    case 'javan_eagle':
    case 'eagle':
    case 'elang jawa':
    default:
      return wrap('#FFFDE7', '#FFF59D', `
        <!-- 12cm Regal Crest Feather Plume -->
        <path d="M74 42 C72 24 78 16 86 12 C82 22 80 30 80 42 Z" fill="#3E2723"/>
        <path d="M70 42 C68 30 72 22 76 18 C74 26 74 34 74 42 Z" fill="#5D4037"/>
        <circle cx="86" cy="12" r="2" fill="#FFC800"/>
        <!-- Raptor Head -->
        <circle cx="78" cy="48" r="12" fill="#8D6E63"/>
        <!-- Sharp Hooked Gold Beak -->
        <path d="M84 46 L100 50 C100 58 92 62 88 60 L86 54 Z" fill="#FFC800" stroke="#FFA000" stroke-width="1.5"/>
        <path d="M84 46 L90 50 L84 52 Z" fill="#4E342E"/>
        <!-- Piercing Amber Raptor Eye -->
        <circle cx="76" cy="46" r="4" fill="#FFC800"/>
        <circle cx="76" cy="46" r="2.2" fill="#263238"/>
        <circle cx="77" cy="45" r="1" fill="#FFFFFF"/>
        <!-- Feathered Neck & Broad Shoulders -->
        <path d="M68 58 C56 70 50 88 52 112 L96 112 C98 88 92 70 86 58 Z" fill="#5D4037"/>
        <!-- Barred Breast Pattern (Batik corak dada) -->
        <path d="M64 74 Q74 80 84 74 M62 84 Q74 90 86 84 M62 94 Q74 100 86 94" stroke="#FFF8E7" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <!-- Powerful Talons -->
        <line x1="68" y1="112" x2="66" y2="128" stroke="#FFA000" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="80" y1="112" x2="82" y2="128" stroke="#FFA000" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="64" cy="130" r="2.5" fill="#263238"/>
        <circle cx="84" cy="130" r="2.5" fill="#263238"/>
      `);
  }
}

/**
 * Large golden celebration trophy illustration for the Quest Completion screen.
 */
export function getTrophyIllustration(size = 140) {
  const s = size;
  return `
    <svg width="${s}" height="${s}" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" class="trophy-illustration" aria-label="Piala Kemenangan Quest">
      <!-- Glow rays -->
      <circle cx="80" cy="74" r="64" fill="#FFF9C4" opacity="0.6"/>
      <!-- Trophy Cup Base & Stem -->
      <path d="M60 134 H100 L96 142 H64 L60 134 Z" fill="#C79100"/>
      <rect x="66" y="126" width="28" height="8" rx="2" fill="#FFC800"/>
      <path d="M74 104 H86 V126 H74 V104 Z" fill="#FFA000"/>
      <!-- Trophy Goblet -->
      <path d="M44 40 H116 V72 C116 94 98 106 80 106 C62 106 44 94 44 72 V40 Z" fill="#FFC800" stroke="#FFA000" stroke-width="3"/>
      <!-- Goblet Rim & Highlight -->
      <ellipse cx="80" cy="40" rx="36" ry="8" fill="#FFE082" stroke="#FFA000" stroke-width="2"/>
      <path d="M52 46 C52 70 66 84 80 84 C66 84 56 68 56 46 Z" fill="#FFFFFF" opacity="0.5"/>
      <!-- Handles -->
      <path d="M44 48 C24 48 24 80 46 84 M116 48 C136 48 136 80 114 84" stroke="#FFA000" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M44 48 C26 48 26 80 46 84 M116 48 C134 48 134 80 114 84" stroke="#FFC800" stroke-width="3.5" stroke-linecap="round" fill="none"/>
      <!-- Big Star Badge on Cup -->
      <polygon points="80,56 83,64 91,65 85,71 87,79 80,74 73,79 75,71 69,65 77,64" fill="#FFFFFF"/>
      <!-- Sparkles -->
      <circle cx="36" cy="34" r="3" fill="#FFC800"/>
      <circle cx="124" cy="34" r="3" fill="#FFC800"/>
      <circle cx="80" cy="22" r="4" fill="#FF9600"/>
    </svg>
  `;
}

export const getAnimalArtSvg = getAnimalIllustration;
if (typeof window !== 'undefined') {
  window.getAnimalArtSvg = getAnimalIllustration;
  window.getAnimalIllustration = getAnimalIllustration;
  window.getAnimalSilhouette = getAnimalSilhouette;
}

