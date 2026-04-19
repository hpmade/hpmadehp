document.addEventListener('DOMContentLoaded', () => {
    // Reveal elements on scroll
    const revealElements = document.querySelectorAll('.reveal');
    
    const revealCallback = (entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                // Optional: stop observing once revealed
                // observer.unobserve(entry.target);
            }
        });
    };

    const revealObserver = new IntersectionObserver(revealCallback, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    revealElements.forEach(element => {
        revealObserver.observe(element);
    });

    // Header scroll background change
    const header = document.querySelector('header');
    const isGamesPage = window.location.pathname.includes('games.html');
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.style.padding = '20px 40px';
            if (isGamesPage) {
                header.style.backgroundColor = 'rgba(5, 5, 5, 0.95)';
                header.style.borderBottom = '2px solid #05d9e8';
            } else {
                header.style.backgroundColor = 'rgba(12, 12, 12, 0.9)';
                header.style.borderBottom = '1px solid rgba(255,255,255,0.05)';
            }
        } else {
            header.style.padding = '30px 40px';
            if (isGamesPage) {
                header.style.backgroundColor = 'rgba(5, 5, 5, 0.9)';
                header.style.borderBottom = '2px solid #05d9e8';
            } else {
                header.style.backgroundColor = 'rgba(12, 12, 12, 0.8)';
                header.style.borderBottom = 'none';
            }
        }
    });

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    // Form submission (prevention for demo)
    const contactForm = document.querySelector('.contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            alert('ご送信ありがとうございます。後ほどご連絡させていただきます。');
            contactForm.reset();
        });
    }
});
