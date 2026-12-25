import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

declare global {
  interface Window {
    THREE?: typeof THREE;
    RoomEnvironment?: typeof RoomEnvironment;
  }
}

window.THREE = THREE;
window.RoomEnvironment = RoomEnvironment;
