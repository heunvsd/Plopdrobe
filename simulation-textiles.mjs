import * as THREE from 'three';

const { PI, sin, cos, sqrt, abs } = Math;
const TAU = PI * 2;
const smooth = THREE.MathUtils.smoothstep;

// Small tile of interlaced threads. Mipmaps keep the weave quiet at phone size.
function cotton() {
  const size = 128, pixels = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = cos(x * PI / 4), weft = cos(y * PI / 4);
      const over = sin((x + y) * PI / 8);
      pixels[y * size + x] = 128 + 42 * (warp + weft) + 28 * over * (warp - weft);
    }
  }
  const weave = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.magFilter = THREE.LinearFilter;
  weave.minFilter = THREE.LinearMipmapLinearFilter;
  weave.generateMipmaps = true;
  weave.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, side: THREE.DoubleSide,
    roughness: .92, bumpMap: weave, bumpScale: .018, envMapIntensity: .32
  });
}

// Positions are in metres. Local occlusion along hems and panel seams keeps
// white fabric readable on the white studio backdrop without a ground plane.
function clothGrid(cols, rows, shape, repeatX, repeatY) {
  const points = [], colors = [], uv = [], indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows;
      const [x, y, z, shade] = shape(u, v);
      points.push(x, y, z);
      colors.push(shade, shade, shade * 1.015);
      uv.push(u * repeatX, v * repeatY);
      if (i && j) {
        const d = j * (cols + 1) + i, a = d - cols - 2;
        indices.push(a, d - 1, d, a, d, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

export function makeCap() {
  const cap = new THREE.Group();
  const fabric = cotton();
  const binding = new THREE.MeshStandardMaterial({ color: 0xd5d4d1, roughness: .85, envMapIntensity: .35 });
  function part(name, geometry, material = fabric) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    cap.add(mesh);
    return mesh;
  }

  // Six softly shaped panels, a shallow notch for the strap, and a slightly
  // fuller front. The inside top of the crown sits on the wooden rod tip.
  function crown(u, v) {
    const a = (u - .5) * TAU, t = v * PI / 2;
    const front = cos(a), r = sin(t);
    const seam = Math.exp(-76 * sin(3 * a) ** 2);
    const opening = front < 0 ? sqrt(Math.max(0, 1 - (sin(a) / .48) ** 2)) : 0;
    const wrinkle = (.0013 * sin(12 * a + 3 * v) + .0009 * sin(19 * a - 5 * v)) * smooth(v, .38, .95);
    const radius = r * (1 - .014 * seam + .014 * sin(6 * a) ** 2);
    const x = (.09 + wrinkle) * radius * sin(a);
    const y = .006 - .115 * (1 - cos(t)) - .001 * r * seam + .038 * opening * v ** 5;
    const z = (.105 + .006 * front + wrinkle) * radius * front;
    return [x, y, z, .5 - .15 * seam * r - .18 * v ** 4];
  }
  part('Cotton panels', clothGrid(240, 32, crown, 24, 7));
  const button = part('Covered button', new THREE.SphereGeometry(.006, 18, 10), binding);
  button.position.y = .007;
  button.scale.y = .56;
  const eyelet = new THREE.TorusGeometry(.0024, .0007, 6, 14);
  const vent = new THREE.CircleGeometry(.002, 14);
  const dark = new THREE.MeshStandardMaterial({ color: 0x686866, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const [x, y, z] = crown((i + .5) / 6, .37);
    const rim = part('Embroidered eyelet', eyelet, binding);
    rim.position.set(x, y, z);
    rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(x, y + .103, z * .78).normalize());
    rim.translateZ(.0004);
    const hole = part('Vent', vent, dark);
    hole.position.copy(rim.position);
    hole.quaternion.copy(rim.quaternion);
  }

  // A bent, layered bill with a bound outside edge and parallel topstitching.
  function bill(u, v) {
    const a = PI * (u - .5), side = sin(a);
    const [bx, by, bz] = crown(.5 + Math.asin(.91 * side) / TAU, 1);
    const x = THREE.MathUtils.lerp(bx, side * .091, v);
    const y = by + .001 - v * (.009 + .017 * side ** 2) - .009 * v ** 2;
    const z = THREE.MathUtils.lerp(bz, .074 + .118 * cos(a), v);
    const stitch = v > .63 && cos(v * TAU * 12) > .97 ? .085 : 0;
    return [x, y, z, .39 - .2 * (1 - smooth(v, 0, .33)) - stitch];
  }
  part('Curved visor', clothGrid(64, 60, bill, 9, 4));
  const edge = Array.from({ length: 65 }, (_, i) => new THREE.Vector3(...bill(i / 64, 1)));
  part('Visor piping', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 72, .0019, 8, false), binding);
  const band = Array.from({ length: 121 }, (_, i) => new THREE.Vector3(...crown(i / 120, 1)));
  part('Hem', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(band), 140, .0015, 6, true), binding);
  part('Adjustable strap', new THREE.BoxGeometry(.092, .018, .003), binding).position.set(0, -.098, -.088);
  const buckle = new THREE.MeshStandardMaterial({color: 0xb5afa3, metalness: .87, roughness: .29});
  part('Strap slider', new THREE.BoxGeometry(.018, .021, .004), buckle).position.set(.019, -.098, -.09);
  return cap;
}

// One continuous strip runs up the shorter back tail, over the curved tube
// and down the front. More rows near the contact keep that bend round.
export function makeScarf() {
  function cloth(hanging) {
    return clothGrid(48, 108, (u, v) => {
      const side = v < .5 ? -1 : 1;
      const across = u * 2 - 1;
      const fromFold = abs(2 * v - 1);
      const bend = Math.min(1, fromFold * 9) * PI / 2;
      const t = Math.max(0, (fromFold * 9 - 1) / 8);
      const open = smooth(t, 0, .55);
      const flute = sin(PI * (4 * u + u * u) + 1.4 * sin(t * 4) + .8 * side * open)
        + .34 * sin(11 * PI * u - 2 * t) + .31 * sin(9 * u + 9 * t);
      const edge = abs(across) ** 14;
      const hem = t > .96 || abs(across) > .97;
      const length = (.47 + .064 * side) * t;
      const end = t ** 2 * (.035 * across * side + .009 * flute);
      const shade = (.47 + .078 * flute - .09 * edge - (hem ? .065 : 0)) * (side < 0 ? .62 : 1);
      if (!hanging) {
        // The same two tails lie loosely folded together on the floor.
        const x = .085 * across + .035 * sin(6 * t) + .098 * side * t;
        const y = .018 * side * sin(bend) + (.005 + .007 * open) * flute + .012 * edge * t
          + .022 * sin(PI * t) ** 2 - .033 * t ** 4 * Math.max(0, side);
        return [x, y, length - .018 * cos(bend) + end, shade];
      }
      const x = across * (.043 + .018 * open + .012 * sin(6 * t))
        + side * (.046 * t + .009 * sin(4 * t)) + .008 * t * flute - .023 * t ** 2;
      const radius = .011 + (.0025 + .011 * open) * flute + .003 * edge;
      const y = radius * cos(bend) - length + end;
      // Follow the rail over the contact, then let gravity straighten both tails.
      const z = -x * x / .31 * (1 - open) + side * sin(bend) * (radius + .013 * open)
        + .009 * sin(6 * t) + .036 * t * across + .012 * edge * t;
      return [x, y, z, shade];
    }, 8, 43);
  }
  const rest = cloth(false), draped = cloth(true);
  rest.morphAttributes.position = [draped.attributes.position];
  rest.morphAttributes.normal = [draped.attributes.normal];
  const scarf = new THREE.Mesh(rest, cotton());
  scarf.name = 'Folded cotton scarf';
  return scarf;
}
