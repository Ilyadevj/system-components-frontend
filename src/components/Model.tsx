import { useEffect, useRef } from "react";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

function dispose(root: T.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      obj.geometry.dispose();
      for (const mat of [obj.material].flat()) {
        mat.map?.dispose();
        mat.dispose();
      }
    }
  });
}

export default function Model({
  url,
  x = 0,
  y = 0,
}: {
  url?: string;
  x?: number;
  y?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const model = useRef<T.Group | null>(null);
  useEffect(() => {
    const host = ref.current!;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    host.append(renderer.domElement);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.z = 5;
    const light = new T.DirectionalLight(0xffffff, 3);
    light.position.set(3, 5, 4);
    const group = new T.Group();
    model.current = group;
    scene.add(group, light, new T.HemisphereLight(0xffffff, 0x5577aa, 2));
    function fallback() {
      for (let i = -1; i <= 1; i++) {
        const rack = new T.Mesh(
          new T.BoxGeometry(1.9, 0.52, 1.3),
          new T.MeshStandardMaterial({ color: 0x2965c2 }),
        );
        rack.position.y = i * 0.6;
        const led = new T.Mesh(
          new T.BoxGeometry(0.4, 0.1, 0.02),
          new T.MeshBasicMaterial({ color: 0x92ffdc }),
        );
        led.position.set(0.5, 0, 0.66);
        rack.add(led);
        group.add(rack);
      }
    }
    let active = true;
    if (url)
      new GLTFLoader().load(
        url,
        ({ scene: obj }) => {
          if (!active) return dispose(obj);
          const box = new T.Box3().setFromObject(obj);
          obj.position.sub(box.getCenter(new T.Vector3()));
          const wrapper = new T.Group();
          wrapper.add(obj);
          wrapper.scale.setScalar(
            2.7 / Math.max(0.001, box.getSize(new T.Vector3()).length()),
          );
          group.add(wrapper);
        },
        undefined,
        () => {
          if (active) fallback();
        },
      );
    else fallback();
    const observer = new ResizeObserver(() => {
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = 4.5 / Math.min(1, camera.aspect);
      camera.updateProjectionMatrix();
    });
    observer.observe(host);
    renderer.setAnimationLoop(() => renderer.render(scene, camera));
    return () => {
      active = false;
      observer.disconnect();
      renderer.setAnimationLoop(null);
      dispose(group);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [url]);
  useEffect(() => {
    model.current?.rotation.set(
      T.MathUtils.degToRad(x),
      T.MathUtils.degToRad(y),
      0,
    );
  }, [x, y, url]);
  return (
    <div
      ref={ref}
      style={{ width: "100%", height: "100%" }}
      aria-label={`Поворот X ${x}°, Y ${y}°`}
    />
  );
}
