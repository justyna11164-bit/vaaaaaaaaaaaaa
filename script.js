const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let width, height;
let particles = [];
let heartPoints = [];
let state = 'IDLE';
let mouse = { x: null, y: null };
let time = 0;

const alignBtn = document.getElementById('align-btn');
const introText = document.getElementById('intro-text');
const questionLayer = document.getElementById('question-layer');
const yesBtn = document.getElementById('yes-btn');
const noBtn = document.getElementById('no-btn');
const successMsg = document.getElementById('success-msg');
const narrativeLayer = document.getElementById('narrative-layer');
const typewriterText = document.getElementById('typewriter-text');

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

window.addEventListener('mousemove', (e) => {
    mouse.x = e.x;
    mouse.y = e.y;
});
window.addEventListener('mouseout', () => {
    mouse.x = null;
    mouse.y = null;
});

function getHeartPoint(t, scale = 15) {
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return {
        x: width / 2 + x * scale,
        y: height / 2 + y * scale
    };
}

function generateHeartPoints(count) {
    const points = [];
    for (let i = 0; i < count; i++) {
        const t = (Math.PI * 2 * i) / count;
        const scale = Math.min(width, height) / 35;
        points.push(getHeartPoint(t, scale));
    }
    return points;
}

class Particle {
    constructor() {
        this.reset();
        this.targetX = 0;
        this.targetY = 0;
        this.baseColor = { h: 0, s: 0, l: 100 };
        this.color = `rgba(255, 255, 255, ${Math.random() * 0.5 + 0.2})`;
        this.size = Math.random() * 2 + 1;
        this.baseSize = this.size;
        this.velX = (Math.random() - 0.5) * 2;
        this.velY = (Math.random() - 0.5) * 2;
        this.friction = 0.95;
        this.wobble = Math.random() * Math.PI * 2;
        this.wobbleSpeed = Math.random() * 0.05 + 0.02;
    }

    reset() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
    }

    update() {
        this.wobble += this.wobbleSpeed;

        if (state === 'IDLE') {
            if (mouse.x != null) {
                const dx = mouse.x - this.x;
                const dy = mouse.y - this.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const maxDistance = 200;
                
                if (distance < maxDistance) {
                    const force = (maxDistance - distance) / maxDistance;
                    this.velX += (dx / distance) * force * 0.5;
                    this.velY += (dy / distance) * force * 0.5;
                }
            }

            this.x += this.velX;
            this.y += this.velY;
            this.velX *= this.friction;
            this.velY *= this.friction;
            
            if (Math.abs(this.velX) < 0.2) this.velX += (Math.random() - 0.5) * 0.5;
            if (Math.abs(this.velY) < 0.2) this.velY += (Math.random() - 0.5) * 0.5;

            if (this.x < 0 || this.x > width) this.velX *= -1;
            if (this.y < 0 || this.y > height) this.velY *= -1;

        } else if (state === 'GATHERING' || state === 'FORMED') {
            const dx = this.targetX - this.x;
            const dy = this.targetY - this.y;
            
            this.x += dx * 0.08;
            this.y += dy * 0.08;

            if (state === 'FORMED') {
                const beat = Math.sin(time * 3) * 0.5;
                const wobbleX = Math.cos(this.wobble) * 2;
                const wobbleY = Math.sin(this.wobble) * 2;
                
                this.x += wobbleX + (beat * (this.x - width/2) * 0.005);
                this.y += wobbleY + (beat * (this.y - height/2) * 0.005);
                
                if (mouse.x != null) {
                    const mdx = mouse.x - this.x;
                    const mdy = mouse.y - this.y;
                    const dist = Math.sqrt(mdx * mdx + mdy * mdy);
                    if (dist < 100) {
                        const force = (100 - dist) / 100;
                        this.x -= (mdx / dist) * force * 15;
                        this.y -= (mdy / dist) * force * 15;
                    }
                }
            }
        } else if (state === 'EXPLODING') {
            this.x += this.velX * 5;
            this.y += this.velY * 5;
            this.velY += 0.1;
            this.size *= 0.96;
        }
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function initParticles(count) {
    particles = [];
    for (let i = 0; i < count; i++) {
        particles.push(new Particle());
    }
}

initParticles(1000);

function animate() {
    time += 0.016;
    ctx.clearRect(0, 0, width, height);
    
    if (state === 'IDLE') {
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        for (let i = 0; i < particles.length; i++) {
             if (mouse.x != null) {
                const dx = mouse.x - particles[i].x;
                const dy = mouse.y - particles[i].y;
                const dist = Math.sqrt(dx*dx + dy*dy);
                if (dist < 120) {
                     ctx.beginPath();
                     ctx.moveTo(particles[i].x, particles[i].y);
                     ctx.lineTo(mouse.x, mouse.y);
                     ctx.stroke();
                }
             }
        }
    }

    particles.forEach(p => {
        p.update();
        p.draw();
    });

    requestAnimationFrame(animate);
}

animate();

const narrativeSteps = [
    { text: "Do you know how vast the universe is?", delay: 3000, action: () => setParticleColor(255, 255, 255) },
    { text: "For billions of years, stars have drifted apart...", delay: 4000, action: () => scatterParticles() },
    { text: "Lost in the endless dark...", delay: 3000, action: () => dimParticles() },
    { text: "But then...", delay: 2000, action: () => brightenParticles() },
    { text: "I found my center of gravity.", delay: 3000, action: () => formHeart() },
    { text: "It's you.", delay: 3000, action: () => setHeartColor() },
    { text: "So I have to ask...", delay: 2000, action: null }
];

function setParticleColor(r, g, b) {
    particles.forEach(p => p.color = `rgba(${r}, ${g}, ${b}, ${Math.random() * 0.5 + 0.2})`);
}

function scatterParticles() {
    particles.forEach(p => {
        p.velX = (Math.random() - 0.5) * 5;
        p.velY = (Math.random() - 0.5) * 5;
    });
}

function dimParticles() {
    particles.forEach(p => p.color = `rgba(255, 255, 255, 0.1)`);
}

function brightenParticles() {
    particles.forEach(p => p.color = `rgba(255, 255, 255, 0.8)`);
}

function formHeart() {
    state = 'GATHERING';
    heartPoints = generateHeartPoints(particles.length);
    particles.forEach((p, i) => {
        p.targetX = heartPoints[i].x;
        p.targetY = heartPoints[i].y;
    });
}

function setHeartColor() {
    state = 'FORMED';
    particles.forEach(p => {
        const hue = Math.random() * 40 + 330;
        p.color = `hsl(${hue}, 100%, 70%)`;
    });
}

async function typeMessage(text) {
    typewriterText.textContent = "";
    typewriterText.style.opacity = 1;
    for (let i = 0; i < text.length; i++) {
        typewriterText.textContent += text.charAt(i);
        await new Promise(r => setTimeout(r, 50));
    }
}

async function playNarrative() {
    narrativeLayer.classList.remove('hidden');
    
    for (const step of narrativeSteps) {
        if (step.action) step.action();
        await typeMessage(step.text);
        await new Promise(r => setTimeout(r, step.delay));
    }
    
    narrativeLayer.classList.add('hidden');
    questionLayer.classList.remove('hidden');
    questionLayer.classList.add('fade-in');
}

alignBtn.addEventListener('click', () => {
    introText.classList.add('fade-out');
    setTimeout(() => {
        introText.classList.add('hidden');
        playNarrative();
    }, 1000);
});

yesBtn.addEventListener('click', () => {
    state = 'EXPLODING';
    
    noBtn.style.display = 'none';
    yesBtn.style.display = 'none';

    questionLayer.classList.add('fade-out');
    setTimeout(() => {
        questionLayer.classList.add('hidden');
        successMsg.classList.remove('hidden');
        successMsg.classList.add('fade-in');
    }, 1000);

    particles.forEach(p => {
        p.velX = (Math.random() - 0.5) * 20;
        p.velY = (Math.random() - 0.5) * 20;
        p.color = `hsl(${Math.random() * 360}, 100%, 60%)`;
    });
});

let noClickCount = 0;

function moveNoButton() {
    if (noBtn.parentNode !== document.body) {
        document.body.appendChild(noBtn);
    }

    const btnRect = noBtn.getBoundingClientRect();
    const btnWidth = btnRect.width;
    const btnHeight = btnRect.height;

    const margin = 30; 
    
    const availableWidth = window.innerWidth - margin * 2 - btnWidth;
    const availableHeight = window.innerHeight - margin * 2 - btnHeight;

    if (availableWidth <= 0 || availableHeight <= 0) {
        noBtn.style.position = 'fixed';
        noBtn.style.left = '50%';
        noBtn.style.top = '50%';
        noBtn.style.transform = 'translate(-50%, -50%)';
        return;
    }

    let randomX, randomY;
    let attempts = 0;
    const minDistance = 150;

    do {
        randomX = Math.random() * availableWidth + margin;
        randomY = Math.random() * availableHeight + margin;
        
        const dx = (randomX + btnWidth/2) - mouse.x;
        const dy = (randomY + btnHeight/2) - mouse.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (dist > minDistance) break;
        attempts++;
    } while (attempts < 10);

    noBtn.style.position = 'fixed';
    noBtn.style.left = `${randomX}px`;
    noBtn.style.top = `${randomY}px`;
    noBtn.style.zIndex = '100';
    
    const phrases = ["Nice try!", "Too slow!", "Can't catch me!", "Nope!", "Not happening!"];
    noBtn.innerText = phrases[Math.floor(Math.random() * phrases.length)];
}

noBtn.addEventListener('mouseover', moveNoButton);

noBtn.addEventListener('click', (e) => {
    e.preventDefault();
    noClickCount++;

    if (noClickCount >= 3) {
        noBtn.style.transition = "all 0.5s ease";
        noBtn.style.opacity = '0';
        noBtn.style.pointerEvents = 'none';
        setTimeout(() => {
            noBtn.style.display = 'none';
        }, 500);
    } else {
        alert("Please..? 🥺");
        moveNoButton();
    }
});
