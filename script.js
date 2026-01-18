const canvas = document.getElementById('cradleCanvas');
const ctx = canvas.getContext('2d');

// 캔버스 크기 설정
const width = 800;
const height = 500;
canvas.width = width;
canvas.height = height;

// 물리 상수
const gravity = 0.5;
const friction = 0.995; // 공기 저항 (1에 가까울수록 오래 지속)
const numBalls = 5;
const ballRadius = 30;
const ropeLength = 300;
const startX = width / 2;
const startY = 50; // 줄이 매달린 천장 y좌표

class Pendulum {
    constructor(x, y, radius, id) {
        this.originX = x; // 고정점 X
        this.originY = y; // 고정점 Y
        this.x = x;       // 공 X
        this.y = y + ropeLength; // 공 Y
        this.radius = radius;
        this.id = id;
        
        this.angle = 0;
        this.aVelocity = 0; // 각속도
        this.aAcceleration = 0; // 각가속도
        
        this.mass = 1;
        this.dragging = false;
    }

    update() {
        if (!this.dragging) {
            // 진자 운동 물리 공식: 각가속도 = (-중력 / 길이) * sin(각도)
            this.aAcceleration = (-1 * gravity / ropeLength) * Math.sin(this.angle);
            this.aVelocity += this.aAcceleration;
            this.aVelocity *= friction; // 마찰력 적용
            this.angle += this.aVelocity;

            // 각도를 이용해 실제 x, y 좌표 계산
            this.x = this.originX + ropeLength * Math.sin(this.angle);
            this.y = this.originY + ropeLength * Math.cos(this.angle);
        }
    }

    draw() {
        // 줄 그리기
        ctx.beginPath();
        ctx.strokeStyle = '#888';
        ctx.lineWidth = 2;
        ctx.moveTo(this.originX, this.originY);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();
        ctx.closePath();

        // 공 그리기
        ctx.beginPath();
        // 그라데이션 효과 (금속 느낌)
        const grad = ctx.createRadialGradient(this.x - 10, this.y - 10, 5, this.x, this.y, this.radius);
        grad.addColorStop(0, '#ddd');
        grad.addColorStop(1, '#555');
        
        ctx.fillStyle = grad;
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.closePath();
    }
}

// 공 생성
const pendulums = [];
// 전체 공들의 중심을 화면 중앙에 맞추기 위한 오프셋 계산
const totalWidth = numBalls * ballRadius * 2;
const startOffsetX = (width - totalWidth) / 2 + ballRadius;

for (let i = 0; i < numBalls; i++) {
    // 공들은 서로 딱 붙어있어야 하므로 x 간격은 지름(radius * 2)
    const x = startOffsetX + i * (ballRadius * 2);
    pendulums.push(new Pendulum(x, startY, ballRadius, i));
}

// 충돌 처리
function checkCollisions() {
    for (let i = 0; i < pendulums.length - 1; i++) {
        const ball1 = pendulums[i];
        const ball2 = pendulums[i + 1];

        // 두 공 사이의 거리 계산
        const dx = ball2.x - ball1.x;
        const dy = ball2.y - ball1.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // 충돌 조건: 거리가 지름(반지름의 2배)보다 작을 때
        if (distance < ballRadius * 2) {
            // 충돌 시 속도 교환 (완전 탄성 충돌 근사)
            // 질량이 같을 때 운동량 보존 법칙에 의해 속도가 교환됨
            const v1 = ball1.aVelocity;
            const v2 = ball2.aVelocity;

            ball1.aVelocity = v2;
            ball2.aVelocity = v1;

            // 겹침 방지 (강제로 떨어뜨림)
            // 각도를 살짝 보정하여 겹친 만큼 밀어냄
            const overlap = (ballRadius * 2 - distance) / 2;
            // 아주 단순화된 위치 보정 (실제로는 각도 역산 필요하나 시각적으로는 이걸로 충분)
            // 충돌 충격으로 인한 각도 미세 조정
             const angleCorrection = overlap / ropeLength;
             ball1.angle -= angleCorrection;
             ball2.angle += angleCorrection;
             
             // 위치 재계산
             ball1.update();
             ball2.update();
        }
    }
}

// 마우스 인터랙션
let dragBall = null;

canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    for (let p of pendulums) {
        const dx = mouseX - p.x;
        const dy = mouseY - p.y;
        if (dx * dx + dy * dy < p.radius * p.radius) {
            dragBall = p;
            p.dragging = true;
            break;
        }
    }
});

canvas.addEventListener('mousemove', (e) => {
    if (dragBall) {
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // 마우스 위치에 따라 각도 계산 (atan2 사용)
        const dx = mouseX - dragBall.originX;
        const dy = mouseY - dragBall.originY;
        dragBall.angle = Math.atan2(dx, dy); // y가 아래쪽이므로 (dx, dy) 순서 주의 (일반 수학과 축 다름)
        
        // 강제로 위치 업데이트
        dragBall.x = dragBall.originX + ropeLength * Math.sin(dragBall.angle);
        dragBall.y = dragBall.originY + ropeLength * Math.cos(dragBall.angle);
        
        dragBall.aVelocity = 0; // 드래그 중엔 속도 0
        dragBall.aAcceleration = 0;
    }
});

canvas.addEventListener('mouseup', () => {
    if (dragBall) {
        dragBall.dragging = false;
        dragBall = null;
    }
});

// 메인 루프
function animate() {
    ctx.clearRect(0, 0, width, height);
    
    // 줄 고정대 그리기 (상단 바)
    ctx.beginPath();
    ctx.fillStyle = '#444';
    ctx.fillRect(startOffsetX - ballRadius * 2, startY - 10, totalWidth + ballRadius * 4, 20);
    ctx.closePath();

    pendulums.forEach(p => p.update());
    checkCollisions(); // 업데이트 후 충돌 체크
    pendulums.forEach(p => p.draw());

    requestAnimationFrame(animate);
}

animate();
