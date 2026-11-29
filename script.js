// =====================================================================
// Prajwal Suryavanshi — Portfolio scripts (no external JS libraries)
// =====================================================================

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Theme toggle (dark / light), remembered per visitor ---------- */
(function themeToggle() {
    const root = document.documentElement;
    const btn = document.getElementById('theme-toggle');
    const icon = btn.querySelector('i');

    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (e) { /* storage blocked */ }
    const initial = saved || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

    const apply = (theme) => {
        root.setAttribute('data-theme', theme);
        icon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        document.querySelector('meta[name="theme-color"]')
            .setAttribute('content', theme === 'dark' ? '#0b0f17' : '#f7f8fc');
    };
    apply(initial);

    btn.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        apply(next);
        try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
    });
})();

/* ---------- Mobile menu ---------- */
(function mobileMenu() {
    const btn = document.getElementById('menu-btn');
    const menu = document.getElementById('nav-links');
    const icon = btn.querySelector('i');

    const setOpen = (open) => {
        menu.classList.toggle('open', open);
        document.body.classList.toggle('menu-open', open);
        btn.setAttribute('aria-expanded', String(open));
        btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        icon.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
    };

    btn.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', () => { if (window.innerWidth >= 960) setOpen(false); });
})();

/* ---------- Navbar background on scroll ---------- */
(function navScroll() {
    const nav = document.getElementById('navbar');
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
})();

/* ---------- Typing effect ---------- */
(function typing() {
    const el = document.getElementById('typed');
    const words = [
        'event-driven microservices on AWS.',
        'real-time credit decision engines.',
        'reliable, observable backends.',
        'systems that scale to millions.'
    ];

    if (prefersReducedMotion) { el.textContent = words[0]; return; }

    let w = 0, i = 0, deleting = false;
    const tick = () => {
        const word = words[w];
        i += deleting ? -1 : 1;
        el.textContent = word.slice(0, i);

        let delay = deleting ? 35 : 70;
        if (!deleting && i === word.length) { delay = 1600; deleting = true; }
        else if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
        setTimeout(tick, delay);
    };
    tick();
})();

/* ---------- Scroll reveal + stat counters ---------- */
(function revealAndCount() {
    const animateCount = (el) => {
        const target = parseFloat(el.dataset.target);
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const suffix = el.dataset.suffix || '';
        const format = (n) => n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;

        if (prefersReducedMotion) { el.textContent = format(target); return; }

        const duration = 1600;
        const start = performance.now();
        const step = (now) => {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = format(target * eased);
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };

    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
        items.forEach((el) => el.classList.add('visible'));
        document.querySelectorAll('.stat-num').forEach(animateCount);
        return;
    }

    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            // small stagger for siblings in the same grid
            const idx = Array.prototype.indexOf.call(el.parentElement.children, el);
            el.style.transitionDelay = `${Math.min(idx, 5) * 70}ms`;
            el.classList.add('visible');
            const counter = el.querySelector('.stat-num');
            if (counter) animateCount(counter);
            io.unobserve(el);
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    items.forEach((el) => io.observe(el));
})();

/* ---------- Active nav link while scrolling ---------- */
(function activeLink() {
    const links = document.querySelectorAll('.nav-links a[href^="#"]');
    const map = new Map();
    links.forEach((a) => {
        const sec = document.querySelector(a.getAttribute('href'));
        if (sec) map.set(sec, a);
    });
    if (!('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                links.forEach((l) => l.classList.remove('active'));
                const link = map.get(entry.target);
                if (link) link.classList.add('active');
            }
        });
    }, { rootMargin: '-45% 0px -50% 0px' });

    map.forEach((_, sec) => io.observe(sec));
})();

/* ---------- Contact form -> Google Sheet ---------- */
(function contactForm() {
    const scriptURL = 'https://script.google.com/macros/s/AKfycbzBgC7pnMJmLsQfBcgRm163-WibQ0AphAVrUOl0fc3j-x4fYIPPYXAL6junkEa8Kq4H/exec';
    const form = document.getElementById('contact-form');
    const msg = document.getElementById('msg');
    const btn = document.getElementById('submit-btn');

    const show = (text, type) => {
        msg.textContent = text;
        msg.className = 'form-msg' + (type ? ' ' + type : '');
    };

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        btn.disabled = true;
        show('Sending your message…');

        fetch(scriptURL, { method: 'POST', body: new FormData(form) })
            .then((res) => {
                if (!res.ok) throw new Error('Network response was not ok');
                return res.json().catch(() => ({ result: 'success' }));
            })
            .then((data) => {
                if (data.result !== 'success') throw new Error(data.error || 'Script error');
                show('Thank you! Your message was sent successfully.', 'success');
                form.reset();
            })
            .catch(() => {
                show('Something went wrong. Please email me directly instead.', 'error');
            })
            .finally(() => {
                btn.disabled = false;
                setTimeout(() => show(''), 6000);
            });
    });
})();

/* ---------- Footer year ---------- */
document.getElementById('year').textContent = new Date().getFullYear();
