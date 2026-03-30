/* ═══════════════════════════════════════════════════════════
   NIKE LANDING PAGE — TIGER EXPERIENCE ENGINE
   Scroll-driven frame-by-frame animation with dual-canvas
   ═══════════════════════════════════════════════════════════ */

class TigerExperience {
    constructor() {
        // Config
        this.frameCount = 242;
        this.framePath = 'assets/frames/ezgif-frame-';
        this.frameExtension = '.jpg';

        // State
        this.images = [];
        this.loadedCount = 0;
        this.currentFrame = 0;
        this.isReady = false;
        this.rafId = null;

        // DOM refs
        this.foregroundCanvas = document.getElementById('tiger-canvas');
        this.ambientCanvas = document.getElementById('ambient-canvas');
        this.fgCtx = this.foregroundCanvas.getContext('2d');
        this.ambientCtx = this.ambientCanvas.getContext('2d');
        this.loaderEl = document.getElementById('loader');
        this.loaderBar = document.getElementById('loader-bar');
        this.loaderText = document.getElementById('loader-text');
        this.heroSection = document.getElementById('hero');
        this.navbar = document.getElementById('navbar');

        // Bind
        this._onResize = this._debounce(this._handleResize.bind(this), 150);

        // Init
        this._init();
    }

    // ─── INITIALIZATION ───
    async _init() {
        this._setCanvasSize();
        window.addEventListener('resize', this._onResize);

        await this._preloadImages();
        this._setupLenis();
        this._setupScrollTrigger();
        this._setupNavbar();
        this._setupCarousel();
        this._setupRevealAnimations();
        this._hideLoader();
        this._startRenderLoop();
    }

    // ─── IMAGE PRELOADING ───
    _preloadImages() {
        return new Promise((resolve) => {
            let loaded = 0;

            for (let i = 1; i <= this.frameCount; i++) {
                const img = new Image();
                const num = String(i).padStart(3, '0');
                img.src = `${this.framePath}${num}${this.frameExtension}`;

                img.onload = () => {
                    loaded++;
                    this.loadedCount = loaded;
                    const pct = Math.round((loaded / this.frameCount) * 100);
                    
                    // Update loader
                    this.loaderBar.style.width = `${pct}%`;
                    this.loaderText.textContent = `Loading Experience... ${pct}%`;

                    if (loaded === this.frameCount) {
                        this.isReady = true;
                        resolve();
                    }
                };

                img.onerror = () => {
                    loaded++;
                    if (loaded === this.frameCount) {
                        this.isReady = true;
                        resolve();
                    }
                };

                this.images[i - 1] = img;
            }
        });
    }

    // ─── CANVAS SIZING ───
    _setCanvasSize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;

        // Foreground canvas
        this.foregroundCanvas.width = w * dpr;
        this.foregroundCanvas.height = h * dpr;
        this.foregroundCanvas.style.width = `${w}px`;
        this.foregroundCanvas.style.height = `${h}px`;
        this.fgCtx.scale(dpr, dpr);

        // Ambient canvas
        this.ambientCanvas.width = w * dpr;
        this.ambientCanvas.height = h * dpr;
        this.ambientCanvas.style.width = `${w}px`;
        this.ambientCanvas.style.height = `${h}px`;
        this.ambientCtx.scale(dpr, dpr);
    }

    // ─── RENDER LOOP ───
    _startRenderLoop() {
        const render = () => {
            this._drawFrame(this.currentFrame);
            this.rafId = requestAnimationFrame(render);
        };
        this.rafId = requestAnimationFrame(render);
    }

    _drawFrame(frameIndex) {
        const img = this.images[frameIndex];
        if (!img || !img.complete || img.naturalWidth === 0) return;

        const fw = this.foregroundCanvas.width / (Math.min(window.devicePixelRatio || 1, 2));
        const fh = this.foregroundCanvas.height / (Math.min(window.devicePixelRatio || 1, 2));

        // ─── Foreground: object-fit: contain ───
        this.fgCtx.clearRect(0, 0, fw, fh);
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const canvasRatio = fw / fh;
        let drawW, drawH, drawX, drawY;

        if (imgRatio > canvasRatio) {
            drawW = fw;
            drawH = fw / imgRatio;
            drawX = 0;
            drawY = (fh - drawH) / 2;
        } else {
            drawH = fh;
            drawW = fh * imgRatio;
            drawX = (fw - drawW) / 2;
            drawY = 0;
        }
        this.fgCtx.drawImage(img, drawX, drawY, drawW, drawH);

        // ─── Ambient: object-fit: cover (110% scale) ───
        this.ambientCtx.clearRect(0, 0, fw, fh);
        const scale = 1.1;
        const aw = fw * scale;
        const ah = fh * scale;
        let aDW, aDH, aX, aY;

        if (imgRatio > canvasRatio) {
            aDH = ah;
            aDW = ah * imgRatio;
        } else {
            aDW = aw;
            aDH = aw / imgRatio;
        }
        aX = (fw - aDW) / 2;
        aY = (fh - aDH) / 2;
        this.ambientCtx.drawImage(img, aX, aY, aDW, aDH);
    }

    // ─── LENIS SMOOTH SCROLL ───
    _setupLenis() {
        this.lenis = new Lenis({
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            orientation: 'vertical',
            gestureOrientation: 'vertical',
            smoothWheel: true,
            wheelMultiplier: 1,
            touchMultiplier: 2,
        });

        this.lenis.on('scroll', ScrollTrigger.update);

        gsap.ticker.add((time) => {
            this.lenis.raf(time * 1000);
        });
        gsap.ticker.lagSmoothing(0);
    }

    // ─── GSAP SCROLL TRIGGER ───
    _setupScrollTrigger() {
        gsap.registerPlugin(ScrollTrigger);

        // Frame scrubbing
        ScrollTrigger.create({
            trigger: this.heroSection,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.5,
            onUpdate: (self) => {
                const frameIndex = Math.min(
                    this.frameCount - 1,
                    Math.floor(self.progress * this.frameCount)
                );
                this.currentFrame = frameIndex;
            }
        });

        // Reveal animations for post-hero sections
        const revealElements = document.querySelectorAll('.reveal-up');
        revealElements.forEach((el) => {
            ScrollTrigger.create({
                trigger: el,
                start: 'top 85%',
                onEnter: () => el.classList.add('is-visible'),
                once: true,
            });
        });
    }

    // ─── NAVBAR ───
    _setupNavbar() {
        let lastScroll = 0;
        const heroEnd = this.heroSection.offsetTop + this.heroSection.offsetHeight;
        
        // Set initial state
        this.navbar.classList.add('is-hero');

        ScrollTrigger.create({
            trigger: document.body,
            start: 'top top',
            end: 'bottom bottom',
            onUpdate: (self) => {
                const scrollY = self.scroll();
                const heroHeight = this.heroSection.offsetHeight;
                
                // Toggle hero color mode
                if (scrollY < heroHeight - window.innerHeight) {
                    this.navbar.classList.add('is-hero');
                } else {
                    this.navbar.classList.remove('is-hero');
                }

                // Scroll background
                if (scrollY > 60) {
                    this.navbar.classList.add('is-scrolled');
                } else {
                    this.navbar.classList.remove('is-scrolled');
                }

                lastScroll = scrollY;
            }
        });
    }

    // ─── CAROUSEL ───
    _setupCarousel() {
        const track = document.getElementById('carousel-track');
        const prevBtn = document.getElementById('carousel-prev');
        const nextBtn = document.getElementById('carousel-next');
        
        if (!track || !prevBtn || !nextBtn) return;

        const container = track.parentElement;
        const scrollAmount = 320;

        nextBtn.addEventListener('click', () => {
            container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        });

        prevBtn.addEventListener('click', () => {
            container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
        });
    }

    // ─── REVEAL ANIMATIONS ───
    _setupRevealAnimations() {
        // Add reveal-up class to sections we want to animate in
        const animTargets = [
            '#product-intro .eyebrow',
            '#product-intro .product-title',
            '#product-intro .product-description',
            '#product-intro .product-actions',
            '#carousel-section .carousel__header',
            '#carousel-section .carousel__track-container',
            '#featured-banner .banner__text-wrap',
            '#essentials .section-title',
            '#essentials .essentials__grid',
        ];

        animTargets.forEach((selector, index) => {
            const el = document.querySelector(selector);
            if (!el) return;

            gsap.fromTo(el, 
                { 
                    opacity: 0, 
                    y: 50 
                },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.9,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 88%',
                        toggleActions: 'play none none none',
                    },
                    delay: index % 4 * 0.1,
                }
            );
        });

        // Carousel cards stagger
        const cards = document.querySelectorAll('.carousel__card');
        gsap.fromTo(cards, 
            { opacity: 0, y: 40 },
            {
                opacity: 1,
                y: 0,
                duration: 0.7,
                stagger: 0.1,
                ease: 'power2.out',
                scrollTrigger: {
                    trigger: '#carousel-section',
                    start: 'top 75%',
                    toggleActions: 'play none none none',
                }
            }
        );

        // Essentials cards stagger
        const essCards = document.querySelectorAll('.essentials__card');
        gsap.fromTo(essCards,
            { opacity: 0, y: 40, scale: 0.96 },
            {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.8,
                stagger: 0.15,
                ease: 'power2.out',
                scrollTrigger: {
                    trigger: '#essentials',
                    start: 'top 80%',
                    toggleActions: 'play none none none',
                }
            }
        );

        // Banner parallax
        const bannerImg = document.querySelector('.banner__image');
        if (bannerImg) {
            gsap.fromTo(bannerImg,
                { scale: 1.15, y: 0 },
                {
                    scale: 1,
                    y: 0,
                    duration: 1,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: '.section--banner',
                        start: 'top bottom',
                        end: 'bottom top',
                        scrub: true,
                    }
                }
            );
        }
    }

    // ─── LOADER ───
    _hideLoader() {
        setTimeout(() => {
            this.loaderEl.classList.add('is-hidden');
            // Draw first frame immediately
            this._drawFrame(0);
        }, 400);
    }

    // ─── RESIZE HANDLER ───
    _handleResize() {
        this._setCanvasSize();
        this._drawFrame(this.currentFrame);
    }

    // ─── DEBOUNCE UTILITY ───
    _debounce(fn, delay) {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), delay);
        };
    }

    // ─── CLEANUP ───
    destroy() {
        if (this.rafId) cancelAnimationFrame(this.rafId);
        if (this.lenis) this.lenis.destroy();
        window.removeEventListener('resize', this._onResize);
        ScrollTrigger.getAll().forEach(t => t.kill());
    }
}

// ─── BOOT ───
document.addEventListener('DOMContentLoaded', () => {
    window.tigerExperience = new TigerExperience();
});
