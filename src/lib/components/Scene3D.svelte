<script lang="ts">
	import { onMount } from 'svelte';
	import { theme } from '#lib/theme.svelte';

	let container: HTMLDivElement;
	let recolorTheme: ((light: boolean) => void) | null = null;

	$effect(() => {
		const light = theme.light;
		recolorTheme?.(light);
	});

	onMount(() => {
		let cancelled = false;
		let raf = 0;
		let renderer: any;
		let scene: any;
		let camera: any;
		let observer: IntersectionObserver | null = null;
		let resizeObserver: ResizeObserver | null = null;
		let visible = true;
		let visibleOnScreen = true;
		let pointerX = 0;
		let pointerY = 0;
		let targetX = 0;
		let targetY = 0;
		let reducedMotion = false;
		const disposables: Array<{ dispose: () => void }> = [];

		// Keep the pieces that change colour with the theme.
		let coreMat: any;
		let coreWireMat: any;
		let glowMat: any;
		let ringMats: any[] = [];
		let particleMats: any[] = [];
		let dotMat: any;
		let group: any;
		let core: any;
		let glow: any;
		let rings: any[] = [];
		let ringGroup: any;
		let dots: any;
		let particles: any[] = [];

		const PALETTE = {
			dark: {
				core: 0x0b8f45,
				coreEmissive: 0x0f5a2e,
				wire: 0x36d65c,
				glow: 0x36d65c,
				accent: 0xf59a23,
				ring: 0x36d65c,
				particle: 0xa7b2aa,
				dot: 0x36d65c
			},
			light: {
				core: 0x1fa958,
				coreEmissive: 0x0b8f45,
				wire: 0x0a7a3a,
				glow: 0x0a7a3a,
				accent: 0xb45309,
				ring: 0x0a7a3a,
				particle: 0x355043,
				dot: 0x0b8f45
			}
		};

		function recolor(light: boolean) {
			const p = light ? PALETTE.light : PALETTE.dark;
			coreMat?.color.setHex(p.core);
			coreMat?.emissive.setHex(p.coreEmissive);
			coreWireMat?.color.setHex(p.wire);
			glowMat?.color.setHex(p.glow);
			ringMats.forEach((m, i) => m.color.setHex(i === 1 ? p.accent : p.ring));
			particleMats.forEach((m) => m.color.setHex(p.particle));
			dotMat?.color.setHex(p.dot);
		}

		recolorTheme = recolor;

		const stopLoop = () => {
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
		};

		let startLoop: () => void = () => {};
		let onResize: (() => void) | null = null;
		let onPointer: ((event: PointerEvent) => void) | null = null;
		let onVisibility: (() => void) | null = null;

		(async () => {
			reducedMotion =
				typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

			const THREE = await import('three');
			if (cancelled || !container) return;

			const small = window.innerWidth < 640;
			const w = container.clientWidth || 400;
			const h = container.clientHeight || 320;

			scene = new THREE.Scene();
			camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 100);
			camera.position.set(0, 0, 6.2);

			renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !small, powerPreference: 'high-performance' });
			renderer.setSize(w, h);
			renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
			renderer.domElement.style.display = 'block';
			renderer.domElement.style.width = '100%';
			renderer.domElement.style.height = '100%';
			container.appendChild(renderer.domElement);

			// Lights give the core real depth instead of flat wireframe only.
			const ambient = new THREE.AmbientLight(0xffffff, 0.55);
			const keyLight = new THREE.DirectionalLight(0x36d65c, 1.4);
			keyLight.position.set(4, 5, 6);
			const warmLight = new THREE.PointLight(0xf59a23, 12, 20, 2);
			warmLight.position.set(-4, -3, 4);
			scene.add(ambient, keyLight, warmLight);

			group = new THREE.Group();
			scene.add(group);

			// Solid inner core with emissive glow.
			coreMat = new THREE.MeshStandardMaterial({
				color: 0x0b8f45,
				emissive: 0x0f5a2e,
				emissiveIntensity: 0.9,
				roughness: 0.35,
				metalness: 0.4,
				flatShading: true,
				transparent: true,
				opacity: 0.92
			});
			const coreGeo = new THREE.IcosahedronGeometry(1.15, small ? 1 : 2);
			core = new THREE.Mesh(coreGeo, coreMat);
			group.add(core);
			disposables.push(coreGeo, coreMat);

			// Wireframe shell around the core.
			coreWireMat = new THREE.MeshBasicMaterial({
				color: 0x36d65c,
				wireframe: true,
				transparent: true,
				opacity: 0.4
			});
			const wireGeo = new THREE.IcosahedronGeometry(1.62, 1);
			const wire = new THREE.Mesh(wireGeo, coreWireMat);
			group.add(wire);
			disposables.push(wireGeo, coreWireMat);

			// Soft outer halo.
			glowMat = new THREE.MeshBasicMaterial({
				color: 0x36d65c,
				transparent: true,
				opacity: 0.06,
				side: THREE.BackSide
			});
			const glowGeo = new THREE.SphereGeometry(2.05, 24, 24);
			glow = new THREE.Mesh(glowGeo, glowMat);
			group.add(glow);
			disposables.push(glowGeo, glowMat);

			// Tilted orbit rings.
			ringGroup = new THREE.Group();
			group.add(ringGroup);
			const ringCount = small ? 2 : 3;
			for (let i = 0; i < ringCount; i++) {
				const radius = 2.15 + i * 0.34;
				const ringGeo = new THREE.TorusGeometry(radius, 0.028, 12, 110);
				const ringMat = new THREE.MeshBasicMaterial({
					color: i === 1 ? 0xf59a23 : 0x36d65c,
					transparent: true,
					opacity: i === 1 ? 0.75 : 0.55
				});
				const ring = new THREE.Mesh(ringGeo, ringMat);
				ring.rotation.x = Math.PI / 2.4 + i * 0.5;
				ring.rotation.y = i * 0.7;
				ringGroup.add(ring);
				rings.push(ring);
				ringMats.push(ringMat);
				disposables.push(ringGeo, ringMat);
			}

			// Orbiting bright nodes on a tilted plane.
			dotMat = new THREE.MeshBasicMaterial({ color: 0x36d65c, transparent: true, opacity: 0.95 });
			const dotGeo = new THREE.SphereGeometry(0.055, 10, 10);
			disposables.push(dotGeo, dotMat);
			dots = new THREE.Group();
			const dotCount = small ? 4 : 6;
			for (let i = 0; i < dotCount; i++) {
				const angle = (i / dotCount) * Math.PI * 2;
				const dot = new THREE.Mesh(dotGeo, dotMat);
				dot.position.set(Math.cos(angle) * 2.15, Math.sin(angle) * 2.15, 0);
				dots.add(dot);
			}
			dots.rotation.x = Math.PI / 2.4;
			group.add(dots);

			// Two particle layers: far dust and near sparks.
			const particleCount = small ? 220 : 520;
			const positions = new Float32Array(particleCount * 3);
			for (let i = 0; i < particleCount; i++) {
				const r = 2.8 + Math.random() * 2.6;
				const theta = Math.random() * Math.PI * 2;
				const phi = Math.acos(2 * Math.random() - 1);
				positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
				positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
				positions[i * 3 + 2] = r * Math.cos(phi);
			}
			const dustGeo = new THREE.BufferGeometry();
			dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
			const dustMat = new THREE.PointsMaterial({
				color: 0xa7b2aa,
				size: 0.035,
				transparent: true,
				opacity: 0.65,
				depthWrite: false
			});
			const dust = new THREE.Points(dustGeo, dustMat);
			scene.add(dust);
			particles.push(dust);
			particleMats.push(dustMat);
			disposables.push(dustGeo, dustMat);

			const sparkCount = small ? 60 : 130;
			const sparkPos = new Float32Array(sparkCount * 3);
			for (let i = 0; i < sparkCount; i++) {
				const r = 1.8 + Math.random() * 1.2;
				const theta = Math.random() * Math.PI * 2;
				const phi = Math.acos(2 * Math.random() - 1);
				sparkPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
				sparkPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
				sparkPos[i * 3 + 2] = r * Math.cos(phi);
			}
			const sparkGeo = new THREE.BufferGeometry();
			sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
			const sparkMat = new THREE.PointsMaterial({
				color: 0x36d65c,
				size: 0.07,
				transparent: true,
				opacity: 0.85,
				blending: THREE.AdditiveBlending,
				depthWrite: false
			});
			const sparks = new THREE.Points(sparkGeo, sparkMat);
			scene.add(sparks);
			particles.push(sparks);
			particleMats.push(sparkMat);
			disposables.push(sparkGeo, sparkMat);

			recolor(typeof document !== 'undefined' && document.documentElement.classList.contains('light'));

			const renderFrame = () => renderer.render(scene, camera);
			let t = 0;

			const animate = () => {
				raf = requestAnimationFrame(animate);
				t += 0.01;
				pointerX += (targetX - pointerX) * 0.05;
				pointerY += (targetY - pointerY) * 0.05;

				group.rotation.y += 0.0045;
				group.rotation.x = Math.sin(t * 0.35) * 0.08 + pointerY * 0.18;
				group.rotation.z = pointerX * 0.12;
				core.rotation.y -= 0.006;
				core.rotation.x += 0.003;
				core.scale.setScalar(1 + Math.sin(t * 1.1) * 0.03);
				wire.rotation.y += 0.0025;
				wire.rotation.x -= 0.0015;
				glow.scale.setScalar(1 + Math.sin(t * 0.7) * 0.02);
				ringGroup.rotation.z += 0.0018;
				rings.forEach((ring, i) => {
					ring.rotation.z += 0.0035 * (i % 2 === 0 ? 1 : -1);
				});
				dots.rotation.z -= 0.008;
				particles[0].rotation.y -= 0.0012;
				particles[0].rotation.x += 0.0004;
				if (particles[1]) {
					particles[1].rotation.y += 0.002;
					particles[1].rotation.z -= 0.001;
				}
				camera.position.x = -pointerX * 0.5;
				camera.position.y = pointerY * 0.35;
				camera.lookAt(0, 0, 0);
				renderFrame();
			};

			startLoop = () => {
				if (raf || reducedMotion || !visible || !visibleOnScreen) return;
				animate();
			};

			if (reducedMotion) {
				// Draw one calm frame with no motion.
				core.rotation.set(0.2, 0.6, 0);
				wire.rotation.set(0, 0.3, 0);
				renderFrame();
			} else {
				startLoop();
			}

			onResize = () => {
				if (!container || !camera || !renderer) return;
				const nw = container.clientWidth || 400;
				const nh = container.clientHeight || 320;
				camera.aspect = nw / nh;
				camera.updateProjectionMatrix();
				renderer.setSize(nw, nh);
				if (reducedMotion) renderFrame();
			};
			window.addEventListener('resize', onResize);
			if (typeof ResizeObserver !== 'undefined') {
				resizeObserver = new ResizeObserver(onResize);
				resizeObserver.observe(container);
			}

			onPointer = (event: PointerEvent) => {
				const rect = container.getBoundingClientRect();
				if (!rect.width || !rect.height) return;
				targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
				targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
			};
			if (!small && !reducedMotion) window.addEventListener('pointermove', onPointer, { passive: true });

			onVisibility = () => {
				visible = !document.hidden;
				if (visible) startLoop();
				else stopLoop();
			};
			document.addEventListener('visibilitychange', onVisibility);

			if (typeof IntersectionObserver !== 'undefined') {
				observer = new IntersectionObserver(
					(entries) => {
						visibleOnScreen = entries.some((entry) => entry.isIntersecting);
						if (visibleOnScreen) startLoop();
						else stopLoop();
					},
					{ threshold: 0.05 }
				);
				observer.observe(container);
			}
		})();

		return () => {
			cancelled = true;
			stopLoop();
			recolorTheme = null;
			if (onResize) window.removeEventListener('resize', onResize);
			if (onPointer) window.removeEventListener('pointermove', onPointer);
			if (onVisibility) document.removeEventListener('visibilitychange', onVisibility);
			observer?.disconnect();
			resizeObserver?.disconnect();
			for (const item of disposables) {
				try {
					item.dispose();
				} catch {
					// already disposed
				}
			}
			if (renderer) {
				renderer.dispose();
				renderer.domElement?.remove();
			}
		};
	});
</script>

<div bind:this={container} class="w-full h-full" aria-hidden="true"></div>
