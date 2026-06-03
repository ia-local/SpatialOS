// js/paintEngine.js

window.SpatialOS = window.SpatialOS || {};
window.SpatialOS.paint = {
    objects: [], 
    currentShape: null, 
    isDrawing: false,
    activeColor: 'rgba(0, 243, 255, 1)', 
    strokeWeight: 4
};

function updatePaintEngine() {
    if (!window.SpatialOS || !window.SpatialOS.gestures) return;
    
    let activeGesture = window.SpatialOS.gestures.right.mode !== 'neutral' ? 
                        window.SpatialOS.gestures.right : window.SpatialOS.gestures.left;

    if (activeGesture.mode === 'neutral') {
        endDrawing();
        return;
    }

    if (window.SpatialOS.ui && window.SpatialOS.ui.hoverTarget) {
        endDrawing();
        return;
    }

    const tool = window.SpatialOS.activeTool;
    const cx = activeGesture.cursor.x;
    const cy = activeGesture.cursor.y;

    if (activeGesture.justPinched) {
        startDrawing(tool, cx, cy);
    } else if (activeGesture.isPinching) {
        continueDrawing(tool, cx, cy);
    } else {
        endDrawing();
    }
}

function startDrawing(tool, x, y) {
    const paint = window.SpatialOS.paint;
    paint.isDrawing = true;

    if (tool === 'pencil') {
        paint.currentShape = { type: 'stroke', points: [{x, y}], color: paint.activeColor, weight: paint.strokeWeight };
    } else if (tool === 'line') {
        paint.currentShape = { type: 'line', start: {x, y}, end: {x, y}, color: paint.activeColor, weight: paint.strokeWeight };
    } else if (tool === 'circle') {
        paint.currentShape = { type: 'circle', center: {x, y}, radius: 0, color: paint.activeColor, weight: paint.strokeWeight };
    } else if (tool === 'rect') { // NOUVEAU : Création du rectangle
        paint.currentShape = { type: 'rect', start: {x, y}, end: {x, y}, color: paint.activeColor, weight: paint.strokeWeight };
    } else if (tool === 'eraser') {
        eraseAt(x, y); 
    }
}

function continueDrawing(tool, x, y) {
    const paint = window.SpatialOS.paint;
    if (!paint.isDrawing || !paint.currentShape) return;

    if (tool === 'pencil') {
        paint.currentShape.points.push({x, y});
    } else if (tool === 'line' || tool === 'rect') { // Le rectangle s'étire comme la ligne
        paint.currentShape.end = {x, y}; 
    } else if (tool === 'circle') {
        paint.currentShape.radius = dist(paint.currentShape.center.x, paint.currentShape.center.y, x, y);
    } else if (tool === 'eraser') {
        eraseAt(x, y);
    }
}

function endDrawing() {
    const paint = window.SpatialOS.paint;
    if (paint.isDrawing && paint.currentShape) {
        paint.objects.push(paint.currentShape);
    }
    paint.isDrawing = false;
    paint.currentShape = null;
}

function eraseAt(x, y) {
    const paint = window.SpatialOS.paint;
    const eraseRadius = 30; 
    
    for (let i = paint.objects.length - 1; i >= 0; i--) {
        let obj = paint.objects[i];
        let hit = false;
        
        if (obj.type === 'circle') {
            let d = dist(x, y, obj.center.x, obj.center.y);
            if (Math.abs(d - obj.radius) < eraseRadius) hit = true;
        } else if (obj.type === 'line' || obj.type === 'stroke' || obj.type === 'rect') {
            let checkPt = (obj.type === 'line' || obj.type === 'rect') ? obj.start : obj.points[0];
            if (checkPt && dist(x, y, checkPt.x, checkPt.y) < eraseRadius * 2) {
                hit = true;
            }
        }
        
        if (hit) {
            paint.objects.splice(i, 1); 
        }
    }
}

function renderPaint() {
    const paint = window.SpatialOS.paint;
    let ctx = p5Canvas.drawingContext;
    
    for (let obj of paint.objects) {
        drawShape(obj, window);
    }
    
    if (paint.currentShape) {
        drawShape(paint.currentShape, window);
    }

    if (window.SpatialOS.activeTool === 'eraser') {
        let gesture = window.SpatialOS.gestures.right.mode !== 'neutral' ? window.SpatialOS.gestures.right : window.SpatialOS.gestures.left;
        if (gesture.mode !== 'neutral') {
            ctx.save();
            noFill();
            stroke(255, 50, 50, 200); 
            strokeWeight(2);
            circle(gesture.cursor.x, gesture.cursor.y, 60);
            ctx.restore();
        }
    }
}

function drawShape(obj, targetLayer) {
    if (targetLayer === window) {
        let ctx = p5Canvas.drawingContext;
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = obj.color;
    }

    targetLayer.stroke(obj.color);
    targetLayer.strokeWeight(obj.weight);
    targetLayer.strokeCap(targetLayer.ROUND);
    targetLayer.strokeJoin(targetLayer.ROUND);
    targetLayer.noFill();

    if (obj.type === 'stroke') {
        targetLayer.beginShape();
        for (let pt of obj.points) {
            targetLayer.vertex(pt.x, pt.y);
        }
        targetLayer.endShape();
    } else if (obj.type === 'line') {
        targetLayer.line(obj.start.x, obj.start.y, obj.end.x, obj.end.y);
    } else if (obj.type === 'circle') {
        targetLayer.circle(obj.center.x, obj.center.y, obj.radius * 2);
    } else if (obj.type === 'rect') {
        // Dessin du rectangle avec calcul de largeur/hauteur
        let w = obj.end.x - obj.start.x;
        let h = obj.end.y - obj.start.y;
        targetLayer.rect(obj.start.x, obj.start.y, w, h);
    }

    if (targetLayer === window) {
        p5Canvas.drawingContext.restore();
    }
}

window.exportDrawing = function() {
    const paint = window.SpatialOS.paint;
    if (paint.objects.length === 0) return;

    let exportLayer = createGraphics(width, height);
    exportLayer.background(0); 

    for (let obj of paint.objects) {
        drawShape(obj, exportLayer);
    }

    save(exportLayer, 'SpatialOS_Artwork.png');
    exportLayer.remove();
}