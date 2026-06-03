// js/ui.js

window.SpatialOS = window.SpatialOS || {};
window.SpatialOS.activeTool = 'pencil';
window.SpatialOS.ui = {
    isModalOpen: false,
    hoverTarget: null,      
    hoverProgress: 0,       
    hoverThreshold: 45,     // AUGMENTÉ : ~0.75 seconde pour plus de confort
    cooldown: 0,            // Verrouillage de sécurité après un clic
    mainBtn: { id: 'main', x: 0, y: 0, r: 35 },
toolBtns: [
        { id: 'pencil', icon: '✏️', x: 0, y: 0, r: 25 },
        { id: 'line', icon: '📏', x: 0, y: 0, r: 25 },
        { id: 'rect', icon: '🔲', x: 0, y: 0, r: 25 },  // L'OUTIL RECTANGLE
        { id: 'circle', icon: '⭕', x: 0, y: 0, r: 25 },
        { id: 'eraser', icon: '🧽', x: 0, y: 0, r: 25 },
        { id: 'save', icon: '💾', x: 0, y: 0, r: 25 }
    ]
};

function updateUI() {
    if (!window.SpatialOS || !window.SpatialOS.gestures) return;
    const ui = window.SpatialOS.ui;
    
    // Gestion du temps de recharge (évite les actions en rafale)
    if (ui.cooldown > 0) {
        ui.cooldown--;
        return; 
    }
    
    ui.mainBtn.x = width - 70;
    ui.mainBtn.y = 70;

    if (ui.isModalOpen) {
        for (let i = 0; i < ui.toolBtns.length; i++) {
            ui.toolBtns[i].x = width - 70;
            ui.toolBtns[i].y = 150 + (i * 70); 
        }
    }

    let leftHover = getHoveredButton(window.SpatialOS.gestures.left);
    let rightHover = getHoveredButton(window.SpatialOS.gestures.right);

    let activeHoverTarget = rightHover || leftHover;

    processHoverTimer(activeHoverTarget);
}

function getHoveredButton(gesture) {
    if (!gesture || gesture.mode === 'neutral') return null;
    
    const ui = window.SpatialOS.ui;
    const cx = gesture.cursor.x;
    const cy = gesture.cursor.y;

    // HITBOX MAGNÉTIQUE : On tolère 50% de marge d'erreur pour les tremblements
    const tolerance = 1.5; 

    // Bouton principal
    if (dist(cx, cy, ui.mainBtn.x, ui.mainBtn.y) < (ui.mainBtn.r * tolerance)) {
        return ui.mainBtn;
    }

    // Outils
    if (ui.isModalOpen) {
        for (let btn of ui.toolBtns) {
            if (dist(cx, cy, btn.x, btn.y) < (btn.r * tolerance)) {
                return btn;
            }
        }
    }

    return null;
}

function processHoverTimer(currentlyHovering) {
    const ui = window.SpatialOS.ui;

    if (currentlyHovering) {
        if (ui.hoverTarget === currentlyHovering) {
            ui.hoverProgress++;
            if (ui.hoverProgress >= ui.hoverThreshold) {
                triggerUIClick(currentlyHovering.id);
                // Hard-reset de sécurité
                ui.hoverProgress = 0; 
                ui.hoverTarget = null; 
            }
        } else {
            ui.hoverTarget = currentlyHovering;
            ui.hoverProgress = 0;
        }
    } else {
        ui.hoverTarget = null;
        ui.hoverProgress = 0;
    }
}

function triggerUIClick(btnId) {
    const ui = window.SpatialOS.ui;
    
    if (btnId === 'main') {
        ui.isModalOpen = !ui.isModalOpen;
    } else if (btnId === 'save') {
        // Déclenche l'exportation sans changer l'outil actuel
        if (typeof exportDrawing === 'function') exportDrawing();
        ui.isModalOpen = false;
        console.log("Sauvegarde déclenchée !");
    } else {
        window.SpatialOS.activeTool = btnId;
        ui.isModalOpen = false; 
        console.log("Outil sélectionné : " + btnId);
    }
    
    ui.cooldown = 30; 
}

function renderUI() {
    const ui = window.SpatialOS.ui;
    let ctx = p5Canvas.drawingContext;
    ctx.save();
    
    // --- Bouton Principal ---
    ctx.shadowBlur = ui.isModalOpen ? 15 : 5;
    ctx.shadowColor = ui.isModalOpen ? 'rgba(0, 243, 255, 0.8)' : 'rgba(255, 255, 255, 0.3)';
    fill(20, 20, 30, 200);
    stroke(ui.isModalOpen ? color(0, 243, 255) : color(100));
    strokeWeight(2);
    circle(ui.mainBtn.x, ui.mainBtn.y, ui.mainBtn.r * 2);
    
    drawHoverProgress(ui.mainBtn); 
    
    textAlign(CENTER, CENTER);
    textSize(24);
    noStroke();
    fill(255);
    text(ui.isModalOpen ? '✖' : getIconForTool(window.SpatialOS.activeTool), ui.mainBtn.x, ui.mainBtn.y + 2);

    // --- Menu Déroulant ---
    if (ui.isModalOpen) {
        for (let btn of ui.toolBtns) {
            let isHovered = (ui.hoverTarget === btn);
            let isSelected = (window.SpatialOS.activeTool === btn.id); // Met en valeur l'outil déjà actif
            
            ctx.shadowBlur = isHovered ? 20 : (isSelected ? 10 : 5);
            ctx.shadowColor = isHovered ? 'rgba(255, 0, 128, 0.8)' : (isSelected ? 'rgba(0, 243, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)');
            
            fill(30, 30, 45, 220);
            stroke(isHovered ? color(255, 0, 128) : (isSelected ? color(0, 243, 255) : color(50)));
            strokeWeight(2);
            circle(btn.x, btn.y, btn.r * 2);
            
            if (isHovered) drawHoverProgress(btn); 
            
            textSize(20);
            noStroke();
            fill(255);
            text(btn.icon, btn.x, btn.y + 2);
        }
    }
    
    ctx.restore();
}

function drawHoverProgress(btn) {
    const ui = window.SpatialOS.ui;
    if (ui.hoverTarget !== btn || ui.hoverProgress === 0) return;

    let progressRatio = ui.hoverProgress / ui.hoverThreshold;
    
    noFill();
    stroke(255, 0, 128); 
    strokeWeight(4);
    strokeCap(ROUND);
    
    let startAngle = -PI / 2; 
    let endAngle = startAngle + (progressRatio * TWO_PI);
    arc(btn.x, btn.y, btn.r * 2 + 10, btn.r * 2 + 10, startAngle, endAngle);
}

function getIconForTool(toolId) {
    const btn = window.SpatialOS.ui.toolBtns.find(b => b.id === toolId);
    return btn ? btn.icon : '🛠';
}