<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	let container: HTMLDivElement;
	let raf = 0;
	let renderer: any;
	let scene: any;
	let camera: any;
	let onResize: (() => void) | null = null;

	onMount(() => {
		let cancelled = false;
		(async () => {
			const THREE = await import('three');
			if (cancelled || !container) return;

			const w = container.clientWidth || 400;
			const h = container.clientHeight || 320;

			scene = new THREE.Scene();
			camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);
			camera.position.set(0, 0, 6);

			renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
			renderer.setSize(w, h);
			renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
			container.appendChild(renderer.domElement);

			const group = new THREE.Group();
			scene.add(group);

			// Wireframe icosahedron core
			const core = new THREE.Mesh(
				new THREE.IcosahedronGeometry(1.4, 1),
				new THREE.MeshBasicMaterial({ color: 0x36d65c, wireframe: true, transparent: true, opacity: 0.6 })
			);
			group.add(core);

			// Orbiting torus
			const torus = new THREE.Mesh(
				new THREE.TorusGeometry(2.2, 0.05, 16, 100),
				new THREE.MeshBasicMaterial({ color: 0xf59a23, transparent: true, opacity: 0.7 })
			);
			torus.rotation.x = Math.PI / 2.5;
			group.add(torus);

			// Particle field
			const count = 600;
			const positions = new Float32Array(count * 3);
			for (let i = 0; i < count; i++) {
				const r = 3 + Math.random() * 2;
				const theta = Math.random() * Math.PI * 2;
				const phi = Math.acos(2 * Math.random() - 1);
				positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
				positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
				positions[i * 3 + 2] = r * Math.cos(phi);
			}
			const geo = new THREE.BufferGeometry();
			geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
			const particles = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xa7b2aa, size: 0.03, transparent: true, opacity: 0.7 }));
			scene.add(particles);

			const light = new THREE.AmbientLight(0xffffff, 0.6);
			scene.add(light);

			onResize = () => {
				if (!container || !camera || !renderer) return;
				const nw = container.clientWidth;
				const nh = container.clientHeight;
				camera.aspect = nw / nh;
				camera.updateProjectionMatrix();
				renderer.setSize(nw, nh);
			};
			window.addEventListener('resize', onResize);

			const animate = () => {
				raf = requestAnimationFrame(animate);
				group.rotation.y += 0.006;
				group.rotation.x += 0.002;
				torus.rotation.z += 0.01;
				particles.rotation.y -= 0.001;
				renderer.render(scene, camera);
			};
			animate();
		})();

		return () => {
			cancelled = true;
			if (onResize) window.removeEventListener('resize', onResize);
			if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(raf);
			if (renderer) renderer.dispose();
		};
	});

	onDestroy(() => {
		if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(raf);
		if (renderer) renderer.dispose();
	});
</script>

<div bind:this={container} class="w-full h-full"></div>
"