/**
 * Food props (SPEC §5.3 rule 5, §9.10): proteins are assets (stand-ins until
 * the cleaned GLBs land); add-ons are code-built as §9.10 suggests, one
 * "crispy pile" shape in different tints plus a flat fried egg.
 */
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, type Object3D, SphereGeometry, BoxGeometry } from 'three';
import type { AddonId } from '../data/menu';
import { seeded } from '../core/story';

const TINTS: Record<Exclude<AddonId, 'telur'>, number> = {
  bayam: 0x5a6a2a,
  paru: 0x5a2f1c,
  kobis: 0xc9d9a0,
  inoki: 0xd9b26a,
  kangkung: 0x7a8a35,
  cendawan: 0xc08a3a,
};

export function addonProp(id: AddonId): Object3D {
  const g = new Group();
  g.name = `addon_${id}`;
  if (id === 'telur') {
    const white = new Mesh(new CylinderGeometry(0.05, 0.055, 0.01, 20), new MeshStandardMaterial({ color: 0xfaf6ec, roughness: 0.5 }));
    white.position.y = 0.005;
    const yolk = new Mesh(new SphereGeometry(0.02, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new MeshStandardMaterial({ color: 0xffb21a, roughness: 0.3 }));
    yolk.position.set(0.008, 0.01, 0.004);
    g.add(white, yolk);
    return g;
  }
  const mat = new MeshStandardMaterial({ color: TINTS[id], roughness: 0.7 });
  const rand = seeded(id.length * 97 + id.charCodeAt(0));
  for (let i = 0; i < 10; i++) {
    const piece = new Mesh(new BoxGeometry(0.028 + rand() * 0.02, 0.01, 0.018 + rand() * 0.015), mat);
    const a = rand() * Math.PI * 2;
    const r = rand() * 0.03;
    piece.position.set(Math.cos(a) * r, 0.006 + rand() * 0.02, Math.sin(a) * r);
    piece.rotation.set(rand() - 0.5, rand() * 3, rand() - 0.5);
    g.add(piece);
  }
  return g;
}
