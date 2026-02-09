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