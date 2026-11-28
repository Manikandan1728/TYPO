# Zero External Proprietary Asset Manifest

## 1. Compliance & Zero Copyright Policy

Per project rules and AAA motorsport guidelines:
- **Zero Proprietary Game Assets**: No 3D models, textures, logos, sound samples, or source code from Nitro Type, Asphalt, Need for Speed, or any commercial game have been copied, reverse-engineered, or bundled.
- **Zero External Heavy Downloads**: No external binary `.glb`, `.gltf`, `.fbx`, or `.obj` model files are downloaded over the network.

## 2. Procedural Geometries & Materials

All 3D assets in Wordpace are generated programmatically via Three.js primitives:
- **Vehicle Chassis**: Procedural composition of `BoxGeometry`, `CylinderGeometry`, and `ExtrudeGeometry` with rounded bevels and metallic PBR materials (`roughness: 0.2`, `metalness: 0.85`).
- **Grand Prix Circuit**: Parametric extruded spline curves with dual-lane asphalt ribbons, curbs, painted track lines, and stadium lighting pylons.
- **Particle Billboards**: Dynamic buffer geometries updated in real-time shaders.

## 3. Procedural Audio Synthesis

All engine sounds, tire screeches, countdown tones, and victory fanfares are generated on-the-fly using the Web Audio API (`AudioContext`) with native `OscillatorNode`, `BiquadFilterNode`, and `GainNode` networks.
