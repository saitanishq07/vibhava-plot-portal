/* --------------------------------------------------------------------------
   ADMIN LAYOUT EDITOR - VISUAL POLYGON DRAWING TOOL
   -------------------------------------------------------------------------- */
class AdminLayoutEditor {
    constructor(svgElement, panZoomEngine, onFinishCallback) {
        this.svg = svgElement;
        this.panZoom = panZoomEngine;
        this.onFinish = onFinishCallback;
        
        this.active = false;
        this.points = []; // Array of [x, y] in SVG space
        
        // SVG Elements for Drawing Layer
        this.drawingGroup = document.getElementById('drawing-layer');
        this.activePolygon = null;
        this.rubberbandLine = null;
        this.vertexGroup = null;

        this.initDOM();
        this.bindEvents();
    }

    initDOM() {
        if (!this.drawingGroup) {
            this.drawingGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            this.drawingGroup.setAttribute('id', 'drawing-layer');
            this.svg.appendChild(this.drawingGroup);
        }
    }

    startDrawing() {
        this.active = true;
        this.points = [];
        this.panZoom.setDrawingMode(true);
        this.clearDrawingLayer();

        this.activePolygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        this.activePolygon.setAttribute('class', 'drawing-active-polygon');
        this.drawingGroup.appendChild(this.activePolygon);

        this.rubberbandLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        this.rubberbandLine.setAttribute('class', 'drawing-rubberband');
        this.drawingGroup.appendChild(this.rubberbandLine);

        this.vertexGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.drawingGroup.appendChild(this.vertexGroup);
    }

    cancelDrawing() {
        this.active = false;
        this.points = [];
        this.panZoom.setDrawingMode(false);
        this.clearDrawingLayer();
    }

    clearDrawingLayer() {
        if (this.drawingGroup) {
            this.drawingGroup.innerHTML = '';
        }
    }

    bindEvents() {
        const wrapper = this.panZoom.container;

        wrapper.addEventListener('click', (e) => {
            if (!this.active) return;
            
            const [x, y] = this.panZoom.screenToSVGCoords(e.clientX, e.clientY);
            
            // Check if click is near first point (snap to close polygon if points >= 3)
            if (this.points.length >= 3) {
                const first = this.points[0];
                const dist = Math.hypot(x - first[0], y - first[1]);
                if (dist < 40 * (this.panZoom.viewBox.w / wrapper.clientWidth)) {
                    this.finishDrawing();
                    return;
                }
            }

            this.points.push([x, y]);
            this.updateDrawingVisuals();
        });

        wrapper.addEventListener('mousemove', (e) => {
            if (!this.active || this.points.length === 0) return;
            
            const [x, y] = this.panZoom.screenToSVGCoords(e.clientX, e.clientY);
            const last = this.points[this.points.length - 1];
            
            this.rubberbandLine.setAttribute('x1', last[0]);
            this.rubberbandLine.setAttribute('y1', last[1]);
            this.rubberbandLine.setAttribute('x2', x);
            this.rubberbandLine.setAttribute('y2', y);
        });

        // Keydown shortcuts: Escape to cancel, Enter to finish, Backspace to undo point
        window.addEventListener('keydown', (e) => {
            if (!this.active) return;
            if (e.key === 'Escape') {
                this.cancelDrawing();
            } else if (e.key === 'Enter') {
                if (this.points.length >= 3) this.finishDrawing();
            } else if (e.key === 'Backspace' || e.key === 'z') {
                this.undoPoint();
            }
        });
    }

    undoPoint() {
        if (this.points.length > 0) {
            this.points.pop();
            this.updateDrawingVisuals();
        }
    }

    updateDrawingVisuals() {
        if (this.points.length === 0) {
            this.activePolygon.setAttribute('points', '');
            this.vertexGroup.innerHTML = '';
            return;
        }

        const pointsStr = this.points.map(p => p.join(',')).join(' ');
        this.activePolygon.setAttribute('points', pointsStr);

        this.vertexGroup.innerHTML = '';
        this.points.forEach((p, idx) => {
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', p[0]);
            circle.setAttribute('cy', p[1]);
            circle.setAttribute('class', 'drawing-vertex');
            if (idx === 0 && this.points.length >= 3) {
                circle.setAttribute('r', '10');
                circle.setAttribute('fill', '#22c55e');
            }
            this.vertexGroup.appendChild(circle);
        });
    }

    finishDrawing() {
        if (this.points.length < 3) {
            alert('A plot boundary polygon requires at least 3 vertices!');
            return;
        }

        const finalCoords = [...this.points];
        this.cancelDrawing();

        if (typeof this.onFinish === 'function') {
            this.onFinish(finalCoords);
        }
    }
}
