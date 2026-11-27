import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBone,
  faSignInAlt,
  faUserPlus,
  faXRay,
  faBrain,
  faFileMedical,
  faShieldAlt,
  faArrowRight,
  faLayerGroup,
} from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../../context/AuthContext';
import { Footer } from '../../components/layout/Footer';
import { ThemeSwitcher } from '../../components/common/ThemeSwitcher';

const FEATURES = [
  {
    icon: faXRay,
    title: 'Imaging Study Management',
    description:
      'Organize patient radiographs with validated binary upload inspection, private storage keys, and DICOM-ready architecture.',
  },
  {
    icon: faBrain,
    title: 'AI Inference Adapter',
    description:
      'Server-side normalized AI pipeline supporting asynchronous classification, bounding boxes, segmentation masks, and Grad-CAM.',
  },
  {
    icon: faLayerGroup,
    title: 'Interactive Medical Viewer',
    description:
      'Zoom, pan, fullscreen, side-by-side comparison, and independent opacity sliders mapped in original image pixel coordinates.',
  },
  {
    icon: faFileMedical,
    title: 'Clinical PDF Reports',
    description:
      'Generate structured 11-section decision-support reports with clinician review status and print/PDF export.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-palette-canvas text-palette-dark page-enter">
      {/* Top Navbar */}
      <header className="bg-palette-dark text-white border-b border-palette-steel/40 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-md bg-palette-navy border border-palette-steel text-palette-ice flex items-center justify-center flex-shrink-0">
              <FontAwesomeIcon icon={faBone} />
            </div>
            <div className="min-w-0 truncate">
              <span className="text-sm sm:text-base font-bold font-heading tracking-wide text-white whitespace-nowrap pr-1">
                BoneGuard AI
              </span>
              <span className="hidden md:inline text-xs text-palette-sky ml-2">
                Medical Imaging Platform
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
            <ThemeSwitcher />
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-md bg-palette-navy hover:bg-palette-steel text-white border border-palette-steel text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-200 hover:scale-[1.02]"
              >
                <span className="hidden sm:inline">Open Dashboard</span>
                <span className="sm:hidden">Dashboard</span>
                <FontAwesomeIcon icon={faArrowRight} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-md border border-palette-steel text-palette-ice hover:bg-palette-navy text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-200 hover:scale-[1.02]"
                >
                  <FontAwesomeIcon icon={faSignInAlt} />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-palette-navy hover:bg-palette-steel text-white border border-palette-sky/50 text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-200 hover:scale-[1.02]"
                >
                  <FontAwesomeIcon icon={faUserPlus} />
                  <span>Register</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-palette-dark text-white border-b border-palette-steel/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-palette-navy border border-palette-steel text-palette-ice text-xs">
              <FontAwesomeIcon icon={faShieldAlt} />
              <span>RBAC Protected • HttpOnly JWT • AI Adapter Ready</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-white pr-2">
              Orthopedic Imaging & AI Decision-Support Platform
            </h1>
            <p className="text-sm sm:text-base text-palette-ice/90 max-w-2xl leading-relaxed">
              Manage patient records, organize radiographic studies, inspect AI-assisted
              fracture classification, bounding-box localization, segmentation masks, and
              Grad-CAM heatmaps, and generate structured PDF medical reports.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={isAuthenticated ? '/dashboard' : '/login'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-palette-navy hover:bg-palette-steel text-white border border-palette-ice/40 text-sm font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                <span>{isAuthenticated ? 'Go to Clinical Dashboard' : 'Clinician Sign In'}</span>
                <FontAwesomeIcon icon={faArrowRight} />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-palette-ice text-palette-dark hover:bg-white text-sm font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <FontAwesomeIcon icon={faUserPlus} />
                  <span>Create Account</span>
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-palette-navy border border-palette-steel rounded-md p-6 shadow-elevated space-y-4 transition-transform duration-200 hover:scale-[1.015]">
              <div className="flex items-center justify-between border-b border-palette-steel/40 pb-3">
                <span className="text-sm font-bold text-palette-ice">
                  Clinical Pipeline Architecture
                </span>
                <span className="px-2.5 py-0.5 rounded bg-palette-dark text-palette-ice text-xs border border-palette-steel">
                  v1.0
                </span>
              </div>
              <ul className="space-y-2.5 text-xs text-palette-ice/90">
                <li className="p-2.5 rounded bg-palette-dark/70 border border-palette-steel/35">
                  1. Authenticated Patient & Study Intake (JPG / JPEG / PNG)
                </li>
                <li className="p-2.5 rounded bg-palette-dark/70 border border-palette-steel/35">
                  2. Server-Side AI Service Adapter (Mock & External API Ready)
                </li>
                <li className="p-2.5 rounded bg-palette-dark/70 border border-palette-steel/35">
                  3. Interactive Canvas/SVG Radiograph Overlay Viewer
                </li>
                <li className="p-2.5 rounded bg-palette-dark/70 border border-palette-steel/35">
                  4. Clinician Review & PDF Diagnostic Support Reports
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-palette-dark">
            Platform Capabilities
          </h2>
          <p className="text-sm text-palette-navy mt-1">
            Built for secure clinical workflows and modular external AI model integration.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((item, idx) => (
            <div
              key={item.title}
              className={`bg-white border border-palette-steel/40 rounded-md p-5 shadow-subtle card-enter stagger-${
                idx + 1
              } transition-all duration-200 hover:scale-[1.02] hover:border-palette-sky hover:shadow-card`}
            >
              <div className="w-10 h-10 rounded-md bg-palette-navy text-palette-ice flex items-center justify-center mb-3">
                <FontAwesomeIcon icon={item.icon} />
              </div>
              <h3 className="text-base font-bold text-palette-dark mb-1.5 pr-1">
                {item.title}
              </h3>
              <p className="text-xs text-palette-steel leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
}
