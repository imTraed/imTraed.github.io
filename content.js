/* ─────────────────────────────────────────────────────────────
   TODO EL CONTENIDO DEL PORTFOLIO VIVE AQUÍ (sacado de github.com/imTraed).
   - projects: tus repos. Los que tienen  wall: true  salen en la pared (máx. 7).
     Para añadir uno, copia un bloque. "cat" agrupa en el panel.
     "sketch" elige el dibujo: film | route | code | wip | web | chip | eye | map | game | shield | gym
   - achievements: certificados del estante de trofeos. "project" = nombre del repo relacionado
     (sale el botón "VER PROYECTO"). "image" = foto del certificado en la carpeta certificados/.
   ───────────────────────────────────────────────────────────── */
/* ── idioma: inglés por defecto; el botón EN / ES lo cambia y se recuerda ── */
window.LANG = (() => { try { return localStorage.getItem('lang') === 'es' ? 'es' : 'en'; } catch { return 'en'; } })();
window.T = (en, es) => (window.LANG === 'es' ? es : en);
const T = window.T;

window.PORTFOLIO = {
  name: 'Joshua Jacome',
  role: 'Full Stack Developer',
  email: 'joshua1756j@gmail.com',
  github: 'https://github.com/imTraed',
  location: 'Ecuador',
  links: [
    ['GitHub', 'https://github.com/imTraed'],
    ['LinkedIn', 'https://www.linkedin.com/in/itraed/'],
    ['Instagram', 'https://www.instagram.com/itraed/'],
  ],
  about: {
    lead: T('Systems Engineering student in Ecuador and Full Stack Developer: Python, AI and automation.', 'Estudiante de Ingeniería en Sistemas en Ecuador y Full Stack Developer: Python, IA y automatización.'),
    body: [
      T('I build software that saves people real time: web apps, AI-powered products, process automation (RPA) and tools for the field. From a GPS copilot for off-road racing to a robot that downloads a company\'s entire accounting system on its own.', 'Hago software que le ahorra tiempo real a la gente: apps web, productos con IA, automatización de procesos (RPA) y herramientas para el campo. Desde un copiloto GPS para rally hasta un robot que descarga solo todo el sistema contable de una empresa.'),
      T('Through devIA, my software and AI agency, I deliver projects for real clients: automation robots, digital menus, prospecting tools and websites.', 'Con devIA, mi agencia de software e IA, entrego proyectos a clientes reales: robots de automatización, menús digitales, herramientas de prospección y webs.'),
      T('I also enjoy low-level work, like reverse-engineering a diagnostic tablet whose manufacturer cut off updates, until every function worked again.', 'También me gusta lo de bajo nivel, como hacer ingeniería inversa a una tablet de diagnóstico a la que el fabricante le quitó las actualizaciones, hasta que todas sus funciones volvieron a funcionar.'),
    ],
    stack: [
      [T('Backend, data & AI', 'Backend, datos e IA'), ['Python', 'Flask', 'SQLAlchemy', 'PostgreSQL', 'SQLite', 'LLMs (Groq, Llama)', 'YOLO', 'OpenCV']],
      ['Frontend', ['JavaScript', 'TypeScript', 'React', 'Tailwind CSS', 'HTML', 'CSS']],
      [T('Automation, mobile & cloud', 'Automatización, móvil y nube'), ['Selenium', 'Playwright', 'Java / Android', 'Cloudflare Workers']],
      [T('Tools & systems', 'Herramientas y sistemas'), ['Git', 'Linux', 'Ghidra', 'radare2', 'Jupyter']],
    ],
    facts: [['22', T('public repos', 'repos públicos')], ['6', T('client projects', 'proyectos de clientes')], ['1', T('IBM hackathon', 'hackathon de IBM')]],
  },
  achievements: [
    { title: 'IBM Bob Hackathon 2026', org: 'lablab.ai / NativelyAI', year: T('May 2026', 'Mayo 2026'), kind: T('Certificate of completion', 'Certificado de finalización'),
      text: T('Awarded for outstanding performance, attendance, and successfully completing and submitting a solution based on IBM at the IBM Bob Hackathon (May 15 to 17, 2026).', 'Por rendimiento destacado, asistencia y por completar y entregar una solución basada en IBM en el IBM Bob Hackathon (15 al 17 de mayo de 2026).'),
      id: 'CMQAZMC7D02EXS601APN6WI0A',
      image: 'certificados/ibm-bob-hackathon.jpg', project: 'Bob-QA-Gatekeeper' },
    // { title: 'Nombre', org: 'Quién lo emite', year: '2026', kind: 'Certificado', text: 'Qué aprendiste.', image: 'certificados/mi-certificado.jpg', project: 'nombre-del-repo' },
  ],
  projects: [
    { name: 'Bob-QA-Gatekeeper', title: 'Bob QA Gatekeeper', cat: T('Projects', 'Proyectos'), year: '2026', wall: true, sketch: 'shield',
      stack: ['Python', 'Flask', 'SQLAlchemy', 'SQLite'],
      text: T("IBM Bob Hackathon 2026 project. A \"security tollbooth\" that holds AI-generated code until a human reviews and approves it, with risk analysis and audit reports.", 'Proyecto del IBM Bob Hackathon 2026. Un "peaje" de seguridad que frena el código generado por IA hasta que una persona lo revisa y lo aprueba, con análisis de riesgo e informes de auditoría.') },
    { name: 'rally-copilot', title: 'Rally Copilot', cat: T('Projects', 'Proyectos'), year: '2026', wall: true, sketch: 'map',
      stack: ['Python', 'Flask', 'JavaScript', 'MapLibre', 'Java'],
      text: T("Open-source (GPL-3.0) GPS copilot for rally raid: off-route alarm, ghost mode against rival times, smartwatch alerts, GPX and Wikiloc routes, web app and native Android.", 'Copiloto GPS de código abierto (GPL-3.0) para rally raid: alarma de fuera de ruta, modo fantasma contra tiempos rivales, avisos en el smartwatch, rutas GPX y Wikiloc, web y app Android nativa.') },
    { name: 'xtool-x100pad2-revival', title: 'XTOOL Revival', cat: T('Retro & hardware', 'Retro y hardware'), year: '2026', wall: true, sketch: 'chip',
      stack: ['Ghidra', 'radare2', 'ARM', 'Android'],
      text: T("The manufacturer cut off updates and its premium functions locked. Reverse engineering of the stripped ARM native engine: I reproduced the encrypted serial handshake with the VCI and restored every function offline.", 'El fabricante quitó las actualizaciones y sus funciones premium se bloquearon. Ingeniería inversa del motor nativo ARM sin símbolos: reproduje el intercambio cifrado del serial con la VCI y recuperé todas las funciones offline.') },
    { name: 'forja', title: 'FORJA', cat: T('Projects', 'Proyectos'), year: '2026', wall: true, sketch: 'gym', demo: 'https://forja-peach.vercel.app',
      stack: ['JavaScript', 'HTML', 'CSS', 'PWA'],
      text: T("Personal trainer as a PWA with no backend: routines, weight progression, rest timers and food lookup by barcode.", 'Entrenador personal en una PWA sin backend: rutinas, progresión de pesos, temporizador de descansos y comidas por código de barras.') },
    { name: 'Tobucks', title: 'Tobucks', cat: T('Clients & products', 'Clientes y productos'), year: '2026', wall: true, sketch: 'film',
      stack: ['Flask', 'Llama 3.3', 'SQLAlchemy', 'D3.js'],
      text: T("AI movie recommender: natural-language concierge, self-growing catalog, automatic translation and trailers, and a D3.js taste graph. Private code.", 'Recomendador de películas con IA: conserje en lenguaje natural, catálogo que crece solo, traducción y tráileres automáticos y un grafo de gustos en D3.js. Código privado.') },
    { name: 'naluec-trackup-rpa', title: 'Trackup RPA', cat: T('Clients & products', 'Clientes y productos'), year: '2026', wall: true, sketch: 'route',
      stack: ['Python', 'Selenium', 'Tkinter'],
      text: T("Robot for NALUEC that downloads and organizes every company report from Contífico, with licensing and encrypted credentials. Private code.", 'Robot para NALUEC que descarga y organiza todos los reportes de la empresa desde Contífico, con licencias y credenciales cifradas. Código privado.') },
    { name: 'yolo-camara', title: T('YOLO Camera', 'YOLO Cámara'), cat: T('Projects', 'Proyectos'), year: '2026', sketch: 'eye',
      stack: ['Python', 'YOLO26', 'OpenCV', 'PyTorch'],
      text: T("Real-time object detection with YOLO26 on webcam or video, GPU or CPU, road mode and Spanish labels.", 'Detección de objetos en tiempo real con YOLO26 en webcam o vídeo, con GPU o CPU, modo carretera y etiquetas en español.') },
    { name: 'casano-menu-qr', title: T('Casano QR Menu', 'Casano Menú QR'), cat: T('Clients & products', 'Clientes y productos'), year: '2026', wall: true, sketch: 'web', demo: 'https://casano-menu.casano.workers.dev/',
      stack: ['React', 'TypeScript', 'Cloudflare Workers'],
      text: T("QR digital menu for a food shop, with a hidden admin panel, instant price updates and printable table cards. Private code.", 'Menú digital por QR para un local de comida, con panel de administración oculto, precios que se actualizan al instante y tarjetas de mesa imprimibles. Código privado.') },
    { name: 'devia-lead-bot', title: 'devIA Lead Bot', cat: T('Clients & products', 'Clientes y productos'), year: '2026', sketch: 'route',
      stack: ['Python', 'Selenium', 'Playwright', 'SQLite'],
      text: T("Prospecting tool: Google Maps business capture, local mini-CRM and verified WhatsApp follow-up. Private code.", 'Herramienta de prospección: captura negocios de Google Maps, mini-CRM local y seguimiento verificado por WhatsApp. Código privado.') },
    { name: 'devia-agency-web', title: 'devIA', cat: T('Clients & products', 'Clientes y productos'), year: '2026', sketch: 'web', demo: 'https://devia-agency.vercel.app',
      stack: ['HTML', 'CSS', 'JavaScript'],
      text: T("Website for devIA, my software and AI agency: interface-style site with four full-screen panels and a dedicated mobile experience.", 'Web de devIA, mi agencia de software e IA: estilo interfaz con cuatro paneles a pantalla completa y una experiencia propia para móvil.') },
    { name: 'bemodels-web', title: 'Be Models', cat: T('Clients & products', 'Clientes y productos'), year: '2026', sketch: 'web',
      stack: ['Tailwind CSS', 'GSAP'],
      text: T("Website proposal for a modeling agency: editorial full-screen project slider and galleries.", 'Propuesta de web para una agencia de modelos: slider editorial de proyectos a pantalla completa y galerías.') },
    { name: 'Botinsta', title: 'Botinsta', cat: T('Projects', 'Proyectos'), year: '2026', sketch: 'code',
      stack: ['Python', 'instagrapi', 'Termux'],
      text: T("Educational Instagram growth bot with human-like behavior: warm-up, active hours, limits and error recovery. Runs on Android with Termux.", 'Bot educativo de crecimiento en Instagram con comportamiento humano: calentamiento, horas activas, límites y recuperación de errores. Corre en Android con Termux.') },
    { name: 'Minecraft-PE-R36S-Optimized-Port', title: 'Minecraft R36S', cat: T('Retro & hardware', 'Retro y hardware'), year: '2026', sketch: 'game',
      stack: ['Shell', 'Linux', 'ArkOS'],
      text: T("Highly optimized Minecraft Bedrock 1.16 port for the R36S handheld (ArkOS), with a network crash fix and zero block lag.", 'Port muy optimizado de Minecraft Bedrock 1.16 para la consola portátil R36S (ArkOS), con arreglo de caídas de red y sin lag de bloques.') },
    { name: 'Forager-Port-R36S-Fixes', title: 'Forager R36S', cat: T('Retro & hardware', 'Retro y hardware'), year: '2026', sketch: 'game',
      stack: [T('Patch', 'Parche'), 'xdelta'],
      text: T("Patch for Forager on R36S: the UI fits the screen and FPS drops in factories and furnaces are gone.", 'Parche para Forager en R36S: la interfaz cabe en pantalla y se acaban los bajones de FPS en fábricas y hornos.') },
    { name: 'school-management', title: 'School Management', cat: T('Academic', 'Académicos'), year: '2025', sketch: 'code',
      stack: ['Python'], text: T("School management system.", 'Sistema de gestión escolar.') },
    { name: 'Medical-Consultation-', title: T('Medical Consultation', 'Consultas médicas'), cat: T('Academic', 'Académicos'), year: '2025', sketch: 'code',
      stack: ['Python'], text: T("Medical consultation management system.", 'Sistema de gestión de consultas médicas.') },
    { name: 'Personal-library', title: 'Personal Library', cat: T('Academic', 'Académicos'), year: '2025', sketch: 'code',
      stack: ['Python'], text: T("Library to search for the files you need.", 'Biblioteca para buscar los archivos que necesitas.') },
    { name: 'POO', title: 'POO', cat: T('Academic', 'Académicos'), year: '2025', sketch: 'code',
      stack: ['Python'], text: T("Object-oriented programming practice.", 'Prácticas de programación orientada a objetos.') },
    { name: 'Exercises-3.2', title: 'Exercises 3.2', cat: T('Academic', 'Académicos'), year: '2025', sketch: 'code',
      stack: ['Python'], text: T("Python exercises to improve.", 'Ejercicios de Python para mejorar.') },
    { name: 'Exercises-3.1', title: 'Exercises 3.1', cat: T('Academic', 'Académicos'), year: '2025', sketch: 'code',
      stack: ['Python'], text: T("Python exercises to improve.", 'Ejercicios de Python para mejorar.') },
  ],
};
window.PORTFOLIO.projects.forEach((p, i) => { p.url = `${window.PORTFOLIO.github}/${p.name}`; p.n = String(i + 1).padStart(2, '0'); });
