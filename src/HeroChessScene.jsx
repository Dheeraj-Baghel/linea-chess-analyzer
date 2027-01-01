import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as THREE from 'three';
import { Chess } from 'chess.js';
import { advanceHeroMotion, HERO_ANGLE, heroScrollAngle } from './heroMotion';

// Pieces: Poly Haven "Chess Set" (Riley Queen, CC0) - see public/models/staunton/NOTICE.md.
// The board is a procedural maple/walnut wooden board (user-selected Staunton + wood direction).
// Original uncompressed geometry. The custom glass shader uses no Poly Haven images.
const PIECE_URL = '/models/staunton/pieces-v1.glb';
useLoader.preload(GLTFLoader, PIECE_URL);
// Entrance: board rises/sweeps in, then pieces drop file-by-file.
const ENTRANCE = { board: 1.4, pieceDelay: .45, stagger: .028, drop: .55, height: 2.2 };
const ENTRANCE_END = Math.max(ENTRANCE.board, ENTRANCE.pieceDelay + 32 * ENTRANCE.stagger + ENTRANCE.drop);
const easeOut = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const easeBack = t => { t = Math.min(1, Math.max(0, t)); const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const MODEL_SQUARE = 0.0578817; // source grid pitch in metres; scene square = 1 unit
const TYPE_NAMES = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
// On a software rasterizer a second full scene render for transmitted light
// can block the import controls for seconds. Keep the 3D models, but use a
// single pass with specular highlights. Never store or send renderer info.
function softwareRendering(renderer) {
  const context = renderer.getContext();
  const info = context.getExtension('WEBGL_debug_renderer_info');
  return Boolean(info && /SwiftShader|llvmpipe|softpipe|Software Rasterizer|Basic Render Driver/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL)));
}

// Single-tone opal and smoked glass. Keep the silhouettes legible over wood.
function glassPiece(side, software) {
  const white = side === 'white';
  if (software) return new THREE.MeshPhongMaterial({ color: white ? '#e7edf8' : '#282932', specular: '#999999', shininess: 65 });
  return new THREE.MeshPhysicalMaterial({
    color: white ? '#f2f6ff' : '#161922',
    roughness: .14, metalness: 0, ior: 1.52,
    transmission: white ? .42 : .18, thickness: .32,
    clearcoat: .8, clearcoatRoughness: .095, envMapIntensity: 1.25,
  });
}

function extractPieces(gltf, software) {
  const result = {};
  gltf.scene.traverse(node => {
    const match = node.isMesh && /^piece_(\w+)_(white|black)/.exec(node.name || node.parent?.name || '');
    if (!match) return;
    const type = Object.keys(TYPE_NAMES).find(key => TYPE_NAMES[key] === match[1]), key = match[2][0] + type;
    if (result[key]) return;
    // The packed model stores full precision non-interleaved float attributes.
    node.updateWorldMatrix(true, false);
    const geometry = node.geometry.clone().applyMatrix4(node.matrixWorld); geometry.computeBoundingBox();
    // Centre the foot rather than the silhouette, especially for the knight.
    const floor = geometry.boundingBox.min.y;
    const vertices = geometry.getAttribute('position'), point = new THREE.Vector3(), foot = new THREE.Box3();
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i);
      if (point.y <= floor + .05 * MODEL_SQUARE) foot.expandByPoint(point);
    }
    const center = foot.getCenter(point);
    geometry.translate(-center.x, -floor, -center.z);
    geometry.scale(1 / MODEL_SQUARE, 1 / MODEL_SQUARE, 1 / MODEL_SQUARE);
    const material = glassPiece(match[2], software);
    result[key] = { geometry, material };
  });
  return result;
}
function woodTexture(base, grain, seed, size = 256) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  let r = seed; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const y = rand() * size, amp = 2 + rand() * 6, freq = .01 + rand() * .03, phase = rand() * 6;
    ctx.strokeStyle = grain; ctx.globalAlpha = .05 + rand() * .14; ctx.lineWidth = .6 + rand() * 2.2; ctx.beginPath();
    for (let x = 0; x <= size; x += 8) ctx.lineTo(x, y + Math.sin(x * freq + phase) * amp); ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; return texture;
}
function Instances({ geometry, material, positions, entrance }) {
  const ref = useRef(null);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const scale = useMemo(() => new THREE.Vector3(), []);
  const write = (progress) => {
    positions.forEach(([x, y, z, rotation = 0, order = 0], index) => {
      const t = entrance ? easeBack((progress - ENTRANCE.pieceDelay - order * ENTRANCE.stagger) / ENTRANCE.drop) : 1;
      matrix.makeRotationY(rotation);
      matrix.scale(scale.setScalar(Math.max(.001, t)));
      matrix.setPosition(x, y + (1 - Math.min(1, t)) * ENTRANCE.height, z);
      ref.current.setMatrixAt(index, matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  };
  useLayoutEffect(() => { write(entrance ? entrance.current : 1); }, [positions]); // eslint-disable-line react-hooks/exhaustive-deps
  const previous = useRef(null);
  useFrame(() => { if (entrance && previous.current !== entrance.current) { previous.current = entrance.current; write(entrance.current); } });
  return <instancedMesh ref={ref} args={[geometry, material, positions.length]} castShadow receiveShadow />;
}
function Scene({ fen, active, host, motion, onFailure }) {
  const group = useRef(null), stage = useRef(null), entrance = useRef(0), particles = useRef(null), frames = useRef(0);
  const { gl, scene, camera, size, invalidate, setDpr } = useThree();
  const software = useMemo(() => softwareRendering(gl), [gl]);
  useLayoutEffect(() => {
    if (software) setDpr(THREE.MathUtils.clamp(Math.sqrt(320000 / (size.width * size.height)), .45, 1));
  }, [software, setDpr, size.width, size.height]);
  const gltf = useLoader(GLTFLoader, PIECE_URL);
  const assets = useMemo(() => {
    const pieces = extractPieces(gltf, software);
    const light = woodTexture('#d9b98a', '#8a6236', 11), dark = woodTexture('#5a3520', '#24130a', 29), rim = woodTexture('#3b2214', '#140904', 47, 512);
    const materials = { light: new THREE.MeshStandardMaterial({ map: light, roughness: .42 }), dark: new THREE.MeshStandardMaterial({ map: dark, roughness: .45 }), frame: new THREE.MeshStandardMaterial({ map: rim, roughness: .35 }), inlay: new THREE.MeshStandardMaterial({ color: '#c9a45c', roughness: .3, metalness: .6 }), particles: new THREE.PointsMaterial({ color: '#C45226', size: .035, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending }) };
    const tile = new THREE.BoxGeometry(1, .06, 1), frame = new THREE.BoxGeometry(9.2, .32, 9.2), inlay = new THREE.BoxGeometry(8.16, .3, 8.16), particleGeometry = new THREE.BufferGeometry(), points = [];
    for (let i = 0; i < 80; i++) { const a = i * 2.39996, radius = 5.5 + (i % 9) * .27; points.push(Math.cos(a) * radius, -.2 + i % 7 * .3, Math.sin(a) * radius); }
    particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return { pieces, materials, textures: [light, dark, rim], tile, frame, inlay, particleGeometry };
  }, [gltf, software]);
  useEffect(() => {
    if (software) return undefined;
    const pmrem = new THREE.PMREMGenerator(gl), room = new RoomEnvironment(), env = pmrem.fromScene(room, .04);
    room.dispose();
    scene.environment = env.texture; scene.environmentIntensity = .55;
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, scene, software]);
  useEffect(() => () => { Object.values(assets.pieces).forEach(({ geometry, material }) => { geometry.dispose(); material.dispose(); }); Object.values(assets.materials).forEach(value => value.dispose()); assets.textures.forEach(value => value.dispose()); [assets.tile, assets.frame, assets.inlay, assets.particleGeometry].forEach(value => value.dispose()); }, [assets]);
  useEffect(() => { assets.particleGeometry.setDrawRange(0, size.width < 600 ? 24 : 80); }, [assets, size.width]);
  // Keep the same camera and rotation through resizes. Start at the correct
  // framing on first paint, then ease toward the new crop when the viewport changes.
  const targetZoom = useRef(null);
  useLayoutEffect(() => {
    const narrowZoom = 1.28 - .28 * THREE.MathUtils.smoothstep(size.width, 430, 1200);
    const landscapeZoom = 1 + .55 * (1 - THREE.MathUtils.smoothstep(size.height, 260, 520));
    const zoom = Math.max(narrowZoom, landscapeZoom);
    if (targetZoom.current === null) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    targetZoom.current = zoom;
    invalidate();
  }, [camera, size.width, size.height, invalidate]);
  useEffect(() => { if (active) invalidate(); }, [active, invalidate]);
  useEffect(() => { const lost = event => { event.preventDefault(); onFailure(); }; gl.domElement.addEventListener('webglcontextlost', lost); return () => gl.domElement.removeEventListener('webglcontextlost', lost); }, [gl, onFailure]);
  const tiles = useMemo(() => {
    const result = [[], []]; for (let row = 0; row < 8; row++) for (let file = 0; file < 8; file++) result[(row + file) % 2].push([file - 3.5, .03, row - 3.5, (row * 8 + file) % 4 * Math.PI / 2]); return result;
  }, []);
  const pieces = useMemo(() => {
    const result = {}; new Chess(fen).board().flat().filter(Boolean).forEach(piece => { const key = piece.color + piece.type; (result[key] ||= []).push([piece.square.charCodeAt(0) - 97 - 3.5, .06, 8 - Number(piece.square[1]) - 3.5, Math.PI, (piece.square.charCodeAt(0) - 97) * 4 + (Number(piece.square[1]) - 1) / 2]); }); return result;
  }, [fen]);
  useFrame((_, delta) => {
    if (!active) return;
    // Use each display refresh only while the board is visible and active.
    if (!host.current?.isConnected) return;
    if (camera.zoom !== targetZoom.current) {
      const zoom = THREE.MathUtils.damp(camera.zoom, targetZoom.current, 10, delta);
      camera.zoom = Math.abs(zoom - targetZoom.current) < .0001 ? targetZoom.current : zoom;
      camera.updateProjectionMatrix();
    }
    if (entrance.current < ENTRANCE_END) {
      entrance.current = Math.min(ENTRANCE_END, entrance.current + Math.min(delta, 1 / 20));
      const b = easeOut(entrance.current / ENTRANCE.board);
      stage.current.position.y = (1 - b) * -2.4;
      stage.current.rotation.y = (1 - b) * .22;
      stage.current.scale.setScalar(.82 + .18 * b);
      if (entrance.current === ENTRANCE_END) {
        host.current.dataset.entrance = 'complete';
        window.dispatchEvent(new Event('linea-entrance-complete'));
      }
    }
    const rotation = motion.current;
    const angle = advanceHeroMotion(rotation, delta);
    group.current.rotation.y = angle;
    particles.current.rotation.y = -angle * .35;
    frames.current++;
    if (host.current && (!host.current.dataset.ready || frames.current % 5 === 0)) {
      const data = host.current.dataset;
      data.ready = 'true';
      if (frames.current === 1) host.current.dispatchEvent(new Event('linea-board-ready', { bubbles: true }));
      data.frames = String(frames.current);
      data.angle = String(angle);
      data.scrollAngle = String(rotation.offset);
    }
  }, -1);
  return <group dispose={null}>
    <ambientLight intensity={.35} /><directionalLight position={[5, 9, 6]} intensity={2.6} color="#fff1d6" /><directionalLight position={[-6, 5, -7]} intensity={1.6} color="#c9d4ff" /><pointLight position={[0, 4, -6]} intensity={18} color="#C45226" distance={14} />
    <group ref={stage}><group ref={group} rotation={[.03, .5, -.02]}><mesh geometry={assets.frame} material={assets.materials.frame} position={[0, -.16, 0]} /><mesh geometry={assets.inlay} material={assets.materials.inlay} position={[0, -.13, 0]} /><Instances geometry={assets.tile} material={assets.materials.light} positions={tiles[0]} /><Instances geometry={assets.tile} material={assets.materials.dark} positions={tiles[1]} />{Object.entries(pieces).filter(([key]) => assets.pieces[key]).map(([key, positions]) => <Instances key={key} geometry={assets.pieces[key].geometry} material={assets.pieces[key].material} positions={positions} entrance={entrance} />)}</group></group>
    <points ref={particles} geometry={assets.particleGeometry} material={assets.materials.particles} />
  </group>;
}
export default function HeroChessScene({ fen, container, onFailure, paused }) {
  const host = useRef(null), motion = useRef({ idle: HERO_ANGLE, offset: 0, target: 0 });
  const [intersecting, setIntersecting] = useState(true), [visible, setVisible] = useState(!document.hidden);
  const active = intersecting && visible && !paused;
  useEffect(() => {
    const observer = new IntersectionObserver(entries => setIntersecting(entries[0].isIntersecting), { threshold: .05 }); observer.observe(host.current);
    const visibility = () => setVisible(!document.hidden); document.addEventListener('visibilitychange', visibility);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  // DOM listeners belong to the DOM root, not the separate Fiber canvas renderer.
  useEffect(() => {
    if (!active) return;
    const home = container.current, surface = host.current;
    let touch = null;
    const turn = angle => { motion.current.target += angle; };
    const wheel = event => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      turn(heroScrollAngle(event.deltaY, event.deltaMode, event.deltaMode === 2 ? home.clientHeight : 0));
    };
    const start = event => {
      if (event.pointerType !== 'touch' || !event.isPrimary) return;
      touch = { id: event.pointerId, y: event.clientY };
      surface.setPointerCapture(event.pointerId);
    };
    const move = event => {
      if (touch?.id !== event.pointerId) return;
      turn(heroScrollAngle(touch.y - event.clientY));
      touch.y = event.clientY;
    };
    const stop = event => { if (touch?.id === event.pointerId) touch = null; };
    home.addEventListener('wheel', wheel, { passive: true });
    surface.addEventListener('pointerdown', start);
    surface.addEventListener('pointermove', move);
    const endEvents = ['pointerup', 'pointercancel', 'lostpointercapture'];
    endEvents.forEach(type => surface.addEventListener(type, stop));
    return () => {
      home.removeEventListener('wheel', wheel);
      surface.removeEventListener('pointerdown', start);
      surface.removeEventListener('pointermove', move);
      endEvents.forEach(type => surface.removeEventListener(type, stop));
      if (touch && surface.hasPointerCapture(touch.id)) surface.releasePointerCapture(touch.id);
    };
  }, [active, container]);
  return <div className="hero-scene" ref={host} data-active={active} aria-hidden="true"><Canvas frameloop={active ? 'always' : 'demand'} dpr={[1, 1.25]} camera={{ position: [4.6, 6.2, 6.4], fov: 46 }} gl={{ antialias: true, alpha: true, powerPreference: 'default', toneMapping: THREE.ACESFilmicToneMapping }}><Scene fen={fen} active={active} host={host} motion={motion} onFailure={onFailure} /></Canvas></div>;
}
