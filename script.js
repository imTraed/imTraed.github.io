// --- CONFIGURACIÓN DE NAVEGACIÓN ---
const container = document.getElementById('scroller');
const slides = document.querySelectorAll('.slide');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const labels = { prev: document.getElementById('prevLabel'), next: document.getElementById('nextLabel') };

let currentIndex = 0;
const totalSlides = slides.length;

function updateUI() {
    // Mover el contenedor principal
    container.style.transform = `translateX(-${currentIndex * 100}vw)`;
    
    // Gestionar clases activas para animaciones
    slides.forEach((slide, index) => {
        if (index === currentIndex) slide.classList.add('active');
        else slide.classList.remove('active');
    });

    // Controlar visibilidad de botones de navegación
    if (currentIndex === 0) prevBtn.classList.add('hidden');
    else {
        prevBtn.classList.remove('hidden');
        labels.prev.innerText = slides[currentIndex - 1].getAttribute('data-title');
    }

    if (currentIndex === totalSlides - 1) nextBtn.classList.add('hidden');
    else {
        nextBtn.classList.remove('hidden');
        labels.next.innerText = slides[currentIndex + 1].getAttribute('data-title');
    }
}

function navigate(direction) {
    currentIndex += direction;
    if (currentIndex < 0) currentIndex = 0;
    if (currentIndex >= totalSlides) currentIndex = totalSlides - 1;
    updateUI();
}

// --- CONTROL INTELIGENTE DE SCROLL (ACTUALIZADO) ---
window.addEventListener('wheel', (e) => {
    const projectFeed = document.getElementById('projectFeed');
    
    // Detectar si el mouse está sobre el feed de proyectos
    // Si existe el feed y el mouse está encima, NO cambiamos de slide
    if (projectFeed && projectFeed.contains(e.target)) {
        e.stopPropagation(); // Detiene el cambio de slide para permitir scroll vertical
        return; 
    }

    // Si NO estamos sobre los proyectos, navegación normal entre slides
    if (e.deltaY > 0) {
        navigate(1);
    } else {
        navigate(-1);
    }
});

// --- LÓGICA DEL MODAL ANIMADO ---
function openModal(id) {
    const modal = document.getElementById(`modal-${id}`);
    if (modal) {
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('open'), 10);
    }
}

function closeModal(id) {
    const modal = document.getElementById(`modal-${id}`);
    if (modal) {
        modal.classList.remove('open');
        setTimeout(() => modal.style.display = 'none', 400);
    }
}

// Cerrar modal al hacer clic fuera
window.onclick = (e) => {
    if (e.target.classList.contains('modal-overlay')) closeModal('tobucks');
}

// --- FONDO DE PARTÍCULAS (VERDE ESMERALDA) ---
const canvas = document.getElementById('canvas-bg');
const ctx = canvas.getContext('2d');
let particlesArray;

// Ajustar canvas al tamaño de ventana
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

class Particle {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2.5; 
        this.speedX = (Math.random() * 0.3) - 0.15;
        this.speedY = (Math.random() * 0.3) - 0.15;
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        
        // Rebote suave en los bordes
        if (this.x > canvas.width || this.x < 0) this.speedX = -this.speedX;
        if (this.y > canvas.height || this.y < 0) this.speedY = -this.speedY;
    }
    draw() {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.4)'; // Verde Menta/Esmeralda
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function initParticles() {
    particlesArray = [];
    const numberOfParticles = (canvas.height * canvas.width) / 18000;
    for (let i = 0; i < numberOfParticles; i++) particlesArray.push(new Particle());
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < particlesArray.length; i++) {
        particlesArray[i].update();
        particlesArray[i].draw();
        
        // Dibujar conexiones
        for (let j = i; j < particlesArray.length; j++) {
            const dx = particlesArray[i].x - particlesArray[j].x;
            const dy = particlesArray[i].y - particlesArray[j].y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 120) {
                ctx.beginPath();
                ctx.strokeStyle = `rgba(52, 211, 153, ${0.12 - distance/1200})`; 
                ctx.lineWidth = 0.5;
                ctx.moveTo(particlesArray[i].x, particlesArray[i].y);
                ctx.lineTo(particlesArray[j].x, particlesArray[j].y);
                ctx.stroke();
            }
        }
    }
    requestAnimationFrame(animateParticles);
}

// Redimensionar canvas si cambia el tamaño de ventana
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
});

// Inicialización
initParticles();
animateParticles();
updateUI();

// --- SOPORTE TÁCTIL (SWIPE PARA MÓVILES) ---
let touchStartX = 0;
let touchEndX = 0;
const minSwipeDistance = 50; // Distancia mínima para considerar un swipe

document.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
}, false);

document.addEventListener('touchend', e => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
}, false);

function handleSwipe() {
    // Si estás en la sección de proyectos y haces scroll vertical, no cambies de slide
    if (document.getElementById('projectFeed').contains(document.activeElement) || 
        (window.innerWidth <= 900 && currentIndex === 3)) { // Asumiendo que index 3 es proyectos
        // Pequeña lógica para evitar conflictos si estás intentando bajar en proyectos
        // Pero para simplificar, el swipe horizontal siempre funcionará en las otras secciones
    }

    const distance = touchEndX - touchStartX;

    if (Math.abs(distance) > minSwipeDistance) {
        if (distance < 0) {
            // Swipe Izquierda -> Siguiente Slide
            navigate(1);
        } else {
            // Swipe Derecha -> Slide Anterior
            navigate(-1);
        }
    }
}

:root {
    --bg-main: #000000;
    --accent-gradient: linear-gradient(135deg, #34d399 0%, #059669 100%);
    --accent-color: #34d399;
    --text-primary: #ffffff;
    --text-secondary: #86868b;
    --glass-bg: rgba(28, 28, 30, 0.6);
    --glass-border: rgba(255, 255, 255, 0.08);
    --glass-blur: blur(20px);
}

* { margin: 0; padding: 0; box-sizing: border-box; }

html, body {
    background-color: var(--bg-main);
    color: var(--text-primary);
    font-family: 'Inter', sans-serif;
    line-height: 1.5;
    /* IMPORTANTE: Esto bloquea el scroll horizontal blanco en toda la web */
    width: 100%;
    overflow-x: hidden; 
    position: relative;
}

#canvas-bg {
    position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: -1;
    background: radial-gradient(circle at 50% 50%, #111111 0%, #000000 100%);
}

/* --- ESTILOS DE ESCRITORIO (BASE) --- */
.slider-container {
    display: flex; width: 400vw; height: 100vh;
    transition: transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
}
.slide {
    width: 100vw; height: 100vh;
    display: flex; justify-content: center; align-items: center; padding: 0 100px;
}
.content { width: 90%; max-width: 1080px; }

/* Navegación Desktop */
.nav-trigger {
    position: fixed; top: 50%; transform: translateY(-50%); z-index: 100;
    cursor: pointer; display: flex; align-items: center; gap: 15px; padding: 20px;
}
.nav-trigger.prev { left: 20px; }
.nav-trigger.next { right: 20px; flex-direction: row-reverse; }
.nav-icon {
    width: 50px; height: 50px; border-radius: 50%; background: rgba(255,255,255,0.05);
    border: 1px solid var(--glass-border); display: flex; justify-content: center; align-items: center;
    transition: 0.3s;
}
.nav-icon i { color: var(--text-secondary); font-size: 1.2rem; }
.nav-label { opacity: 0; color: white; transition: 0.3s; font-size: 0.8rem; text-transform: uppercase; }
.nav-trigger:hover .nav-label { opacity: 1; }
.nav-trigger:hover .nav-icon { background: var(--accent-color); border-color: var(--accent-color); }
.nav-trigger:hover .nav-icon i { color: black; }
.hidden { opacity: 0; pointer-events: none; }

/* Tipografía y UI */
.gradient-text { background: var(--accent-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.section-title { font-size: 3.5rem; font-weight: 800; margin-bottom: 50px; }
.apple-title { font-size: 5.5rem; font-weight: 800; line-height: 1.05; letter-spacing: -2.5px; margin-bottom: 25px; }
.hero-subtitle { font-size: 1.35rem; color: var(--text-secondary); margin-bottom: 40px; }
.hero-actions { display: flex; gap: 15px; flex-wrap: wrap; }
.btn-apple-primary { background: white; color: black; padding: 14px 32px; border-radius: 30px; text-decoration: none; font-weight: 600; display: inline-flex; gap: 10px; align-items: center;}
.btn-apple-secondary { background: rgba(255,255,255,0.1); color: white; padding: 14px 32px; border-radius: 30px; text-decoration: none; font-weight: 600; display: inline-flex; gap: 10px; align-items: center;}

/* Paneles */
.apple-glass-pane {
    background: var(--glass-bg); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: blur(20px);
    border: 1px solid var(--glass-border); border-radius: 24px; padding: 50px;
}
.about-pane { display: flex; gap: 50px; align-items: center; }
.about-highlights { display: flex; flex-direction: column; gap: 30px; }
.highlight-item { display: flex; gap: 20px; }
.highlight-item i { font-size: 1.8rem; color: var(--accent-color) !important; }

.stack-pane { display: flex; justify-content: space-between; padding: 60px; }
.stack-divider { width: 1px; background: var(--glass-border); margin: 0 40px; }
.stack-list li { display: flex; gap: 10px; margin-bottom: 15px; color: var(--text-secondary); }
.stack-list li i { color: var(--accent-color) !important; width: 20px; text-align: center; }

/* Proyectos Desktop (Vertical Feed) */
.full-height-content { height: 100vh; padding-top: 60px; display: flex; flex-direction: column; align-items: center; }
.project-vertical-feed { width: 100%; max-width: 900px; height: 80vh; overflow-y: auto; scroll-snap-type: y mandatory; padding: 20px; scrollbar-width: none; }
.project-card-large {
    display: flex; align-items: center; gap: 30px; min-height: 300px; margin-bottom: 40px;
    background: var(--glass-bg); backdrop-filter: var(--glass-blur); border: 1px solid var(--glass-border);
    border-radius: 24px; padding: 30px; scroll-snap-align: center;
}
.card-visual { flex: 0.8; display: flex; justify-content: center; align-items: center; background: rgba(255,255,255,0.03); border-radius: 16px; height: 100%; min-height: 200px; }
.accent-icon-large { font-size: 3.5rem; background: var(--accent-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.card-details { flex: 1.5; }
.p-stack span { font-size: 0.75rem; background: rgba(255,255,255,0.05); padding: 4px 10px; border-radius: 12px; margin-right: 5px; color: #ccc;}
.full-width { width: 100%; margin-top: 15px; border: none; cursor: pointer; }
.mobile-arrow { display: none; } /* Oculto en PC */

/* Modal */
.modal-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 2000; display: none; align-items: center; justify-content: center; }
.apple-modal { background: #111; padding: 40px; border-radius: 20px; width: 90%; max-width: 600px; position: relative; border: 1px solid #333; }
.close-modal { position: absolute; top: 20px; right: 20px; background: none; border: none; color: white; font-size: 1.5rem; cursor: pointer; }


/* ==========================================================================
   MÓVIL DEFINITIVO (SCROLL VERTICAL + PROYECTOS HORIZONTAL)
   ========================================================================== */
@media (max-width: 900px) {
    
    /* 1. Resetear Estructura a Bloque Vertical */
    body { height: auto; overflow-y: auto; }
    .slider-container { display: block; width: 100%; transform: none !important; height: auto; }
    .slide { 
        width: 100%; height: auto; min-height: auto; 
        padding: 60px 20px; display: block; 
    }
    
    /* Ocultar navegación de escritorio */
    .nav-trigger { display: none !important; }

    /* 2. Ajuste de Textos */
    .apple-title { font-size: 2.8rem; margin-top: 40px; }
    .hero-actions { flex-direction: column; }
    .btn-apple-primary, .btn-apple-secondary { width: 100%; justify-content: center; }

    /* 3. Paneles Verticales */
    .apple-glass-pane { padding: 20px; }
    .about-pane, .stack-pane { flex-direction: column; gap: 30px; padding: 10px; }
    .about-divider, .stack-divider { width: 100%; height: 1px; margin: 15px 0; }
    
    /* 4. SECCIÓN PROYECTOS: TRANSFORMACIÓN HORIZONTAL */
    .full-height-content { height: auto; display: block; padding-top: 0; }
    
    /* Contenedor relativo para posicionar flechas */
    .mobile-project-wrapper {
        position: relative;
        width: 100%;
    }

    /* Convertir el feed vertical en CARRUSEL HORIZONTAL */
    .project-vertical-feed {
        display: flex; /* Pone las tarjetas lado a lado */
        flex-direction: row;
        width: 100%;
        height: auto;
        max-width: 100%;
        overflow-x: auto; /* Permite scroll lateral */
        scroll-snap-type: x mandatory; /* Imán lateral */
        gap: 15px;
        padding-bottom: 20px;
    }

    /* Ajuste de tarjetas para móvil */
    .project-card-large {
        min-width: 85vw; /* Ocupa el 85% del ancho de la pantalla */
        flex-direction: column; /* Contenido interno vertical */
        margin-bottom: 0; /* Sin margen abajo porque están al lado */
        scroll-snap-align: center;
        padding: 20px;
        text-align: center;
    }

    .card-visual { width: 100%; min-height: 150px; margin-bottom: 20px; }
    .card-details { width: 100%; }
    .p-stack { justify-content: center; }

    /* 5. FLECHAS MÓVILES (ESTILO CÍRCULO FLOTANTE) */
    .mobile-arrow {
        display: flex; /* Mostrar solo en móvil */
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 40px; height: 40px;
        border-radius: 50%;
        background: rgba(52, 211, 153, 0.9); /* Verde sólido semi-transparente */
        color: black;
        border: none;
        align-items: center; justify-content: center;
        z-index: 10;
        box-shadow: 0 4px 15px rgba(0,0,0,0.5);
    }
    .mobile-arrow.left { left: -10px; }
    .mobile-arrow.right { right: -10px; }
    .mobile-arrow i { font-size: 1rem; }
}