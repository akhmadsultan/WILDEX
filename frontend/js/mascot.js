/**
 * Mascot Service — Generates original, fully self-animating SVG illustrations for "Riko",
 * the friendly Wildlife Explorer mascot.
 *
 * Uses native SVG <animate> and <animateTransform> elements for silky-smooth,
 * GPU-accelerated motion graphics with zero CSS dependency.
 */

export function getMascotSvg(variant = 'greeting', size = 160) {
  const s = size;

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // AVATAR (small circular badge for settings / profile)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  if (variant === 'avatar') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 100 100" fill="none"
           xmlns="http://www.w3.org/2000/svg"
           class="mascot-svg mascot-avatar" aria-label="Riko Si Penjelajah">

        <!-- Pulsing glow ring -->
        <circle cx="50" cy="50" r="48" fill="#D7FFB8" stroke="#58CC02" stroke-width="4">
          <animate attributeName="r" values="47;49;47" dur="3s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.7;1;0.7" dur="3s" repeatCount="indefinite"/>
        </circle>

        <!-- Left ear with twitch -->
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values="0 28 30;-8 28 30;4 28 30;0 28 30"
            keyTimes="0;0.92;0.96;1" dur="4.5s" repeatCount="indefinite"/>
          <circle cx="28" cy="30" r="14" fill="#E65100"/>
          <circle cx="28" cy="30" r="8" fill="#FFF3E0"/>
        </g>

        <!-- Right ear with twitch (offset) -->
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values="0 72 30;8 72 30;-4 72 30;0 72 30"
            keyTimes="0;0.92;0.96;1" dur="4.5s" begin="0.25s" repeatCount="indefinite"/>
          <circle cx="72" cy="30" r="14" fill="#E65100"/>
          <circle cx="72" cy="30" r="8" fill="#FFF3E0"/>
        </g>

        <!-- Head -->
        <ellipse cx="50" cy="56" rx="34" ry="30" fill="#FF8A00"/>
        <!-- Face White Patches -->
        <ellipse cx="38" cy="58" rx="14" ry="16" fill="#FFF8E7"/>
        <ellipse cx="62" cy="58" rx="14" ry="16" fill="#FFF8E7"/>
        <ellipse cx="50" cy="68" rx="16" ry="12" fill="#FFF8E7"/>

        <!-- Safari Hat -->
        <path d="M22 36 C22 36, 32 18, 50 18 C68 18, 78 36, 78 36 Z" fill="#8D6E63"/>
        <ellipse cx="50" cy="36" rx="36" ry="7" fill="#6D4C41"/>
        <rect x="26" y="31" width="48" height="5" rx="2" fill="#58CC02"/>

        <!-- Eyes with blink animation -->
        <g>
          <animateTransform attributeName="transform" type="scale"
            values="1 1;1 1;1 1;1 1;1 1;1 0.05;1 1"
            keyTimes="0;0.3;0.6;0.9;0.935;0.965;1"
            dur="4.5s" repeatCount="indefinite" additive="sum"
            transformOrigin="50 54"/>
          <circle cx="41" cy="54" r="5" fill="#263238"/>
          <circle cx="43" cy="52" r="1.8" fill="#FFFFFF"/>
          <circle cx="59" cy="54" r="5" fill="#263238"/>
          <circle cx="61" cy="52" r="1.8" fill="#FFFFFF"/>
        </g>

        <!-- Cute Nose & Smile -->
        <ellipse cx="50" cy="63" rx="4" ry="3" fill="#263238"/>
        <path d="M46 66 Q50 71 54 66" stroke="#263238" stroke-width="2" stroke-linecap="round" fill="none"/>
        <!-- Rosy Cheeks -->
        <circle cx="32" cy="62" r="4" fill="#FF80AB" opacity="0.6"/>
        <circle cx="68" cy="62" r="4" fill="#FF80AB" opacity="0.6"/>
      </svg>
    `;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // BINOCULARS / SEARCHING (explore & quest intro screens)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  if (variant === 'binoculars' || variant === 'searching') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 160 160" fill="none"
           xmlns="http://www.w3.org/2000/svg"
           class="mascot-svg mascot-binoculars" aria-label="Riko Menggunakan Teropong">

        <!-- Outer glow ring -->
        <circle cx="80" cy="80" r="76" fill="#E8F5E9" stroke="#C8E6C9" stroke-width="3"/>

        <!-- Spinning radar dashes -->
        <circle cx="80" cy="80" r="64" stroke="#81C784" stroke-width="1.5"
                stroke-dasharray="4 4" opacity="0.6">
          <animateTransform attributeName="transform" type="rotate"
            from="0 80 80" to="360 80 80" dur="12s" repeatCount="indefinite"/>
        </circle>

        <!-- Body -->
        <ellipse cx="80" cy="125" rx="36" ry="30" fill="#FF8A00"/>
        <ellipse cx="80" cy="128" rx="22" ry="20" fill="#FFF8E7"/>

        <!-- Explorer Vest -->
        <path d="M50 110 Q80 115 110 110 L108 140 Q80 144 52 140 Z" fill="#795548" opacity="0.85"/>
        <rect x="76" y="115" width="8" height="25" fill="#58CC02"/>

        <!-- Left ear twitch -->
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values="0 46 46;-8 46 46;3 46 46;0 46 46"
            keyTimes="0;0.92;0.96;1" dur="4.8s" repeatCount="indefinite"/>
          <circle cx="46" cy="46" r="18" fill="#E65100"/>
          <circle cx="46" cy="46" r="10" fill="#FFF3E0"/>
        </g>

        <!-- Right ear twitch -->
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values="0 114 46;8 114 46;-3 114 46;0 114 46"
            keyTimes="0;0.92;0.96;1" dur="4.8s" begin="0.25s" repeatCount="indefinite"/>
          <circle cx="114" cy="46" r="18" fill="#E65100"/>
          <circle cx="114" cy="46" r="10" fill="#FFF3E0"/>
        </g>

        <!-- Head with gentle bob -->
        <g>
          <animateTransform attributeName="transform" type="translate"
            values="0 0;0 -5;0 0" dur="3s" repeatCount="indefinite"
            calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
          <ellipse cx="80" cy="74" rx="42" ry="36" fill="#FF8A00"/>
          <ellipse cx="80" cy="88" rx="22" ry="16" fill="#FFF8E7"/>

          <!-- Safari Hat -->
          <path d="M42 48 C42 48, 56 22, 80 22 C104 22, 118 48, 118 48 Z" fill="#8D6E63"/>
          <ellipse cx="80" cy="48" rx="48" ry="10" fill="#6D4C41"/>
          <rect x="48" y="42" width="64" height="6" rx="3" fill="#58CC02"/>
          <!-- Hat Badge -->
          <circle cx="80" cy="40" r="6" fill="#FFC800"/>
          <path d="M78 40 Q80 36 82 40 Q80 44 78 40 Z" fill="#58CC02"/>

          <!-- Binoculars that sway gently -->
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values="-4 80 79;4 80 79;-4 80 79" dur="2.8s" repeatCount="indefinite"
              calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
            <rect x="52" y="66" width="22" height="26" rx="8" fill="#1CB0F6" stroke="#0288D1" stroke-width="3"/>
            <rect x="86" y="66" width="22" height="26" rx="8" fill="#1CB0F6" stroke="#0288D1" stroke-width="3"/>
            <circle cx="63" cy="79" r="8" fill="#E1F5FE"/>
            <circle cx="97" cy="79" r="8" fill="#E1F5FE"/>
            <!-- Lens glints that twinkle -->
            <circle cx="65" cy="77" r="3" fill="#FFFFFF">
              <animate attributeName="opacity" values="0.2;1;0.2" dur="2.5s" repeatCount="indefinite"/>
              <animate attributeName="r" values="2;3.5;2" dur="2.5s" repeatCount="indefinite"/>
            </circle>
            <circle cx="99" cy="77" r="3" fill="#FFFFFF">
              <animate attributeName="opacity" values="1;0.2;1" dur="2.5s" repeatCount="indefinite"/>
              <animate attributeName="r" values="3.5;2;3.5" dur="2.5s" repeatCount="indefinite"/>
            </circle>
            <rect x="74" y="75" width="12" height="7" rx="3" fill="#37474F"/>
            <!-- Side lens caps -->
            <circle cx="50" cy="84" r="8" fill="#FF8A00" stroke="#E65100" stroke-width="2"/>
            <circle cx="110" cy="84" r="8" fill="#FF8A00" stroke="#E65100" stroke-width="2"/>
          </g>

          <!-- Smile under binoculars -->
          <ellipse cx="80" cy="98" rx="4" ry="3" fill="#263238"/>
          <path d="M75 102 Q80 106 85 102" stroke="#263238" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        </g>
      </svg>
    `;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // CELEBRATING (quest completion screen)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  if (variant === 'celebrating') {
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 160 160" fill="none"
           xmlns="http://www.w3.org/2000/svg"
           class="mascot-svg mascot-celebrate" aria-label="Riko Merayakan Kemenangan">

        <!-- Spinning sunburst rays -->
        <g opacity="0.22">
          <animateTransform attributeName="transform" type="rotate"
            from="0 80 80" to="360 80 80" dur="18s" repeatCount="indefinite"/>
          <path d="M80 80 L60 0 L100 0 Z" fill="#FFC800"/>
          <path d="M80 80 L140 20 L160 60 Z" fill="#FFC800"/>
          <path d="M80 80 L160 100 L140 140 Z" fill="#FFC800"/>
          <path d="M80 80 L100 160 L60 160 Z" fill="#FFC800"/>
          <path d="M80 80 L20 140 L0 100 Z" fill="#FFC800"/>
          <path d="M80 80 L0 60 L20 20 Z" fill="#FFC800"/>
        </g>

        <!-- Floating star sparkles -->
        <path d="M25 35 L28 44 L37 47 L28 50 L25 59 L22 50 L13 47 L22 44 Z" fill="#FFC800">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite"/>
          <animateTransform attributeName="transform" type="scale"
            values="0.6 0.6;1.2 1.2;0.6 0.6" dur="1.4s" repeatCount="indefinite" additive="sum"
            transformOrigin="25 47"/>
        </path>
        <path d="M135 30 L137 38 L145 40 L137 42 L135 50 L133 42 L125 40 L133 38 Z" fill="#FFC800">
          <animate attributeName="opacity" values="1;0.3;1" dur="1.8s" repeatCount="indefinite"/>
          <animateTransform attributeName="transform" type="scale"
            values="1.2 1.2;0.6 0.6;1.2 1.2" dur="1.8s" repeatCount="indefinite" additive="sum"
            transformOrigin="135 40"/>
        </path>
        <path d="M140 95 L142 100 L147 102 L142 104 L140 109 L138 104 L133 102 L138 100 Z" fill="#58CC02">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="2.1s" repeatCount="indefinite" begin="0.6s"/>
        </path>
        <path d="M18 105 L20 110 L25 112 L20 114 L18 119 L16 114 L11 112 L16 110 Z" fill="#1CB0F6">
          <animate attributeName="opacity" values="1;0.3;1" dur="1.4s" repeatCount="indefinite"/>
        </path>

        <!-- Glowing gold medal -->
        <circle cx="80" cy="134" r="15" fill="#FFC800" stroke="#FFA000" stroke-width="3">
          <animate attributeName="filter" dur="1.8s" repeatCount="indefinite"
            values="drop-shadow(0 0 4px rgba(255,200,0,0.5));drop-shadow(0 0 14px rgba(255,160,0,0.95));drop-shadow(0 0 4px rgba(255,200,0,0.5))"/>
        </circle>
        <path d="M75 134 L79 138 L86 129" stroke="#FFFFFF" stroke-width="3.5"
              stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Cheering paws -->
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values="-10 36 58;15 36 58;-10 36 58" dur="0.8s" repeatCount="indefinite"/>
          <circle cx="36" cy="58" r="11" fill="#FF8A00" stroke="#E65100" stroke-width="2"/>
        </g>
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values="10 124 58;-15 124 58;10 124 58" dur="0.8s" begin="0.2s" repeatCount="indefinite"/>
          <circle cx="124" cy="58" r="11" fill="#FF8A00" stroke="#E65100" stroke-width="2"/>
        </g>

        <!-- Body with jump -->
        <g>
          <animateTransform attributeName="transform" type="translate"
            values="0 0;0 -12;0 0" dur="1.2s" repeatCount="indefinite"
            calcMode="spline" keySplines="0.34 1.56 0.64 1;0.34 1.56 0.64 1"/>
          <ellipse cx="80" cy="120" rx="34" ry="26" fill="#FF8A00"/>
          <ellipse cx="80" cy="122" rx="20" ry="16" fill="#FFF8E7"/>

          <!-- Ears -->
          <circle cx="48" cy="40" r="18" fill="#E65100"/>
          <circle cx="48" cy="40" r="10" fill="#FFF3E0"/>
          <circle cx="112" cy="40" r="18" fill="#E65100"/>
          <circle cx="112" cy="40" r="10" fill="#FFF3E0"/>

          <!-- Head -->
          <ellipse cx="80" cy="68" rx="42" ry="36" fill="#FF8A00"/>
          <ellipse cx="64" cy="70" rx="16" ry="18" fill="#FFF8E7"/>
          <ellipse cx="96" cy="70" rx="16" ry="18" fill="#FFF8E7"/>
          <ellipse cx="80" cy="80" rx="18" ry="14" fill="#FFF8E7"/>

          <!-- Hat (bobs on head) -->
          <g>
            <animateTransform attributeName="transform" type="rotate"
              values="-3 80 40;3 80 40;-3 80 40" dur="2.5s" repeatCount="indefinite"/>
            <path d="M46 40 C46 40, 58 14, 80 14 C102 14, 114 40, 114 40 Z" fill="#8D6E63"/>
            <ellipse cx="80" cy="40" rx="46" ry="9" fill="#6D4C41"/>
            <rect x="50" y="34" width="60" height="6" rx="3" fill="#58CC02"/>
            <circle cx="80" cy="32" r="6" fill="#FFC800"/>
          </g>

          <!-- Joyful wink eyes -->
          <path d="M62 66 Q70 60 72 68" stroke="#263238" stroke-width="3.5" stroke-linecap="round" fill="none"/>
          <circle cx="94" cy="66" r="6" fill="#263238"/>
          <circle cx="96" cy="63" r="2.2" fill="#FFFFFF"/>

          <!-- Open happy mouth -->
          <ellipse cx="80" cy="75" rx="4.5" ry="3.5" fill="#263238"/>
          <path d="M72 80 Q80 94 88 80 Z" fill="#E53935"/>
          <ellipse cx="80" cy="86" rx="5" ry="2.5" fill="#FF8A80"/>
          <circle cx="58" cy="76" r="5" fill="#FF80AB" opacity="0.7"/>
          <circle cx="102" cy="76" r="5" fill="#FF80AB" opacity="0.7"/>
        </g>
      </svg>
    `;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // GREETING (default — home screen)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  return `
    <svg width="${s}" height="${s}" viewBox="0 0 160 160" fill="none"
         xmlns="http://www.w3.org/2000/svg"
         class="mascot-svg mascot-greeting" aria-label="Riko Menyapa Penjelajah">

      <!-- Pulsing ambient ring -->
      <circle cx="80" cy="82" r="74" fill="#D7FFB8" opacity="0.45">
        <animate attributeName="r" values="70;76;70" dur="2.4s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.6;0.2;0.6" dur="2.4s" repeatCount="indefinite"/>
      </circle>
      <circle cx="80" cy="82" r="70" fill="#FFFFFF"/>

      <!-- Idle body bob -->
      <g>
        <animateTransform attributeName="transform" type="translate"
          values="0 0;0 -7;0 0" dur="3.2s" repeatCount="indefinite"
          calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>

        <!-- Body -->
        <ellipse cx="80" cy="126" rx="35" ry="28" fill="#FF8A00"/>
        <ellipse cx="80" cy="128" rx="20" ry="18" fill="#FFF8E7"/>
        <!-- Scarf / vest -->
        <path d="M60 102 L80 118 L100 102 Z" fill="#E53935"/>
        <circle cx="80" cy="107" r="4" fill="#FFC800"/>

        <!-- Left paw (still) -->
        <circle cx="46" cy="116" r="8" fill="#FF8A00" stroke="#E65100" stroke-width="2"/>

        <!-- Animated waving right paw -->
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values="0 118 90;-18 118 90;10 118 90;-14 118 90;0 118 90"
            keyTimes="0;0.25;0.5;0.75;1" dur="2s" repeatCount="indefinite"/>
          <ellipse cx="118" cy="90" rx="9" ry="12" fill="#FF8A00" stroke="#E65100" stroke-width="2"/>
          <circle cx="120" cy="84" r="3" fill="#FFE0B2"/>
        </g>

        <!-- Left ear twitch -->
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values="0 48 46;-8 48 46;4 48 46;0 48 46"
            keyTimes="0;0.92;0.96;1" dur="4.5s" repeatCount="indefinite"/>
          <circle cx="48" cy="46" r="18" fill="#E65100"/>
          <circle cx="48" cy="46" r="10" fill="#FFF3E0"/>
        </g>

        <!-- Right ear twitch -->
        <g>
          <animateTransform attributeName="transform" type="rotate"
            values="0 112 46;8 112 46;-4 112 46;0 112 46"
            keyTimes="0;0.92;0.96;1" dur="4.5s" begin="0.25s" repeatCount="indefinite"/>
          <circle cx="112" cy="46" r="18" fill="#E65100"/>
          <circle cx="112" cy="46" r="10" fill="#FFF3E0"/>
        </g>

        <!-- Head -->
        <ellipse cx="80" cy="74" rx="42" ry="36" fill="#FF8A00"/>
        <ellipse cx="64" cy="76" rx="16" ry="18" fill="#FFF8E7"/>
        <ellipse cx="96" cy="76" rx="16" ry="18" fill="#FFF8E7"/>
        <ellipse cx="80" cy="86" rx="18" ry="14" fill="#FFF8E7"/>

        <!-- Safari Hat -->
        <path d="M44 46 C44 46, 56 20, 80 20 C104 20, 116 46, 116 46 Z" fill="#8D6E63"/>
        <ellipse cx="80" cy="46" rx="46" ry="9" fill="#6D4C41"/>
        <rect x="48" y="40" width="64" height="6" rx="3" fill="#58CC02"/>
        <circle cx="80" cy="38" r="6" fill="#FFC800"/>
        <path d="M78 38 Q80 34 82 38 Q80 42 78 38 Z" fill="#58CC02"/>

        <!-- Eyes with natural blink -->
        <g>
          <animate attributeName="transform" attributeType="XML"
            type="scale" values="1,1;1,1;1,1;1,0.05;1,1"
            keyTimes="0;0.85;0.9;0.95;1" dur="5s" repeatCount="indefinite"
            additive="sum" transformOrigin="80 72"/>
          <circle cx="67" cy="72" r="6" fill="#263238"/>
          <circle cx="69" cy="69" r="2.2" fill="#FFFFFF"/>
          <circle cx="65" cy="74" r="1.2" fill="#FFFFFF"/>
          <circle cx="93" cy="72" r="6" fill="#263238"/>
          <circle cx="95" cy="69" r="2.2" fill="#FFFFFF"/>
          <circle cx="91" cy="74" r="1.2" fill="#FFFFFF"/>
        </g>

        <!-- Nose & Smile -->
        <ellipse cx="80" cy="80" rx="4.5" ry="3.5" fill="#263238"/>
        <path d="M74 84 Q80 92 86 84" stroke="#263238" stroke-width="2.5"
              stroke-linecap="round" fill="none"/>
        <circle cx="56" cy="82" r="5" fill="#FF80AB" opacity="0.6"/>
        <circle cx="104" cy="82" r="5" fill="#FF80AB" opacity="0.6"/>

        <!-- Floating sparkle dot above hat -->
        <circle cx="80" cy="12" r="3" fill="#FFC800" opacity="0.7">
          <animate attributeName="cy" values="12;6;12" dur="2s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.7;0.2;0.7" dur="2s" repeatCount="indefinite"/>
        </circle>
      </g>
    </svg>
  `;
}
