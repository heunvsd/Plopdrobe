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
  const binding = new THREE.MeshStandardMaterial({ color: 0xaaa9a6, roughness: .9, envMapIntensity: .32 });
  const lerp = THREE.MathUtils.lerp;
  const falloff = (distance, width) => Math.exp(-((distance / width) ** 2));

  // Keep the inside of the crown on the pole tip. The soft panels tuck in
  // around that point while the weight of the stiff visor tips the cap forward.
  function part(name, geometry, material = fabric) {
    const hung = new THREE.BufferGeometry();
    const p = geometry.attributes.position.clone();
    hung.setIndex(geometry.index);
    hung.setAttribute('position', p);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const side = (1 - smooth(z, .035, .086)) * (1 - smooth(-y, .045, .085));
      const pull = smooth(Math.hypot(x, z), .008, .085) * (1 - smooth(-y, .014, .09));
      const fold = falloff(y + .047 + .19 * z, .011);
      const pinch = falloff(x + .02 + .16 * z, .013) * smooth(z, .02, .075) * pull;
      p.setXYZ(i,
        x * (1 - side * (.049 + .042 * fold)),
        y - .032 * pull,
        z * (1 - .10 * pull) - .004 * pinch
      );
    }
    // Tilt about the tip, leaving clearance for the round end of the rod.
    hung.rotateX(.26).rotateY(-.546).rotateZ(.115).translate(0, .007, 0);
    hung.computeVertexNormals();
    geometry.rotateX(-.068).rotateY(.29); // Set the brim and rear hem level at rest.
    geometry.morphAttributes.position = [p];
    geometry.morphAttributes.normal = [hung.attributes.normal];
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    cap.add(mesh);
  }

  // A low six-panel crown with a fuller forehead and a raised centre over
  // the curved peak. The bottom edge is also the visor's attachment curve.
  function crown(u, v) {
    const a = (u - .5) * TAU, t = v * PI / 2;
    const front = cos(a), side = sin(a), r = sin(t);
    const opening = front < 0 ? sqrt(Math.max(0, 1 - (side / .46) ** 2)) : 0;
    const seam = Math.exp(-110 * sin(3 * a) ** 2);
    const gather = sin(PI * v) * (.008 * sin(8 * a + 4 * v) + .006 * cos(13 * a - 5 * v));
    const crease = falloff(v - .724 - .089 * sin(4 * a), .074);
    const tuck = falloff(v - .85 + .042 * sin(6 * a), .043) * side ** 2;
    const dart = falloff(abs(a) - .56 - .23 * v, .09) * smooth(v, .4, .82);
    const radius = r * (1 + .079 * sin(PI * v) + gather - .005 * seam
      - .037 * crease * side ** 2 - .014 * tuck - .017 * dart);
    const x = .093 * radius * side;
    const y = .004 - .099 * (1 - cos(t)) + .014 * Math.max(0, front) ** 2 * v ** 2
      + .041 * opening * v ** 5 + .002 * r * sin(5 * a) * sin(PI * v);
    const z = (.101 + .007 * front) * radius * front + .006 * Math.max(0, front) * sin(PI * v);
    const shade = .417 - .135 * seam * r - .118 * v ** 6 - .045 * crease - .02 * tuck - .03 * dart;
    return [x, y, z, shade];
  }
  part('Cotton panels', clothGrid(192, 40, crown, 24, 7));
  part('Covered button', new THREE.SphereGeometry(.006, 16, 8).scale(1, .5, 1).translate(0, .005, 0), binding);

  const dark = new THREE.MeshStandardMaterial({ color: 0x656460, side: THREE.DoubleSide });
  const at = (u, v) => new THREE.Vector3(...crown(u, v));
  for (let i = 0; i < 6; i++) {
    const u = (i + .5) / 6, v = .415;
    const center = at(u, v);
    const normal = at(u, v + .001).sub(center).cross(at(u + .001, v).sub(center)).normalize();
    center.addScaledVector(normal, .0004);
    const frame = new THREE.Matrix4().makeRotationFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal)
    ).setPosition(center);
    part('Embroidered eyelet', new THREE.TorusGeometry(.0025, .0008, 6, 14).applyMatrix4(frame), binding);
    part('Vent', new THREE.CircleGeometry(.0019, 14).applyMatrix4(frame), dark);
  }

  function piping(name, points, radius) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    part(name, new THREE.TubeGeometry(curve, points.length - 1, radius, 8), binding);
  }
  // The bill is nearly parallel at the temples, with a wide rounded nose
  // and a pronounced arch across its width.
  function bill(u, v) {
    const s = 2 * u - 1, theta = s * PI / 2;
    const [bx, by, bz] = crown(.5 + s * 1.07 / TAU, 1);
    const x = lerp(bx, .082 * sin(theta), v);
    const z = lerp(bz, .096 + .082 * cos(theta), v);
    const y = by - .275 * (z - bz) - 3.85 * (x * x - bx * bx);
    const stitch = v >= .54 && cos(v * TAU * 12) > .98 ? .072 : 0;
    return [x, y, z, .42 - .24 * (1 - smooth(v, 0, .37)) - stitch];
  }
  const thickness = .0035;
  part('Curved visor', clothGrid(64, 48, bill, 9, 4));
  part('Visor underside', clothGrid(64, 8, (u, v) => {
    const [x, y, z] = bill(u, v);
    return [x, y - thickness, z, .23];
  }, 9, 4));
  const edge = [
    ...Array.from({ length: 16 }, (_, i) => bill(0, i / 16)),
    ...Array.from({ length: 65 }, (_, i) => bill(i / 64, 1)),
    ...Array.from({ length: 16 }, (_, i) => bill(1, (15 - i) / 16))
  ];
  piping('Bound visor edge', edge.map(([x, y, z]) => [x, y - thickness / 2, z]), .00195);
  piping('Hem', Array.from({ length: 193 }, (_, i) => crown(i / 192, 1)), .0015);

  part('Adjustable strap', clothGrid(32, 4, (u, v) => {
    const s = u * 2 - 1;
    return [.046 * s, -.095 + v * .017, -.094 + .012 * s * s, .32];
  }, 4, 1));
  const buckle = new THREE.MeshStandardMaterial({ color: 0xb5afa3, metalness: .87, roughness: .29 });
  part('Strap slider', new THREE.BoxGeometry(.015, .019, .004).rotateY(-.23).translate(.02, -.0865, -.094), buckle);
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
