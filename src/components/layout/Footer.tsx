import { Link } from 'react-router-dom'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="border-t border-subtle bg-midnight/90 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-5 md:gap-12 pb-12 border-b border-subtle">
          {/* Brand Info */}
          <div className="col-span-2 space-y-3">
            <Link
              to="/"
              className="font-display text-xl font-extrabold tracking-wider text-white hover:text-lime transition-colors inline-block"
            >
              TY<span className="text-lime">PO</span>
            </Link>
            <p className="font-serif text-sm italic text-muted">
              Write. Type. Compete.
            </p>
            <p className="text-xs leading-relaxed text-muted max-w-sm">
              The dual-engine platform combining intelligent AI-evaluated essay writing with competitive real-time 3D typing motorsport.
            </p>
          </div>

          {/* Column: Writing Studio */}
          <div className="space-y-3">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-white">
              Writing
            </h4>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <Link to="/writing" className="hover:text-lime transition-colors">
                  Writing Studio
                </Link>
              </li>
              <li>
                <Link to="/writing/arena" className="hover:text-lime transition-colors">
                  AI Writing Arena
                </Link>
              </li>
              <li>
                <Link to="/writing" className="hover:text-lime transition-colors">
                  Topic Library
                </Link>
              </li>
            </ul>
          </div>

          {/* Column: Typing & Racing */}
          <div className="space-y-3">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-white">
              Motorsport
            </h4>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <Link to="/arena" className="hover:text-lime transition-colors">
                  Solo Typing Arena
                </Link>
              </li>
              <li>
                <Link to="/multiplayer" className="hover:text-lime transition-colors">
                  Multiplayer Grand Prix
                </Link>
              </li>
              <li>
                <Link to="/garage" className="hover:text-lime transition-colors">
                  3D Vehicle Garage
                </Link>
              </li>
            </ul>
          </div>

          {/* Column: Platform & Account */}
          <div className="space-y-3">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-white">
              Platform
            </h4>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <Link to="/leaderboards" className="hover:text-lime transition-colors">
                  Leaderboards
                </Link>
              </li>
              <li>
                <Link to="/analytics" className="hover:text-lime transition-colors">
                  Performance Lab
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-lime transition-colors">
                  Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col items-center justify-between gap-4 sm:flex-row text-xs text-muted">
          <p>
            &copy; {CURRENT_YEAR} TYPO. Crafted for writers and high-performance typists.
          </p>
          <div className="flex items-center gap-6">
            <span>Server Authoritative</span>
            <span>•</span>
            <span>Argon2id Encrypted</span>
            <span>•</span>
            <span>Zero Pay-to-Win</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
