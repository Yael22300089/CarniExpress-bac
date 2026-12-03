import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'

type TipoToast = 'exito' | 'error' | 'info'

interface Toast {
  id: number
  mensaje: string
  tipo: TipoToast
}

interface ToastContextValue {
  mostrarToast: (mensaje: string, tipo?: TipoToast) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const siguienteId = useRef(1)

  const quitar = useCallback((id: number) => {
    setToasts((actuales) => actuales.filter((t) => t.id !== id))
  }, [])

  const mostrarToast = useCallback(
    (mensaje: string, tipo: TipoToast = 'info') => {
      const id = siguienteId.current++
      setToasts((actuales) => [...actuales, { id, mensaje, tipo }])
      window.setTimeout(() => quitar(id), 4200)
    },
    [quitar]
  )

  return (
    <ToastContext.Provider value={{ mostrarToast }}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((toast) => {
          const Icono =
            toast.tipo === 'exito' ? CheckCircle2 : toast.tipo === 'error' ? XCircle : Info
          return (
            <div key={toast.id} className={`toast toast-${toast.tipo}`}>
              <Icono size={19} />
              <span>{toast.mensaje}</span>
              <button
                type="button"
                className="toast-close"
                onClick={() => quitar(toast.id)}
                aria-label="Cerrar aviso"
              >
                <X size={16} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const contexto = useContext(ToastContext)
  if (!contexto) throw new Error('useToast debe usarse dentro de ToastProvider')
  return contexto
}
