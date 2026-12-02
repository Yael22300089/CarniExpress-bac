import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RutaProtegida } from './components/RutaProtegida'
import { useAuth } from './context/AuthContext'
import { rutaInicio } from './lib/roles'
import { Login } from './pages/Login'
import { NoEncontrada } from './pages/NoEncontrada'
import { Perfil } from './pages/Perfil'
import { Placeholder } from './pages/Placeholder'
import { Registro } from './pages/Registro'

function Inicio() {
  const { usuario } = useAuth()
  return <Navigate to={usuario ? rutaInicio(usuario.rol) : '/login'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />

      <Route
        element={
          <RutaProtegida>
            <Layout />
          </RutaProtegida>
        }
      >
        <Route path="/" element={<Inicio />} />

        <Route
          path="/catalogo"
          element={
            <RutaProtegida roles={['CLIENTE']}>
              <Placeholder
                titulo="Catálogo de cortes"
                descripcion="Aquí podrás explorar los cortes por categoría, buscar por nombre y ver el detalle de cada producto."
                sprint="Sprint 2"
              />
            </RutaProtegida>
          }
        />

        <Route
          path="/carrito"
          element={
            <RutaProtegida roles={['CLIENTE']}>
              <Placeholder
                titulo="Tu carrito"
                descripcion="Aquí podrás ajustar las cantidades por kilogramo, eliminar productos y revisar el total."
                sprint="Sprint 3"
              />
            </RutaProtegida>
          }
        />

        <Route
          path="/checkout"
          element={
            <RutaProtegida roles={['CLIENTE']}>
              <Placeholder
                titulo="Confirmar pedido"
                descripcion="Aquí capturarás tu ubicación, teléfono y método de pago para enviar el pedido."
                sprint="Sprint 4"
              />
            </RutaProtegida>
          }
        />

        <Route
          path="/pedidos"
          element={
            <RutaProtegida roles={['CLIENTE']}>
              <Placeholder
                titulo="Mis pedidos"
                descripcion="Aquí verás tus pedidos y el avance en la línea de tiempo de 4 etapas."
                sprint="Sprint 5"
              />
            </RutaProtegida>
          }
        />

        <Route
          path="/pedidos/:id"
          element={
            <RutaProtegida roles={['CLIENTE']}>
              <Placeholder
                titulo="Seguimiento del pedido"
                descripcion="Aquí consultarás el detalle, el folio y el estado de tu pedido en tiempo real."
                sprint="Sprint 5"
              />
            </RutaProtegida>
          }
        />

        <Route
          path="/pedido/:id/exito"
          element={
            <RutaProtegida roles={['CLIENTE']}>
              <Placeholder
                titulo="Pedido confirmado"
                descripcion="Aquí verás la confirmación con tu folio único y el acceso al seguimiento."
                sprint="Sprint 5"
              />
            </RutaProtegida>
          }
        />

        <Route
          path="/panel"
          element={
            <RutaProtegida roles={['EMPLEADO', 'ADMIN']}>
              <Placeholder
                titulo="Panel de pedidos"
                descripcion="Aquí el personal verá los pedidos entrantes, contadores y filtros por estado."
                sprint="Sprint 6"
              />
            </RutaProtegida>
          }
        />

        <Route
          path="/entregas"
          element={
            <RutaProtegida roles={['REPARTIDOR']}>
              <Placeholder
                titulo="Mis entregas"
                descripcion="Aquí el repartidor verá sus entregas asignadas, podrá llamar al cliente y abrir la ruta."
                sprint="Sprint 8"
              />
            </RutaProtegida>
          }
        />

        <Route
          path="/entregas/:id"
          element={
            <RutaProtegida roles={['REPARTIDOR']}>
              <Placeholder
                titulo="Detalle de entrega"
                descripcion="Aquí el repartidor confirmará la entrega y el cobro del pedido."
                sprint="Sprint 8"
              />
            </RutaProtegida>
          }
        />

        <Route path="/perfil" element={<Perfil />} />
        <Route path="*" element={<NoEncontrada />} />
      </Route>
    </Routes>
  )
}
