import { Link, useLocation } from 'react-router-dom'

export default function NavBar() {
  const location = useLocation()
  const pathname = location.pathname

  return (
    <div className="navBar">
      <div className="navInner">
        <div className="brand">
          <div className="brandTitle">Weather Dashboard</div>
          <div className="brandSub">Open-Meteo • GPS localized • Mobile charts</div>
        </div>

        <div className="navLinks">
          <Link
            to="/"
            className={`navLink ${pathname === '/' ? 'navLinkActive' : ''}`}
          >
            Current
          </Link>
          <Link
            to="/history"
            className={`navLink ${
              pathname === '/history' ? 'navLinkActive' : ''
            }`}
          >
            Historical
          </Link>
        </div>
      </div>
    </div>
  )
}

