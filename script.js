// --- CONFIGURACIÓN PRINCIPAL ---
const container = document.getElementById('scroller');
const slides = document.querySelectorAll('.slide');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const labels = { prev: document.getElementById('prevLabel'), next: document.getElementById('nextLabel') };

let currentIndex = 0;
const totalSlides = slides.length;

// Función para detectar si es móvil (coincide con tu CSS)
function isMobile() {
    return window.innerWidth <= 900;
}

// --- NAVEGACIÓN PRINCIPAL (PÁGINA COMPLETA) ---
function updateUI() {
    // Si es móvil, desactivamos la transformación JS y las flechas de escritorio
    if (isMobile()) {
        container.style.transform = 'none';
        return;
    }

    // Mueve el contenedor horizontalmente
    container.style.transform = `translateX(-${currentIndex * 100}vw)`;
    
    // Marca la slide activa
    slides.forEach((slide, index) => {
        if (index === currentIndex) slide.classList.add('active');
        else slide.classList.remove('active');
    });

    // --- LÓGICA DE FLECHAS ESCRITORIO (OCULTAR/MOSTRAR) ---
    
    // 1. Flecha IZQUIERDA (Anterior)
    if (currentIndex === 0) {
        prevBtn.classList.add('hidden'); // Ocultar en el inicio
    } else {
        prevBtn.classList.remove('hidden');
        labels.prev.innerText = slides[currentIndex - 1].getAttribute('data-title');
    }

    // 2. Flecha DERECHA (Siguiente)
    if (currentIndex === totalSlides - 1) {
        nextBtn.classList.add('hidden'); // Ocultar en el final
    } else {
        nextBtn.classList.remove('hidden');
        labels.next.innerText = slides[currentIndex + 1].getAttribute('data-title');
    }
}

function navigate(direction) {
    if (isMobile()) return; // Desactivar navegación por click en móvil
    
    currentIndex += direction;
    
    // Límites de seguridad
    if (currentIndex < 0) currentIndex = 0;
    if (currentIndex >= totalSlides) currentIndex = totalSlides - 1;
    
    updateUI();
}

// --- CONTROL DE SCROLL (RUEDA DEL MOUSE) ---
window.addEventListener('wheel', (e) => {
    if (isMobile()) return; // Scroll natural en móvil

    // Si estamos sobre el feed de proyectos, permitimos scroll vertical/horizontal interno
    const projectFeed = document.getElementById('projectFeed');
    if (projectFeed && projectFeed.contains(e.target)) {
        // Solo detenemos la navegación principal si el feed tiene scroll disponible
        const isScrollable = projectFeed.scrollHeight > projectFeed.clientHeight || projectFeed.scrollWidth > projectFeed.clientWidth;
        if (isScrollable) {
            e.stopPropagation(); 
            return;
        }
    }

    // Navegación entre secciones (slide a slide)
    if (e.deltaY > 0) navigate(1);
    else navigate(-1);
});

// --- RESPONSIVE (RESIZE) ---
window.addEventListener('resize', () => {
    // Ajustar canvas
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
    
    // Ajustar UI
    updateUI();
});

// --- FUNCIONES GLOBALES (ACCESIBLES DESDE HTML) ---

// Navegación de carrusel de proyectos (Flechas internas)
window.scrollCarousel = function(containerId, direction) {
    const container = document.getElementById(containerId);
    if (container) {
        const scrollAmount = isMobile() 
            ? window.innerWidth * 0.85  // En móvil mueve casi toda la pantalla
            : 400;                      // En escritorio mueve una tarjeta
            
        container.scrollBy({ left: scrollAmount * direction, behavior: 'smooth' });
    }
};

// Modales
window.openModal = function(id) {
    const modal = document.getElementById(`modal-${id}`);
    if (modal) {
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('open'), 10);
    }
}

window.closeModal = function(id) {
    const modal = document.getElementById(`modal-${id}`);
    if (modal) {
        modal.classList.remove('open');
        setTimeout(() => modal.style.display = 'none', 400);
    }
}

// Cerrar modal al hacer click fuera
window.onclick = (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        const modals = document.querySelectorAll('.modal-overlay');
        modals.forEach(m => {
            if(m.style.display === 'flex') {
                m.classList.remove('open');
                setTimeout(() => m.style.display = 'none', 400);
            }
        });
    }
}

// --- EFECTO DE PARTÍCULAS (FONDO) ---
const canvas = document.getElementById('canvas-bg');
const ctx = canvas.getContext('2d');
let particlesArray;

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

class Particle {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2; 
        this.speedX = (Math.random() * 0.2) - 0.1;
        this.speedY = (Math.random() * 0.2) - 0.1;
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x > canvas.width || this.x < 0) this.speedX = -this.speedX;
        if (this.y > canvas.height || this.y < 0) this.speedY = -this.speedY;
    }
    draw() {
        // COLOR ACTUALIZADO: GRIS CLARO (Titanium Theme)
        ctx.fillStyle = 'rgba(150, 150, 150, 0.4)'; 
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function initParticles() {
    particlesArray = [];
    const numberOfParticles = (canvas.height * canvas.width) / 20000; // Densidad ajustada
    for (let i = 0; i < numberOfParticles; i++) particlesArray.push(new Particle());
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < particlesArray.length; i++) {
        particlesArray[i].update();
        particlesArray[i].draw();
        for (let j = i; j < particlesArray.length; j++) {
            const dx = particlesArray[i].x - particlesArray[j].x;
            const dy = particlesArray[i].y - particlesArray[j].y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < 100) {
                ctx.beginPath();
                // LÍNEAS ACTUALIZADAS: GRIS SUAVE
                ctx.strokeStyle = `rgba(150, 150, 150, ${0.1 - distance/1000})`; 
                ctx.lineWidth = 0.5;
                ctx.moveTo(particlesArray[i].x, particlesArray[i].y);
                ctx.lineTo(particlesArray[j].x, particlesArray[j].y);
                ctx.stroke();
            }
        }
    }
    requestAnimationFrame(animateParticles);
}

// --- LÓGICA FLECHAS CARRUSEL INTERNO (PROYECTOS) ---
function checkScroll(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Buscar las flechas relativas a este contenedor
    const wrapper = container.parentElement;
    const leftArrow = wrapper.querySelector('.nav-arrow.left');
    const rightArrow = wrapper.querySelector('.nav-arrow.right');

    if(!leftArrow || !rightArrow) return;

    // Tolerancia para detectar el final (a veces los decimales fallan)
    const tolerance = 5; 
    const isAtStart = container.scrollLeft <= tolerance;
    const isAtEnd = container.scrollLeft + container.clientWidth >= container.scrollWidth - tolerance;

    // Control Flecha Izquierda
    if (isAtStart) leftArrow.classList.add('hidden');
    else leftArrow.classList.remove('hidden');

    // Control Flecha Derecha
    if (isAtEnd) rightArrow.classList.add('hidden');
    else rightArrow.classList.remove('hidden');
}

// INICIALIZACIÓN
initParticles();
animateParticles();
updateUI(); // Esto asegura que las flechas principales se oculten correctamente al cargar

// Event Listeners para carruseles internos
document.addEventListener("DOMContentLoaded", () => {
    const projectFeed = document.getElementById('projectFeed');
    if (projectFeed) {
        // Chequear flechas al cargar
        checkScroll('projectFeed');
        // Chequear flechas cada vez que se hace scroll
        projectFeed.addEventListener('scroll', () => checkScroll('projectFeed'));
    }
});