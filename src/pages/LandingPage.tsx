import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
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

const easeOut: [number, number, number, number] = [0, 0, 0.2, 1];

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeOut } },
};

const stagger: Variants = {
  visible: { transition: { staggerChildren: 0.1 } },
};

const fadeUpChild: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeOut } },
};

const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: easeOut } },
};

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
      <header className="sticky top-0 z-50 bg-a360-deep/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 lg:px-8">
          <button onClick={() => scrollTo("hero")} className="flex items-center gap-2 text-xl font-roboto font-black text-white tracking-tight">
            <img src="https://plataforma360.online/cdn/logo/LogoS360t-21.svg" alt="S360T" className="h-10" />
            Asamblea<span className="text-a360-green">360</span>
          </button>

          <nav className="hidden items-center gap-4 md:flex">
            {navLinks.map((l) => (
              <button
                key={l.id}
                onClick={() => scrollTo(l.id)}
                className="text-sm font-medium text-white/70 transition-colors hover:text-white"
              >
                {l.label}
              </button>
            ))}
            <a
              href="https://as1-costaazul.s360t.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-a360-green px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-a360-green/90"
            >
              CONVOCATORIA <ExternalLink size={12} />
            </a>
            <a
              href="https://asamblea.s360.tech/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-a360-blue px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-a360-blue/90"
            >
              ASAMBLEAS 360 <ExternalLink size={12} />
            </a>
            <Link
              to="/login"
              className="rounded-lg border border-white/30 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              Acceder
            </Link>
          </nav>

          <button className="text-white md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav className="flex flex-col gap-2 border-t border-white/10 px-5 pb-4 md:hidden">
            {navLinks.map((l) => (
              <button
                key={l.id}
                onClick={() => scrollTo(l.id)}
                className="py-2 text-left text-sm text-white/80 hover:text-white"
              >
                {l.label}
              </button>
            ))}
            <a href="https://as1-costaazul.s360t.app" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 rounded-lg bg-a360-green px-4 py-2 text-sm font-semibold text-white">
              CONVOCATORIA <ExternalLink size={12} />
            </a>
            <a href="https://asamblea.s360.tech/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 rounded-lg bg-a360-blue px-4 py-2 text-sm font-semibold text-white">
              ASAMBLEAS 360 <ExternalLink size={12} />
            </a>
            <Link to="/login" className="mt-1 rounded-lg border border-white/30 px-4 py-2 text-center text-sm text-white">
              Acceder
            </Link>
          </nav>
        )}
      </header>

      {/* ── Hero ── */}
      <section id="hero" className="relative overflow-hidden bg-white px-5 py-20 lg:px-8 lg:py-28">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-a360-blue/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-a360-blue/5 blur-3xl" />

        <div className="relative mx-auto max-w-6xl">
          <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_0.8fr]">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={stagger}
            >
              <motion.div variants={fadeUpChild} className="mb-4 inline-flex items-center gap-2 rounded-full border border-a360-blue/20 bg-a360-blue/5 px-4 py-1.5">
                <Zap size={14} className="text-a360-blue" />
                <span className="text-xs font-medium text-a360-blue">Plataforma líder en asambleas PH</span>
              </motion.div>
              <motion.h1 variants={fadeUpChild} className="font-roboto text-3xl font-black leading-tight text-a360-deep sm:text-4xl lg:text-5xl">
                Asambleas digitales para Propiedad Horizontal, <span className="text-a360-blue">sin fricción ni caos</span>
              </motion.h1>
              <motion.p variants={fadeUpChild} className="mt-5 max-w-xl text-base leading-relaxed text-a360-text/70 lg:text-lg">
                Convoca, valida quórum, vota por coeficientes y genera actas con respaldo legal, ya sea autogestionado o con logística completa.
              </motion.p>
              <motion.div variants={fadeUpChild} className="mt-8 flex flex-wrap gap-4">
                <a
                  href="#cta-final"
                  className="inline-flex items-center gap-2 rounded-lg bg-a360-green px-7 py-3.5 text-sm font-medium text-white shadow-lg shadow-a360-green/25 transition-all hover:bg-a360-blue hover:shadow-a360-blue/25"
                >
                  Agendar demo <ArrowRight size={16} />
                </a>
                <button
                  onClick={() => scrollTo("como-funciona")}
                  className="inline-flex items-center gap-2 rounded-lg border-2 border-a360-blue px-7 py-3.5 text-sm font-medium text-a360-blue transition-all hover:bg-a360-blue hover:text-white"
                >
                  Ver cómo funciona
                </button>
              </motion.div>
            </motion.div>

            {/* Flow graphic */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={stagger}
              className="flex items-center justify-center"
            >
              <div className="grid grid-cols-2 gap-4 sm:gap-5">
                {[
                  { icon: Send, label: "Convocatoria", num: "01" },
                  { icon: UserCheck, label: "Participación", num: "02" },
                  { icon: Vote, label: "Votación", num: "03" },
                  { icon: FileText, label: "Acta", num: "04" },
                ].map((step) => (
                  <motion.div key={step.label} variants={scaleIn} className="flex flex-col items-center gap-2 rounded-2xl border border-a360-gray-mid bg-a360-gray-light p-5 shadow-sm">
                    <span className="text-[10px] font-bold tracking-widest text-a360-blue/40">{step.num}</span>
                    <step.icon size={28} className="text-a360-blue" strokeWidth={1.8} />
                    <span className="text-xs font-medium text-a360-deep">{step.label}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── El problema ── */}
      <section className="bg-a360-gray-light px-5 py-20 lg:px-8 lg:py-24">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="mx-auto max-w-6xl"
        >
          <motion.p variants={fadeUpChild} className="text-center text-xs font-semibold uppercase tracking-widest text-a360-blue">¿Te suena familiar?</motion.p>
          <motion.h2 variants={fadeUpChild} className="mt-2 text-center font-montserrat text-2xl font-semibold text-a360-deep sm:text-3xl">
            El problema que resolvemos
          </motion.h2>

          <motion.div variants={fadeUpChild} className="mt-12 flex gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-5 lg:overflow-visible">
            {[
              { icon: UserX, title: "Baja asistencia", desc: "Propietarios que no asisten dejan la asamblea sin quórum." },
              { icon: HelpCircle, title: "Confusión en votaciones", desc: "Votos mal contados, confusos o sin ponderación." },
              { icon: AlertTriangle, title: "Errores de quórum", desc: "Coeficientes mal calculados invalidan decisiones." },
              { icon: DollarSign, title: "Logística costosa", desc: "Organizar una asamblea consume tiempo y presupuesto." },
              { icon: Scale, title: "Dudas legales", desc: "Sin respaldo documental, las decisiones quedan expuestas." },
            ].map((pain) => (
              <div key={pain.title} className="flex min-w-[200px] flex-col items-center rounded-xl bg-white p-5 text-center shadow-sm lg:min-w-0">
                <pain.icon size={22} className="text-a360-blue" strokeWidth={2} />
                <h3 className="mt-3 text-sm font-semibold text-a360-deep">{pain.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-a360-text/65">{pain.desc}</p>
              </div>
            ))}
          </motion.div>

          <motion.p variants={fadeUpChild} className="mx-auto mt-10 max-w-xl text-center text-sm font-medium text-a360-blue">
            Asamblea360 elimina la improvisación y convierte la asamblea en un proceso claro, medible y confiable.
          </motion.p>
        </motion.div>
      </section>

      {/* ── Qué es ── */}
      <section id="que-es" className="bg-white px-5 py-20 lg:px-8 lg:py-24">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="mx-auto max-w-6xl"
        >
          <motion.p variants={fadeUpChild} className="text-center text-xs font-semibold uppercase tracking-widest text-a360-blue">Nuestra solución</motion.p>
          <motion.h2 variants={fadeUpChild} className="mt-2 text-center font-montserrat text-2xl font-semibold text-a360-deep sm:text-3xl">
            Qué es Asamblea360
          </motion.h2>

          <motion.div variants={fadeUpChild} className="mt-12 space-y-6 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-px lg:overflow-hidden lg:rounded-2xl lg:border lg:border-a360-gray-mid">
            {[
              { icon: Monitor, title: "Plataforma digital", desc: "Herramienta completa para gestionar asambleas de principio a fin." },
              { icon: Headphones, title: "Servicio asistido", desc: "Equipo humano que planifica, ejecuta y documenta tu asamblea." },
              { icon: Shuffle, title: "Sistema híbrido", desc: "Combina autonomía con acompañamiento según tus necesidades." },
            ].map((col, i) => (
              <div key={col.title} className={`flex items-start gap-4 p-7 lg:p-8 ${i < 2 ? "lg:border-r lg:border-a360-gray-mid" : ""} bg-white`}>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-a360-blue/10">
                  <col.icon size={22} className="text-a360-blue" strokeWidth={2} />
                </div>
                <div>
                  <h3 className="font-montserrat text-base font-semibold text-a360-deep">{col.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-a360-text/65">{col.desc}</p>
                </div>
              </div>
            ))}
          </motion.div>

          <motion.div variants={fadeUpChild} className="mt-10">
            <h3 className="text-center text-sm font-semibold uppercase tracking-wider text-a360-deep/60">Incluye</h3>
            <div className="mx-auto mt-5 grid max-w-3xl gap-x-8 gap-y-2.5 sm:grid-cols-2">
              {[
                "Convocatoria digital",
                "Validación de asistentes",
                "Votación ponderada por coeficientes",
                "Resultados en tiempo real",
                "Generación de actas",
                "Soporte técnico y administrativo",
              ].map((feat) => (
                <div key={feat} className="flex items-center gap-2.5">
                  <CheckCircle2 size={16} className="shrink-0 text-a360-green" strokeWidth={2.5} />
                  <span className="text-sm text-a360-text/80">{feat}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* ── Cómo funciona ── */}
      <section id="como-funciona" className="bg-a360-gray-light px-5 py-20 lg:px-8 lg:py-24">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="mx-auto max-w-6xl"
        >
          <motion.p variants={fadeUpChild} className="text-center text-xs font-semibold uppercase tracking-widest text-a360-blue">Paso a paso</motion.p>
          <motion.h2 variants={fadeUpChild} className="mt-2 text-center font-montserrat text-2xl font-semibold text-a360-deep sm:text-3xl">
            Cómo funciona
          </motion.h2>

          <motion.div variants={fadeUpChild} className="relative mt-12">
            <div className="pointer-events-none absolute left-0 right-0 top-6 hidden h-px bg-a360-blue/15 lg:block" />

            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
              {[
                { icon: Mail, num: "1", title: "Convocas la asamblea", desc: "Por correo, WhatsApp o web." },
                { icon: UserCheck, num: "2", title: "Validas asistencia", desc: "Verificación de identidad y representación." },
                { icon: MessageSquare, num: "3", title: "Deliberas", desc: "Presencial, virtual o mixta." },
                { icon: Vote, num: "4", title: "Votas por coeficientes", desc: "Ponderación automática y transparente." },
                { icon: BarChart3, num: "5", title: "Generas resultados", desc: "Acta con respaldo legal." },
              ].map((step, i) => (
                <motion.div
                  key={step.num}
                  variants={fadeUpChild}
                  custom={i}
                  className="relative flex flex-col items-center text-center"
                >
                  <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-a360-blue font-roboto text-sm font-black text-white shadow-md">
                    {step.num}
                  </div>
                  <step.icon size={20} className="mt-4 text-a360-blue/60" strokeWidth={2} />
                  <h3 className="mt-2 text-sm font-semibold text-a360-deep">{step.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-a360-text/60">{step.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.p variants={fadeUpChild} className="mx-auto mt-12 max-w-lg rounded-lg bg-white px-5 py-3 text-center text-sm font-medium text-a360-deep shadow-sm">
            Siempre sabrás <span className="text-a360-blue">quién votó, cómo votó y con qué coeficiente</span>.
          </motion.p>
        </motion.div>
      </section>

      {/* ── Modelos de servicio ── */}
      <section id="modalidades" className="bg-white px-5 py-20 lg:px-8 lg:py-24">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="mx-auto max-w-5xl"
        >
          <motion.p variants={fadeUpChild} className="text-center text-xs font-semibold uppercase tracking-widest text-a360-blue">Elige tu modelo</motion.p>
          <motion.h2 variants={fadeUpChild} className="mt-2 text-center font-montserrat text-2xl font-semibold text-a360-deep sm:text-3xl">
            Modelos de servicio
          </motion.h2>
          <motion.div variants={fadeUpChild} className="mt-12 grid gap-6 lg:grid-cols-3">
            {[
              {
                title: "Licencia Autogestionada",
                audience: "Administradores con equipo interno",
                includes: ["Acceso a la plataforma", "Configuración inicial guiada", "Manuales y soporte básico"],
                highlight: "Control total · Costo eficiente",
                cta: "Quiero la licencia",
                featured: false,
              },
              {
                title: "Asamblea Integral",
                audience: "PH que no quiere riesgos ni carga operativa",
                includes: ["Planeación completa", "Convocatoria", "Soporte en tiempo real", "Moderación técnica", "Votaciones y acta final"],
                highlight: "Tú decides, nosotros ejecutamos todo",
                cta: "Delegar mi asamblea",
                featured: true,
              },
              {
                title: "Asamblea Híbrida",
                audience: "PH con estructura parcial",
                includes: ["Plataforma completa", "Soporte en momentos críticos", "Acompañamiento parcial"],
                highlight: "Equilibrio entre control y tranquilidad",
                cta: "Explorar modalidad híbrida",
                featured: false,
              },
            ].map((model) => (
              <motion.div
                key={model.title}
                variants={scaleIn}
                className={`relative flex flex-col rounded-2xl p-7 transition-all hover:-translate-y-0.5 ${
                  model.featured
                    ? "border-2 border-a360-blue bg-a360-deep text-white shadow-xl"
                    : "border border-a360-gray-mid bg-white shadow-sm hover:shadow-md"
                }`}
              >
                {model.featured && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-a360-green px-4 py-1 text-xs font-semibold text-white shadow">
                    Más popular
                  </div>
                )}
                <h3 className={`font-montserrat text-lg font-semibold ${model.featured ? "text-white" : "text-a360-deep"}`}>{model.title}</h3>
                <p className={`mt-1 text-sm ${model.featured ? "text-white/60" : "text-a360-text/50"}`}>Para: {model.audience}</p>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {model.includes.map((item) => (
                    <li key={item} className={`flex items-start gap-2.5 text-sm ${model.featured ? "text-white/90" : "text-a360-text/80"}`}>
                      <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-a360-green" strokeWidth={2.5} />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className={`mt-5 text-xs font-semibold ${model.featured ? "text-a360-green" : "text-a360-blue"}`}>{model.highlight}</p>
                <a
                  href="#cta-final"
                  className={`mt-4 inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-medium transition-all ${
                    model.featured
                      ? "bg-a360-green text-white shadow-lg shadow-a360-green/30 hover:bg-green-500"
                      : "bg-a360-blue text-white hover:bg-a360-deep"
                  }`}
                >
                  {model.cta} <ArrowRight size={14} />
                </a>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* ── Confianza legal ── */}
      <section id="confianza" className="relative overflow-hidden bg-a360-deep px-5 py-20 lg:px-8 lg:py-24">
        <div className="pointer-events-none absolute -left-40 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-a360-blue/10 blur-3xl" />
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={stagger}
          className="relative mx-auto max-w-6xl"
        >
          <motion.p variants={fadeUpChild} className="text-center text-xs font-semibold uppercase tracking-widest text-a360-green">Respaldo total</motion.p>
          <motion.h2 variants={fadeUpChild} className="mt-2 text-center font-montserrat text-2xl font-semibold text-white sm:text-3xl">
            Cumplimiento legal y trazabilidad
          </motion.h2>
          <motion.p variants={fadeUpChild} className="mx-auto mt-4 max-w-2xl text-center text-sm leading-relaxed text-white/70">
            Asamblea360 está diseñada para cumplir con la <strong className="text-white">Ley 675 de 2001</strong> de Propiedad Horizontal en Colombia.
          </motion.p>

          <motion.div variants={fadeUpChild} className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/10 sm:grid-cols-2">
            {[
              {
                icon: Shield,
                title: "Ley 675 de 2001",
                desc: "Convocatoria, quórum, votación por coeficientes y actas se ajustan a los artículos 37 a 49.",
              },
              {
                icon: ClipboardCheck,
                title: "Votación por coeficientes",
                desc: "Cada voto se pondera según el coeficiente de copropiedad (Art. 45), eliminando errores manuales.",
              },
              {
                icon: Search,
                title: "Trazabilidad y auditoría",
                desc: "Registro inmutable de asistencia, poderes, votos emitidos y resultados. Todo verificable.",
              },
              {
                icon: FolderOpen,
                title: "Actas con respaldo",
                desc: "Actas con fecha, hora, quórum verificado, detalle de votaciones y firmas digitales.",
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-4 bg-white/5 p-6 backdrop-blur-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-a360-green/15">
                  <item.icon size={20} className="text-a360-green" strokeWidth={2} />
                </div>
                <div>
                  <h3 className="font-montserrat text-sm font-semibold text-white">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-white/60">{item.desc}</p>
                </div>
              </div>
            ))}
          </motion.div>

          <motion.div variants={fadeUpChild} className="mx-auto mt-12 max-w-4xl">
            <h3 className="mb-6 text-center text-sm font-semibold uppercase tracking-wider text-white/50">
              Artículos de la Ley 675 que cumplimos
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { article: "Art. 37–39", title: "Convocatoria válida", desc: "15 días ordinaria, 2 días extraordinaria, con orden del día completa." },
                { article: "Art. 40–41", title: "Quórum verificable", desc: "Cálculo automático deliberatorio y decisorio. Soporte segunda convocatoria." },
                { article: "Art. 45", title: "Decisiones por coeficiente", desc: "Mayorías simples y calificadas calculadas automáticamente." },
                { article: "Art. 46", title: "Mayorías calificadas", desc: "Diferenciación automática entre >50% y 70% según tipo de decisión." },
                { article: "Art. 47", title: "Actas y registro", desc: "Actas con asistentes, representación, deliberación y resultados." },
                { article: "Art. 50", title: "Poderes y representación", desc: "Validación de poderes con límites legales de representación." },
              ].map((item) => (
                <div key={item.article} className="flex gap-3 rounded-lg border border-white/8 bg-white/[0.03] p-4">
                  <span className="flex h-8 shrink-0 items-center rounded bg-a360-blue/25 px-2 text-[11px] font-bold text-a360-blue">
                    {item.article}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-xs font-semibold text-white">{item.title}</h4>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-white/50">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.p variants={fadeUpChild} className="mt-12 text-center text-base font-medium text-white/90">
            Cada decisión queda registrada, verificable y respaldada por la ley.
          </motion.p>
        </motion.div>
      </section>

      {/* ── Guías ── */}
      <section id="guias" className="bg-white px-5 py-20 lg:px-8 lg:py-24">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="mx-auto max-w-6xl"
        >
          <motion.p variants={fadeUpChild} className="text-center text-xs font-semibold uppercase tracking-widest text-a360-blue">Recursos legales</motion.p>
          <motion.h2 variants={fadeUpChild} className="mt-2 text-center font-montserrat text-2xl font-semibold text-a360-deep sm:text-3xl">
            Guías prácticas sobre asambleas PH
          </motion.h2>
          <motion.p variants={fadeUpChild} className="mx-auto mt-3 max-w-xl text-center text-sm text-a360-text/60">
            Contenido educativo para administradores, consejos y propietarios.
          </motion.p>

          <motion.div variants={fadeUpChild} className="mt-12 grid gap-5 sm:grid-cols-2">
            {[
              {
                icon: BookOpen,
                title: "Tipos de asamblea",
                desc: "Diferencias entre asamblea ordinaria (anual obligatoria), extraordinaria (temas urgentes) y de emergencia. Cuándo convocar cada una según la Ley 675.",
              },
              {
                icon: ListChecks,
                title: "Quórum y votaciones",
                desc: "Cómo se calcula el quórum deliberatorio y decisorio. Diferencia entre mayoría simple y calificada (70%). Votación por coeficientes explicada paso a paso.",
              },
              {
                icon: AlertCircle,
                title: "Errores que invalidan",
                desc: "Convocatorias fuera de plazo, quórum mal calculado, votos sin ponderar y actas incompletas. Los errores más frecuentes que exponen decisiones a impugnación.",
              },
              {
                icon: Gavel,
                title: "Asambleas virtuales e híbridas",
                desc: "Desde la Ley 2054 de 2020, las asambleas virtuales son válidas. Requisitos de plataforma, identidad y registro para sesiones no presenciales.",
              },
            ].map((guide) => (
              <a
                key={guide.title}
                href="#"
                className="group flex items-start gap-5 rounded-xl border border-a360-gray-mid bg-white p-6 transition-all hover:border-a360-blue/30 hover:shadow-md"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-a360-blue text-white transition-colors group-hover:bg-a360-deep">
                  <guide.icon size={20} strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-montserrat text-base font-semibold text-a360-deep group-hover:text-a360-blue">
                    {guide.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-a360-text/70">{guide.desc}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-a360-blue opacity-0 transition-opacity group-hover:opacity-100">
                    Leer guía completa <ArrowRight size={12} />
                  </span>
                </div>
              </a>
            ))}
          </motion.div>

          <motion.div variants={fadeUpChild} className="mx-auto mt-12 max-w-3xl rounded-xl border-l-4 border-a360-blue bg-a360-gray-light px-6 py-5">
            <div className="flex items-start gap-3">
              <Scale size={18} className="mt-0.5 shrink-0 text-a360-blue" strokeWidth={2} />
              <div>
                <h3 className="text-sm font-semibold text-a360-deep">¿Sabías que…?</h3>
                <p className="mt-1 text-sm leading-relaxed text-a360-text/70">
                  Según el artículo 46 de la Ley 675, decisiones como reformas al reglamento requieren el voto favorable del <strong className="text-a360-deep">70% de los coeficientes</strong>. Asamblea360 calcula estas mayorías automáticamente.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* ── Integración S360T ── */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeUp}
        className="border-y border-a360-gray-mid bg-a360-gray-light px-5 py-14 lg:px-8"
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center lg:flex-row lg:text-left">
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-a360-text/40">Parte del ecosistema</p>
            <h2 className="mt-1 font-roboto text-xl font-black text-a360-deep">
              Soluciones 360 Technology
            </h2>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-end">
            {[
              { icon: Zap, label: "Automatización PH" },
              { icon: Receipt, label: "Recaudo" },
              { icon: MessageCircle, label: "PQR" },
              { icon: Megaphone, label: "Comunicaciones" },
            ].map((mod) => (
              <div key={mod.label} className="flex items-center gap-2 rounded-full border border-a360-gray-mid bg-white px-3.5 py-1.5 text-xs font-medium text-a360-text/80">
                <mod.icon size={14} className="text-a360-blue" strokeWidth={2} />
                {mod.label}
              </div>
            ))}
          </div>
          <a
            href="https://s360.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-a360-blue hover:underline"
          >
            s360.tech <ExternalLink size={13} />
          </a>
        </div>
      </motion.section>

      {/* ── CTA final ── */}
      <section id="cta-final" className="relative overflow-hidden bg-gradient-to-br from-a360-blue to-a360-deep px-5 py-20 lg:px-8 lg:py-24">
        <div className="pointer-events-none absolute -left-20 -top-20 h-60 w-60 rounded-full bg-white/5 blur-3xl" />
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={stagger}
          className="relative mx-auto max-w-2xl text-center"
        >
          <motion.h2 variants={fadeUpChild} className="font-roboto text-2xl font-black text-white sm:text-3xl lg:text-4xl">
            Cada copropiedad es distinta. La asamblea también debería serlo.
          </motion.h2>
          <motion.div variants={fadeUpChild} className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#"
              className="inline-flex items-center gap-2 rounded-lg bg-a360-green px-7 py-3.5 text-sm font-medium text-white shadow-lg shadow-a360-green/30 transition-all hover:bg-green-500"
            >
              Agendar demo <ArrowRight size={16} />
            </a>
            <a
              href="#"
              className="inline-flex items-center gap-2 rounded-lg border-2 border-white/40 px-7 py-3.5 text-sm font-medium text-white transition-all hover:border-white hover:bg-white/10"
            >
              Hablar con un asesor
            </a>
          </motion.div>
        </motion.div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-a360-deep px-5 py-10 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="text-lg font-roboto font-black text-white tracking-tight">
                Asamblea<span className="text-a360-green">360</span>
              </span>
              <p className="mt-2 text-sm text-white/50">
                Plataforma de asambleas digitales para Propiedad Horizontal.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white/40">Producto</h4>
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
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white/40">Legal</h4>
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
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white/40">Contacto</h4>
              <ul className="mt-3 space-y-2 text-sm text-white/60">
                <li>info@s360t.app</li>
                <li>Bogotá, Colombia</li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-white/10 pt-5 text-center text-xs text-white/30">
            © {new Date().getFullYear()} Soluciones 360 Technology. Todos los derechos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
