/**
 * BARON FURNITURE YEREVAN - SYSTEM ENGINE WITH FLUID RESPONSIVE INTEGRATION
 */

class LuxuryStateEngine {
    constructor() {
        this.currentPanel = 0;
        this.totalPanels = 5;
        this.isAnimating = false;
        this.listeners = new Set();
        this.touchStart = 0;
        this.touchEnd = 0;
    }
    subscribe(cb) { this.listeners.add(cb); }
    notify(data) { this.listeners.forEach(cb => cb(data)); }
    setPanel(idx) {
        if (idx < 0 || idx >= this.totalPanels || this.isAnimating) return;
        this.isAnimating = true;
        const prev = this.currentPanel;
        this.currentPanel = idx;
        this.notify({ type: 'PANEL_CHANGED', prev, current: this.currentPanel });
        setTimeout(() => { this.isAnimating = false; }, 850);
    }
    next() { if (this.currentPanel < this.totalPanels - 1) this.setPanel(this.currentPanel + 1); }
    prev() { if (this.currentPanel > 0) this.setPanel(this.currentPanel - 1); }
}

class CanvasRenderMatrix {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if(!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.mouseX = this.width / 2;
        this.mouseY = this.height / 2;
        this.init();
    }
    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        window.addEventListener('mousemove', (e) => { this.mouseX = e.clientX; this.mouseY = e.clientY; });
        window.addEventListener('touchmove', (e) => { if(e.touches.length) { this.mouseX = e.touches[0].clientX; this.mouseY = e.touches[0].clientY; } }, { passive: true });
        this.createParticles();
        this.animate();
    }
    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width * window.devicePixelRatio;
        this.canvas.height = this.height * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }
    createParticles() {
        this.particles = [];
        const count = Math.min(Math.floor(this.width / 10), 120);
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                radius: Math.random() * 1.5 + 0.5,
                speedX: (Math.random() - 0.5) * 0.3,
                speedY: (Math.random() - 0.5) * 0.3,
                alpha: Math.random() * 0.3 + 0.1
            });
        }
    }
    animate() {
        this.ctx.fillStyle = '#050505';
        this.ctx.fillRect(0, 0, this.width, this.height);

        let grad = this.ctx.createRadialGradient(this.mouseX, this.mouseY, 10, this.mouseX, this.mouseY, Math.max(this.width, this.height) * 0.5);
        grad.addColorStop(0, 'rgba(179, 146, 92, 0.05)');
        grad.addColorStop(1, 'rgba(5, 5, 5, 0)');
        this.ctx.fillStyle = grad;
        this.ctx.fillRect(0, 0, this.width, this.height);

        this.particles.forEach(p => {
            p.x += p.speedX; p.y += p.speedY;
            if (p.x < 0 || p.x > this.width) p.speedX *= -1;
            if (p.y < 0 || p.y > this.height) p.speedY *= -1;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(223, 203, 165, ${p.alpha})`;
            this.ctx.fill();
        });
        requestAnimationFrame(() => this.animate());
    }
}

class LuxuryUIBinder {
    constructor(engine) {
        this.engine = engine;
        this.panels = document.querySelectorAll('.story-panel');
        this.navItems = document.querySelectorAll('.nav-item');
        this.mobileNavItems = document.querySelectorAll('.mobile-nav-item');
        this.timelineIndicator = document.getElementById('timeline-indicator');
        this.timelineNodes = document.querySelectorAll('.timeline-node');
        this.init();
    }
    init() {
        this.engine.subscribe((e) => this.renderUpdate(e));
        this.bindEvents();
        this.runPreloader();
    }
    runPreloader() {
        let pct = 0;
        const fill = document.getElementById('preloader-progress');
        const txt = document.getElementById('preloader-percentage');
        const loader = document.getElementById('luxury-preloader');
        const task = setInterval(() => {
            pct += Math.floor(Math.random() * 15) + 5;
            if (pct >= 100) { pct = 100; clearInterval(task); setTimeout(() => { loader.classList.add('fade-out'); }, 300); }
            if(fill) fill.style.width = pct + '%';
            if(txt) txt.textContent = pct + '%';
        }, 50);
    }
    bindEvents() {
        const setPanelCall = (el) => this.engine.setPanel(parseInt(el.getAttribute('data-target')));
        this.navItems.forEach(n => n.addEventListener('click', (e) => { e.preventDefault(); setPanelCall(n); }));
        this.mobileNavItems.forEach(n => n.addEventListener('click', (e) => { e.preventDefault(); setPanelCall(n); document.getElementById('mobile-menu-overlay').classList.remove('open'); document.getElementById('mobile-menu-trigger').classList.remove('active'); }));
        this.timelineNodes.forEach(t => t.addEventListener('click', () => setPanelCall(t)));
        
        document.getElementById('wheel-prev').addEventListener('click', () => this.engine.prev());
        document.getElementById('wheel-next').addEventListener('click', () => this.engine.next());

        const trigger = document.getElementById('mobile-menu-trigger');
        const overlay = document.getElementById('mobile-menu-overlay');
        trigger.addEventListener('click', () => { trigger.classList.toggle('active'); overlay.classList.toggle('open'); });

        window.addEventListener('wheel', (e) => { if (this.engine.isAnimating) return; if (e.deltaY > 20) this.engine.next(); if (e.deltaY < -20) this.engine.prev(); }, { passive: true });
        window.addEventListener('touchstart', (e) => { this.touchStart = e.touches[0].clientY; }, { passive: true });
        window.addEventListener('touchend', (e) => { this.touchEnd = e.changedTouches[0].clientY; let d = this.touchStart - this.touchEnd; if (Math.abs(d) > 40) { if (d > 0) this.engine.next(); else this.engine.prev(); } }, { passive: true });
    }
    renderUpdate(e) {
        if (e.type !== 'PANEL_CHANGED') return;
        this.panels.forEach(p => p.classList.remove('active'));
        const targetPanel = document.querySelector(`.story-panel[data-index="${e.current}"]`);
        if (targetPanel) targetPanel.classList.add('active');

        const activeUpdate = (list, attr) => list.forEach(item => { item.classList.remove('active'); if(parseInt(item.getAttribute(attr)) === e.current) item.classList.add('active'); });
        activeUpdate(this.navItems, 'data-target');
        activeUpdate(this.mobileNavItems, 'data-target');
        activeUpdate(this.timelineNodes, 'data-target');

        if(this.timelineIndicator) this.timelineIndicator.style.height = (e.current / (this.engine.totalPanels - 1)) * 100 + '%';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const engine = new LuxuryStateEngine();
    new CanvasRenderMatrix('webgl-render-canvas');
    new LuxuryUIBinder(engine);
});