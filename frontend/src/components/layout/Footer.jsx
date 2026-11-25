import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBone, faShieldAlt } from '@fortawesome/free-solid-svg-icons';

export function Footer() {
  return (
    <footer className="bg-palette-dark text-palette-ice border-t border-palette-steel/40 px-4 lg:px-6 py-4 text-xs no-print">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FontAwesomeIcon icon={faBone} className="text-palette-sky" />
          <span className="font-semibold text-white">BoneGuard AI</span>
          <span className="text-palette-sky">• Orthopedic Imaging Decision-Support Platform</span>
        </div>
        <div className="flex items-center gap-2 text-palette-sky">
          <FontAwesomeIcon icon={faShieldAlt} className="text-palette-ice" />
          <span>Clinical review required for all AI outputs • {new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  );
}
