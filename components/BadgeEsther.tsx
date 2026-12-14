// Le badge rond d'Esther : le texte tourne doucement autour de l'étoile.
// Il sert dans la boutique, à côté du gobelet, et sur la page de suivi.
import "./BadgeEsther.css";

export default function BadgeEsther({ className = "" }: { className?: string }) {
  return (
    <svg className={`badge-esther ${className}`.trim()} viewBox="0 0 120 120" role="img" aria-label="Fait main par Esther, à Cotonou"> {/* slop-ok : badge rond demandé, la signature d’Esther */}
      <defs>
        <path id="cercle-badge" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
      </defs>
      <circle cx="60" cy="60" r="58" className="badge-fond" /> {/* slop-ok : badge rond demandé, la signature d’Esther */}
      <g className="badge-texte"> {/* slop-ok : badge rond demandé, la signature d’Esther */}
        <text>
          <textPath href="#cercle-badge" textLength="272" lengthAdjust="spacing">FAIT MAIN PAR ESTHER · COTONOU · </textPath>
        </text>
      </g>
      <path className="badge-etoile" d="M60 44 L64 56 L76 60 L64 64 L60 76 L56 64 L44 60 L56 56 Z" /> {/* slop-ok : badge rond demandé, la signature d’Esther */}
    </svg>
  );
}
