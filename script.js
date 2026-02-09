// --- CONFIGURACIÓN ---
const container = document.getElementById('scroller');
const slides = document.querySelectorAll('.slide');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const labels = { prev: document.getElementById('prevLabel'), next: document.getElementById('nextLabel') };

let currentIndex = 0;
const totalSlides = slides.length;

// Función para detectar si es móvil
function isMobile() {
    return window.innerWidth <= 900;
}

function updateUI() {
    // ¡IMPORTANTE! Si es móvil, no usamos transformaciones JS
    // Dejamos que el CSS maneje el diseño vertical
    if (isMobile()) {
        container.style.transform = 'none';
        return;
    }

    // Lógica Escritorio
    container.style.transform = `translateX(-${currentIndex * 100}vw)`;
    
    slides.forEach((slide, index) => {
        if (index === currentIndex) slide.classList.add('active');
        else slide.classList.remove('active');
    });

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
    if (isMobile()) return; // Desactivar navegación horizontal en móvil
    
    currentIndex += direction;
    if (currentIndex < 0) currentIndex = 0;
    if (currentIndex >= totalSlides) currentIndex = totalSlides - 1;
    updateUI();
}

// CONTROL DE SCROLL (RUEDA)
window.addEventListener('wheel', (e) => {
    // Si es móvil, permitimos el scroll natural del navegador
    if (isMobile()) return;

    // Si es escritorio y estamos sobre proyectos, permitimos scroll vertical
    const projectFeed = document.getElementById('projectFeed');
    if (projectFeed && projectFeed.contains(e.target)) {
        e.stopPropagation();
        return;
    }

    // Navegación horizontal escritorio
    if (e.deltaY > 0) navigate(1);
    else navigate(-1);
});

// ESCUCHAR CAMBIO DE TAMAÑO DE PANTALLA
window.addEventListener('resize', () => {
    // Reiniciar canvas de partículas
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
    
    // Actualizar UI para quitar/poner transformaciones
    updateUI();
});

// --- LÓGICA DE PROYECTOS MÓVIL (FLECHAS) ---
// Esta función se llama desde los botones HTML en modo móvil
window.scrollMobileProjects = function(direction) {
    const feed = document.querySelector('.project-vertical-feed'); // Seleccionamos la clase correcta
    if (feed) {
        const scrollAmount = window.innerWidth * 0.85; // Mover casi una pantalla
        if (direction === 1) feed.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        else feed.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    }
};

// --- MODAL Y OTROS ---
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

window.onclick = (e) => {
    if (e.target.classList.contains('modal-overlay')) closeModal('tobucks');
}

// --- PARTÍCULAS ---
const canvas = document.getElementById('canvas-bg');
const ctx = canvas.getContext('2d');
let particlesArray;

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
        if (this.x > canvas.width || this.x < 0) this.speedX = -this.speedX;
        if (this.y > canvas.height || this.y < 0) this.speedY = -this.speedY;
    }
    draw() {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.4)';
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

initParticles();
animateParticles();
updateUI();

// --- NAVEGACIÓN INTELIGENTE DE CARRUSELES ---

function scrollCarousel(containerId, direction) {
    const container = document.getElementById(containerId);
    if (container) {
        const scrollAmount = window.innerWidth * 0.85; // Mueve casi una tarjeta entera
        container.scrollBy({ left: scrollAmount * direction, behavior: 'smooth' });
    }
}

function checkScroll(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Buscar las flechas dentro del mismo wrapper
    const wrapper = container.parentElement;
    const leftArrow = wrapper.querySelector('.nav-arrow.left');
    const rightArrow = wrapper.querySelector('.nav-arrow.right');

    // Lógica de detección
    const tolerance = 10; // Pequeño margen de error
    const isAtStart = container.scrollLeft <= tolerance;
    const isAtEnd = container.scrollLeft + container.clientWidth >= container.scrollWidth - tolerance;

    // 1. INICIO: Ocultar Izquierda, Mostrar Derecha
    if (isAtStart) {
        leftArrow.classList.add('hidden');
        rightArrow.classList.remove('hidden');
    }
    // 2. FINAL: Mostrar Izquierda, Ocultar Derecha
    else if (isAtEnd) {
        leftArrow.classList.remove('hidden');
        rightArrow.classList.add('hidden');
    }
    // 3. MEDIO: Mostrar Ambas
    else {
        leftArrow.classList.remove('hidden');
        rightArrow.classList.remove('hidden');
    }
}

// Ejecutar al cargar para asegurar el estado inicial
document.addEventListener("DOMContentLoaded", () => {
    // Lista de IDs de tus carruseles (asegúrate de ponerles ID en el HTML)
    ['projectFeed'].forEach(id => checkScroll(id));
});