import { useEffect, useRef, useState } from 'react'
import logo from '../../assets/logo_rrm.png'
import GestionProximamente from './GestionProximamente'
import ResidentesListado from './ResidentesListado'
import GestionConfig from './GestionConfig'
import ControlesDiarios from './ControlesDiarios'
import ReportesTurno from './ReportesTurno'
import Medicacion from './Medicacion'
import Actividades, { OrganizarActividades } from './Actividades'
import Banos from './Banos'
import Inicio from './Inicio'
import Personal from './Personal'
import Asistencia from './Asistencia'
import CampanaAvisos from './Avisos'
import {
  LayoutDashboard, Users, HeartPulse, ClipboardList, History, Pill, Bath, Contact, Building2, Settings, CalendarRange,
  ArrowLeft, LogOut, ListChecks, Menu, PanelLeftClose, PanelLeftOpen, MapPin,
} from 'lucide-react'
import './gestion.css'

// Pantalla completa de Gestión: menú lateral claro (en móvil, desplegable).
const I = {
  inicio: LayoutDashboard, residentes: Users, controles: HeartPulse, reportes: ClipboardList, historial: History,
  medicacion: Pill, banos: Bath, actividades: ListChecks, personal: Contact, centro: Building2, config: Settings,
}

const SECCIONES = [
  { items: [{ id: 'inicio', label: 'Inicio', icon: I.inicio }] },
  {
    titulo: 'Residentes',
    items: [
      { id: 'listado',    label: 'Listado',            icon: I.residentes },
      { id: 'controles',  label: 'Controles diarios',  icon: I.controles },
      { id: 'reportes',   label: 'Reportes de turno',  icon: I.reportes },
      { id: 'historial',  label: 'Historial',          icon: I.historial },
      { id: 'medicacion', label: 'Medicación',         icon: I.medicacion },
    ],
  },
  {
    titulo: 'Actividades',
    items: [
      { id: 'asistencia',  label: 'Entradas y salidas', icon: MapPin },
      { id: 'actividades', label: 'Mis actividades', icon: I.actividades },
      { id: 'banos',       label: 'Baños',           icon: I.banos },
    ],
  },
  {
    titulo: 'Centro',
    items: [
      { id: 'personal', label: 'Personal y horarios', icon: I.personal },
      { id: 'organizar', label: 'Organizar actividades', icon: CalendarRange },
      { id: 'centro',   label: 'Instalaciones', icon: I.centro },
      { id: 'config',   label: 'Configuración', icon: I.config },
    ],
  },
]
const LISTOS = new Set(['listado', 'controles', 'reportes', 'medicacion', 'actividades', 'asistencia', 'banos', 'personal', 'organizar', 'config'])
const TITULOS = Object.fromEntries(SECCIONES.flatMap(s => s.items.map(i => [i.id, i.label])))

function Icono({ icon: C }) {
  return <C className="gl-icon" size={20} strokeWidth={1.75} aria-hidden="true" />
}

function iniciales(nombre = '') {
  const p = nombre.trim().split(/\s+/).filter(Boolean)
  return ((p[0]?.[0] || '') + (p[1]?.[0] || '')).toUpperCase() || '?'
}

export default function GestionLayout({ usuario, onUsuario, onLogout, onSalir }) {
  const permisos = usuario?.permisos || {}
  const acciones = usuario?.acciones || {}
  const tiene = (mod, acc) => (acciones[mod] || []).includes(acc)
  // Inicio, Mis actividades y Configuración (Mi cuenta) siempre; lo demás según permisos
  const permitido = (id) => id === 'inicio' || id === 'config' || id === 'actividades' || id === 'asistencia' || (id === 'organizar' ? !!permisos.actividades : !!permisos[id])
  const secciones = SECCIONES
    .map(s => ({ ...s, items: s.items.filter(i => permitido(i.id)) }))
    .filter(s => s.items.length)
  const [vista, setVista] = useState('inicio')
  const [subVista, setSubVista] = useState(null)   // pestaña con la que se abre un módulo desde Inicio
  const [menuMovil, setMenuMovil] = useState(false)
  const rootRef = useRef(null)
  // Una sola campanita: en la barra lateral (computadora) o arriba (teléfono)
  const consulta = '(max-width: 860px)'
  const [movil, setMovil] = useState(() => window.matchMedia?.(consulta).matches || false)
  useEffect(() => {
    const m = window.matchMedia?.(consulta)
    if (!m) return
    const f = () => setMovil(m.matches)
    m.addEventListener?.('change', f)
    return () => m.removeEventListener?.('change', f)
  }, [])
  const [colapsado, setColapsado] = useState(() => {
    try { return localStorage.getItem('rrm_gestion_sidebar') === 'colapsado' } catch { return false }
  })

  useEffect(() => {
    try { localStorage.setItem('rrm_gestion_sidebar', colapsado ? 'colapsado' : 'abierto') } catch {}
  }, [colapsado])

  // Atajo: [ para mostrar/ocultar la barra lateral
  useEffect(() => {
    function onKey(e) {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey) return
      if (e.key === '[') setColapsado(c => !c)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])


  function ir(id, sub = null) {
    setVista(id)
    setSubVista(sub)
    setMenuMovil(false)
  }

  return (
    <div className={`gl-root${colapsado ? " colapsado" : ""}`} ref={rootRef}>
      <aside className={`gl-sidebar${menuMovil ? ' open' : ''}`}>
        <div className="gl-brand">
          <img src={logo} alt="" />
          <div>
            <strong>Refugio Mendoza</strong>
            <span>Gestión</span>
          </div>
        </div>

        <button className="gl-toggle" onClick={() => setColapsado(c => !c)}
          aria-label={colapsado ? 'Mostrar barra lateral' : 'Ocultar barra lateral'}
          title={(colapsado ? 'Mostrar' : 'Ocultar') + ' barra  ·  tecla ['}>
          <Icono icon={colapsado ? PanelLeftOpen : PanelLeftClose} />
        </button>

        <nav className="gl-menu">
          {secciones.map((s, i) => (
            <div key={i} className="gl-section" style={{ '--sec': i }}>
              {s.titulo && <div className="gl-section-title">{s.titulo}</div>}
              {s.items.map((item, j) => (
                <button key={item.id} style={{ '--i': i * 3 + j }} className={`gl-item${vista === item.id ? ' active' : ''}`} onClick={() => ir(item.id)} data-side={item.label}>
                  <Icono icon={item.icon} />
                  <span>{item.label}</span>
                  {!LISTOS.has(item.id) && item.id !== 'inicio' && <em className="gl-soon">Pronto</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <button className="gl-item gl-back" onClick={onSalir} data-side="Volver a la app">
          <Icono icon={ArrowLeft} /><span>Volver a la app</span>
        </button>

        <div className="gl-user">
          <div className="gl-user-avatar">{iniciales(usuario?.nombre)}</div>
          <div className="gl-user-text">
            <strong>{usuario?.nombre}</strong>
            <span>{usuario?.rol_label || usuario?.rol}</span>
          </div>
          {!movil && <CampanaAvisos className="gl-campana-lateral" onIr={(id, sub) => permitido(id) && ir(id, sub)} />}
          <button className="gl-icon-btn" onClick={onLogout} title="Cerrar sesión" aria-label="Cerrar sesión">
            <Icono icon={LogOut} />
          </button>
        </div>
      </aside>

      {menuMovil && <div className="gl-backdrop" onClick={() => setMenuMovil(false)} />}

      <main className="gl-main">
        <div className="gl-topbar">
          <button className="gl-icon-btn" onClick={() => setMenuMovil(true)} aria-label="Abrir menú">
            <Icono icon={Menu} />
          </button>
          <strong>{TITULOS[vista]}</strong>
          {movil && <CampanaAvisos className="gl-campana-movil" onIr={(id, sub) => permitido(id) && ir(id, sub)} />}
        </div>

        <div className="gl-page" key={vista}>
          {vista === 'inicio'
            ? <Inicio usuario={usuario} permisos={permisos} onIr={(id, sub) => permitido(id) && ir(id, sub)} />
            : vista === 'listado'
            ? <ResidentesListado puedeEditar={tiene('listado', 'editar')} puedeCrear={tiene('listado', 'crear')} permisos={permisos} acciones={acciones} />
            : vista === 'controles'
            ? <ControlesDiarios puedeEditar={permisos.controles === 'editar'} puedeEliminar={tiene('controles', 'eliminar')} />
            : vista === 'reportes'
            ? <ReportesTurno usuario={usuario} puedeEditar={permisos.reportes === 'editar'} puedeEliminar={tiene('reportes', 'eliminar')}
                puedeCapturarSignos={permisos.controles === 'editar'} onIr={id => permitido(id) && ir(id)} />
            : vista === 'medicacion'
            ? <Medicacion puedeEditar={permisos.medicacion === 'editar'} />
            : vista === 'actividades'
            ? <Actividades usuario={usuario} />
            : vista === 'organizar'
            ? <OrganizarActividades permisos={permisos} inicial={subVista} />
            : vista === 'asistencia'
            ? <Asistencia permisos={permisos} acciones={acciones} inicial={subVista} />
            : vista === 'personal'
            ? <Personal permisos={permisos} acciones={acciones} />
            : vista === 'banos'
            ? <Banos puedeEditar={permisos.banos === 'editar'} />
            : vista === 'config'
            ? <GestionConfig usuario={usuario} onUsuario={onUsuario} permisos={permisos} acciones={acciones} inicial={subVista} />
            : (
              <>
                <header className="gl-header"><h1>{TITULOS[vista]}</h1></header>
                <GestionProximamente embebido />
              </>
            )}
        </div>
      </main>
    </div>
  )
}
