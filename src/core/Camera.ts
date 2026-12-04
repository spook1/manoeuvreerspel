import { GameState } from './GameState';
import { Constants } from './Constants';
import { getHarborBounds } from './HarborBounds';
import type { HarborBounds } from '../data/harbors';
import { validWorldBounds, boundedCamera } from './WorldBounds';

/**
 * Camera: overview, manual zoom/pan, plus a smart follow mode.
 */
export class Camera {
    public x: number = 0;
    public y: number = 0;
    public zoom: number = 1.0; // 1.0 is exact native harbor view like editor
    public active: boolean = true;
    public mode: 'overview' | 'follow' | 'free' = 'follow';

    public zoomMin: number = 0.12; // Max zoom out
    private readonly ZOOM_MIN = 0.12;
    private readonly ZOOM_MAX = 3.0; // Max zoom in
    private viewportW: number = 800;
    private viewportH: number = 600;
    private worldBounds?: HarborBounds;

    public setWorldBounds(bounds?: HarborBounds) {
        this.worldBounds = validWorldBounds(bounds) ? bounds : undefined;
        this.clampToWorld();
    }

    private clampToWorld() {
        if (!this.worldBounds) return;
        Object.assign(this, boundedCamera(this.x, this.y, this.zoom,
            this.viewportW / Constants.GAME_SCALE, this.viewportH / Constants.GAME_SCALE, this.worldBounds));
    }

    private followSmoothness: number = 0.035;
    private targetX: number = 0;
    private targetY: number = 0;
    private targetZoom: number = 1.0;
    private autoZoomActive: boolean = true;
    private followWhenThrottle: boolean = false;
    
    // Drag/Pan state
    private isDragging: boolean = false;
    private lastDragX: number = 0;
    private lastDragY: number = 0;

    constructor() {
        this.setupControls();
    }

    private setupControls() {
        const isHarborEditorActive = () => document.body.classList.contains('mode-harbor-edit');

        // Desktop Scroll / Drag
        window.addEventListener('wheel', (e) => {
            if (!this.active) return;
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.mode = 'free';
            this.autoZoomActive = false;
            this.followWhenThrottle = false;
            this.setZoom(this.zoom * delta);
        }, { passive: false });

        window.addEventListener('mousedown', (e) => {
            if (isHarborEditorActive()) return;
            if (!this.active || e.target !== document.getElementById('simCanvas')) return;
            this.isDragging = true;
            this.lastDragX = e.clientX;
            this.lastDragY = e.clientY;
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.active || !this.isDragging) return;
            const dx = (e.clientX - this.lastDragX) / (Constants.GAME_SCALE * this.zoom);
            const dy = (e.clientY - this.lastDragY) / (Constants.GAME_SCALE * this.zoom);
            
            this.x -= dx;
            this.y -= dy;
            this.mode = 'free'; // Break out of follow mode
            this.autoZoomActive = false;
            this.followWhenThrottle = false;
            
            this.lastDragX = e.clientX;
            this.lastDragY = e.clientY;
        });

        window.addEventListener('mouseup', () => this.isDragging = false);

        // Mobile Pinch / Touch Drag
        let lastPinchDist = 0;

        const getCanvasTouches = (touches: TouchList): Touch[] => {
            const canvas = document.getElementById('simCanvas');
            if (!canvas) return [];
            return Array.from(touches).filter((touch) => touch.target === canvas);
        };

        window.addEventListener('touchstart', (e) => {
            if (isHarborEditorActive()) return;
            if (!this.active) return;
            const canvasTouches = getCanvasTouches(e.touches);
            if (canvasTouches.length === 0) return;

            if (canvasTouches.length === 1) {
                this.isDragging = true;
                this.lastDragX = canvasTouches[0].clientX;
                this.lastDragY = canvasTouches[0].clientY;
                lastPinchDist = 0;
            } else {
                this.isDragging = false; // prioritize pinch over drag
                this.mode = 'free';
                this.autoZoomActive = false;
                this.followWhenThrottle = false;
                lastPinchDist = Math.hypot(
                    canvasTouches[0].clientX - canvasTouches[1].clientX,
                    canvasTouches[0].clientY - canvasTouches[1].clientY
                );
            }
        }, { passive: true });

        window.addEventListener('touchmove', (e) => {
            if (isHarborEditorActive()) return;
            if (!this.active) return;

            const canvasTouches = getCanvasTouches(e.touches);
            if (canvasTouches.length === 0) {
                this.isDragging = false;
                lastPinchDist = 0;
                return;
            }

            if (canvasTouches.length === 1) {
                if (!this.isDragging) {
                    this.isDragging = true;
                    this.lastDragX = canvasTouches[0].clientX;
                    this.lastDragY = canvasTouches[0].clientY;
                    lastPinchDist = 0;
                    return;
                }

                const dx = (canvasTouches[0].clientX - this.lastDragX) / (Constants.GAME_SCALE * this.zoom);
                const dy = (canvasTouches[0].clientY - this.lastDragY) / (Constants.GAME_SCALE * this.zoom);

                if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
                    this.x -= dx;
                    this.y -= dy;
                    this.mode = 'free';
                    this.autoZoomActive = false;
                    this.followWhenThrottle = false;
                }

                this.lastDragX = canvasTouches[0].clientX;
                this.lastDragY = canvasTouches[0].clientY;
            } else {
                this.isDragging = false;
                this.mode = 'free';
                this.autoZoomActive = false;
                this.followWhenThrottle = false;
                const dist = Math.hypot(
                    canvasTouches[0].clientX - canvasTouches[1].clientX,
                    canvasTouches[0].clientY - canvasTouches[1].clientY
                );
                if (lastPinchDist > 0) {
                    const ratio = dist / lastPinchDist;
                    this.setZoom(this.zoom * ratio);
                }
                lastPinchDist = dist;
            }
        }, { passive: true });

        window.addEventListener('touchend', (e) => {
            if (isHarborEditorActive()) return;
            const canvasTouches = getCanvasTouches(e.touches);
            if (canvasTouches.length === 0) {
                this.isDragging = false;
                lastPinchDist = 0;
            } else if (canvasTouches.length === 1) {
                this.isDragging = true;
                this.lastDragX = canvasTouches[0].clientX;
                this.lastDragY = canvasTouches[0].clientY;
                lastPinchDist = 0;
            }
        });
    }

    private setZoom(newZoom: number) {
        this.zoom = Math.min(this.ZOOM_MAX, Math.max(this.zoomMin, newZoom));
    }

    public setViewport(w: number, h: number) {
        this.viewportW = w;
        this.viewportH = h;
        this.zoomMin = this.ZOOM_MIN;

        if (this.zoom < this.zoomMin) {
            this.zoom = this.zoomMin;
        }
    }

    private getLegacyOverviewMinZoom(): number {
        const minRequiredWorldW = 1200;
        const currentWorldWAtZoom1 = this.viewportW / Constants.GAME_SCALE;
        return currentWorldWAtZoom1 < minRequiredWorldW
            ? currentWorldWAtZoom1 / minRequiredWorldW
            : 1.0;
    }

    /** Reset to follow boat */
    public recenter() {
        this.mode = 'follow';
        this.autoZoomActive = true;
        this.followWhenThrottle = false;
    }

    public beginFollow() {
        this.mode = 'follow';
        this.autoZoomActive = true;
        this.followWhenThrottle = false;
    }

    public waitForThrottleThenFollow() {
        this.mode = 'overview';
        this.autoZoomActive = false;
        this.followWhenThrottle = true;
    }

    public fitToGameState(gameState: GameState, immediate: boolean = true, minZoom: number = this.getLegacyOverviewMinZoom()) {
        const bounds = this.calculateSceneBounds(gameState);
        const padding = 80;
        const bw = Math.max(1, bounds.maxX - bounds.minX + padding * 2);
        const bh = Math.max(1, bounds.maxY - bounds.minY + padding * 2);
        const viewportWorldW = this.viewportW / Constants.GAME_SCALE;
        const viewportWorldH = this.viewportH / Constants.GAME_SCALE;
        const fitZoom = Math.min(viewportWorldW / bw, viewportWorldH / bh);

        this.targetX = (bounds.minX + bounds.maxX) / 2;
        this.targetY = (bounds.minY + bounds.maxY) / 2;
        this.targetZoom = Math.min(this.ZOOM_MAX, Math.max(minZoom, fitZoom));
        this.mode = 'overview';
        this.autoZoomActive = false;
        this.followWhenThrottle = false;

        if (immediate) {
            this.x = this.targetX;
            this.y = this.targetY;
            this.zoom = this.targetZoom;
        }
    }

    private calculateSceneBounds(gameState: GameState) {
        const points: Array<{ x: number; y: number }> = [];
        const addPoint = (x: number | undefined, y: number | undefined) => {
            if (Number.isFinite(x) && Number.isFinite(y)) points.push({ x: x!, y: y! });
        };
        const addRect = (x: number | undefined, y: number | undefined, w: number | undefined, h: number | undefined) => {
            if (!Number.isFinite(x) || !Number.isFinite(y)) return;
            const rw = Number.isFinite(w) ? w! : 0;
            const rh = Number.isFinite(h) ? h! : 0;
            addPoint(x, y);
            addPoint(x! + rw, y! + rh);
        };

        const harborBounds = getHarborBounds(gameState.harbor);
        addRect(
            harborBounds.minX,
            harborBounds.minY,
            harborBounds.maxX - harborBounds.minX,
            harborBounds.maxY - harborBounds.minY
        );
        addPoint(gameState.boat.x, gameState.boat.y);
        addPoint(gameState.activeBoatStart?.x, gameState.activeBoatStart?.y);
        (gameState.harbor.jetties || []).forEach(j => addRect(j.x, j.y, j.w, j.h));
        (gameState.harbor.shores || []).forEach(s => addRect(s.x, s.y, s.w, s.h));
        (gameState.harbor.piles || []).forEach(p => addPoint(p.x, p.y));
        (gameState.harbor.npcs || []).forEach(n => addPoint(n.x, n.y));
        (gameState.scenario?.mooringSpots || []).forEach(s => addRect(s.x, s.y, s.width, s.height ?? 40));
        (gameState.scenario?.coins || []).forEach(c => addPoint(c.x, c.y));

        if (points.length === 0) {
            return { minX: 0, minY: 0, maxX: 1200, maxY: 800 };
        }

        return points.reduce((b, p) => ({
            minX: Math.min(b.minX, p.x),
            minY: Math.min(b.minY, p.y),
            maxX: Math.max(b.maxX, p.x),
            maxY: Math.max(b.maxY, p.y)
        }), { minX: points[0].x, minY: points[0].y, maxX: points[0].x, maxY: points[0].y });
    }

    public update(gameState: GameState) {
        const boat = gameState.boat;

        if (this.followWhenThrottle && Math.abs(boat.throttle) > 0.01) {
            this.mode = 'follow';
            this.autoZoomActive = true;
            this.followWhenThrottle = false;
        }

        if (this.mode === 'overview') {
            this.x += (this.targetX - this.x) * 0.12;
            this.y += (this.targetY - this.y) * 0.12;
            this.zoom += (this.targetZoom - this.zoom) * 0.12;
        } else if (this.mode === 'follow') {
            const targetX = boat.x;
            const targetY = boat.y;
            const speedKnots = Math.hypot(boat.vx, boat.vy) / Constants.PX_PER_KNOT;
            const desiredZoom = Math.max(this.zoomMin, Math.min(1.35, 1.35 - Math.min(speedKnots, 8) * 0.055));

            if (this.x === 0 && this.y === 0) {
                this.x = targetX;
                this.y = targetY;
            } else {
                this.x += (targetX - this.x) * this.followSmoothness;
                this.y += (targetY - this.y) * this.followSmoothness;
            }
            if (this.autoZoomActive) {
                this.zoom += (desiredZoom - this.zoom) * 0.018;
            }
        }

        this.clampToWorld();
    }

    public applyTransform(ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number) {
        if (!this.active) return;
        this.viewportW = canvasWidth;
        this.viewportH = canvasHeight;
        this.clampToWorld();
        const centerX = (canvasWidth / Constants.GAME_SCALE) / 2;
        const centerY = (canvasHeight / Constants.GAME_SCALE) / 2;
        ctx.translate(centerX, centerY);
        ctx.scale(this.zoom, this.zoom);
        ctx.translate(-this.x, -this.y);
    }

    public screenToWorld(clientX: number, clientY: number, canvasRect: DOMRect): { x: number, y: number } {
        const unscaledX = (clientX - canvasRect.left) / Constants.GAME_SCALE;
        const unscaledY = (clientY - canvasRect.top) / Constants.GAME_SCALE;
        if (!this.active) return { x: unscaledX, y: unscaledY };

        const centerX = (canvasRect.width / Constants.GAME_SCALE) / 2;
        const centerY = (canvasRect.height / Constants.GAME_SCALE) / 2;

        const worldX = (unscaledX - centerX) / this.zoom + this.x;
        const worldY = (unscaledY - centerY) / this.zoom + this.y;

        return { x: worldX, y: worldY };
    }
}

export const camera = new Camera();
(window as any).centerCamera = () => camera.recenter();
