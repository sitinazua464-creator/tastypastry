import React from 'react';

interface MenuArtworkProps {
  artworkKey: string;
  label: string;
}

// Tailored editorial vector artwork for specific menu items that do not yet have a dedicated solo studio photo,
// ensuring every card accurately represents its exact drink, cake, or savory dish (zero mismatched photos).
export const MenuArtwork: React.FC<MenuArtworkProps> = ({ artworkKey, label }) => {
  const renderIllustration = () => {
    switch (artworkKey) {
      case 'art:cookies-and-cream':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F1E9E1" />
            <ellipse cx="120" cy="148" rx="68" ry="11" fill="#DCCBB9" opacity="0.65" />
            {/* Ribbed glass */}
            <path d="M84 54 L90 142 Q120 150 150 142 L156 54 Z" fill="#FBF8F4" stroke="#CBB7A4" strokeWidth="1.5" />
            <path d="M88 86 L91 138 Q120 145 149 138 L152 86 Q120 92 88 86 Z" fill="#EAE0D5" />
            {/* Milk + Cookie speckles */}
            <circle cx="105" cy="112" r="4" fill="#3D2B22" />
            <circle cx="128" cy="100" r="3" fill="#4A3525" />
            <circle cx="116" cy="126" r="5" fill="#2F2018" />
            <circle cx="137" cy="122" r="3.5" fill="#3D2B22" />
            <circle cx="99" cy="130" r="2.8" fill="#4A3525" />
            <circle cx="134" cy="134" r="2.5" fill="#2F2018" />
            {/* Cream foam dome */}
            <ellipse cx="120" cy="54" rx="36" ry="8" fill="#FFFDFB" stroke="#D9C8B8" strokeWidth="1" />
            <path d="M88 54 Q120 34 152 54 Z" fill="#FFFDFB" />
            {/* Mini cookie garnish */}
            <circle cx="132" cy="44" r="11" fill="#2F2018" />
            <circle cx="132" cy="44" r="6" fill="#F2E9E1" opacity="0.25" />
            <circle cx="108" cy="49" r="3" fill="#3D2B22" />
            <circle cx="117" cy="45" r="2.5" fill="#3D2B22" />
            <circle cx="100" cy="52" r="2" fill="#2F2018" />
            {/* Glass ribs */}
            {[98, 109, 120, 131, 142].map((x) => (
              <line key={x} x1={x} y1={62} x2={x} y2={140} stroke="#FFFFFF" strokeWidth="1.2" opacity="0.45" />
            ))}
          </svg>
        );

      case 'art:americano':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F3EAE0" />
            <ellipse cx="120" cy="148" rx="64" ry="10" fill="#D4C0AC" opacity="0.7" />
            <path d="M86 52 L92 142 Q120 150 148 142 L154 52 Z" fill="#3E2415" stroke="#B89B82" strokeWidth="1.2" />
            <path d="M89 66 L93 140 Q120 147 147 140 L151 66 Z" fill="#2C170C" />
            {/* Warm translucent amber glow */}
            <rect x="97" y="72" width="19" height="18" rx="3" fill="#6F4428" opacity="0.55" transform="rotate(-8 106 81)" />
            <rect x="122" y="84" width="18" height="17" rx="3" fill="#8C5937" opacity="0.45" transform="rotate(10 131 92)" />
            <rect x="108" y="106" width="16" height="15" rx="3" fill="#5A351E" opacity="0.4" transform="rotate(-4 116 113)" />
            {/* Crema top */}
            <ellipse cx="120" cy="54" rx="34" ry="7" fill="#A06B43" />
            <ellipse cx="120" cy="54" rx="26" ry="4.5" fill="#7D4C29" />
            <path d="M98 62 L100 132" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.22" strokeLinecap="round" />
          </svg>
        );

      case 'art:hazelnut-latte':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F4EBE1" />
            <ellipse cx="120" cy="144" rx="68" ry="12" fill="#D5BFA8" opacity="0.7" />
            {/* Saucer */}
            <ellipse cx="120" cy="136" rx="54" ry="9" fill="#EFE4D7" stroke="#CBB39B" strokeWidth="1.2" />
            {/* Handle */}
            <path d="M158 84 Q182 84 180 106 Q178 122 154 120" fill="none" stroke="#E5D5C4" strokeWidth="8" strokeLinecap="round" />
            {/* Ceramic Mug */}
            <path d="M78 72 L86 130 Q120 142 154 130 L162 72 Z" fill="#EFE4D7" stroke="#CBB39B" strokeWidth="1.2" />
            {/* Latte surface */}
            <ellipse cx="120" cy="72" rx="42" ry="10" fill="#9D683F" />
            <ellipse cx="120" cy="72" rx="31" ry="6.5" fill="#E8D2BA" />
            <path d="M108 72 Q120 66 132 72 Q120 79 108 72 Z" fill="#9D683F" opacity="0.45" />
            {/* Roasted hazelnuts */}
            <ellipse cx="76" cy="142" rx="9" ry="7" fill="#8B5A32" />
            <path d="M68 140 Q76 133 84 140" fill="#C49A71" />
            <ellipse cx="92" cy="146" rx="7.5" ry="6" fill="#734824" />
            <path d="M85 144 Q92 138 99 144" fill="#B68A62" />
          </svg>
        );

      case 'art:mont-blanc':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F2EAE0" />
            <ellipse cx="120" cy="149" rx="56" ry="9" fill="#D4C1AD" opacity="0.7" />
            {/* Coupe / tall glass */}
            <path d="M90 50 L95 142 Q120 149 145 142 L150 50 Z" fill="#3D2212" />
            <path d="M91 50 L149 50 L147 84 Q120 92 93 84 Z" fill="#FAF4EC" />
            {/* Soft vanilla foam dome */}
            <path d="M90 50 Q120 26 150 50 Z" fill="#FFFDFB" />
            {/* Orange zest twist & nutmeg specks */}
            <path d="M110 38 Q124 28 136 41" fill="none" stroke="#DF8B35" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="118" cy="46" r="1.4" fill="#7C4B27" />
            <circle cx="126" cy="43" r="1.2" fill="#7C4B27" />
            <circle cx="111" cy="48" r="1.1" fill="#7C4B27" />
            <line x1="101" y1="60" x2="103" y2="136" stroke="#FFFFFF" strokeWidth="2" opacity="0.22" strokeLinecap="round" />
          </svg>
        );

      case 'art:pandan-coffee-latte':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#EFF1E8" />
            <ellipse cx="120" cy="148" rx="64" ry="10" fill="#CFD3C0" opacity="0.7" />
            {/* 3 distinct layers: Pandan -> Milk -> Espresso */}
            <clipPath id="pandanCup">
              <path d="M85 48 L91 142 Q120 150 149 142 L155 48 Z" />
            </clipPath>
            <g clipPath="url(#pandanCup)">
              <rect x="82" y="45" width="76" height="32" fill="#5A341C" />
              <rect x="82" y="75" width="76" height="40" fill="#F8F3EC" />
              <rect x="82" y="114" width="76" height="40" fill="#6D9B5B" />
              <path d="M82 114 Q120 106 158 114" fill="#7FAE6A" opacity="0.75" />
            </g>
            <path d="M85 48 L91 142 Q120 150 149 142 L155 48 Z" fill="none" stroke="#C5CEBA" strokeWidth="1.4" />
            <ellipse cx="120" cy="48" rx="35" ry="7" fill="#FAF4EC" />
            {/* Pandan leaf accent */}
            <path d="M148 34 Q164 46 150 68" fill="none" stroke="#5E8A4E" strokeWidth="5" strokeLinecap="round" />
          </svg>
        );

      case 'art:regal-coffee-latte':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F5ECE1" />
            <ellipse cx="120" cy="148" rx="64" ry="10" fill="#D9C3AC" opacity="0.7" />
            <clipPath id="regalCup">
              <path d="M85 52 L91 142 Q120 150 149 142 L155 52 Z" />
            </clipPath>
            <g clipPath="url(#regalCup)">
              <rect x="82" y="50" width="76" height="38" fill="#8B5A34" />
              <rect x="82" y="88" width="76" height="62" fill="#E8D6C3" />
              <path d="M84 88 Q112 72 156 96" fill="none" stroke="#A66D3D" strokeWidth="4" opacity="0.6" />
            </g>
            <path d="M85 52 L91 142 Q120 150 149 142 L155 52 Z" fill="none" stroke="#CDB8A3" strokeWidth="1.4" />
            <ellipse cx="120" cy="52" rx="35" ry="7" fill="#FFFDFB" />
            {/* Golden Marie Regal biscuit */}
            <g transform="rotate(-14 134 45)">
              <circle cx="134" cy="45" r="14" fill="#D9A86C" stroke="#B68042" strokeWidth="1.5" />
              <circle cx="134" cy="45" r="9.5" fill="none" stroke="#B68042" strokeWidth="0.9" strokeDasharray="2 2" />
            </g>
          </svg>
        );

      case 'art:cappuccino-coffee-latte':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F2E9DF" />
            <ellipse cx="120" cy="144" rx="68" ry="11" fill="#D3BFA9" opacity="0.65" />
            <ellipse cx="120" cy="136" rx="56" ry="9" fill="#EFE5DA" stroke="#CAB49D" strokeWidth="1.2" />
            <path d="M160 80 Q186 80 184 104 Q182 122 156 118" fill="none" stroke="#EFE5DA" strokeWidth="8.5" strokeLinecap="round" />
            <path d="M74 68 L84 130 Q120 144 156 130 L166 68 Z" fill="#EFE5DA" stroke="#CAB49D" strokeWidth="1.2" />
            {/* Thick domed milk foam */}
            <ellipse cx="120" cy="68" rx="46" ry="11" fill="#B07A4E" />
            <path d="M80 68 Q120 34 160 68 Z" fill="#FFFDFB" />
            {/* Cocoa dust ring */}
            <circle cx="120" cy="54" r="2" fill="#6F4526" opacity="0.55" />
            <circle cx="110" cy="58" r="1.5" fill="#6F4526" opacity="0.45" />
            <circle cx="131" cy="57" r="1.6" fill="#6F4526" opacity="0.5" />
            <circle cx="122" cy="61" r="1.3" fill="#6F4526" opacity="0.4" />
          </svg>
        );

      case 'art:tiramisu-coffee-latte':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F0E6DB" />
            <ellipse cx="120" cy="148" rx="64" ry="10" fill="#CDB69E" opacity="0.7" />
            <clipPath id="tiraCup">
              <path d="M85 48 L91 142 Q120 150 149 142 L155 48 Z" />
            </clipPath>
            <g clipPath="url(#tiraCup)">
              <rect x="82" y="45" width="76" height="32" fill="#FBF5EC" />
              <rect x="82" y="77" width="76" height="34" fill="#6F4427" />
              <rect x="82" y="110" width="76" height="40" fill="#E8D8C6" />
            </g>
            <path d="M85 48 L91 142 Q120 150 149 142 L155 48 Z" fill="none" stroke="#C6B09A" strokeWidth="1.4" />
            {/* Mascarpone top + cocoa layer */}
            <ellipse cx="120" cy="48" rx="35" ry="7.5" fill="#5A341C" />
            <ellipse cx="120" cy="49" rx="28" ry="5" fill="#462614" />
            {/* Ladyfinger stick */}
            <rect x="136" y="24" width="12" height="34" rx="6" fill="#E2B986" stroke="#B68A57" strokeWidth="1" transform="rotate(18 142 41)" />
          </svg>
        );

      case 'art:blueberry-cheesecake':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F1ECF0" />
            {/* Plate */}
            <ellipse cx="120" cy="128" rx="84" ry="22" fill="#FFFDFB" stroke="#D5CBD4" strokeWidth="1.5" />
            {/* Crust */}
            <path d="M68 118 L174 128 L174 118 L68 108 Z" fill="#B68652" />
            {/* Cream cheese body */}
            <path d="M68 108 L174 118 L174 84 L112 62 L68 82 Z" fill="#FAF2E4" stroke="#E0D3C0" strokeWidth="1" />
            <path d="M68 82 L174 84 L112 62 Z" fill="#FFFDFB" />
            {/* Blueberry compote drizzle */}
            <path d="M72 82 Q105 90 120 82 Q142 96 168 84 L145 72 Q115 62 94 74 Z" fill="#4B3E78" />
            <path d="M126 85 L126 104" stroke="#4B3E78" strokeWidth="6" strokeLinecap="round" />
            <path d="M148 86 L148 99" stroke="#5A4B8B" strokeWidth="5" strokeLinecap="round" />
            {/* Fresh blueberries */}
            <circle cx="118" cy="68" r="8" fill="#3B3166" />
            <circle cx="132" cy="72" r="7" fill="#514685" />
            <circle cx="107" cy="74" r="6" fill="#433873" />
          </svg>
        );

      case 'art:matcha-cake':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#ECEFE5" />
            <ellipse cx="120" cy="132" rx="82" ry="20" fill="#FFFDFB" stroke="#CCD2BF" strokeWidth="1.5" />
            {/* 3 matcha sponge layers + chantilly cream */}
            <polygon points="74,116 172,126 172,114 74,104" fill="#6F944F" />
            <polygon points="74,104 172,114 172,106 74,96" fill="#FBF9F2" />
            <polygon points="74,96 172,106 172,94 74,84" fill="#6F944F" />
            <polygon points="74,84 172,94 172,86 74,76" fill="#FBF9F2" />
            <polygon points="74,76 172,86 172,72 74,62" fill="#7EA35D" />
            <polygon points="74,62 172,72 114,50" fill="#FBF9F2" />
            {/* Cream rosette */}
            <ellipse cx="120" cy="60" rx="16" ry="7" fill="#FFFDFB" stroke="#DCE2D0" strokeWidth="1" />
            <ellipse cx="120" cy="57" rx="10" ry="5" fill="#628544" opacity="0.28" />
          </svg>
        );

      case 'art:chocolate-cake':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#EFE7DF" />
            <ellipse cx="120" cy="132" rx="82" ry="20" fill="#FFFDFB" stroke="#D1C0B0" strokeWidth="1.5" />
            {/* Dark Belgian chocolate layered slice */}
            <polygon points="74,118 172,128 172,112 74,102" fill="#3D2417" />
            <polygon points="74,102 172,112 172,104 74,94" fill="#613A26" />
            <polygon points="74,94 172,104 172,88 74,78" fill="#3D2417" />
            <polygon points="74,78 172,88 172,80 74,70" fill="#613A26" />
            <polygon points="74,70 172,80 114,52" fill="#2A170D" />
            {/* Glossy ganache sheen */}
            <path d="M90 66 Q125 60 156 76" fill="none" stroke="#8C5D40" strokeWidth="3" opacity="0.45" strokeLinecap="round" />
            <circle cx="120" cy="58" r="6" fill="#4A2A1A" />
          </svg>
        );

      case 'art:spaghetti-bolognese':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F4EAE0" />
            <ellipse cx="120" cy="140" rx="76" ry="12" fill="#D5BFA8" opacity="0.7" />
            {/* Ceramic bowl */}
            <path d="M50 96 Q54 140 120 142 Q186 140 190 96 Z" fill="#EFE4D7" stroke="#CBB59F" strokeWidth="1.5" />
            <ellipse cx="120" cy="96" rx="70" ry="18" fill="#F7EFE5" stroke="#CBB59F" strokeWidth="1.2" />
            {/* Pasta nest */}
            <ellipse cx="120" cy="96" rx="52" ry="14" fill="#E8BE6E" />
            <path d="M78 96 Q120 74 162 96" fill="none" stroke="#D3A24C" strokeWidth="3" />
            <path d="M84 102 Q120 82 156 102" fill="none" stroke="#F2CF84" strokeWidth="2.5" />
            {/* Rich tomato beef ragu */}
            <ellipse cx="120" cy="90" rx="32" ry="10" fill="#B53E29" />
            <circle cx="108" cy="88" r="4" fill="#7D291B" />
            <circle cx="128" cy="92" r="4.5" fill="#8C3121" />
            <circle cx="118" cy="84" r="3" fill="#FFFDFB" opacity="0.75" />
            {/* Basil leaf */}
            <ellipse cx="124" cy="78" rx="9" ry="4.5" fill="#4C7D3F" transform="rotate(-18 124 78)" />
          </svg>
        );

      case 'art:mix-platter':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F3E8DC" />
            {/* Wooden sharing board */}
            <rect x="34" y="64" width="172" height="72" rx="18" fill="#B98A5F" stroke="#966840" strokeWidth="2" />
            <rect x="40" y="70" width="160" height="60" rx="14" fill="#CCA075" />
            {/* Fries */}
            {[56, 63, 70, 77, 84].map((x, i) => (
              <rect key={x} x={x} y={82 - (i % 2) * 8} width="6" height="36" rx="2" fill="#E8B84B" transform={`rotate(${(i - 2) * 6} ${x} 100)`} />
            ))}
            {/* Sausages */}
            <rect x="102" y="80" width="44" height="11" rx="5.5" fill="#9D462B" transform="rotate(-10 124 85)" />
            <rect x="102" y="96" width="44" height="11" rx="5.5" fill="#8E3B23" transform="rotate(8 124 101)" />
            {/* Onion rings */}
            <circle cx="164" cy="88" r="11" fill="none" stroke="#D9A14A" strokeWidth="5" />
            <circle cx="176" cy="108" r="10" fill="none" stroke="#C88F3B" strokeWidth="4.5" />
            {/* Dip bowls */}
            <circle cx="122" cy="118" r="9" fill="#FAF4EC" stroke="#B68B64" strokeWidth="1" />
            <circle cx="122" cy="118" r="6" fill="#E8C257" />
          </svg>
        );

      case 'art:cireng-rujak':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F4EAE0" />
            <ellipse cx="120" cy="134" rx="84" ry="20" fill="#FFFDFB" stroke="#D1C0B0" strokeWidth="1.5" />
            {/* Crispy golden-ivory cireng bites */}
            <ellipse cx="86" cy="106" rx="24" ry="13" fill="#F0DFC2" stroke="#CAAE83" strokeWidth="1.2" transform="rotate(-12 86 106)" />
            <ellipse cx="118" cy="96" rx="22" ry="12" fill="#E8D2AE" stroke="#C3A476" strokeWidth="1.2" transform="rotate(8 118 96)" />
            <ellipse cx="102" cy="118" rx="25" ry="12" fill="#F4E4C9" stroke="#CAAE83" strokeWidth="1.2" transform="rotate(4 102 118)" />
            {/* Scallion flecks */}
            <circle cx="80" cy="104" r="2" fill="#5D8446" />
            <circle cx="112" cy="96" r="1.8" fill="#5D8446" />
            <circle cx="96" cy="118" r="2" fill="#5D8446" />
            {/* Palm sugar chili rujak sauce bowl */}
            <ellipse cx="164" cy="112" rx="22" ry="13" fill="#EFE4D7" stroke="#CBB59F" strokeWidth="1.2" />
            <ellipse cx="164" cy="110" rx="17" ry="9" fill="#8C381F" />
            <circle cx="160" cy="108" r="1.8" fill="#DF5C36" />
            <circle cx="169" cy="111" r="1.5" fill="#E96B42" />
          </svg>
        );

      case 'art:mac-and-cheese':
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#F5EBE0" />
            <ellipse cx="120" cy="140" rx="68" ry="11" fill="#D4BEA7" opacity="0.7" />
            {/* Ceramic baking ramekin */}
            <path d="M58 92 L66 132 Q120 144 174 132 L182 92 Z" fill="#EFE4D7" stroke="#C8B29A" strokeWidth="1.5" />
            <ellipse cx="120" cy="92" rx="62" ry="18" fill="#E8A938" stroke="#C98821" strokeWidth="1.2" />
            {/* Golden elbow macaroni arcs */}
            {[
              [88, 90, -15],
              [112, 84, 12],
              [140, 88, -10],
              [98, 99, 20],
              [128, 97, -18],
              [152, 95, 8],
            ].map(([x, y, rot], idx) => (
              <path
                key={idx}
                d={`M${x - 8} ${y} Q${x} ${y - 9} ${x + 8} ${y}`}
                fill="none"
                stroke="#F9D56E"
                strokeWidth="7"
                strokeLinecap="round"
                transform={`rotate(${rot} ${x} ${y})`}
              />
            ))}
            {/* Toasted cheese crust spots */}
            <circle cx="110" cy="92" r="3" fill="#B86B1A" opacity="0.55" />
            <circle cx="136" cy="86" r="2.5" fill="#B86B1A" opacity="0.45" />
            <circle cx="124" cy="100" r="2" fill="#5D8446" />
          </svg>
        );

      default:
        return (
          <svg viewBox="0 0 240 180" className="w-full h-full">
            <rect width="240" height="180" fill="#EFE4D8" />
            <circle cx="120" cy="90" r="38" fill="#DDB892" opacity="0.45" />
          </svg>
        );
    }
  };

  return (
    <div className="w-full h-full relative select-none overflow-hidden bg-[#F2EAE0]">
      {renderIllustration()}
      <span className="sr-only">{label}</span>
    </div>
  );
};
