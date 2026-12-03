import * as THREE from 'three'
import { assets } from './assets'

/** Shared PBR materials — created once after textures are built. */
export const M = {}

export function createMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial(o)
  const phys = (o) => new THREE.MeshPhysicalMaterial(o)
  const wood = assets.counter.clone()
  wood.needsUpdate = true

  M.steel = std({ color: '#cfd2d6', metalness: 1, roughness: 0.2 })
  M.brushed = std({ color: '#a9adb3', metalness: 1, roughness: 0.38 })
  M.chrome = std({ color: '#f2f2f4', metalness: 1, roughness: 0.06 })
  M.darkMetal = std({ color: '#26272a', metalness: 0.9, roughness: 0.42 })
  M.black = std({ color: '#0c0c0d', metalness: 0.2, roughness: 0.38 })
  M.rubber = std({ color: '#141414', metalness: 0, roughness: 0.85 })
  M.copper = std({ color: '#c06a2c', metalness: 1, roughness: 0.26 })
  M.brass = std({ color: '#c9a45a', metalness: 1, roughness: 0.3 })
  M.leather = std({ color: '#2a1810', metalness: 0, roughness: 0.55 })
  assets.counter.repeat.set(9, 1)
  assets.floor.repeat.set(16, 7)
  assets.plaster.repeat.set(10, 4)
  M.counter = phys({ map: assets.counter, roughness: 0.6, clearcoat: 0, specularIntensity: 0.5, metalness: 0 })
  M.floor = std({ map: assets.floor, roughness: 0.5, metalness: 0 })
  M.plaster = std({ map: assets.plaster, roughness: 0.95, metalness: 0 })
  M.walnut = phys({ map: wood, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, color: '#ffffff' })
  M.cupOuter = phys({ map: assets.glaze, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, metalness: 0, sheen: 0.2 })
  M.cupInner = phys({ color: '#c9bfae', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 })
  M.bean = phys({ color: '#3a1d0b', roughness: 0.5, clearcoat: 0, metalness: 0, specularIntensity: 0.45, specularColor: '#ffcf9a', envMapIntensity: 0.5 })
  M.burr = std({ color: '#7c7f86', metalness: 1, roughness: 0.5, envMapIntensity: 0.45 })
  M.chocolate = phys({ color: '#3b1d0d', roughness: 0.46, clearcoat: 0.2, clearcoatRoughness: 0.4, specularColor: '#ffcf9a', envMapIntensity: 0.55 })
  M.powder = std({ color: '#2a170b', roughness: 1, metalness: 0 })
  M.glass = phys({ color: '#d8c9b0', roughness: 0.2, metalness: 0, transparent: true, opacity: 0.2, clearcoat: 0, specularIntensity: 0.25, envMapIntensity: 0.25, side: THREE.DoubleSide, depthWrite: false })
  M.smoked = phys({ color: '#2b2016', roughness: 0.4, metalness: 0, transparent: true, opacity: 0.2, clearcoat: 0, specularIntensity: 0.12, envMapIntensity: 0.08, side: THREE.DoubleSide, depthWrite: false })
  M.burrFloor = std({ color: '#2a2b2f', metalness: 0.9, roughness: 0.5, side: THREE.DoubleSide })
  M.ductInner = std({ color: '#17171a', metalness: 0.9, roughness: 0.45, side: THREE.BackSide })
  M.amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.2, 0.45), toneMapped: true })
  M.bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5.2, 2.2), toneMapped: true })
  M.window = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 2.9, 2.1), toneMapped: true })
  M.sign = new THREE.MeshBasicMaterial({ map: assets.sign, transparent: true, toneMapped: true, color: new THREE.Color(2.2, 1.6, 1.0), depthWrite: false })
  return M
}
