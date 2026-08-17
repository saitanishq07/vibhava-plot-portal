/* --------------------------------------------------------------------------
   SVG PAN AND ZOOM ENGINE FOR VIBHAVA LAYOUT
   -------------------------------------------------------------------------- */
class SVGPanZoom {
    constructor(svgElement, viewportContainer) {
        this.svg = svgElement;
        this.container = viewportContainer;
        
        // Original SVG viewBox attributes
        this.baseWidth = 5401.92;
        this.baseHeight = 4288.32;
        
        // Current viewBox state: [x, y, w, h]
        this.viewBox = { x: 0, y: 0, w: this.baseWidth, h: this.baseHeight };
        
        this.isPanning = false;
        this.startPoint = { x: 0, y: 0 };
        this.drawingMode = false;
        
        this.initEvents();
        this.updateViewBox();
    }

    setDrawingMode(enabled) {
        this.drawingMode = enabled;
        if (enabled) {
            this.container.classList.add('drawing-mode');
        } else {
            this.container.classList.remove('drawing-mode');
        }
    }

    updateViewBox() {
        this.svg.setAttribute('viewBox', `${this.viewBox.x} ${this.viewBox.y} ${this.viewBox.w} ${this.viewBox.h}`);
    }

    initEvents() {
        // Mouse Down (Pan start)
        this.container.addEventListener('mousedown', (e) => {
            if (this.drawingMode) return; // Handled by Admin Editor
            if (e.button !== 0) return;   // Left click only
            
            this.isPanning = true;
            this.startPoint = { x: e.clientX, y: e.clientY };
        });

        // Mouse Move (Pan update)
        window.addEventListener('mousemove', (e) => {
            if (!this.isPanning || this.drawingMode) return;
            
            const dx = (e.clientX - this.startPoint.x) * (this.viewBox.w / this.container.clientWidth);
            const dy = (e.clientY - this.startPoint.y) * (this.viewBox.h / this.container.clientHeight);
            
            this.viewBox.x -= dx;
            this.viewBox.y -= dy;
            this.startPoint = { x: e.clientX, y: e.clientY };
            this.updateViewBox();
        });

        // Mouse Up / Leave (Pan stop)
        window.addEventListener('mouseup', () => { this.isPanning = false; });
        this.container.addEventListener('mouseleave', () => { this.isPanning = false; });

        // Wheel Zoom
        this.container.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoomFactor = e.deltaY < 0 ? 0.85 : 1.15;
            this.zoomAtPoint(e.clientX, e.clientY, zoomFactor);
        }, { passive: false });
    }

    zoomAtPoint(clientX, clientY, factor) {
        const rect = this.container.getBoundingClientRect();
        
        // Convert screen coordinates to viewBox coordinates
        const mouseX = this.viewBox.x + (clientX - rect.left) * (this.viewBox.w / rect.width);
        const mouseY = this.viewBox.y + (clientY - rect.top) * (this.viewBox.h / rect.height);
        
        const newW = this.viewBox.w * factor;
        const newH = this.viewBox.h * factor;
        
        // Limit zoom levels (5% min, 300% max viewBox size)
        if (newW < 200 || newW > 15000) return;
        
        this.viewBox.x = mouseX - (clientX - rect.left) * (newW / rect.width);
        this.viewBox.y = mouseY - (clientY - rect.top) * (newH / rect.height);
        this.viewBox.w = newW;
        this.viewBox.h = newH;
        
        this.updateViewBox();
    }

    zoomIn() {
        const centerX = this.container.clientWidth / 2;
        const centerY = this.container.clientHeight / 2;
        const rect = this.container.getBoundingClientRect();
        this.zoomAtPoint(rect.left + centerX, rect.top + centerY, 0.75);
    }

    zoomOut() {
        const centerX = this.container.clientWidth / 2;
        const centerY = this.container.clientHeight / 2;
        const rect = this.container.getBoundingClientRect();
        this.zoomAtPoint(rect.left + centerX, rect.top + centerY, 1.33);
    }

    reset() {
        this.viewBox = { x: 0, y: 0, w: this.baseWidth, h: this.baseHeight };
        this.updateViewBox();
    }

    zoomToBoundingBox(bbox, padding = 300) {
        const w = Math.max(bbox.width + padding * 2, 400);
        const h = Math.max(bbox.height + padding * 2, 300);
        const x = bbox.x - (w - bbox.width) / 2;
        const y = bbox.y - (h - bbox.height) / 2;
        
        this.viewBox = { x, y, w, h };
        this.updateViewBox();
    }

    screenToSVGCoords(screenX, screenY) {
        const rect = this.container.getBoundingClientRect();
        const svgX = this.viewBox.x + (screenX - rect.left) * (this.viewBox.w / rect.width);
        const svgY = this.viewBox.y + (screenY - rect.top) * (this.viewBox.h / rect.height);
        return [Math.round(svgX), Math.round(svgY)];
    }
}
