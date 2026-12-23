// Time-of-day presets: sky gradient, sun/moon, light colours, fog, practical lights.
// dir = direction TO the sun/moon (Three.js coords: x east of the street, y up, z down the street).
export const TOD = {
  morning: {
    top: 0x4f7fd0, mid: 0xf0b48c, hor: 0xffd7a8, fog: 0xe9c6a8, fogDensity: 0.0042,
    dir: [0.72, 0.26, 0.64], sun: 0xffc98e, sunI: 3.2, disc: 0xfff0c8, discSize: 46, glow: 0xffc89a, moon: false,
    hemiSky: 0xb8ccff, hemiGround: 0x6a5a40, hemiI: 1.35, exposure: 1.0, stars: 0, lamps: 0, windows: 0.15,
  },
  noon: {
    top: 0x2a68d0, mid: 0x6aa6ec, hor: 0xcfe4f7, fog: 0xbcd6ee, fogDensity: 0.0026,
    dir: [0.35, 0.86, 0.36], sun: 0xfff3e0, sunI: 3.4, disc: 0xffffff, discSize: 40, glow: 0xffffff, moon: false,
    hemiSky: 0xc4dcff, hemiGround: 0x5a6a3a, hemiI: 1.55, exposure: 0.95, stars: 0, lamps: 0, windows: 0.0,
  },
  sunset: {
    top: 0x24356e, mid: 0xd4705a, hor: 0xffad5e, fog: 0xcf8a6c, fogDensity: 0.0042,
    dir: [-0.42, 0.24, -0.9], sun: 0xff9448, sunI: 3.0, disc: 0xffd08a, discSize: 60, glow: 0xff9a50, moon: false,
    hemiSky: 0xe0a8b8, hemiGround: 0x5a4034, hemiI: 1.6, exposure: 1.3, stars: 0.15, lamps: 0.5, windows: 0.7,
  },
  night: {
    top: 0x050a1f, mid: 0x0f1b45, hor: 0x2c3d72, fog: 0x16224a, fogDensity: 0.0048,
    dir: [0.22, 0.4, 0.89], sun: 0xa8bcff, sunI: 2.0, disc: 0xfafaf2, discSize: 70, glow: 0xb8c8ff, moon: true,
    hemiSky: 0x6474b8, hemiGround: 0x24321f, hemiI: 1.5, exposure: 1.2, stars: 1, lamps: 1, windows: 1,
  },
};
