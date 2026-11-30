(() => {
  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  menuToggle?.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  mainNav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  }));

  const filters = [...document.querySelectorAll('.filter')];
  const cards = [...document.querySelectorAll('.project-card')];
  filters.forEach(button => button.addEventListener('click', () => {
    filters.forEach(item => item.classList.toggle('is-active', item === button));
    const filter = button.dataset.filter;
    cards.forEach(card => {
      const visible = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('is-hidden', !visible);
    });
  }));

  // Reveal content as it enters the viewport. The class is added only after
  // JavaScript is ready, so the page remains readable when scripts are off.
  const revealGroups = [
    '.section-heading',
    '.filters',
    '.project-card',
    '.works-footnote',
    '.price-row',
    '.price-caption',
    '.process-card',
    '.contact > .section-label, .contact > h2, .contact-copy, .contact-button, .contact-bottom'
  ];
  const revealItems = revealGroups.flatMap(selector => [...document.querySelectorAll(selector)]);
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (!motionPreference.matches && revealItems.length) {
    revealItems.forEach((item, index) => {
      item.classList.add('reveal-item');
      item.style.setProperty('--reveal-delay', `${Math.min(index % 6, 5) * 85}ms`);
    });

    if ('IntersectionObserver' in window) {
      document.documentElement.classList.add('has-reveal');
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.12,
        rootMargin: '0px 0px -7% 0px'
      });
      revealItems.forEach(item => revealObserver.observe(item));
    }
  }

  const canvas = document.getElementById('space');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canvas || reducedMotion || !window.THREE) return;

  const THREE = window.THREE;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (error) {
    canvas.style.display = 'none';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, .1, 180);
  camera.position.set(0, 1.2, 12);
  camera.lookAt(0, 0, -15);
  scene.add(new THREE.AmbientLight(0xffffff, 1.4));
  const keyLight = new THREE.PointLight(0xe7d9ff, 60, 60);
  keyLight.position.set(-7, 8, 8);
  scene.add(keyLight);
  const fillLight = new THREE.PointLight(0xb9e5dd, 35, 55);
  fillLight.position.set(8, -1, -12);
  scene.add(fillLight);

  const flowerGeometry = (() => {
    const parts = [];
    const base = new THREE.SphereGeometry(1, 8, 6);
    for (let i = 0; i < 5; i++) {
      const petal = base.clone();
      const angle = (Math.PI * 2 * i) / 5;
      const matrix = new THREE.Matrix4();
      const rotation = new THREE.Matrix4().makeRotationZ(angle);
      const scale = new THREE.Matrix4().makeScale(.155, .073, .045);
      const translation = new THREE.Matrix4().makeTranslation(.13, 0, 0);
      matrix.multiply(rotation).multiply(translation).multiply(scale);
      petal.applyMatrix4(matrix);
      parts.push(petal);
    }
    const position = [], normal = [];
    parts.forEach(part => {
      position.push(...part.attributes.position.array);
      normal.push(...part.attributes.normal.array);
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    base.dispose(); parts.forEach(p => p.dispose());
    return geometry;
  })();

  const flowerMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: .43, metalness: .06,
    vertexColors: false, transparent: true, opacity: .94
  });
  const centerGeometry = new THREE.SphereGeometry(.055, 7, 5);
  const centerMaterial = new THREE.MeshStandardMaterial({ color: 0xf1d8cc, roughness: .65 });
  const count = window.innerWidth < 650 ? 230 : 690;
  const flowers = new THREE.InstancedMesh(flowerGeometry, flowerMaterial, count);
  const centers = new THREE.InstancedMesh(centerGeometry, centerMaterial, count);
  flowers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  centers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(flowers, centers);

  const dummy = new THREE.Object3D();
  const flowerData = [];
  const palette = [0xffffff, 0xe8dcef, 0xc9dce9, 0xf0d7dc, 0xcde0d7, 0xd8d1f0, 0xe9e2d6];
  for (let i = 0; i < count; i++) {
    const z = -34 + Math.random() * 48;
    const spread = 5 + (Math.abs(z) / 34) * 13;
    const x = (Math.random() - .5) * spread * 2.25;
    const y = (Math.random() - .5) * (5 + (Math.abs(z) / 34) * 8) - 1.6;
    const scale = .28 + Math.random() * .88;
    const rotation = Math.random() * Math.PI * 2;
    const speed = .0008 + Math.random() * .0022;
    const phase = Math.random() * Math.PI * 2;
    const color = new THREE.Color(palette[Math.floor(Math.random() * palette.length)]);
    flowers.setColorAt(i, color);
    dummy.position.set(x, y, z);
    dummy.rotation.set(Math.random() * .6, Math.random() * .6, rotation);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix(); flowers.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y, z + .01); dummy.scale.setScalar(scale * .9); dummy.updateMatrix(); centers.setMatrixAt(i, dummy.matrix);
    flowerData.push({ x, y, z, scale, rotation, speed, phase, color: color.clone() });
  }
  flowers.instanceMatrix.needsUpdate = true; centers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;

  // Tiny distant points add depth without overwhelming the page.
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = [];
  for (let i = 0; i < 500; i++) starPositions.push((Math.random() - .5) * 58, (Math.random() - .5) * 28, -42 - Math.random() * 35);
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xded8ea, size: .035, transparent: true, opacity: .55 }));
  scene.add(stars);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', event => {
    pointer.tx = (event.clientX / window.innerWidth - .5) * 2;
    pointer.ty = (event.clientY / window.innerHeight - .5) * 2;
  }, { passive: true });
  let scrollTarget = window.scrollY;
  window.addEventListener('scroll', () => { scrollTarget = window.scrollY; }, { passive: true });

  const clock = new THREE.Clock();
  let raf = 0;
  function render() {
    raf = requestAnimationFrame(render);
    const t = clock.getElapsedTime();
    pointer.x += (pointer.tx - pointer.x) * .025;
    pointer.y += (pointer.ty - pointer.y) * .025;
    const scrollFactor = Math.min(scrollTarget / Math.max(document.body.scrollHeight - window.innerHeight, 1), 1);
    camera.position.x = pointer.x * .85;
    camera.position.y = 1.2 - pointer.y * .48 + scrollFactor * .7;
    camera.rotation.y = -pointer.x * .035;
    camera.rotation.x = pointer.y * .022 + scrollFactor * .025;
    keyLight.position.x = -7 + pointer.x * 4;
    keyLight.position.y = 8 - pointer.y * 3;

    for (let i = 0; i < flowerData.length; i++) {
      const f = flowerData[i];
      const drift = Math.sin(t * .7 + f.phase) * .11;
      dummy.position.set(f.x + drift + pointer.x * (Math.max(0, 1 - Math.abs(f.z) / 45)) * .3,
        f.y + Math.cos(t * .6 + f.phase) * .12 - scrollFactor * .24,
        f.z);
      dummy.rotation.set(Math.sin(t * f.speed * 500 + f.phase) * .3, Math.cos(t * f.speed * 360 + f.phase) * .25, f.rotation + t * f.speed * 20);
      dummy.scale.setScalar(f.scale);
      dummy.updateMatrix(); flowers.setMatrixAt(i, dummy.matrix);
      dummy.position.z += .012; dummy.scale.setScalar(f.scale * .9); dummy.updateMatrix(); centers.setMatrixAt(i, dummy.matrix);
    }
    flowers.instanceMatrix.needsUpdate = true; centers.instanceMatrix.needsUpdate = true;
    stars.rotation.y = pointer.x * .012;
    renderer.render(scene, camera);
  }
  render();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && raf) cancelAnimationFrame(raf);
    else if (!document.hidden && raf) render();
  });
})();
