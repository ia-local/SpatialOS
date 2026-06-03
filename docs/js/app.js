// js/app.js

// 1. Initialisation SÉCURISÉE de l'état global
// On vérifie si l'objet existe déjà, sinon on le crée. Cela évite les conflits d'ordre de chargement.
window.SpatialOS = window.SpatialOS || {};
window.SpatialOS.hands = {
    left: null,
    right: null,
    raw: []
};
window.SpatialOS.cameraStatus = 'booting';

let videoElement;
let p5Canvas;

function setup() {
    p5Canvas = createCanvas(windowWidth, windowHeight);
    p5Canvas.parent('canvas-container');
    frameRate(60);
    
    initHardwarePipeline();
}

function initHardwarePipeline() {
    videoElement = document.getElementById('webcam-video');
    
    videoElement.addEventListener('loadedmetadata', () => {
        window.SpatialOS.cameraStatus = 'active';
    });

    const handsAnalyzer = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    handsAnalyzer.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7
    });

    handsAnalyzer.onResults((results) => {
        window.SpatialOS.hands.raw = results;
        processHandData(results);
    });

    const camera = new Camera(videoElement, {
        onFrame: async () => {
            await handsAnalyzer.send({ image: videoElement });
        },
        width: 1280,
        height: 720
    });
    
    camera.start()
        .then(() => {
            const ui = document.getElementById('loading-ui');
            if (ui) {
                ui.style.opacity = 0;
                setTimeout(() => ui.remove(), 500);
            }
        })
        .catch(err => {
            console.error("Erreur critique caméra :", err);
            let title = document.querySelector('#loading-ui h2');
            if(title) title.innerText = "ÉCHEC DU FLUX OPTIQUE";
        });
}

function processHandData(results) {
    let left = null;
    let right = null;

    if (results.multiHandLandmarks) {
        for (let i = 0; i < results.multiHandLandmarks.length; i++) {
            let landmarks = results.multiHandLandmarks[i];
            let label = results.multiHandedness[i].label; 
            
            let mappedPoints = landmarks.map(pt => ({
                x: lerp(0, width, 1 - pt.x),
                y: lerp(0, height, pt.y),
                z: pt.z 
            }));

            if (label === 'Left') left = mappedPoints;
            if (label === 'Right') right = mappedPoints;
        }
    }

    window.SpatialOS.hands.left = left;
    window.SpatialOS.hands.right = right;
}

function draw() {
    background(3, 3, 5); 
    if (window.SpatialOS.cameraStatus !== 'active' || videoElement.videoWidth === 0) return;

    renderMirroredBackground();
    renderDiagnosticSkeletons(); 
    
    if (typeof updateGestures === 'function') {
        updateGestures(); 
        
        // --- NOUVEAUTÉ JALON 3 : LE MOTEUR DE DESSIN ---
        if (typeof updatePaintEngine === 'function') {
            updatePaintEngine(); // Calcule la logique
            renderPaint();       // Dessine les formes à l'écran
        }

        // L'UI par-dessus le dessin
        if (typeof updateUI === 'function') {
            updateUI();
            renderUI();
        }
        
        renderCursors();  
    }
}

function renderMirroredBackground() {
    let ctx = p5Canvas.drawingContext;
    ctx.save();
    ctx.globalAlpha = 0.15; 
    
    ctx.translate(width, 0);
    ctx.scale(-1, 1);

    let videoRatio = videoElement.videoWidth / videoElement.videoHeight;
    let canvasRatio = width / height;
    let renderW, renderH, xOffset, yOffset;

    if (canvasRatio > videoRatio) {
        renderW = width;
        renderH = width / videoRatio;
        xOffset = 0;
        yOffset = (height - renderH) / 2;
    } else {
        renderH = height;
        renderW = height * videoRatio;
        xOffset = (width - renderW) / 2;
        yOffset = 0;
    }
    
    ctx.drawImage(videoElement, xOffset, yOffset, renderW, renderH);
    ctx.restore();
}

function renderDiagnosticSkeletons() {
    const hands = window.SpatialOS.hands;
    
    if (hands.left) drawSkeleton(hands.left, 'rgba(0, 243, 255, 0.8)'); 
    if (hands.right) drawSkeleton(hands.right, 'rgba(255, 0, 128, 0.8)'); 
}

function drawSkeleton(points, neonColor) {
    let ctx = p5Canvas.drawingContext;
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = neonColor;
    
    fill(255);
    noStroke();
    
    for (let pt of points) {
        circle(pt.x, pt.y, 6);
    }
    
    ctx.restore();
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}