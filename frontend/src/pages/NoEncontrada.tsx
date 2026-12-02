import { Home } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NoEncontrada() {
  return (
    <div className="notfound">
      <img src="/logo.svg" alt="" />
      <span className="eyebrow">Error 404</span>
      <h1>Esta página no existe</h1>
      <p>Puede que el enlace haya cambiado o ya no esté disponible.</p>
      <Link to="/" className="btn btn-primary">
        <Home size={17} /> Ir al inicio
      </Link>
    </div>
  )
}
