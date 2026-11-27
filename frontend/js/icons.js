/**
 * Bespoke Vector Icon & Illustration System
 * Custom-crafted vector graphics for wildlife, navigation, and badges.
 * Replaces generic OS template emoji icons with original, cohesive artwork.
 */

export function getGameIconSvg(name, size = 24, className = '') {
  const s = size;
  const cls = className ? `class="game-vector-icon ${className}"` : 'class="game-vector-icon"';

  switch (name) {
    /* ====================================================
       BOTTOM NAVIGATION ICONS
       ==================================================== */
    case 'nav-home':
      return `
        <svg width="${s}" height="${s}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" ${cls} aria-hidden="true">
          <!-- Safari Camp Lodge / Explorer Home -->
          <path d="M16 3L3 14H6V28C6 28.55 6.45 29 7 29H13V19C13 18.45 13.45 18 14 18H18C18.55 18 19 18.45 19 19V29H25C25.55 29 26 28.55 26 28V14H29L16 3Z" fill="#58CC02"/>
          <path d="M16 3L29 14H26V28H19V19H13V29H7V14H4L16 3Z" stroke="#46A302" stroke-width="2" stroke-linejoin="round"/>
          <path d="M16 8L8 15V26H11V18C11 16.9 11.9 16 13 16H19C20.1 16 21 16.9 21 18V26H24V15L16 8Z" fill="#D7FFB8"/>
          <!-- Little Explorer Flag -->
          <path d="M16 2V6L20 4L16 2Z" fill="#FFC800"/>
        </svg>
      `;

    case 'nav-explore':
      return `
        <svg width="${s}" height="${s}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" ${cls} aria-hidden="true">
          <!-- Adventure Field Camera -->
          <rect x="3" y="9" width="26" height="19" rx="6" fill="#1CB0F6" stroke="#1899D6" stroke-width="2"/>
          <path d="M10 9L12 5H20L22 9H10Z" fill="#1899D6"/>
          <!-- Big Shutter Lens -->
          <circle cx="16" cy="18" r="7" fill="#FFFFFF" stroke="#1899D6" stroke-width="2"/>
          <circle cx="16" cy="18" r="4.5" fill="#263238"/>
          <circle cx="17.5" cy="16.5" r="1.5" fill="#FFFFFF"/>
          <!-- Shutter Button / Flash -->
          <circle cx="8" cy="13" r="2" fill="#FFC800"/>
          <rect x="22" y="12" width="4" height="2.5" rx="1" fill="#FFFFFF" opacity="0.8"/>
        </svg>
      `;

    case 'nav-quests':
      return `
        <svg width="${s}" height="${s}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" ${cls} aria-hidden="true">
          <!-- Target & Adventure Compass Rose -->
          <circle cx="16" cy="16" r="13" fill="#FFEAD1" stroke="#FF9600" stroke-width="2"/>
          <circle cx="16" cy="16" r="9" fill="#FFFFFF" stroke="#FF9600" stroke-width="2"/>
          <circle cx="16" cy="16" r="5" fill="#FF4B4B"/>
          <!-- Target Crosshairs -->
          <path d="M16 2V7M16 25V30M2 16H7M25 16H30" stroke="#FF9600" stroke-width="2" stroke-linecap="round"/>
          <circle cx="16" cy="16" r="2" fill="#FFFFFF"/>
        </svg>
      `;

    case 'nav-journal':
      return `
        <svg width="${s}" height="${s}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" ${cls} aria-hidden="true">
          <!-- Leatherbound Field Guide Book -->
          <rect x="5" y="4" width="22" height="24" rx="4" fill="#8D6E63" stroke="#6D4C41" stroke-width="2"/>
          <path d="M10 4V28" stroke="#5D4037" stroke-width="2"/>
          <!-- Book Ribbon Bookmark -->
          <path d="M19 4V16L22 13L25 16V4H19Z" fill="#58CC02"/>
          <!-- Embossed Paw on Book -->
          <circle cx="14" cy="18" r="2.2" fill="#FFC800"/>
          <circle cx="11.5" cy="14" r="1.1" fill="#FFC800"/>
          <circle cx="14" cy="13" r="1.1" fill="#FFC800"/>
          <circle cx="16.5" cy="14" r="1.1" fill="#FFC800"/>
          <circle cx="18" cy="16" r="0.9" fill="#FFC800"/>
        </svg>
      `;

    /* ====================================================
       TOP HEADER STAT BADGES
       ==================================================== */
    case 'streak-flame':
      return `
        <svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="icon-motion-flame" aria-hidden="true">
          <!-- Animated Fire Flame with flicker -->
          <path d="M12 2C10.5 4.5 9 6.8 9 9.5C9 10.8 9.5 12 10.3 12.9C8.3 12.5 7 10.6 7 8.5C4.5 11.2 3 14 3 16.5C3 20.6 6.4 23 11 23C15.6 23 20 20.1 20 15.2C20 10.5 16 7.5 13.5 5.2C13 4.2 12.5 3.1 12 2Z" fill="#FF9600">
            <animateTransform attributeName="transform" type="scale"
              values="1 1;1.04 1.05;0.97 1;1.04 0.97;1 1"
              keyTimes="0;0.25;0.5;0.75;1"
              dur="1.4s" repeatCount="indefinite" additive="sum" transformOrigin="12 12"/>
          </path>
          <path d="M12 7C11 8.5 10 10 10 11.8C10 12.7 10.3 13.5 10.9 14.1C9.5 13.8 8.6 12.5 8.6 11C6.9 12.8 6 14.7 6 16.3C6 19 8.2 21 11.5 21C14.8 21 17.5 19 17.5 15.5C17.5 12.4 14.6 10.4 12.8 8.8L12 7Z" fill="#FFC800"/>
          <path d="M11.5 14C10.5 14 9.5 15 9.5 16.5C9.5 18 10.5 19.5 12 19.5C13.5 19.5 14.5 18.2 14.5 17C14.5 15.5 13 14.5 12 14L11.5 14Z" fill="#FFFFFF">
            <animate attributeName="opacity" values="0.6;1;0.6" dur="0.9s" repeatCount="indefinite"/>
          </path>
        </svg>
      `;

    case 'xp-gem':
      return `
        <svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="icon-motion-gem" aria-hidden="true">
          <!-- Faceted Blue Diamond Gem -->
          <path d="M6 3L2 9L12 22L22 9L18 3H6Z" fill="#1CB0F6" stroke="#1899D6" stroke-width="1.5"/>
          <path d="M2 9H22" stroke="#FFFFFF" stroke-width="1.2" opacity="0.6"/>
          <path d="M6 3L12 22L18 3" stroke="#FFFFFF" stroke-width="1.2" opacity="0.6"/>
          <path d="M9 9L12 3L15 9L12 22L9 9Z" fill="#DDF4FF" opacity="0.85"/>
          <path d="M6 3L9 9H2L6 3Z" fill="#5CE1E6" opacity="0.4"/>
          <!-- Animated Glimmer Highlight -->
          <circle cx="8" cy="6" r="1.5" fill="#FFFFFF">
            <animate attributeName="opacity" values="0.2;1;0.2" dur="2s" repeatCount="indefinite"/>
            <animate attributeName="r" values="1;2.2;1" dur="2s" repeatCount="indefinite"/>
          </circle>
          <!-- Rotating shimmer overlay -->
          <path d="M12 3L14 8L12 13L10 8Z" fill="#FFFFFF" opacity="0">
            <animate attributeName="opacity" values="0;0.25;0" dur="3s" begin="1s" repeatCount="indefinite"/>
          </path>
        </svg>
      `;

    case 'level-star':
      return `
        <svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="icon-motion-star" aria-hidden="true">
          <!-- Golden Scout Medal Star with glow pulse -->
          <polygon points="12,2 15.2,8.5 22.3,9.5 17.2,14.5 18.4,21.6 12,18.2 5.6,21.6 6.8,14.5 1.7,9.5 8.8,8.5" fill="#FFC800" stroke="#E5A500" stroke-width="1.5">
            <animateTransform attributeName="transform" type="scale"
              values="1 1;1.1 1.1;1 1" dur="2s" repeatCount="indefinite" additive="sum"
              transformOrigin="12 12"/>
          </polygon>
          <polygon points="12,5 14.3,9.6 19.4,10.3 15.7,13.9 16.6,19 12,16.5 7.4,19 8.3,13.9 4.6,10.3 9.7,9.6" fill="#FFF5CC"/>
          <!-- Center Badge Dot with pulse -->
          <circle cx="12" cy="12" r="2.5" fill="#58CC02">
            <animate attributeName="r" values="2;3;2" dur="2s" repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0.7;1;0.7" dur="2s" repeatCount="indefinite"/>
          </circle>
        </svg>
      `;

    case 'settings-gear':
      return `
        <svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="icon-motion-gear" aria-hidden="true">
          <!-- Brass Expedition Gear -->
          <path d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z" fill="#78909C"/>
          <path d="M19.4 13C19.4 12.7 19.5 12.3 19.5 12C19.5 11.7 19.4 11.3 19.4 11L21.5 9.4C21.7 9.2 21.8 8.9 21.6 8.7L19.6 5.2C19.5 5 19.2 4.9 19 5L16.5 6C16 5.6 15.4 5.3 14.8 5.1L14.4 2.4C14.4 2.2 14.2 2 13.9 2H10C9.8 2 9.6 2.2 9.5 2.4L9.1 5.1C8.5 5.3 8 5.6 7.4 6L5 5C4.7 4.9 4.5 5 4.3 5.2L2.3 8.7C2.2 8.9 2.2 9.2 2.5 9.4L4.5 11C4.5 11.3 4.4 11.7 4.4 12C4.4 12.3 4.5 12.7 4.5 13L2.4 14.6C2.2 14.8 2.1 15.1 2.3 15.3L4.3 18.8C4.4 19 4.7 19.1 4.9 19L7.4 18C7.9 18.4 8.5 18.7 9.1 18.9L9.5 21.6C9.6 21.8 9.8 22 10 22H14C14.2 22 14.4 21.8 14.5 21.6L14.9 18.9C15.5 18.7 16 18.4 16.6 18L19.1 19C19.3 19.1 19.6 19 19.8 18.8L21.8 15.3C21.9 15.1 21.9 14.8 21.6 14.6L19.4 13Z" stroke="#546E7A" stroke-width="2" stroke-linejoin="round"/>
        </svg>
      `;

    /* ====================================================
       CAMERA HUD CONTROL ICONS
       ==================================================== */
    case 'cam-switch':
      return `
        <svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="game-vector-icon" aria-hidden="true">
          <!-- Flip / Switch Camera Arrows -->
          <path d="M20 7L17 4L14 7" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M17 4V13C17 14.1 16.1 15 15 15H4" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
          <path d="M4 17L7 20L10 17" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M7 20V11C7 9.9 7.9 9 9 9H20" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;

    case 'cam-mirror':
      return `
        <svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="game-vector-icon" aria-hidden="true">
          <!-- Mirror / Horizontal Flip -->
          <rect x="3" y="4" width="7" height="16" rx="2" fill="rgba(255,255,255,0.35)" stroke="#FFFFFF" stroke-width="1.8"/>
          <rect x="14" y="4" width="7" height="16" rx="2" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.5)" stroke-width="1.8" stroke-dasharray="3 2"/>
          <!-- Center flip line -->
          <line x1="12" y1="3" x2="12" y2="21" stroke="#FFC800" stroke-width="2" stroke-dasharray="3 2"/>
          <!-- Horizontal arrows -->
          <path d="M9.5 12H3M3 12L5 10M3 12L5 14" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M14.5 12H21M21 12L19 10M21 12L19 14" stroke="rgba(255,255,255,0.6)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;

    default:
      return '';
  }
}

/**
 * Returns bespoke SVG illustration for wildlife and objects.
 * Never uses template emojis!
 */
export function getSpeciesIllustrationSvg(className, size = 64) {
  const s = size;
  const key = (className || '').toLowerCase().trim();

  // BIRD / TOUCAN / EAGLE
  if (key === 'bird' || key === 'burung') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#E1F5FE" stroke="#81D4FA" stroke-width="2"/>
        <!-- Body & Wing -->
        <path d="M22 46C22 34 32 24 45 24C48 24 54 26 58 29L66 26C60 38 58 48 46 54C34 60 22 56 22 46Z" fill="#0288D1"/>
        <path d="M20 44C24 38 34 36 42 42C36 50 28 52 20 44Z" fill="#01579B"/>
        <!-- Head -->
        <circle cx="50" cy="30" r="14" fill="#0288D1"/>
        <!-- Big Curved Beak -->
        <path d="M58 24 C68 24, 76 34, 72 40 C66 40, 56 34, 56 34 Z" fill="#FFC800" stroke="#FFA000" stroke-width="1.5"/>
        <path d="M60 28 C66 28, 71 33, 70 36 C67 36, 60 32, 60 32 Z" fill="#FF5722"/>
        <!-- Eye -->
        <circle cx="52" cy="28" r="4.5" fill="#FFFFFF"/>
        <circle cx="53" cy="28" r="2.5" fill="#263238"/>
        <circle cx="54" cy="27" r="1" fill="#FFFFFF"/>
        <!-- Crest Feathers -->
        <path d="M44 18 Q50 14 52 20" stroke="#FFC800" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `;
  }

  // CAT / KUCING
  if (key === 'cat' || key === 'kucing') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#FFF3E0" stroke="#FFE0B2" stroke-width="2"/>
        <!-- Ears -->
        <polygon points="20,16 32,34 16,34" fill="#FF9800"/>
        <polygon points="22,22 30,34 18,34" fill="#FFCCBC"/>
        <polygon points="60,16 64,34 48,34" fill="#FF9800"/>
        <polygon points="58,22 62,34 50,34" fill="#FFCCBC"/>
        <!-- Head -->
        <ellipse cx="40" cy="46" rx="26" ry="22" fill="#FFA726"/>
        <ellipse cx="40" cy="54" rx="14" ry="10" fill="#FFF8E1"/>
        <!-- Stripes -->
        <path d="M40 26V32M34 28L36 33M46 28L44 33" stroke="#E65100" stroke-width="2" stroke-linecap="round"/>
        <!-- Eyes -->
        <ellipse cx="30" cy="44" rx="4" ry="5.5" fill="#43A047"/>
        <ellipse cx="30" cy="44" rx="2" ry="4.5" fill="#263238"/>
        <circle cx="31" cy="42" r="1.5" fill="#FFFFFF"/>
        <ellipse cx="50" cy="44" rx="4" ry="5.5" fill="#43A047"/>
        <ellipse cx="50" cy="44" rx="2" ry="4.5" fill="#263238"/>
        <circle cx="51" cy="42" r="1.5" fill="#FFFFFF"/>
        <!-- Nose & Mouth -->
        <polygon points="38,50 42,50 40,53" fill="#E91E63"/>
        <path d="M36 54 Q40 58 40 54 Q40 58 44 54" stroke="#5D4037" stroke-width="2" stroke-linecap="round" fill="none"/>
        <!-- Whiskers -->
        <path d="M24 50L12 48M24 53L10 54M56 50L68 48M56 53L70 54" stroke="#795548" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
    `;
  }

  // DOG / ANJING
  if (key === 'dog' || key === 'anjing') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#EFEBE9" stroke="#D7CCC8" stroke-width="2"/>
        <!-- Floppy Ears -->
        <ellipse cx="18" cy="40" rx="9" ry="18" fill="#8D6E63" transform="rotate(-15 18 40)"/>
        <ellipse cx="62" cy="40" rx="9" ry="18" fill="#8D6E63" transform="rotate(15 62 40)"/>
        <!-- Head -->
        <ellipse cx="40" cy="44" rx="25" ry="24" fill="#BCAAA4"/>
        <ellipse cx="40" cy="54" rx="16" ry="12" fill="#EFEBE9"/>
        <!-- Eyes -->
        <circle cx="31" cy="40" r="4.5" fill="#3E2723"/>
        <circle cx="32.5" cy="38.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="49" cy="40" r="4.5" fill="#3E2723"/>
        <circle cx="50.5" cy="38.5" r="1.5" fill="#FFFFFF"/>
        <!-- Snout, Nose, Tongue -->
        <ellipse cx="40" cy="48" rx="6" ry="4.5" fill="#3E2723"/>
        <path d="M40 52V57M36 57Q40 60 44 57" stroke="#3E2723" stroke-width="2" stroke-linecap="round"/>
        <!-- Happy Tongue -->
        <path d="M38 58 Q40 66 42 58 Z" fill="#FF5252"/>
      </svg>
    `;
  }

  // HORSE / KUDA
  if (key === 'horse' || key === 'kuda') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#FBE9E7" stroke="#FFCCBC" stroke-width="2"/>
        <!-- Mane -->
        <path d="M22 24 C26 12, 38 10, 44 14 C44 26, 36 36, 30 40 Z" fill="#4E342E"/>
        <!-- Ears -->
        <polygon points="40,12 46,24 36,22" fill="#8D6E63"/>
        <polygon points="48,14 54,26 44,24" fill="#8D6E63"/>
        <!-- Head -->
        <path d="M42 22 L56 34 L52 56 L36 54 L32 38 Z" fill="#A1887F"/>
        <!-- Muzzle -->
        <ellipse cx="48" cy="54" rx="8" ry="7" fill="#6D4C41"/>
        <circle cx="46" cy="54" r="1.5" fill="#263238"/>
        <!-- Eye -->
        <circle cx="44" cy="32" r="3.5" fill="#263238"/>
        <circle cx="45" cy="31" r="1.2" fill="#FFFFFF"/>
      </svg>
    `;
  }

  // SHEEP / DOMBA
  if (key === 'sheep' || key === 'domba') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#F1F8E9" stroke="#DCEDC8" stroke-width="2"/>
        <!-- Fluffy Wool Clouds -->
        <circle cx="26" cy="30" r="12" fill="#FFFFFF" stroke="#E0E0E0" stroke-width="1.5"/>
        <circle cx="54" cy="30" r="12" fill="#FFFFFF" stroke="#E0E0E0" stroke-width="1.5"/>
        <circle cx="40" cy="22" r="14" fill="#FFFFFF" stroke="#E0E0E0" stroke-width="1.5"/>
        <circle cx="22" cy="46" r="12" fill="#FFFFFF" stroke="#E0E0E0" stroke-width="1.5"/>
        <circle cx="58" cy="46" r="12" fill="#FFFFFF" stroke="#E0E0E0" stroke-width="1.5"/>
        <!-- Head -->
        <ellipse cx="40" cy="44" rx="16" ry="20" fill="#37474F"/>
        <!-- Ears -->
        <ellipse cx="22" cy="38" rx="8" ry="4" fill="#37474F" transform="rotate(-20 22 38)"/>
        <ellipse cx="58" cy="38" rx="8" ry="4" fill="#37474F" transform="rotate(20 58 38)"/>
        <!-- Eyes -->
        <circle cx="34" cy="40" r="3" fill="#FFFFFF"/>
        <circle cx="34" cy="40" r="1.5" fill="#263238"/>
        <circle cx="46" cy="40" r="3" fill="#FFFFFF"/>
        <circle cx="46" cy="40" r="1.5" fill="#263238"/>
      </svg>
    `;
  }

  // COW / SAPI
  if (key === 'cow' || key === 'sapi') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#F9FBE7" stroke="#F0F4C3" stroke-width="2"/>
        <!-- Horns -->
        <path d="M24 24 Q18 16 12 20" stroke="#FFB74D" stroke-width="4" stroke-linecap="round" fill="none"/>
        <path d="M56 24 Q62 16 68 20" stroke="#FFB74D" stroke-width="4" stroke-linecap="round" fill="none"/>
        <!-- Ears -->
        <ellipse cx="18" cy="32" rx="10" ry="5" fill="#FFFFFF" stroke="#B0BEC5" stroke-width="1.5" transform="rotate(-15 18 32)"/>
        <ellipse cx="62" cy="32" rx="10" ry="5" fill="#FFFFFF" stroke="#B0BEC5" stroke-width="1.5" transform="rotate(15 62 32)"/>
        <!-- Head with Black Patches -->
        <ellipse cx="40" cy="40" rx="22" ry="20" fill="#FFFFFF" stroke="#CFD8DC" stroke-width="2"/>
        <path d="M22 30 Q32 24 34 36 Q28 42 22 38 Z" fill="#263238"/>
        <!-- Eyes -->
        <circle cx="28" cy="38" r="3.5" fill="#263238"/>
        <circle cx="29" cy="37" r="1.2" fill="#FFFFFF"/>
        <circle cx="52" cy="38" r="3.5" fill="#263238"/>
        <circle cx="53" cy="37" r="1.2" fill="#FFFFFF"/>
        <!-- Big Pink Muzzle -->
        <ellipse cx="40" cy="52" rx="16" ry="10" fill="#F8BBD0"/>
        <ellipse cx="34" cy="52" rx="2.5" ry="3" fill="#880E4F"/>
        <ellipse cx="46" cy="52" rx="2.5" ry="3" fill="#880E4F"/>
      </svg>
    `;
  }

  // ELEPHANT / GAJAH
  if (key === 'elephant' || key === 'gajah') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#ECEFF1" stroke="#CFD8DC" stroke-width="2"/>
        <!-- Big Ears -->
        <ellipse cx="18" cy="38" rx="14" ry="18" fill="#90A4AE" stroke="#78909C" stroke-width="1.5"/>
        <ellipse cx="18" cy="38" rx="9" ry="13" fill="#CFD8DC"/>
        <ellipse cx="62" cy="38" rx="14" ry="18" fill="#90A4AE" stroke="#78909C" stroke-width="1.5"/>
        <ellipse cx="62" cy="38" rx="9" ry="13" fill="#CFD8DC"/>
        <!-- Head -->
        <circle cx="40" cy="40" r="22" fill="#B0BEC5"/>
        <!-- Eyes -->
        <circle cx="32" cy="36" r="3" fill="#263238"/>
        <circle cx="33" cy="35" r="1" fill="#FFFFFF"/>
        <circle cx="48" cy="36" r="3" fill="#263238"/>
        <circle cx="49" cy="35" r="1" fill="#FFFFFF"/>
        <!-- Trunk Curled Up for Good Luck -->
        <path d="M40 44 Q42 56 46 62 Q52 64 54 58 Q56 50 50 48" stroke="#90A4AE" stroke-width="7" stroke-linecap="round" fill="none"/>
        <!-- Tusks -->
        <path d="M34 50 Q36 56 40 56" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      </svg>
    `;
  }

  // BEAR / BERUANG
  if (key === 'bear' || key === 'beruang') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#EFEBE9" stroke="#D7CCC8" stroke-width="2"/>
        <!-- Round Ears -->
        <circle cx="20" cy="24" r="10" fill="#5D4037"/>
        <circle cx="20" cy="24" r="5" fill="#8D6E63"/>
        <circle cx="60" cy="24" r="10" fill="#5D4037"/>
        <circle cx="60" cy="24" r="5" fill="#8D6E63"/>
        <!-- Head -->
        <ellipse cx="40" cy="44" rx="25" ry="23" fill="#6D4C41"/>
        <!-- Snout -->
        <ellipse cx="40" cy="52" rx="14" ry="10" fill="#D7CCC8"/>
        <!-- Eyes -->
        <circle cx="30" cy="38" r="3.5" fill="#263238"/>
        <circle cx="31" cy="37" r="1.2" fill="#FFFFFF"/>
        <circle cx="50" cy="38" r="3.5" fill="#263238"/>
        <circle cx="51" cy="37" r="1.2" fill="#FFFFFF"/>
        <!-- Nose -->
        <path d="M36 47 H44 L40 52 Z" fill="#263238"/>
      </svg>
    `;
  }

  // ZEBRA
  if (key === 'zebra') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#F5F5F5" stroke="#E0E0E0" stroke-width="2"/>
        <path d="M40 14V24M34 16L38 24M46 16L42 24" stroke="#263238" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="40" cy="44" rx="22" ry="24" fill="#FFFFFF" stroke="#B0BEC5" stroke-width="2"/>
        <!-- Zebra Stripes -->
        <path d="M22 34 Q32 36 24 42 M58 34 Q48 36 56 42 M24 46 Q34 46 26 52 M56 46 Q46 46 54 52" stroke="#263238" stroke-width="3" stroke-linecap="round" fill="none"/>
        <ellipse cx="40" cy="56" rx="10" ry="7" fill="#37474F"/>
        <!-- Eyes -->
        <circle cx="30" cy="38" r="3.5" fill="#263238"/>
        <circle cx="50" cy="38" r="3.5" fill="#263238"/>
      </svg>
    `;
  }

  // GIRAFFE / JERAPAH
  if (key === 'giraffe' || key === 'jerapah') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#FFFDE7" stroke="#FFF59D" stroke-width="2"/>
        <!-- Horns (Ossicones) -->
        <line x1="32" y1="24" x2="28" y2="12" stroke="#E65100" stroke-width="3" stroke-linecap="round"/>
        <circle cx="28" cy="11" r="3" fill="#BF360C"/>
        <line x1="48" y1="24" x2="52" y2="12" stroke="#E65100" stroke-width="3" stroke-linecap="round"/>
        <circle cx="52" cy="11" r="3" fill="#BF360C"/>
        <!-- Head -->
        <ellipse cx="40" cy="38" rx="18" ry="22" fill="#FFB74D"/>
        <!-- Spots -->
        <circle cx="34" cy="32" r="3" fill="#E65100"/>
        <circle cx="46" cy="34" r="4" fill="#E65100"/>
        <!-- Muzzle -->
        <ellipse cx="40" cy="52" rx="12" ry="9" fill="#FFE082"/>
        <circle cx="36" cy="52" r="1.5" fill="#5D4037"/>
        <circle cx="44" cy="52" r="1.5" fill="#5D4037"/>
      </svg>
    `;
  }

  /* ====================================================
     EVERYDAY QUEST OBJECTS
     ==================================================== */
  if (key === 'cup' || key === 'cangkir') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#FFF8E1" stroke="#FFE082" stroke-width="2"/>
        <!-- Coffee Mug -->
        <rect x="22" y="28" width="28" height="30" rx="6" fill="#1CB0F6" stroke="#1899D6" stroke-width="2"/>
        <!-- Handle -->
        <path d="M50 34 C58 34, 60 48, 50 50" stroke="#1899D6" stroke-width="4" stroke-linecap="round" fill="none"/>
        <!-- Steam Wave -->
        <path d="M30 20 Q34 14 30 10 M38 22 Q42 16 38 12" stroke="#FF9600" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      </svg>
    `;
  }

  if (key === 'cell phone' || key === 'phone' || key === 'hp') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#E1F5FE" stroke="#81D4FA" stroke-width="2"/>
        <!-- Smartphone with Camera Radar -->
        <rect x="26" y="16" width="28" height="48" rx="6" fill="#37474F" stroke="#263238" stroke-width="2"/>
        <rect x="29" y="21" width="22" height="38" rx="3" fill="#1CB0F6"/>
        <circle cx="40" cy="18" r="1.5" fill="#78909C"/>
        <!-- Radar Pulse on Screen -->
        <circle cx="40" cy="40" r="6" stroke="#FFFFFF" stroke-width="2" fill="none" opacity="0.8"/>
        <circle cx="40" cy="40" r="2.5" fill="#FFC800"/>
      </svg>
    `;
  }

  if (key === 'book' || key === 'buku') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#E8F5E9" stroke="#C8E6C9" stroke-width="2"/>
        <!-- Open Nature Book -->
        <path d="M40 28 C34 22 18 22 18 24 V54 C26 54 36 56 40 60 C44 56 54 54 62 54 V24 C62 22 46 22 40 28 Z" fill="#FFFFFF" stroke="#8D6E63" stroke-width="2"/>
        <path d="M40 28 V60" stroke="#8D6E63" stroke-width="2"/>
        <!-- Green Leaf Bookmark -->
        <path d="M40 18 Q46 22 40 28 Q34 22 40 18 Z" fill="#58CC02"/>
      </svg>
    `;
  }

  if (key === 'laptop') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#EDE7F6" stroke="#D1C4E9" stroke-width="2"/>
        <!-- Open Laptop with AI Screen -->
        <rect x="20" y="24" width="40" height="26" rx="4" fill="#37474F" stroke="#263238" stroke-width="2"/>
        <rect x="23" y="27" width="34" height="20" rx="2" fill="#58CC02"/>
        <path d="M12 54 H68 L64 58 H16 L12 54 Z" fill="#B0BEC5" stroke="#78909C" stroke-width="1.5"/>
        <circle cx="40" cy="37" r="4" fill="#FFFFFF"/>
      </svg>
    `;
  }

  if (key === 'bottle' || key === 'botol') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#E0F7FA" stroke="#80DEEA" stroke-width="2"/>
        <rect x="30" y="24" width="20" height="42" rx="6" fill="#1CB0F6" stroke="#0097A7" stroke-width="2"/>
        <rect x="35" y="16" width="10" height="8" rx="2" fill="#FFC800" stroke="#FFA000" stroke-width="1.5"/>
        <path d="M30 42 H50" stroke="#FFFFFF" stroke-width="2" opacity="0.6"/>
      </svg>
    `;
  }

  if (key === 'chair' || key === 'kursi') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#FBE9E7" stroke="#FFCCBC" stroke-width="2"/>
        <!-- Explorer Camp Chair -->
        <path d="M26 18 H54 V36 H26 Z" fill="#8D6E63" stroke="#5D4037" stroke-width="2" rx="3"/>
        <rect x="22" y="36" width="36" height="8" rx="3" fill="#A1887F" stroke="#5D4037" stroke-width="2"/>
        <path d="M26 44 L22 62 M54 44 L58 62" stroke="#5D4037" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `;
  }

  if (key === 'potted plant' || key === 'tanaman' || key === 'plant') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
        <circle cx="40" cy="40" r="38" fill="#E8F5E9" stroke="#C8E6C9" stroke-width="2"/>
        <!-- Terracotta Pot -->
        <polygon points="28,46 52,46 48,64 32,64" fill="#FF7043" stroke="#D84315" stroke-width="2"/>
        <rect x="25" y="42" width="30" height="5" rx="2" fill="#FF8A65" stroke="#D84315" stroke-width="1.5"/>
        <!-- Monstera Leaves -->
        <path d="M40 42 C30 30 24 16 38 14 C48 18 46 34 40 42 Z" fill="#58CC02"/>
        <path d="M40 42 C48 30 58 18 48 14 C38 16 38 34 40 42 Z" fill="#46A302"/>
      </svg>
    `;
  }

  // Fallback: Adventure Compass Crest
  return `
    <svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="species-vector-art">
      <circle cx="40" cy="40" r="38" fill="#E8F5E9" stroke="#A5D6A7" stroke-width="2"/>
      <circle cx="40" cy="40" r="26" fill="#58CC02"/>
      <polygon points="40,20 46,36 60,40 46,44 40,60 34,44 20,40 34,36" fill="#FFFFFF"/>
      <circle cx="40" cy="40" r="4" fill="#FFC800"/>
    </svg>
  `;
}
