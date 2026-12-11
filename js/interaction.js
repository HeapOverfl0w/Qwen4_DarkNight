// ============ DARK NIGHT — pointer interaction ============
import * as THREE from 'three';

export const interactables = []; // { meshes, name, handler, dist }

export function registerInteract(root, { name, handler, dist = 3.6 }) {
  const meshes = [];
  root.traverse(o => { if (o.isMesh && o.visible !== false) meshes.push(o); });
  const item = { meshes, name, handler, dist, root };
  for (const m of meshes) m.userData.interactItem = item;
  interactables.push(item);
  return item;
}

export function createPicker(camera) {
  const ray = new THREE.Raycaster();
  ray.far = 40;
  let blockerMeshes = [];

  function setBlockers(root) {
    blockerMeshes = [];
    root.traverse(o => {
      if (o.isMesh && o.material && !o.material.transparent && o.material.type !== 'ShaderMaterial') {
        blockerMeshes.push(o);
      }
    });
  }

  function setBlockersFromList(list) {
    blockerMeshes = list.slice();
  }

  const allMeshes = () => {
    const list = [];
    for (const it of interactables) for (const m of it.meshes) if (m.visible) list.push(m);
    return list;
  };

  function pick() {
    ray.setFromCamera({ x: 0, y: 0 }, camera);
    const targets = allMeshes().concat(blockerMeshes);
    const hits = ray.intersectObjects(targets, false);
    for (const h of hits) {
      const item = h.object.userData.interactItem;
      if (item && h.distance <= item.dist) return { item, distance: h.distance };
      if (!item) return null; // a wall/floor between us and the prop
      // an interactable farther than its own range: keep looking through? no — stop.
      return null;
    }
    return null;
  }

  return { pick, setBlockers, setBlockersFromList };
}