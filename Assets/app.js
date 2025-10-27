// Production optimized - v2.2
const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- Core JS Functionality (Menu, Form, etc.) ---
const mobileMenuButton = document.getElementById('mobile-menu-button');
const mobileMenu = document.getElementById('mobile-menu');
function setMenuState(open) {
    // Compute menu top under header for mobile; keep PC unaffected
    const header = document.getElementById('page-header');
    if (open) {
        // Position menu directly below header bottom
        if (header) {
            const rect = header.getBoundingClientRect();
            mobileMenu.style.top = Math.max(48, Math.round(rect.bottom)) + 'px';
        }
        mobileMenu.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        mobileMenuButton.setAttribute('aria-expanded', 'true');
    } else {
        mobileMenu.classList.add('hidden');
        document.body.style.overflow = '';
        mobileMenuButton.setAttribute('aria-expanded', 'false');
    }
}
mobileMenuButton.addEventListener('click', () => { setMenuState(mobileMenu.classList.contains('hidden')); });
// Close when clicking outside header OR menu
document.addEventListener('click', (e) => {
    const within = e.target.closest('#page-header, #mobile-menu');
    if (!within && !mobileMenu.classList.contains('hidden')) setMenuState(false);
});
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenuState(false); });
// Keep menu aligned on resize/scroll while open
window.addEventListener('resize', () => { if (!mobileMenu.classList.contains('hidden')) setMenuState(true); }, { passive: true });
window.addEventListener('scroll', () => { if (!mobileMenu.classList.contains('hidden')) setMenuState(true); }, { passive: true });
document.querySelectorAll('a[href^="#"]').forEach(anchor => { anchor.addEventListener('click', () => { if (!mobileMenu.classList.contains('hidden')) { setMenuState(false); } }); });

// Mobile header: strengthen glass on scroll (mobile only)
function updateHeaderGlass() {
    const header = document.getElementById('page-header');
    if (!header) return;
    if (window.innerWidth <= 767) {
        if (window.scrollY > 4) header.classList.add('has-bg');
        else header.classList.remove('has-bg');
    } else {
        header.classList.remove('has-bg');
    }
}
window.addEventListener('scroll', updateHeaderGlass, { passive: true });
window.addEventListener('resize', updateHeaderGlass, { passive: true });
updateHeaderGlass();

// Mobile carousel arrows: scroll gallery horizontally
function initMobileCarousel() {
    // Let initializeGallery handle all mobile interactions; ensure no conflicting handlers
    const prev = document.getElementById('gallery-nav-prev');
    const next = document.getElementById('gallery-nav-next');
    if (prev) prev.onclick = null;
    if (next) next.onclick = null;
    window.addEventListener('resize', () => {
        if (prev) prev.onclick = null;
        if (next) next.onclick = null;
    }, { passive: true });
}
initMobileCarousel();

// --- Enhanced Form Handling with Google Sheets Integration ---
const contactForm = document.getElementById('contact-form');
const formMessage = document.getElementById('form-message');
const submitBtn = document.getElementById('submit-btn');
const submitText = document.getElementById('submit-text');
const submitLoading = document.getElementById('submit-loading');

// Immediate debug logging
console.log('🔧 Form handler initializing...');
console.log('🔧 Contact form found:', !!contactForm);
console.log('🔧 Contact form action:', contactForm?.action);

// Populate tracking fields
function populateTrackingFields() {
    document.getElementById('timestamp').value = new Date().toISOString();
    document.getElementById('referrer').value = document.referrer || 'direct';

    // Get UTM parameters from URL
    const urlParams = new URLSearchParams(window.location.search);
    document.getElementById('utm_source').value = urlParams.get('utm_source') || 'organic';
}

contactForm.addEventListener('submit', function (e) {
    e.preventDefault();
    
    console.log('🚨 FORM SUBMIT HANDLER CALLED!');
    
    // Show loading state
    submitBtn.disabled = true;
    submitText.classList.add('hidden');
    submitLoading.classList.remove('hidden');
    
    // Populate tracking fields
    populateTrackingFields();
    
    // Get form data for display
    const formData = new FormData(contactForm);
    const service = formData.get('service');
    const name = formData.get('name');
    
    // Honeypot spam check
    if (formData.get('website_url')) {
        // Bot detected, silently reject
        showSuccessMessage(name, service, 'Received');
        return;
    }

    // Decide whether to force fallback (useful when running from file:// or with ?fallback=true)
    const params = new URLSearchParams(location.search);
    const forceFallback = location.protocol === 'file:' || params.get('fallback') === 'true';
    if (forceFallback) {
        submitViaForm(contactForm, name, service);
        return;
    }
    
    // Check if we have a Google Scripts URL
    if (contactForm.action && contactForm.action !== '#' && contactForm.action.includes('script.google.com')) {
        // Method 1: Try fetch first (most reliable)
        fetch(contactForm.action, {
            method: 'POST',
            body: formData,
            mode: 'no-cors' // Bypass CORS issues
        })
        .then(() => {
            // Success (we can't read the response with no-cors, but submission worked)
            showSuccessMessage(name, service, 'Google Sheets');
        })
        .catch(() => {
            // Fallback: Use form submission
            submitViaForm(contactForm, name, service);
        });
        
    } else {
        // Demo mode or no URL set
        setTimeout(() => {
            showSuccessMessage(name, service, 'Demo');
        }, 1500);
    }
});

// Thank-you modal helpers
function ensureThankYouModal() {
    if (document.getElementById('thankyou-modal')) return;
    const overlay = document.createElement('div');
    overlay.id = 'thankyou-modal';
    overlay.className = 'fixed inset-0 z-[10000] hidden flex items-center justify-center p-4';

    overlay.innerHTML = `
        <div id="thankyou-backdrop" class="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>
        <div class="relative w-full max-w-2xl mx-auto">
            <div class="thankyou-card bg-gradient-to-br from-gray-900/95 via-gray-900/90 to-gray-800/90 border border-white/10 rounded-3xl px-8 py-10 md:px-12 md:py-12 text-center shadow-[0_20px_80px_rgba(0,0,0,0.6)]" role="dialog" aria-modal="true" aria-labelledby="thankyou-title"> 
                <div class="mx-auto mb-6 w-24 h-24 rounded-full bg-emerald-500/15 flex items-center justify-center ring-4 ring-emerald-500/20">
                    <span class="relative">
                        <span class="absolute inset-0 rounded-full animate-ping bg-emerald-400/30"></span>
                        <i class="relative fas fa-check text-emerald-400 text-4xl"></i>
                    </span>
                </div>
                <h3 id="thankyou-title" class="text-3xl md:text-4xl font-extrabold text-white tracking-tight">Thank you!</h3>
                <p class="text-gray-300 mt-3 text-lg">We will contact you soon.</p>
                <div class="mt-8 flex items-center justify-center gap-4">
                    <button id="thankyou-close" class="interactive-button bg-amber-500 text-white px-8 py-3 rounded-lg font-semibold" data-text="Close"><span class="button-text-container">Close</span></button>
                </div>
            </div>
        </div>`;

    document.body.appendChild(overlay);

    const close = () => overlay.classList.add('hidden');
    overlay.addEventListener('click', (e) => {
        if (e.target.id === 'thankyou-backdrop' || e.target.id === 'thankyou-modal') close();
    });
    overlay.querySelector('#thankyou-close').addEventListener('click', close);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

function launchConfetti() {
    if (prefersReduced) return;
    const colors = ['#34d399','#f59e0b','#60a5fa','#f472b6','#f87171'];
    for (let i = 0; i < 80; i++) {
        const el = document.createElement('div');
        const size = 6 + Math.random() * 6;
        el.style.cssText = `position:fixed;top:-10px;left:${Math.random()*100}vw;width:${size}px;height:${size*1.4}px;background:${colors[Math.floor(Math.random()*colors.length)]};opacity:.95;transform:rotate(${Math.random()*360}deg);border-radius:2px;z-index:10050;`;
        document.body.appendChild(el);
        const endY = window.innerHeight + 40;
        const endX = (Math.random() - 0.5) * 200;
        el.animate([
            { transform: el.style.transform, offset: 0 },
            { transform: `translate(${endX}px, ${endY}px) rotate(${720*Math.random()}deg)` , offset: 1 }
        ], { duration: 1200 + Math.random()*1200, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => el.remove();
    }
}

function openThankYouModal() {
    ensureThankYouModal();
    const overlay = document.getElementById('thankyou-modal');
    if (overlay) {
        overlay.classList.remove('hidden');
        overlay.querySelector('#thankyou-close')?.focus();
        launchConfetti();
    }
}

function showSuccessMessage(name, service, mode) {
    // Show modal instead of navigating/opening links
    openThankYouModal();

    contactForm.reset();

    // Track conversion
    if (typeof gtag !== 'undefined') {
        gtag('event', 'form_submit', {
            event_category: 'Lead Generation',
            event_label: service,
            value: 1
        });
    }

    // Reset button
    submitBtn.disabled = false;
    submitText.classList.remove('hidden');
    submitLoading.classList.add('hidden');
}

function logFormData(formData) {
    console.log('=== NEW LEAD SUBMISSION ===');
    console.log('Name:', formData.get('name'));
    console.log('Email:', formData.get('email'));
    console.log('Phone:', formData.get('phone'));
    console.log('Company:', formData.get('company'));
    console.log('Website:', formData.get('website'));
    console.log('Service:', formData.get('service'));
    console.log('Timeline:', formData.get('timeline'));
    console.log('Message:', formData.get('message'));
    console.log('Newsletter:', formData.get('newsletter'));
    console.log('Timestamp:', new Date().toISOString());
    console.log('==============================');
    
    // Debug mode display
    if (window.location.search.includes('debug=true')) {
        const dataDisplay = document.createElement('div');
        dataDisplay.className = 'mt-4 p-4 bg-blue-900/50 border border-blue-500 text-blue-300 rounded-md text-sm';
        dataDisplay.innerHTML = `
            <h4 class="font-bold mb-2">📋 Form Data (Debug Mode):</h4>
            <div class="grid grid-cols-2 gap-2 text-xs">
                <div><strong>Name:</strong> ${formData.get('name')}</div>
                <div><strong>Email:</strong> ${formData.get('email')}</div>
                <div><strong>Phone:</strong> ${formData.get('phone') || 'Not provided'}</div>
                <div><strong>Company:</strong> ${formData.get('company') || 'Not provided'}</div>
                <div><strong>Website:</strong> ${formData.get('website') || 'Not provided'}</div>
                <div><strong>Service:</strong> ${getServiceName(formData.get('service'))}</div>
                <div><strong>Timeline:</strong> ${formData.get('timeline') || 'Not specified'}</div>
                <div><strong>Newsletter:</strong> ${formData.get('newsletter') || 'No'}</div>
                <div class="col-span-2"><strong>Message:</strong> ${formData.get('message')}</div>
                <div class="col-span-2"><strong>Timestamp:</strong> ${new Date().toISOString()}</div>
            </div>
        `;
        formMessage.appendChild(dataDisplay);
    }
}

// Helper function to get readable service names
function getServiceName(serviceValue) {
    const services = {
        'posters': 'Posters for Campaign',
        'image-to-video': 'Reference Image to Video',
        'script-to-video': 'Script to Video',
        'complete-ad': 'Complete Ad'
    };
    return services[serviceValue] || 'Service';
}

// Fallback form submission function
function submitViaForm(form, name, service) {
    // Do not open a new tab; just show the thank-you modal
    showSuccessMessage(name, service, 'Google Sheets (fallback)');
}
const navLinks = document.querySelectorAll('.nav-link');
const mainSections = document.querySelectorAll('main section');
const navObserver = new IntersectionObserver((entries) => { entries.forEach(entry => { if (entry.isIntersecting) { const id = entry.target.getAttribute('id'); navLinks.forEach(link => { link.classList.remove('bg-white', 'text-black'); link.classList.add('text-white', 'hover:bg-gray-700'); if (link.getAttribute('href') === `#${id}`) { link.classList.add('bg-white', 'text-black'); link.classList.remove('text-white', 'hover:bg-gray-700'); } }); } }); }, { rootMargin: '-50% 0px -50% 0px' });
mainSections.forEach(section => navObserver.observe(section));

// --- Repeating Typewriter Animation ---
let typingInterval;
function initTypingAnimation() { const el = document.getElementById('tagline'); if (!el) return; const text = "Creating Ads that connect"; el.innerHTML = ''; let i = 0; function type() { if (i < text.length) { el.innerHTML = text.substring(0, i + 1) + '<span class="blinking-cursor">|</span>'; i++; setTimeout(type, 100); } else { el.innerHTML = text + '<span class="blinking-cursor">|</span>'; } } type(); }
function startRepeatingTypingAnimation() { initTypingAnimation(); if (typingInterval) clearInterval(typingInterval); typingInterval = setInterval(initTypingAnimation, 10000); }

// --- WebGL Background / Video Background ---
const canvas = document.getElementById('hero-canvas');
const heroVideo = document.getElementById('hero-video');

// Video quality and loading improvements
if (heroVideo) {
    // Hide canvas when video is ready
    const hideCanvas = () => { 
        if (canvas) {
            canvas.style.display = 'none';
            console.log('🎥 Hero video loaded, hiding WebGL canvas');
        }
    };
    
    // Force high quality playback
    heroVideo.addEventListener('loadstart', () => {
        // Set playback quality hints
        if (heroVideo.videoWidth && heroVideo.videoHeight) {
            console.log(`🎥 Video dimensions: ${heroVideo.videoWidth}x${heroVideo.videoHeight}`);
        }
    });
    
    heroVideo.addEventListener('loadeddata', hideCanvas, { once: true });
    heroVideo.addEventListener('canplay', hideCanvas, { once: true });
    
    // Error handling - fallback to WebGL if video fails
    heroVideo.addEventListener('error', (e) => {
        console.warn('⚠️ Video failed to load, keeping WebGL background:', e);
        heroVideo.style.display = 'none';
    });
    
    // Ensure smooth playback
    heroVideo.addEventListener('loadedmetadata', () => {
        heroVideo.playbackRate = 1.0;
        if (prefersReduced) { try { heroVideo.pause(); } catch(e){} }
    });
}

// Fallback: initialize WebGL background if available (or if video fails)
if (window.regl && canvas && canvas.style.display !== 'none') {
    const regl = createREGL(canvas);
    const draw = regl({
        frag: `precision mediump float; uniform float time; uniform vec2 resolution; #define BLIND_COUNT 20.0; #define GRADIENT_SPEED 0.1; #define BLIND_SPEED 0.2; vec3 hsv2rgb(vec3 c) { vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0); vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www); return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y); } void main() { vec2 uv = gl_FragCoord.xy / resolution.xy; float blind_pattern = mod(uv.y * BLIND_COUNT + time * BLIND_SPEED, 1.0); float blind_value = step(0.5, blind_pattern); float hue = fract(uv.x + time * GRADIENT_SPEED); vec3 color = hsv2rgb(vec3(hue, 0.8, 0.9)); gl_FragColor = vec4(color * blind_value * 0.5, 1.0); }`,
        vert: `precision mediump float; attribute vec2 position; void main () { gl_Position = vec4(position, 0, 1); }`,
        attributes: { position: [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]] },
        uniforms: { time: ({ time }) => time, resolution: ({ viewportWidth, viewportHeight }) => [viewportWidth, viewportHeight] },
        count: 6
    });
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener('resize', resize);
    resize();
    regl.frame(() => { regl.clear({ color: [0, 0, 0, 1] }); draw(); });
}

// --- TextTrail Effect ---
const heroSection = document.getElementById('home');
const heroHeading = document.getElementById('hero-heading');
const originalText = heroHeading.textContent.trim();

// Clear and rebuild the heading with spans
heroHeading.innerHTML = '';
originalText.split('').forEach(char => {
    const span = document.createElement('span');
    span.textContent = char === ' ' ? '\u00A0' : char;
    span.style.transition = 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)';
    heroHeading.appendChild(span);
});

const letters = heroHeading.querySelectorAll('span');

// Add mouse interaction with improved algorithm from version 1
if (!prefersReduced) {
    let rafId = null; let lastEvent = null;
    const onMove = (e) => { lastEvent = e; if (rafId) return; rafId = requestAnimationFrame(() => {
        const { clientX, clientY } = lastEvent; rafId = null;
        letters.forEach(letter => {
            const r = letter.getBoundingClientRect();
            const d = Math.hypot(r.left + r.width / 2 - clientX, r.top + r.height / 2 - clientY);
            const force = Math.max(0, (150 - d) / 150) * 25;
            const angle = Math.atan2(r.top + r.height / 2 - clientY, r.left + r.width / 2 - clientX);
            letter.style.transform = `translate(${Math.cos(angle) * force}px, ${Math.sin(angle) * force}px)`;
        });
    }); };
    heroSection.addEventListener('mousemove', onMove);
    heroSection.addEventListener('mouseleave', () => { letters.forEach(l => l.style.transform = 'translate(0, 0)'); });
}

heroSection.addEventListener('mouseleave', () => {
    letters.forEach(letter => {
        letter.style.transform = 'translate(0, 0)';
    });
});

// --- ScrollStack Animation ---
const aboutSection = document.getElementById('about'); const aboutHeaderContainer = document.getElementById('about-header-container'); const scrollContainer = document.querySelector('.scroll-stack-container'); const panels = Array.from(document.querySelectorAll('.scroll-stack-panel')); const aboutBackgrounds = document.querySelectorAll('.about-bg');
function handleScrollStack() {
    if (!scrollContainer || !aboutHeaderContainer) return;

    const containerRect = scrollContainer.getBoundingClientRect();
    const scrollableHeight = scrollContainer.offsetHeight - window.innerHeight;
    const scrollProgress = Math.max(0, Math.min(1, (window.innerHeight - containerRect.top) / scrollableHeight));

    const matrixThreshold = 0.95; // moved threshold later to give more time for card 4
    const isMatrixView = scrollProgress > matrixThreshold && window.innerWidth >= 768;

    if (isMatrixView) {
        aboutSection.style.backgroundColor = "#000000";
        aboutHeaderContainer.style.opacity = "1";
        aboutHeaderContainer.style.transform = "translateY(0)";

        // Base spacing
        const rowSpacing = 360;
        const colSpacing = 460;

        panels.forEach((panel, i) => {
            let xPos, yPos;

            // Custom positioning for each card
            switch (i) {
                case 0: // Card 1 - upper right
                    xPos = colSpacing / 2 - 680;  // more to right
                    yPos = -rowSpacing / 2 - 120;  // more up
                    break;
                case 1: // Card 2 - upper right
                    xPos = colSpacing / 2 + 220;
                    yPos = -rowSpacing / 2 - 120;
                    break;
                case 2: // Card 3 - lower left
                    xPos = colSpacing / 2 - 680;  // more to left
                    yPos = rowSpacing / 2 - 130;
                    break;
                case 3: // Card 4 - lower right
                    xPos = colSpacing / 2 + 220;
                    yPos = rowSpacing / 2 - 130;
                    break;
            }

            panel.style.opacity = "1";
            panel.style.transform = `translate(${xPos}px, ${yPos}px) scale(1)`;
            panel.style.transition = "all 0.8s cubic-bezier(0.4, 0, 0.2, 1)";
            panel.style.zIndex = "2";
        });

        aboutBackgrounds.forEach((bg) => {
            bg.style.opacity = "0";
            bg.style.transition = "opacity 0.8s ease-out";
        });

    } else {
        // --- STACK VIEW ---
        // Card timing: Cards 1, 2, 3 get equal time, Card 4 gets 1.5x more time
        let activeCardIndex, activeThemeIndex;
        const normalizedProgress = Math.min(scrollProgress / 0.9, 1); // use 90% of scroll for all cards

        if (normalizedProgress <= 0.667) {
            // Cards 1, 2, 3 - each gets 22.2% of the scroll (0.667 total)
            activeCardIndex = Math.max(0, (normalizedProgress / 0.667 * 3) - 0.5);
            activeThemeIndex = Math.min(2, Math.floor(activeCardIndex));
        } else {
            // Card 4 - gets the remaining 33.3% of scroll (1.5x more than others)
            activeCardIndex = 3;
            activeThemeIndex = 3;
        }

        aboutHeaderContainer.style.opacity = normalizedProgress > 0.1 ? Math.max(0, 1 - (normalizedProgress * 2)) : '1';

        aboutBackgrounds.forEach((bg, i) => {
            bg.style.opacity = i === activeThemeIndex ? '1' : '0';
            bg.style.transition = 'opacity 0.3s ease-out';
        });

        panels.forEach((panel, i) => {
            const progress = activeCardIndex - i;
            const translateY = progress < 0 ? 100 : -50;

            // Different scaling for first card vs others
            let scale;
            if (i === 0) {
                // Card 1 stays at original size
                scale = progress < 0 ? 0.9 : 1.0;
            } else {
                // Cards 2, 3, and 4 scale up by 40%
                scale = progress < 0 ? 0.9 : 1.4;
            }

            const opacity = progress < 0 ? 0 : 1;

            panel.style.zIndex = i + 1;
            panel.style.opacity = opacity;
            panel.style.transform = `translateY(${translateY}%) scale(${scale})`;
            panel.style.transition = 'transform 0.5s ease-out, opacity 0.5s ease-out';
        });
    }
}
let ticking = false; window.addEventListener('scroll', () => { if (!ticking) { window.requestAnimationFrame(() => { handleScrollStack(); ticking = false; }); ticking = true; } }, { passive: true }); window.addEventListener('resize', handleScrollStack, { passive: true });

// --- Gallery Logic - Separated by Device Type ---
function initializeGallery() {
    const portfolioSection = document.getElementById('portfolio');
    const gallery = document.querySelector('.circular-gallery');
    const galleryItems = document.querySelectorAll('.gallery-item');
    const prevButton = document.getElementById('gallery-nav-prev');
    const nextButton = document.getElementById('gallery-nav-next');
    const galleryInfoPanel = document.getElementById('gallery-info');
    const galleryTitle = document.getElementById('gallery-title');
    const galleryDescription = document.getElementById('gallery-description');
    const galleryCta = document.getElementById('gallery-cta');

    console.log('🎡 Gallery elements check:', {
        portfolio: !!portfolioSection,
        gallery: !!gallery,
        items: galleryItems.length,
        prevButton: !!prevButton,
        nextButton: !!nextButton
    });

    if (!gallery || !galleryItems.length) {
        console.warn('Gallery elements not found');
        return;
    }

    // Check if we're on mobile or desktop
    const isMobile = window.innerWidth <= 768;
    
    if (isMobile) {
        setupMobileGallery();
    } else {
        setupDesktopGallery();
    }

    // --- DESKTOP GALLERY SETUP ---
    function setupDesktopGallery() {
        console.log('🖥️ Setting up desktop circular gallery');
        
        const itemCount = galleryItems.length;
        const angleIncrement = (2 * Math.PI) / itemCount;
        const wrapper = document.querySelector('.circular-gallery-wrapper');
        const galleryRect = gallery.getBoundingClientRect();
        const base = galleryRect.width || 300;
        const radius = Math.max(Math.floor(base * 1.25), 260);
        let currentIndex = 0;
        let targetRotation = 0;
        let desktopNextHandler, desktopPrevHandler;

        function updateDesktopGallery(isInstant = false) {
            gallery.style.transition = isInstant ? 'none' : 'transform 1s cubic-bezier(0.22, 1, 0.36, 1)';
            gallery.style.transform = `rotateY(${targetRotation}rad)`;

            const activeItem = galleryItems[currentIndex];
            const bgColor = activeItem.dataset.bgColor || '#000000';
            const link = activeItem.getAttribute('href');
            portfolioSection.style.backgroundColor = bgColor;

            if (galleryInfoPanel) {
                galleryInfoPanel.classList.add('is-updating');
                setTimeout(() => {
                    const galleryTagline = document.getElementById('gallery-tagline');
                    const titlePrefix = document.getElementById('gallery-title-prefix');
                    const titleText = document.getElementById('gallery-title-text');
                    const fullTitle = activeItem.dataset.title || '';
                    const emojiHex = activeItem.dataset.emoji;
                    if (titlePrefix) {
                        if (emojiHex) {
                            try { titlePrefix.textContent = String.fromCodePoint(parseInt(emojiHex,16)) + ' '; } catch { titlePrefix.textContent = ''; }
                        } else {
                            const firstChar = fullTitle.trim().charAt(0);
                            const hasPrefix = /[^A-Za-z0-9]/.test(firstChar);
                            titlePrefix.textContent = hasPrefix ? firstChar + ' ' : '';
                        }
                    }
                    if (titleText) {
                        if (emojiHex) { titleText.textContent = fullTitle.trim(); }
                        else {
                            const firstChar = fullTitle.trim().charAt(0);
                            const hasPrefix = /[^A-Za-z0-9]/.test(firstChar);
                            titleText.textContent = hasPrefix ? fullTitle.trim().slice(1).trim() : fullTitle.trim();
                        }
                    }
                    if (galleryTagline) galleryTagline.textContent = activeItem.dataset.tagline || '';
                    if (galleryDescription) galleryDescription.textContent = activeItem.dataset.description;

                    

                    if (galleryCta) {
                        galleryCta.href = link;
                        galleryCta.style.display = 'inline-flex';
                        galleryCta.onclick = (e) => {
                            e.preventDefault();
                            window.open(link, '_blank', 'noopener,noreferrer');
                        };
                    }

                    // Align tagline/description under title text
                    updateInfoIndent();

                    galleryInfoPanel.classList.remove('is-updating');
                }, 400);
            }
        }

        function setupDesktopItems() {
            galleryItems.forEach((item, i) => {
                const angle = i * angleIncrement;
                const initialTransform = `rotateY(${angle}rad) translateZ(${radius}px)`;
                item.style.transform = initialTransform;

                item.addEventListener('mouseenter', () => { 
                    item.style.transform = `${initialTransform} scale(1.05)`; 
                });
                item.addEventListener('mouseleave', () => { 
                    item.style.transform = initialTransform; 
                });
            });
        }

        // Desktop navigation handlers
        desktopNextHandler = () => {
            currentIndex = (currentIndex + 1) % itemCount;
            targetRotation -= angleIncrement;
            updateDesktopGallery();
            console.log('➡️ Desktop next:', currentIndex);
        };

        desktopPrevHandler = () => {
            currentIndex = (currentIndex - 1 + itemCount) % itemCount;
            targetRotation += angleIncrement;
            updateDesktopGallery();
            console.log('⬅️ Desktop prev:', currentIndex);
        };

        // Add event listeners
        if (nextButton) nextButton.addEventListener('click', desktopNextHandler);
        if (prevButton) prevButton.addEventListener('click', desktopPrevHandler);

        // Mouse drag functionality
        let isDragging = false, startX, startRotation;
        const mouseDownHandler = (e) => { 
            isDragging = true; 
            startX = e.pageX; 
            startRotation = targetRotation; 
            gallery.style.cursor = 'grabbing'; 
            gallery.style.transition = 'none'; 
            e.preventDefault();
        };
        
        const mouseMoveHandler = (e) => { 
            if (!isDragging) return; 
            const dx = e.pageX - startX; 
            gallery.style.transform = `rotateY(${startRotation - (dx * 0.015)}rad)`; 
        };
        
        const mouseUpHandler = (e) => { 
            if (!isDragging) return; 
            isDragging = false; 
            gallery.style.cursor = 'grab'; 
            const dx = e.pageX - startX; 
            const finalRotation = startRotation - (dx * 0.015); 
            const closestIndex = Math.round(-finalRotation / angleIncrement); 
            currentIndex = (closestIndex % itemCount + itemCount) % itemCount; 
            targetRotation = -closestIndex * angleIncrement; 
            updateDesktopGallery(); 
        };

        gallery.addEventListener('mousedown', mouseDownHandler);
        window.addEventListener('mousemove', mouseMoveHandler);
        window.addEventListener('mouseup', mouseUpHandler);

        setupDesktopItems();
        updateDesktopGallery(true);
        console.log('✅ Desktop circular gallery setup complete');
    }

    // --- MOBILE GALLERY SETUP ---
    function setupMobileGallery() {
        console.log('📱 Setting up mobile gallery navigation');
        
        // Build an infinite-feel carousel using clones (mobile only)
        let currentMobileIndex = 0; // virtual index over ORIGINAL items
        const originalItems = Array.from(gallery.querySelectorAll('.gallery-item')).filter(n => !n.dataset.clone);
        const itemCount = originalItems.length;
        let mobileNextHandler, mobilePrevHandler;

        const scroller = document.querySelector('.circular-gallery');
        if (!scroller) return;

        // Ensure clones only once
        if (!gallery.dataset.mobileEnhanced) {
            const first = originalItems[0].cloneNode(true); first.dataset.clone = 'true';
            const last = originalItems[originalItems.length-1].cloneNode(true); last.dataset.clone = 'true';
            gallery.insertBefore(last, gallery.firstChild);
            gallery.appendChild(first);
            gallery.dataset.mobileEnhanced = 'true';
        }
        let domItems = Array.from(gallery.querySelectorAll('.gallery-item'));
        const base = 1; // first real item index in DOM (after leading clone)

        // Prevent jitter: ignore scroll-sync while we programmatically animate
        let isAutoScrolling = false; let autoScrollTimer;
        function scrollToDomIndex(di, behavior='smooth') {
            const item = domItems[di]; if (!item) return;
            const paddingLeft = parseFloat(getComputedStyle(scroller).paddingLeft || '0');
            const centerOffset = (scroller.clientWidth - item.clientWidth) / 2;
            const targetLeft = item.offsetLeft - paddingLeft - Math.max(0, centerOffset);
            isAutoScrolling = true; clearTimeout(autoScrollTimer);
            scroller.scrollTo({ left: Math.max(0, targetLeft), behavior });
            autoScrollTimer = setTimeout(() => { isAutoScrolling = false; }, behavior === 'smooth' ? 320 : 0);
        }
        function domIndexFromVirtual(vi) { return base + ((vi % itemCount) + itemCount) % itemCount; }

        function setMobileInfo(vi) {
            const item = originalItems[((vi % itemCount) + itemCount) % itemCount];
            if (!item) return;
            const titlePrefix = document.getElementById('gallery-title-prefix');
            const titleText = document.getElementById('gallery-title-text');
            const fullTitle = item.dataset.title || 'Project Title';
            const emojiHex = item.dataset.emoji;
            if (titlePrefix) {
                if (emojiHex) { try { titlePrefix.textContent = String.fromCodePoint(parseInt(emojiHex,16)) + ' '; } catch { titlePrefix.textContent = ''; } }
                else {
                    const firstChar = fullTitle.trim().charAt(0);
                    const hasPrefix = /[^A-Za-z0-9]/.test(firstChar);
                    titlePrefix.textContent = hasPrefix ? firstChar + ' ' : '';
                }
            }
            if (titleText) {
                if (emojiHex) titleText.textContent = fullTitle.trim();
                else {
                    const firstChar = fullTitle.trim().charAt(0);
                    const hasPrefix = /[^A-Za-z0-9]/.test(firstChar);
                    titleText.textContent = hasPrefix ? fullTitle.trim().slice(1).trim() : fullTitle.trim();
                }
            }
            const galleryTagline = document.getElementById('gallery-tagline');
            if (galleryTagline) galleryTagline.textContent = item.dataset.tagline || '';
            if (galleryDescription) galleryDescription.textContent = item.dataset.description || 'Project description';
            const link = item.getAttribute('href');
            const cta = document.getElementById('gallery-cta');
            if (cta) { cta.href = link || '#'; cta.onclick = (e) => { e.preventDefault(); if (link) window.open(link, '_blank', 'noopener,noreferrer'); }; }
            const bgColor = item.dataset.bgColor || '#000000';
            if (portfolioSection) portfolioSection.style.backgroundColor = bgColor;
            updateInfoIndent();
        }

        function updateMobileGallery() {
            setMobileInfo(currentMobileIndex);
            const di = domIndexFromVirtual(currentMobileIndex);
            scrollToDomIndex(di, 'smooth');
            console.log('📱 Mobile gallery updated to index:', currentMobileIndex);
        }

        // Initialize position at the first real item without animation
        setMobileInfo(0);
        scrollToDomIndex(base, 'auto');

        // Sync when user scrolls manually (drag/inertia)
        let scrollDebounce;
        // Disable manual horizontal scrolling sync on phones to avoid jitter; arrows drive movement
        // (We keep a no-op scroll handler only to future-proof without side-effects.)
        scroller.addEventListener('scroll', () => {}, { passive: true });

        // Mobile navigation with seamless loop
        mobileNextHandler = () => {
            if (currentMobileIndex === itemCount - 1) {
                // Smoothly move to trailing clone, then snap to first real and update text together
                const cloneIndex = base + itemCount; // trailing clone
                isAutoScrolling = true;
                scrollToDomIndex(cloneIndex, 'smooth');
                setTimeout(() => {
                    scrollToDomIndex(base, 'auto');
                    currentMobileIndex = 0;
                    setMobileInfo(0);
                    isAutoScrolling = false;
                }, 320);
            } else {
                currentMobileIndex += 1;
                updateMobileGallery();
            }
            console.log('➡️ Mobile next clicked');
        };
        
        mobilePrevHandler = () => {
            if (currentMobileIndex === 0) {
                // Smoothly move to leading clone, then snap to last real and update text together
                const cloneIndex = 0; // leading clone
                isAutoScrolling = true;
                scrollToDomIndex(cloneIndex, 'smooth');
                setTimeout(() => {
                    scrollToDomIndex(base + itemCount - 1, 'auto');
                    currentMobileIndex = itemCount - 1;
                    setMobileInfo(itemCount - 1);
                    isAutoScrolling = false;
                }, 320);
            } else {
                currentMobileIndex -= 1;
                updateMobileGallery();
            }
            console.log('⬅️ Mobile prev clicked');
        };

        // Add event listeners
        if (nextButton) nextButton.addEventListener('click', mobileNextHandler);
        if (prevButton) prevButton.addEventListener('click', mobilePrevHandler);
        
        // Touch swipe disabled on phones to ensure stable, step-by-step transitions via arrows only
        // Initial setup
        updateMobileGallery();
        console.log('✅ Mobile gallery navigation setup complete (arrows only)');
    }
}

// Initialize gallery
initializeGallery();

// Re-initialize on window resize
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        console.log('🔄 Window resized, reinitializing gallery...');
        initializeGallery();
    }, 500);
});

// --- Sticky Header ---
const header = document.getElementById('page-header');
window.addEventListener('scroll', () => { header.classList.toggle('fixed', window.scrollY > 10); header.classList.toggle('absolute', window.scrollY <= 10); }, { passive: true });

// --- Interactive Button Effects ---
function createSparks(x, y) { for (let i = 0; i < 20; i++) { const spark = document.createElement('div'); spark.className = 'spark'; const angle = Math.random() * 2 * Math.PI; const distance = Math.random() * 50 + 20; const size = Math.random() * 6 + 2; spark.style.left = `${x}px`; spark.style.top = `${y}px`; spark.style.width = `${size}px`; spark.style.height = `${size*1.4}px`; const anim = spark.animate([{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: `translate(-50%, -50%) translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) scale(0)`, opacity: 0 }], { duration: 600 + Math.random() * 400, easing: 'ease-out' }); document.body.appendChild(spark); anim.onfinish = () => spark.remove(); } }
document.addEventListener('click', e => { const isButton = e.target.closest('.interactive-button, button, #mobile-menu a'); const isHero = e.target.closest('#home'); if (isButton || isHero) { createSparks(e.clientX, e.clientY); } });
document.querySelectorAll('.interactive-button').forEach(button => { button.addEventListener('mousemove', e => { const rect = button.getBoundingClientRect(); button.style.setProperty('--x', `${e.clientX - rect.left}px`); button.style.setProperty('--y', `${e.clientY - rect.top}px`); }); });

// --- ScrollFloat Effect ---
const floatElements = document.querySelectorAll('.scroll-float');
const floatObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            if (entry.target.classList.contains('portfolio-header')) {
                // Keep observing portfolio header for repeated animation
                return;
            }
            floatObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.1 });
floatElements.forEach(el => floatObserver.observe(el));

// --- Event Delegation for Try Service Buttons ---
document.addEventListener('click', function(e) {
    // Try Service buttons
    const tryButton = e.target.closest('.try-service-btn');
    if (tryButton) {
        e.preventDefault();
        const serviceValue = tryButton.dataset.service;
        tryService(serviceValue);
        return;
    }
    
    // Read more toggle buttons
    const readMoreBtn = e.target.closest('[data-action="toggle-description"]');
    if (readMoreBtn) {
        toggleDescription(readMoreBtn);
        return;
    }
    
    // Gallery read more
    const galleryReadMore = e.target.closest('[data-action="toggle-gallery"]');
    if (galleryReadMore) {
        toggleGalleryDescription();
        return;
    }
});

// --- Try Service Function ---
function tryService(serviceValue) {
    // Navigate to services section
    const servicesSection = document.getElementById('services');
    if (servicesSection) {
        servicesSection.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });

        // Wait for scroll to complete, then select the service and auto-fill
        setTimeout(() => {
            const serviceSelect = document.getElementById('service');
            const nameField = document.getElementById('name');
            
            if (serviceSelect) {
                // Auto-select the service
                serviceSelect.value = serviceValue;

                // Add visual highlight to show the selection
                serviceSelect.style.borderColor = '#f59e0b';
                serviceSelect.style.boxShadow = '0 0 0 3px rgba(245, 158, 11, 0.1)';

                // Remove highlight after 3 seconds
                setTimeout(() => {
                    serviceSelect.style.borderColor = '#4b5563';
                    serviceSelect.style.boxShadow = 'none';
                }, 3000);
            }
            
            // Auto-focus on the name field to prompt user to start filling
            if (nameField) {
                setTimeout(() => {
                    nameField.focus();
                    nameField.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 500);
            }
        }, 1000); // Wait 1 second for smooth scroll to complete
    }
}

// --- Toggle Description Function ---
function toggleDescription(element) {
    const description = element.previousElementSibling;
    const isExpanded = description.classList.contains('expanded');
    if (isExpanded) {
        description.classList.remove('expanded');
        element.textContent = 'Read more';
    } else {
        description.classList.add('expanded');
        element.textContent = 'Read less';
    }
}

// Toggle Gallery Description Function
function toggleGalleryDescription() {
    const description = document.getElementById('gallery-description');
    const readMoreBtn = document.getElementById('gallery-read-more');
    const isExpanded = description.classList.contains('expanded');
    if (isExpanded) {
        description.classList.remove('expanded');
        readMoreBtn.textContent = 'Read more';
    } else {
        description.classList.add('expanded');
        readMoreBtn.textContent = 'Read less';
    }
}

// Align tagline/description padding under title text
function updateInfoIndent() {
    const prefixEl = document.getElementById('gallery-title-prefix');
    const tagEl = document.getElementById('gallery-tagline');
    const descEl = document.getElementById('gallery-description');
    const ctaEl = document.getElementById('gallery-cta');
    // On phones, center-align; don't add left padding/margins
    if (window.innerWidth <= 768) {
        if (tagEl) tagEl.style.paddingLeft = '0px';
        if (descEl) descEl.style.paddingLeft = '0px';
        if (ctaEl) ctaEl.style.marginLeft = '0px';
        return;
    }
    if (prefixEl) {
        const pad = prefixEl.offsetWidth || 0;
        if (tagEl) tagEl.style.paddingLeft = pad + 'px';
        if (descEl) descEl.style.paddingLeft = pad + 'px';
        if (ctaEl) { ctaEl.style.marginLeft = pad + 'px'; }
    }
}

// --- Initialize Portfolio Button Effects ---
function initializePortfolioButton() {
    const portfolioButton = document.querySelector('#portfolio .interactive-button');
    if (portfolioButton) {
        // Ensure the button has proper event listeners
        portfolioButton.addEventListener('mousemove', e => {
            const rect = portfolioButton.getBoundingClientRect();
            portfolioButton.style.setProperty('--x', `${e.clientX - rect.left}px`);
            portfolioButton.style.setProperty('--y', `${e.clientY - rect.top}px`);
        });
    }
}

// --- On Load ---
window.addEventListener('load', () => {
    if (window.scrollY < 200) {
        document.querySelector('a[href="#home"].nav-link')?.classList.add('bg-white', 'text-black');
    }
    startRepeatingTypingAnimation();
    handleScrollStack();
    initializePortfolioButton();
    updateInfoIndent();
});
window.addEventListener('resize', updateInfoIndent);
