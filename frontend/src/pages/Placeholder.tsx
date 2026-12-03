import { ArrowRight, Construction } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { rutaInicio } from '../lib/roles'

export function Placeholder({
  titulo,
  descripcion,
  sprint
}: {
  titulo: string
  descripcion: string
  sprint: string
}) {
  const { usuario } = useAuth()

  return (
    <div className="page">
      <div className="placeholder-card">
        <div className="placeholder-icon">
          <Construction size={30} />
        </div>
        <span className="eyebrow">{sprint}</span>
        <h1>{titulo}</h1>
        <p>{descripcion}</p>
        <p className="placeholder-note">
          Esta sección se habilita en la siguiente entrega del proyecto.
        </p>
        <Link to={usuario ? rutaInicio(usuario.rol) : '/login'} className="btn btn-primary">
          Volver al inicio <ArrowRight size={17} />
        </Link>
      </div>
    </div>
  )
}
