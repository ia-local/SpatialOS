// js/gesture.js

window.SpatialOS = window.SpatialOS || {};
window.SpatialOS.gestures = {
    left: { isPinching: false, justPinched: false, isTapping: false, justTapped: false, mode: 'neutral', cursor: {x: 0, y: 0} },
    right: { isPinching: false, justPinched: false, isTapping: false, justTapped: false, mode: 'neutral', cursor: {x: 0, y: 0} }
};

const PINCH_THRESHOLD = 40; 
const TAP_BEND_THRESHOLD = 60; 

function updateGestures() {
    if (!window.SpatialOS || !window.SpatialOS.hands) return;

    const hands = window.SpatialOS.hands;
    
    if (!hands.left) window.SpatialOS.gestures.left.mode = 'neutral';
    if (!hands.right) window.SpatialOS.gestures.right.mode = 'neutral';

    if (hands.left) analyzeHand(hands.left, 'left');
    if (hands.right) analyzeHand(hands.right, 'right');
}

function analyzeHand(points, side) {
    const thumbTip = points[4];
    const indexTip = points[8];
    const indexBase = points[5]; 

    if (!thumbTip || !indexTip || !indexBase) return;

    const state = window.SpatialOS.gestures[side];

    state.cursor = { x: indexTip.x, y: indexTip.y };
    
    // 1. Détection du Pincement (CORRIGÉE)
    const pinchDist = dist(thumbTip.x, thumbTip.y, indexTip.x, indexTip.y);
    let currentlyPinching = pinchDist < PINCH_THRESHOLD;
    state.justPinched = currentlyPinching && !state.isPinching; // Le déclencheur manquant !
    state.isPinching = currentlyPinching;

    // 2. Détection du Tapotement / Clic
    const tapDist = dist(indexTip.x, indexTip.y, indexBase.x, indexBase.y);
    let currentlyTapping = tapDist < TAP_BEND_THRESHOLD;
    
    state.justTapped = currentlyTapping && !state.isTapping;
    state.isTapping = currentlyTapping;

    if (state.isPinching) {
        state.mode = 'grab'; 
    } else if (state.isTapping) {
        state.mode = 'click'; 
    } else {
        state.mode = 'navigation'; 
    }
}

function renderCursors() {
    if (!window.SpatialOS || !window.SpatialOS.gestures) return;

    const gestures = window.SpatialOS.gestures;
    
    if (gestures.left.mode !== 'neutral') drawCursor(gestures.left, 'rgba(0, 243, 255, 1)');
    if (gestures.right.mode !== 'neutral') drawCursor(gestures.right, 'rgba(255, 0, 128, 1)');
}

function drawCursor(gestureState, baseColor) {
    let ctx = p5Canvas.drawingContext;
    ctx.save();
    
    const tool = window.SpatialOS.activeTool || 'pencil';

    if (gestureState.mode === 'grab') {
        // --- NOUVEAUTÉ : Curseur Dynamique en mode dessin ---
        ctx.shadowBlur = 20;
        ctx.shadowColor = baseColor;
        stroke(baseColor);
        strokeWeight(3);
        noFill();

        if (tool === 'circle') {
            circle(gestureState.cursor.x, gestureState.cursor.y, 30);
        } else if (tool === 'rect') {
            rectMode(CENTER);
            rect(gestureState.cursor.x, gestureState.cursor.y, 30, 30);
            rectMode(CORNER); // Reset p5 behavior
        } else if (tool === 'line') {
            line(gestureState.cursor.x - 15, gestureState.cursor.y - 15, gestureState.cursor.x + 15, gestureState.cursor.y + 15);
        } else if (tool === 'eraser') {
            stroke(255, 50, 50);
            circle(gestureState.cursor.x, gestureState.cursor.y, 40);
        } else {
            // Crayon par défaut
            fill(baseColor);
            noStroke();
            circle(gestureState.cursor.x, gestureState.cursor.y, 15);
        }

    } else if (gestureState.mode === 'click') {
        ctx.shadowBlur = 25;
        ctx.shadowColor = '#FFFFFF';
        fill(255);
        noStroke();
        circle(gestureState.cursor.x, gestureState.cursor.y, 10);
    } else {
        ctx.shadowBlur = 10;
        ctx.shadowColor = baseColor;
        noFill();
        stroke(baseColor);
        strokeWeight(2);
        circle(gestureState.cursor.x, gestureState.cursor.y, 20);
        fill(baseColor);
        noStroke();
        circle(gestureState.cursor.x, gestureState.cursor.y, 4);
    }
    
    ctx.restore();
}