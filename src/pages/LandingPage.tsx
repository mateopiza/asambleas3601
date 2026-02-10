import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Mail,
  Users,
  Vote,
  FileText,
  ArrowRight,
  UserX,
  HelpCircle,
  AlertTriangle,
  DollarSign,
  Scale,
  Monitor,
  Headphones,
  Shuffle,
  Send,
  UserCheck,
  MessageSquare,
  BarChart3,
  Shield,
  ClipboardCheck,
  Search,
  FolderOpen,
  CheckCircle2,
  BookOpen,
  ListChecks,
  AlertCircle,
  Gavel,
  Menu,
  X,
  ChevronRight,
  Zap,
  Receipt,
  MessageCircle,
  Megaphone,
  ExternalLink,
} from "lucide-react";

const LandingPage = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMobileMenuOpen(false);
  };

  const navLinks = [
    { label: "Qué es", id: "que-es" },
    { label: "Cómo funciona", id: "como-funciona" },
    { label: "Modalidades", id: "modalidades" },
    { label: "Confianza", id: "confianza" },
    { label: "Guías", id: "guias" },
  ];

  return (
    <div className="min-h-screen font-montserrat text-a360-text">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 bg-a360-deep">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 lg:px-8">
          <button onClick={() => scrollTo("hero")} className="text-xl font-roboto font-black text-white tracking-tight">
            Asamblea<span className="text-a360-green">360</span>
          </button>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-6 md:flex">
            {navLinks.map((l) => (
              <button
                key={l.id}
                onClick={() => scrollTo(l.id)}
                className="text-sm font-medium text-white/80 transition-colors hover:text-white"
              >
                {l.label}
              </button>
            ))}
            <Link
              to="/login"
              className="rounded-lg border border-white/30 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              Acceder
            </Link>
          </nav>

          {/* Mobile toggle */}
          <button className="text-white md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <nav className="flex flex-col gap-2 border-t border-white/10 px-4 pb-4 md:hidden">
            {navLinks.map((l) => (
              <button
                key={l.id}
                onClick={() => scrollTo(l.id)}
                className="py-2 text-left text-sm text-white/80 hover:text-white"
              >
                {l.label}
              </button>
            ))}
            <Link to="/login" className="mt-2 rounded-lg border border-white/30 px-4 py-2 text-center text-sm text-white">
              Acceder
            </Link>
          </nav>
        )}
      </header>

      {/* ── Hero ── */}
      <section id="hero" className="bg-white px-4 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <h1 className="font-roboto text-3xl font-black leading-tight text-a360-deep sm:text-4xl lg:text-5xl">
                Asambleas digitales para Propiedad Horizontal, sin fricción ni caos
              </h1>
              <p className="mt-6 text-base leading-relaxed text-a360-text/80 lg:text-lg">
                Convoca, valida quórum, vota por coeficientes y genera actas con respaldo legal, ya sea autogestionado o con logística completa.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <a
                  href="#cta-final"
                  className="inline-flex items-center gap-2 rounded-lg bg-a360-green px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-a360-blue"
                >
                  Agendar demo <ArrowRight size={16} />
                </a>
                <button
                  onClick={() => scrollTo("como-funciona")}
                  className="inline-flex items-center gap-2 rounded-lg border-2 border-a360-blue px-6 py-3 text-sm font-medium text-a360-blue transition-colors hover:bg-a360-blue/5"
                >
                  Ver cómo funciona
                </button>
              </div>
            </div>

            {/* Flow graphic */}
            <div className="flex items-center justify-center">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { icon: Send, label: "Convocatoria" },
                  { icon: UserCheck, label: "Participación" },
                  { icon: Vote, label: "Votación" },
                  { icon: FileText, label: "Acta" },
                ].map((step, i) => (
                  <div key={step.label} className="flex flex-col items-center gap-2">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-a360-blue/20 bg-a360-gray-light">
                      <step.icon size={28} className="text-a360-blue" strokeWidth={2} />
                    </div>
                    <span className="text-xs font-medium text-a360-text">{step.label}</span>
                    {i < 3 && <ChevronRight size={16} className="hidden text-a360-gray-mid sm:block absolute" style={{ display: "none" }} />}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── El problema ── */}
      <section className="bg-a360-gray-light px-4 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center font-montserrat text-2xl font-medium text-a360-deep sm:text-3xl">
            El problema que resolvemos
          </h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { icon: UserX, title: "Baja asistencia", desc: "Propietarios que no asisten dejan la asamblea sin quórum." },
              { icon: HelpCircle, title: "Confusión en votaciones", desc: "Votos mal contados, confusos o sin ponderación." },
              { icon: AlertTriangle, title: "Errores de quórum", desc: "Coeficientes mal calculados invalidan decisiones." },
              { icon: DollarSign, title: "Logística costosa", desc: "Organizar una asamblea consume tiempo y presupuesto." },
              { icon: Scale, title: "Dudas legales", desc: "Sin respaldo documental, las decisiones quedan expuestas." },
            ].map((pain) => (
              <div key={pain.title} className="rounded-xl border border-a360-gray-mid bg-white p-6">
                <pain.icon size={28} className="text-a360-blue" strokeWidth={2} />
                <h3 className="mt-4 font-montserrat text-base font-medium text-a360-deep">{pain.title}</h3>
                <p className="mt-2 text-sm text-a360-text/70">{pain.desc}</p>
              </div>
            ))}
          </div>
          <p className="mt-12 text-center text-lg font-medium text-a360-blue">
            Asamblea360 elimina la improvisación y convierte la asamblea en un proceso claro, medible y confiable.
          </p>
        </div>
      </section>

      {/* ── Qué es ── */}
      <section id="que-es" className="bg-white px-4 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center font-montserrat text-2xl font-medium text-a360-deep sm:text-3xl">
            Qué es Asamblea360
          </h2>
          <div className="mt-12 grid gap-8 lg:grid-cols-3">
            {[
              { icon: Monitor, title: "Plataforma digital", desc: "Herramienta completa para gestionar asambleas de principio a fin." },
              { icon: Headphones, title: "Servicio asistido", desc: "Equipo humano que planifica, ejecuta y documenta tu asamblea." },
              { icon: Shuffle, title: "Sistema híbrido", desc: "Combina autonomía con acompañamiento según tus necesidades." },
            ].map((col) => (
              <div key={col.title} className="rounded-xl border border-a360-gray-mid p-8">
                <col.icon size={32} className="text-a360-blue" strokeWidth={2} />
                <h3 className="mt-4 font-montserrat text-lg font-medium text-a360-deep">{col.title}</h3>
                <p className="mt-2 text-sm text-a360-text/70">{col.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-12">
            <h3 className="text-center font-montserrat text-lg font-medium text-a360-deep">Incluye</h3>
            <div className="mx-auto mt-6 grid max-w-3xl gap-3 sm:grid-cols-2">
              {[
                "Convocatoria digital",
                "Validación de asistentes",
                "Votación ponderada por coeficientes",
                "Resultados en tiempo real",
                "Generación de actas",
                "Soporte técnico y administrativo",
              ].map((feat) => (
                <div key={feat} className="flex items-center gap-3">
                  <CheckCircle2 size={18} className="shrink-0 text-a360-green" strokeWidth={2} />
                  <span className="text-sm text-a360-text">{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Cómo funciona ── */}
      <section id="como-funciona" className="bg-a360-gray-light px-4 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center font-montserrat text-2xl font-medium text-a360-deep sm:text-3xl">
            Cómo funciona
          </h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { icon: Mail, num: "1", title: "Convocas la asamblea", desc: "Por correo, WhatsApp o web." },
              { icon: UserCheck, num: "2", title: "Validas asistencia", desc: "Verificación de identidad y representación." },
              { icon: MessageSquare, num: "3", title: "Deliberas", desc: "Presencial, virtual o mixta." },
              { icon: Vote, num: "4", title: "Votas por coeficientes", desc: "Ponderación automática y transparente." },
              { icon: BarChart3, num: "5", title: "Generas resultados y acta", desc: "Documentos con respaldo legal." },
            ].map((step) => (
              <div key={step.num} className="flex flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-a360-blue text-white font-roboto text-lg font-black">
                  {step.num}
                </div>
                <step.icon size={24} className="mt-4 text-a360-blue" strokeWidth={2} />
                <h3 className="mt-3 font-montserrat text-sm font-medium text-a360-deep">{step.title}</h3>
                <p className="mt-1 text-xs text-a360-text/70">{step.desc}</p>
              </div>
            ))}
          </div>
          <p className="mt-12 text-center text-base font-medium text-a360-deep">
            Siempre sabrás <span className="text-a360-blue">quién votó, cómo votó y con qué coeficiente</span>.
          </p>
        </div>
      </section>

      {/* ── Modelos de servicio ── */}
      <section id="modalidades" className="bg-white px-4 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center font-montserrat text-2xl font-medium text-a360-deep sm:text-3xl">
            Modelos de servicio
          </h2>
          <div className="mt-12 grid gap-8 lg:grid-cols-3">
            {[
              {
                title: "Licencia Autogestionada",
                audience: "Administradores con equipo interno",
                includes: ["Acceso a la plataforma", "Configuración inicial guiada", "Manuales y soporte básico"],
                highlight: "Control total · Costo eficiente",
                cta: "Quiero la licencia",
              },
              {
                title: "Asamblea Integral",
                audience: "PH que no quiere riesgos ni carga operativa",
                includes: ["Planeación completa", "Convocatoria", "Soporte en tiempo real", "Moderación técnica", "Votaciones y acta final"],
                highlight: "Tú decides, nosotros ejecutamos todo",
                cta: "Delegar mi asamblea",
              },
              {
                title: "Asamblea Híbrida",
                audience: "PH con estructura parcial",
                includes: ["Plataforma completa", "Soporte en momentos críticos", "Acompañamiento parcial"],
                highlight: "Equilibrio entre control y tranquilidad",
                cta: "Explorar modalidad híbrida",
              },
            ].map((model) => (
              <div key={model.title} className="flex flex-col rounded-xl border border-a360-gray-mid bg-a360-gray-light p-8">
                <h3 className="font-montserrat text-lg font-medium text-a360-deep">{model.title}</h3>
                <p className="mt-1 text-sm text-a360-text/60">Para: {model.audience}</p>
                <ul className="mt-6 flex-1 space-y-2">
                  {model.includes.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-a360-text">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-a360-green" strokeWidth={2} />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-sm font-medium text-a360-blue">{model.highlight}</p>
                <a
                  href="#cta-final"
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-a360-green px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-a360-blue"
                >
                  {model.cta} <ArrowRight size={16} />
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Confianza legal ── */}
      <section id="confianza" className="bg-a360-deep px-4 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center font-montserrat text-2xl font-medium text-white sm:text-3xl">
            Confianza legal y trazabilidad
          </h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Shield, title: "Cumplimiento Ley 675", desc: "Marco legal colombiano de Propiedad Horizontal." },
              { icon: ClipboardCheck, title: "Registro de votos", desc: "Cada voto queda vinculado al coeficiente correspondiente." },
              { icon: Search, title: "Trazabilidad total", desc: "Auditoría completa de cada acción en la asamblea." },
              { icon: FolderOpen, title: "Respaldo documental", desc: "Actas, reportes y evidencia descargable." },
            ].map((item) => (
              <div key={item.title} className="text-center">
                <item.icon size={32} className="mx-auto text-a360-green" strokeWidth={2} />
                <h3 className="mt-4 font-montserrat text-base font-medium text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-white/70">{item.desc}</p>
              </div>
            ))}
          </div>
          <p className="mt-12 text-center text-lg font-medium text-white">
            Cada decisión queda registrada, verificable y respaldada.
          </p>
        </div>
      </section>

      {/* ── Guías ── */}
      <section id="guias" className="bg-white px-4 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center font-montserrat text-2xl font-medium text-a360-deep sm:text-3xl">
            Guías y educación
          </h2>
          <p className="mt-4 text-center text-sm text-a360-text/60">
            Guías prácticas para administradores y consejos
          </p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: BookOpen, title: "Tipos de asamblea", desc: "Ordinaria, extraordinaria y de emergencia." },
              { icon: ListChecks, title: "Votaciones", desc: "Mayorías, quórum y coeficientes explicados." },
              { icon: AlertCircle, title: "Errores comunes", desc: "Lo que invalida una asamblea y cómo evitarlo." },
              { icon: Gavel, title: "Modalidades legales", desc: "Presencial, virtual e híbrida según la ley." },
            ].map((guide) => (
              <a
                key={guide.title}
                href="#"
                className="group rounded-xl border border-a360-gray-mid p-6 transition-shadow hover:shadow-md"
              >
                <guide.icon size={28} className="text-a360-blue" strokeWidth={2} />
                <h3 className="mt-4 font-montserrat text-base font-medium text-a360-deep group-hover:text-a360-blue">
                  {guide.title}
                </h3>
                <p className="mt-2 text-sm text-a360-text/70">{guide.desc}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ── Integración S360T ── */}
      <section className="bg-a360-gray-light px-4 py-16 lg:px-8">
        <div className="mx-auto max-w-7xl text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-a360-text/50">Parte del ecosistema</p>
          <h2 className="mt-2 font-roboto text-2xl font-black text-a360-deep">
            Soluciones 360 Technology
          </h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
            {[
              { icon: Zap, label: "Automatización PH" },
              { icon: Receipt, label: "Recaudo" },
              { icon: MessageCircle, label: "PQR" },
              { icon: Megaphone, label: "Comunicaciones" },
            ].map((mod) => (
              <div key={mod.label} className="flex items-center gap-2 rounded-full border border-a360-gray-mid bg-white px-4 py-2">
                <mod.icon size={16} className="text-a360-blue" strokeWidth={2} />
                <span className="text-sm text-a360-text">{mod.label}</span>
              </div>
            ))}
          </div>
          <a
            href="https://s360.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-a360-blue hover:underline"
          >
            Visitar s360.tech <ExternalLink size={14} />
          </a>
        </div>
      </section>

      {/* ── CTA final ── */}
      <section id="cta-final" className="bg-gradient-to-br from-a360-blue to-a360-deep px-4 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="font-roboto text-2xl font-black text-white sm:text-3xl lg:text-4xl">
            Cada copropiedad es distinta. La asamblea también debería serlo.
          </h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#"
              className="inline-flex items-center gap-2 rounded-lg bg-a360-green px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-green-600"
            >
              Agendar demo <ArrowRight size={16} />
            </a>
            <a
              href="#"
              className="inline-flex items-center gap-2 rounded-lg border-2 border-white/40 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              Hablar con un asesor
            </a>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-a360-deep px-4 py-12 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="text-lg font-roboto font-black text-white tracking-tight">
                Asamblea<span className="text-a360-green">360</span>
              </span>
              <p className="mt-3 text-sm text-white/60">
                Plataforma de asambleas digitales y asistidas para Propiedad Horizontal.
              </p>
            </div>
            <div>
              <h4 className="font-montserrat text-sm font-medium text-white">Producto</h4>
              <ul className="mt-3 space-y-2">
                {["Qué es", "Cómo funciona", "Modalidades"].map((l) => (
                  <li key={l}>
                    <button onClick={() => scrollTo(l === "Qué es" ? "que-es" : l === "Cómo funciona" ? "como-funciona" : "modalidades")} className="text-sm text-white/60 hover:text-white">
                      {l}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-montserrat text-sm font-medium text-white">Legal</h4>
              <ul className="mt-3 space-y-2">
                {["Confianza y trazabilidad", "Guías"].map((l) => (
                  <li key={l}>
                    <button onClick={() => scrollTo(l === "Guías" ? "guias" : "confianza")} className="text-sm text-white/60 hover:text-white">
                      {l}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-montserrat text-sm font-medium text-white">Contacto</h4>
              <ul className="mt-3 space-y-2 text-sm text-white/60">
                <li>info@s360t.app</li>
                <li>Bogotá, Colombia</li>
              </ul>
            </div>
          </div>
          <div className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-white/40">
            © {new Date().getFullYear()} Soluciones 360 Technology. Todos los derechos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
