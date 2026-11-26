/* ==========================================================================
   TypeMaster — 3D Login / Landing Scene (Three.js CDN)
   Simple, clean floating 3D characters (s, r, o, c, 9, 5, 1, @, %, &) — no blocks.
   Runs ONLY on the initial Login / Landing screen.
   Completely stopped, disposed, and unmounted once the user enters the app.
   ========================================================================== */

(function (global) {
  "use strict";

  // Draw a clean, transparent floating character with subtle glow (no box/block)
  function createCharacterTexture(THREE, charText, colorHex) {
    const canvas = document.createElement("canvas");
    canvas.width = 192;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, 192, 192);
    ctx.fillStyle = colorHex;
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 22;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const fontSize = charText.length > 2 ? 64 : charText.length === 2 ? 78 : 104;
    ctx.font = `700 ${fontSize}px "JetBrains Mono", "Fira Code", Consolas, monospace`;
    ctx.fillText(charText, 96, 98);

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 4;
    return texture;
  }

  const Login3D = {
    scene: null,
    camera: null,
    renderer: null,
    animFrameId: null,
    container: null,
    glyphs: [],
    geometries: [],
    materials: [],
    textures: [],
    particles: null,
    mouseX: 0,
    mouseY: 0,
    targetCamX: 0,
    targetCamY: 0,
    isMounted: false,
    _onMouseMove: null,
    _onResize: null,

    mount(containerId) {
      if (this.isMounted) return;
      const container = document.getElementById(containerId);
      if (!container) return;

      // Graceful fallback if Three.js CDN is unavailable (e.g., offline)
      if (typeof global.THREE === "undefined") {
        this.isMounted = false;
        return;
      }

      const THREE = global.THREE;
      this.container = container;
      this.glyphs = [];
      this.geometries = [];
      this.materials = [];
      this.textures = [];

      const width = container.clientWidth || global.innerWidth;
      const height = container.clientHeight || global.innerHeight;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x070b14, 0.04);

      const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
      camera.position.set(0, 0, 13);

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch (err) {
        return;
      }

      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      // Clean floating characters & coding symbols in 3D space (no boxes/blocks)
      const charDefs = [
        { text: "s", color: "#34d399", x: -7.8, y: 3.6, z: -1.8, scale: 1.45 },
        { text: "r", color: "#38bdf8", x: -5.6, y: -3.4, z: -1.4, scale: 1.4 },
        { text: "o", color: "#fbbf24", x: -8.8, y: -0.3, z: -3.4, scale: 1.35 },
        { text: "c", color: "#34d399", x: -2.4, y: 4.4, z: -3.0, scale: 1.3 },
        { text: "9", color: "#fbbf24", x: 6.5, y: 3.8, z: -1.8, scale: 1.45 },
        { text: "5", color: "#34d399", x: 8.1, y: -2.4, z: -1.5, scale: 1.45 },
        { text: "1", color: "#38bdf8", x: 2.5, y: -4.2, z: -2.8, scale: 1.35 },
        { text: "@", color: "#34d399", x: 8.7, y: 1.1, z: -3.6, scale: 1.4 },
        { text: "%", color: "#fbbf24", x: -4.1, y: 1.5, z: -4.4, scale: 1.25 },
        { text: "&", color: "#38bdf8", x: 4.6, y: -1.1, z: -4.2, scale: 1.25 },
        { text: "a", color: "#94a3b8", x: -6.5, y: 1.7, z: -5.4, scale: 1.15 },
        { text: "k", color: "#fbbf24", x: 0.7, y: 4.7, z: -5.8, scale: 1.1 },
        { text: "#", color: "#38bdf8", x: -0.9, y: -4.5, z: -5.2, scale: 1.15 },
        { text: "$", color: "#34d399", x: 5.4, y: 2.2, z: -5.5, scale: 1.15 },
        { text: ";", color: "#fbbf24", x: -7.5, y: -3.0, z: -5.0, scale: 1.15 },
        { text: "{}", color: "#38bdf8", x: 7.2, y: -4.1, z: -4.8, scale: 1.25 },
        { text: "</>", color: "#34d399", x: -9.3, y: 2.8, z: -5.6, scale: 1.3 },
        { text: "=>", color: "#fbbf24", x: 3.2, y: 4.2, z: -6.0, scale: 1.15 }
      ];

      charDefs.forEach((item, idx) => {
        const tex = createCharacterTexture(THREE, item.text, item.color);
        this.textures.push(tex);

        const spriteMat = new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 0.78,
          depthWrite: false
        });
        this.materials.push(spriteMat);

        const sprite = new THREE.Sprite(spriteMat);
        sprite.position.set(item.x, item.y, item.z);
        sprite.scale.set(item.scale, item.scale, 1);
        scene.add(sprite);

        this.glyphs.push({
          mesh: sprite,
          baseX: item.x,
          baseY: item.y,
          ampY: 0.32 + (idx % 3) * 0.08,
          ampX: 0.12 + (idx % 2) * 0.06,
          speed: 0.48 + (idx % 5) * 0.12,
          phase: idx * 0.95
        });
      });

      // Subtle minimal depth stars/particles
      const particleCount = 70;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 26;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 3;
      }

      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const particleMat = new THREE.PointsMaterial({
        color: 0x6ee7b7,
        size: 0.055,
        transparent: true,
        opacity: 0.35
      });

      this.geometries.push(particleGeo);
      this.materials.push(particleMat);

      const particles = new THREE.Points(particleGeo, particleMat);
      scene.add(particles);

      this.scene = scene;
      this.camera = camera;
      this.renderer = renderer;
      this.particles = particles;
      this.isMounted = true;

      // Mouse parallax listeners
      this._onMouseMove = (e) => {
        this.mouseX = (e.clientX / global.innerWidth) * 2 - 1;
        this.mouseY = (e.clientY / global.innerHeight) * 2 - 1;
      };

      this._onResize = () => {
        if (!this.isMounted || !this.renderer || !this.camera || !this.container) return;
        const w = this.container.clientWidth || global.innerWidth;
        const h = this.container.clientHeight || global.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      };

      global.addEventListener("mousemove", this._onMouseMove, { passive: true });
      global.addEventListener("resize", this._onResize, { passive: true });

      const prefersReducedMotion =
        global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const startTime = performance.now();
      const animate = (now) => {
        if (!this.isMounted) return;
        this.animFrameId = global.requestAnimationFrame(animate);

        const elapsed = (now - startTime) * 0.001;

        if (!prefersReducedMotion) {
          for (let i = 0; i < this.glyphs.length; i++) {
            const g = this.glyphs[i];
            g.mesh.position.y = g.baseY + Math.sin(elapsed * g.speed + g.phase) * g.ampY;
            g.mesh.position.x = g.baseX + Math.cos(elapsed * g.speed * 0.7 + g.phase) * g.ampX;
          }

          if (this.particles) {
            this.particles.rotation.y = elapsed * 0.015;
          }

          this.targetCamX += (this.mouseX * 0.7 - this.targetCamX) * 0.05;
          this.targetCamY += (-this.mouseY * 0.45 - this.targetCamY) * 0.05;
          this.camera.position.x = this.targetCamX;
          this.camera.position.y = this.targetCamY;
          this.camera.lookAt(0, 0, -2);
        }

        this.renderer.render(this.scene, this.camera);
      };

      if (prefersReducedMotion) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this.animFrameId = global.requestAnimationFrame(animate);
      }
    },

    unmount() {
      if (!this.isMounted && !this.renderer) return;
      this.isMounted = false;

      if (this.animFrameId !== null) {
        global.cancelAnimationFrame(this.animFrameId);
        this.animFrameId = null;
      }

      if (this._onMouseMove) {
        global.removeEventListener("mousemove", this._onMouseMove);
        this._onMouseMove = null;
      }
      if (this._onResize) {
        global.removeEventListener("resize", this._onResize);
        this._onResize = null;
      }

      // Dispose all Three.js textures, geometries & materials
      this.textures.forEach((t) => {
        if (t && typeof t.dispose === "function") t.dispose();
      });
      this.geometries.forEach((g) => {
        if (g && typeof g.dispose === "function") g.dispose();
      });
      this.materials.forEach((m) => {
        if (m && typeof m.dispose === "function") m.dispose();
      });

      if (this.renderer) {
        if (typeof this.renderer.dispose === "function") {
          this.renderer.dispose();
        }
        if (this.renderer.domElement && this.renderer.domElement.parentNode) {
          this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
        }
        this.renderer = null;
      }

      if (this.container) {
        this.container.innerHTML = "";
        this.container = null;
      }

      this.scene = null;
      this.camera = null;
      this.particles = null;
      this.glyphs = [];
      this.textures = [];
      this.geometries = [];
      this.materials = [];
    }
  };

  global.TypeMasterLogin3D = Login3D;
})(window);
