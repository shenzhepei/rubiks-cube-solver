import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FACE_META, FACE_ORDER, type CubeState, type Face, type Move } from './cube-state';

type Axis = 'x' | 'y' | 'z';
type VectorTuple = [number, number, number];

const MOVE_CONFIG: Record<Face, { axis: Axis; layer: number; direction: number }> = {
  R: { axis: 'x', layer: 1, direction: -1 },
  L: { axis: 'x', layer: -1, direction: 1 },
  U: { axis: 'y', layer: 1, direction: -1 },
  D: { axis: 'y', layer: -1, direction: 1 },
  F: { axis: 'z', layer: 1, direction: -1 },
  B: { axis: 'z', layer: -1, direction: 1 },
};

const STICKER_LAYOUT: Record<
  Face,
  (row: number, column: number) => { coord: VectorTuple; normal: VectorTuple }
> = {
  U: (row, column) => ({ coord: [column - 1, 1, row - 1], normal: [0, 1, 0] }),
  R: (row, column) => ({ coord: [1, 1 - row, 1 - column], normal: [1, 0, 0] }),
  F: (row, column) => ({ coord: [column - 1, 1 - row, 1], normal: [0, 0, 1] }),
  D: (row, column) => ({ coord: [column - 1, -1, 1 - row], normal: [0, -1, 0] }),
  L: (row, column) => ({ coord: [-1, 1 - row, column - 1], normal: [-1, 0, 0] }),
  B: (row, column) => ({ coord: [1 - column, 1 - row, -1], normal: [0, 0, -1] }),
};

const easeInOut = (value: number): number =>
  value < 0.5 ? 2 * value * value : 1 - (-2 * value + 2) ** 2 / 2;

export class CubeVisualizer {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly pivot = new THREE.Group();
  private readonly resizeObserver: ResizeObserver;
  private cubies: THREE.Group[] = [];
  private frameId = 0;

  constructor(private readonly container: HTMLElement) {
    this.scene.background = new THREE.Color('#111314');
    this.camera.position.set(7.2, 5.8, 7.8);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.append(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 14;
    this.controls.target.set(0, 0, 0);

    this.scene.add(new THREE.HemisphereLight('#f4f0e8', '#22302e', 2.1));
    const keyLight = new THREE.DirectionalLight('#fff7e8', 4.2);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#72c7c2', 2.2);
    rimLight.position.set(-6, 2, -5);
    this.scene.add(rimLight);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(5.5, 64),
      new THREE.MeshStandardMaterial({ color: '#171b1b', roughness: 0.95, metalness: 0.05 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2.25;
    ground.receiveShadow = true;
    this.scene.add(ground, this.pivot);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.animateFrame = this.animateFrame.bind(this);
    this.frameId = requestAnimationFrame(this.animateFrame);
  }

  setState(state: Readonly<CubeState>): void {
    this.clearCubies();

    const bodyGeometry = new RoundedBoxGeometry(1.18, 1.18, 1.18, 3, 0.1);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: '#151718',
      roughness: 0.48,
      metalness: 0.08,
    });
    const stickerGeometry = new RoundedBoxGeometry(0.88, 0.88, 0.045, 3, 0.08);
    const spacing = 1.27;

    for (let x = -1; x <= 1; x += 1) {
      for (let y = -1; y <= 1; y += 1) {
        for (let z = -1; z <= 1; z += 1) {
          if (x === 0 && y === 0 && z === 0) continue;
          const cubie = new THREE.Group();
          cubie.position.set(x * spacing, y * spacing, z * spacing);
          cubie.userData.coord = new THREE.Vector3(x, y, z);
          const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
          body.castShadow = true;
          body.receiveShadow = true;
          cubie.add(body);
          this.cubies.push(cubie);
          this.scene.add(cubie);
        }
      }
    }

    FACE_ORDER.forEach((face, faceIndex) => {
      for (let index = 0; index < 9; index += 1) {
        const row = Math.floor(index / 3);
        const column = index % 3;
        const { coord, normal } = STICKER_LAYOUT[face](row, column);
        const target = new THREE.Vector3(...coord);
        const cubie = this.cubies.find((item) =>
          (item.userData.coord as THREE.Vector3).equals(target),
        );
        if (!cubie) continue;

        const stickerColor = state[faceIndex * 9 + index];
        const sticker = new THREE.Mesh(
          stickerGeometry,
          new THREE.MeshStandardMaterial({
            color: FACE_META[stickerColor].hex,
            roughness: 0.38,
            metalness: 0.03,
          }),
        );
        const normalVector = new THREE.Vector3(...normal);
        sticker.position.copy(normalVector).multiplyScalar(0.612);
        sticker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normalVector);
        sticker.castShadow = true;
        cubie.add(sticker);
      }
    });
  }

  async turn(move: Move, duration = 420): Promise<void> {
    const config = MOVE_CONFIG[move[0] as Face];
    const amount = move.endsWith('2') ? 2 : 1;
    const inverse = move.endsWith("'") ? -1 : 1;
    const angle = config.direction * inverse * amount * (Math.PI / 2);
    const selected = this.cubies.filter((cubie) =>
      Math.round((cubie.userData.coord as THREE.Vector3)[config.axis]) === config.layer,
    );

    this.pivot.rotation.set(0, 0, 0);
    selected.forEach((cubie) => this.pivot.attach(cubie));
    const startedAt = performance.now();

    await new Promise<void>((resolve) => {
      const step = (now: number): void => {
        const progress = Math.min((now - startedAt) / duration, 1);
        this.pivot.rotation[config.axis] = angle * easeInOut(progress);
        if (progress < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });

    this.pivot.updateMatrixWorld(true);
    selected.forEach((cubie) => {
      const coord = (cubie.userData.coord as THREE.Vector3).clone();
      const axis = new THREE.Vector3(
        config.axis === 'x' ? 1 : 0,
        config.axis === 'y' ? 1 : 0,
        config.axis === 'z' ? 1 : 0,
      );
      coord.applyMatrix4(new THREE.Matrix4().makeRotationAxis(axis, angle));
      coord.set(Math.round(coord.x), Math.round(coord.y), Math.round(coord.z));
      (cubie.userData.coord as THREE.Vector3).copy(coord);
      this.scene.attach(cubie);
      cubie.position.set(
        Math.round(cubie.position.x * 1000) / 1000,
        Math.round(cubie.position.y * 1000) / 1000,
        Math.round(cubie.position.z * 1000) / 1000,
      );
    });
    this.pivot.rotation.set(0, 0, 0);
  }

  dispose(): void {
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.clearCubies();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private clearCubies(): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    for (const cubie of this.cubies) {
      cubie.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        geometries.add(object.geometry);
        const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
        objectMaterials.forEach((material) => materials.add(material));
      });
      this.scene.remove(cubie);
    }
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    this.cubies = [];
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.container;
    if (!clientWidth || !clientHeight) return;
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(clientWidth, clientHeight, false);
  }

  private animateFrame(): void {
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.frameId = requestAnimationFrame(this.animateFrame);
  }
}
