import * as THREE from 'three';
import type { CountryId } from '../core/types';
import type { CrewScenePose } from '../vehicle/chidima';

export type CameraAngleId =
  | 'hero-joint'
  | 'beside-suv'
  | 'landmark-panorama'
  | 'group-fans'
  | 'dining-table'
  | 'seaside-sunset'
  | 'horseback-shore';

export interface CameraAngleDef {
  id: CameraAngleId;
  label: string;
  pose: CrewScenePose;
  fov: number;
  /** Local offset relative to the SUV frame (X multiplied by landmarkSide when landmark-aligned). */
  eyeOffset: [number, number, number];
  lookOffset: [number, number, number];
}

export const CAMERA_ANGLES: Record<CameraAngleId, CameraAngleDef> = {
  'hero-joint': {
    id: 'hero-joint',
    label: '👫 Chidima & Uju Hero Shot',
    pose: 'joint-front',
    fov: 46,
    eyeOffset: [0.25, 1.72, 6.2],
    lookOffset: [0.0, 1.05, 1.8],
  },
  'beside-suv': {
    id: 'beside-suv',
    label: '🚙 Crew Beside Chidima SUV',
    pose: 'side-suv',
    fov: 52,
    eyeOffset: [4.2, 1.85, 4.4],
    lookOffset: [0.6, 1.05, 0.25],
  },
  'landmark-panorama': {
    id: 'landmark-panorama',
    label: '🏛️ Landmark + Crew Panorama',
    pose: 'landmark-pair',
    fov: 62,
    eyeOffset: [-4.6, 2.35, -5.8],
    lookOffset: [3.2, 2.5, 3.6],
  },
  'group-fans': {
    id: 'group-fans',
    label: '🎉 Crew & Community Fans',
    pose: 'side-suv',
    fov: 56,
    eyeOffset: [4.8, 2.05, 4.8],
    lookOffset: [2.2, 1.15, 0.2],
  },
  'dining-table': {
    id: 'dining-table',
    label: '🍽️ Seaside Dining & Local Dish',
    pose: 'dining',
    fov: 50,
    eyeOffset: [5.4, 1.85, 2.6],
    lookOffset: [2.9, 0.95, 0.1],
  },
  'seaside-sunset': {
    id: 'seaside-sunset',
    label: '🌅 Beach & Ocean Horizon',
    pose: 'beach',
    fov: 60,
    eyeOffset: [-1.4, 1.9, -4.6],
    lookOffset: [6.8, 1.4, 3.4],
  },
  'horseback-shore': {
    id: 'horseback-shore',
    label: '🐎 Crew & Coastal Horses',
    pose: 'horses',
    fov: 54,
    eyeOffset: [0.6, 1.85, -4.4],
    lookOffset: [4.2, 1.25, 1.2],
  },
};

export interface PhotoSession {
  countryId: CountryId;
  city: string;
  landmark: string;
  activity: string;
  characters: string;
  caption: string;
  achievementId?: string;
  achievementTitle?: string;
  angle: CameraAngleId;
  landmarkSide: -1 | 1;
  allowedAngles: CameraAngleId[];
  previewDataUrl: string;
  countdownSec: number | null;
  shotCount: number;
  returnTarget: 'drive' | 'monrovia' | 'jamestown' | 'ouaga' | 'bassam';
}

export class TravelCameraManager {
  static applyCameraFrame(
    camera: THREE.PerspectiveCamera,
    carWorld: (lx: number, ly: number, lz: number) => THREE.Vector3,
    angleId: CameraAngleId,
    landmarkSide: -1 | 1 = 1,
  ): void {
    const def = CAMERA_ANGLES[angleId] ?? CAMERA_ANGLES['beside-suv'];
    const [ex, ey, ez] = def.eyeOffset;
    const [lx, ly, lz] = def.lookOffset;
    const sx = angleId === 'hero-joint' ? 1 : landmarkSide;
    camera.fov = def.fov;
    camera.position.copy(carWorld(ex * sx, ey, ez));
    camera.lookAt(carWorld(lx * sx, ly, lz));
    camera.updateProjectionMatrix();
  }
}

export class TravelPhotoManager {
  private static scratchCanvas: HTMLCanvasElement | null = null;

  /**
   * Renders the WebGL scene at full clarity, then downscales cleanly into a durable JPEG data URL
   * so Album screenshots fit reliably inside persistent browser saves across restarts.
   */
  static captureFrame(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    maxWidth = 520,
    quality = 0.76,
  ): string {
    renderer.render(scene, camera);
    const src = renderer.domElement;
    try {
      if (typeof document === 'undefined' || !src.width || !src.height) {
        return src.toDataURL('image/jpeg', quality);
      }
      const scale = Math.min(1, maxWidth / src.width);
      const targetW = Math.max(240, Math.round(src.width * scale));
      const targetH = Math.max(135, Math.round(src.height * scale));
      if (!this.scratchCanvas) {
        this.scratchCanvas = document.createElement('canvas');
      }
      this.scratchCanvas.width = targetW;
      this.scratchCanvas.height = targetH;
      const ctx = this.scratchCanvas.getContext('2d');
      if (!ctx) return src.toDataURL('image/jpeg', quality);
      ctx.drawImage(src, 0, 0, targetW, targetH);
      return this.scratchCanvas.toDataURL('image/jpeg', quality);
    } catch {
      return '';
    }
  }
}
