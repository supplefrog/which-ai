// The pavilion is drawn in metres. The print, fallback and live renderer share this mesh.
export type Point = [number, number, number];
export type Face = {
  points: Point[];
  normal: Point;
  material: number;
  wing: number;
  travel: Point;
  slot?: number;
};
export const angles = [0.57, 2.64, 4.65];
export const pigments = ["#cfac84", "#b35c34", "#4e3e32", "#d4a466", "#ba9673", "#48392d"];
const still: Point = [0, 0, 0];
const tau = Math.PI * 2;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const turnDistance = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));
export function nearestChamber(angle: number) {
  return angles.reduce(
    (best, n, i) =>
      Math.abs(turnDistance(angle, n)) < Math.abs(turnDistance(angle, angles[best])) ? i : best,
    0,
  );
}

function buildPavilion() {
  const faces: Face[] = [];
  function face(points: Point[], normal: Point, material: number, wing = -1, travel = still) {
    faces.push({ points, normal, material, wing, travel });
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    material = 0,
    wing = -1,
    travel = still,
  ) {
    const X = x + w,
      Y = y + h,
      Z = z + d;
    face(
      [
        [x, y, Z],
        [X, y, Z],
        [X, Y, Z],
        [x, Y, Z],
      ],
      [0, 0, 1],
      material,
      wing,
      travel,
    );
    face(
      [
        [X, y, z],
        [x, y, z],
        [x, Y, z],
        [X, Y, z],
      ],
      [0, 0, -1],
      material,
      wing,
      travel,
    );
    face(
      [
        [X, y, Z],
        [X, y, z],
        [X, Y, z],
        [X, Y, Z],
      ],
      [1, 0, 0],
      material,
      wing,
      travel,
    );
    face(
      [
        [x, y, z],
        [x, y, Z],
        [x, Y, Z],
        [x, Y, z],
      ],
      [-1, 0, 0],
      material,
      wing,
      travel,
    );
    face(
      [
        [x, Y, Z],
        [X, Y, Z],
        [X, Y, z],
        [x, Y, z],
      ],
      [0, 1, 0],
      material,
      wing,
      travel,
    );
    face(
      [
        [x, y, z],
        [X, y, z],
        [X, y, Z],
        [x, y, Z],
      ],
      [0, -1, 0],
      material,
      wing,
      travel,
    );
  }
  // Broad shallow stylobate and two stair flights give the tower a human scale.
  block(-2.72, 0, -1.95, 5.61, 0.15, 4.11, 4);
  block(-2.54, 0.15, -1.78, 5.22, 0.18, 3.75);
  block(-2.43, 0.33, -1.64, 4.95, 0.27, 3.37);
  for (let i = 0; i < 7; i++) block(-2.46, 0, 1.61 + i * 0.14, 2.41, 0.6 - i * 0.079, 0.16, 4);
  // Two load-bearing planes separated by a passable, shadowed ground chamber.
  block(-1.97, 0.6, -0.96, 0.66, 2.04, 2.04);
  block(0.74, 0.6, -1.2, 0.53, 2.08, 2.38, 4);
  block(-1.34, 0.6, -1.22, 2.35, 1.79, 0.31, 1);
  block(-2.3, 2.42, -1.19, 4.08, 0.46, 2.56);
  block(-2.36, 2.88, -0.9, 3.34, 0.075, 2.35, 1);
  // Cast concrete screen with a bored oculus, including its deep cylindrical reveal.
  const cx = -0.35,
    cy = 4.47,
    half = 1.54,
    radius = 1.025,
    front = 0.77,
    rear = -0.14;
  const round = (a: number, r: number, z: number): Point => [
    cx + r * Math.cos(a),
    cy + r * Math.sin(a),
    z,
  ];
  const edge = (a: number, z: number) =>
    round(a, half / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), z);
  for (let i = 0; i < 88; i++) {
    const a = (i * tau) / 88,
      b = ((i + 1) * tau) / 88,
      mid = (a + b) / 2;
    face(
      [edge(a, front), edge(b, front), round(b, radius, front), round(a, radius, front)],
      [0, 0, 1],
      0,
    );
    face([edge(b, rear), edge(a, rear), round(a, radius, rear), round(b, radius, rear)], [0, 0, -1], 0);
    face(
      [round(a, radius, front), round(b, radius, front), round(b, radius, rear), round(a, radius, rear)],
      [-Math.cos(mid), -Math.sin(mid), 0],
      0,
    );
  }
  const L = cx - half,
    R = cx + half,
    B = cy - half,
    T = cy + half;
  face(
    [
      [L, T, front],
      [R, T, front],
      [R, T, rear],
      [L, T, rear],
    ],
    [0, 1, 0],
    0,
  );
  face(
    [
      [R, B, front],
      [R, B, rear],
      [R, T, rear],
      [R, T, front],
    ],
    [1, 0, 0],
    0,
  );
  face(
    [
      [L, B, rear],
      [L, B, front],
      [L, T, front],
      [L, T, rear],
    ],
    [-1, 0, 0],
    0,
  );
  face(
    [
      [L, B, rear],
      [R, B, rear],
      [R, B, front],
      [L, B, front],
    ],
    [0, -1, 0],
    0,
  );
  // Oxide service spine and its offset fins catch raking light.
  block(0.89, 0.6, -1.56, 1.06, 4.62, 1.5, 1);
  block(1.95, 0.6, -1.5, 0.19, 4.94, 1.47, 1);
  for (let i = 0; i < 12; i++) block(2.14, 0.68, -1.48 + i * 0.119, 0.048, 4.8, 0.03, 1);
  block(-1.99, 0.6, -1.52, 0.36, 2.77, 0.46, 4);
  // Archive trays slide along their own world-space axes.
  block(-1.27, 2.04, 0.12, 2.67, 0.24, 1.27, 2, 0, [0, 0, 0.84]);
  block(-1.24, 2.12, 1.394, 2.62, 0.066, 0.026, 3, 0, [0, 0, 0.84]);
  block(-0.12, 3.37, -1.78, 2.35, 0.37, 1.11, 1, 1, [0, 0, -0.81]);
  block(-0.09, 3.46, -1.8, 2.29, 0.07, 0.026, 3, 1, [0, 0, -0.81]);
  block(-2.12, 0.99, -1.24, 0.66, 0.38, 2.21, 2, 2, [-0.77, 0, 0]);
  block(-2.14, 1.15, -1.21, 0.025, 0.07, 2.15, 3, 2, [-0.77, 0, 0]);
  // Hinge a brass folio to each tray. Its free edge rises as the tray clears the wall.
  face(
    [
      [-1.21, 2.285, 1.39],
      [1.32, 2.285, 1.39],
      [1.32, 2.285, 0.81],
      [-1.21, 2.285, 0.81],
    ],
    [0, 1, 0],
    6,
    0,
    [0, 0, 0.84],
  );
  face(
    [
      [2.16, 3.745, -1.76],
      [-0.05, 3.745, -1.76],
      [-0.05, 3.745, -1.18],
      [2.16, 3.745, -1.18],
    ],
    [0, 1, 0],
    6,
    1,
    [0, 0, -0.81],
  );
  face(
    [
      [-2.1, 1.375, -1.16],
      [-2.1, 1.375, 0.9],
      [-1.52, 1.375, 0.9],
      [-1.52, 1.375, -1.16],
    ],
    [0, 1, 0],
    6,
    2,
    [-0.77, 0, 0],
  );
  // Each inscription sleeves a fresh bronze facet onto its chamber's sliding plate.
  for (let i = 0; i < 9; i++) {
    const start = faces.length;
    block(-1.21 + i * 0.284, 2.042, 1.426, 0.25, 0.076, 0.028, 3, 0, [0, 0, 0.84]);
    block(-0.07 + i * 0.251, 3.56, -1.834, 0.22, 0.085, 0.034, 3, 1, [0, 0, -0.81]);
    block(-2.176, 1.024, -1.16 + i * 0.23, 0.034, 0.094, 0.19, 3, 2, [-0.77, 0, 0]);
    for (let j = start; j < faces.length; j++) faces[j].slot = i;
  }
  // Open grating in the passage, door recess and narrow steel rails.
  for (let i = 0; i < 10; i++) block(-1.29 + i * 0.21, 0.61, -0.875, 0.047, 1.47, 0.094, 2);
  for (let i = 0; i < 9; i++) block(2.135, 0.6, 1.26 - i * 0.225, 0.56, 0.13 * (i + 1), 0.226, 4);
  block(2.135, 0.6, -1.25, 0.56, 1.17, 0.712, 4);
  block(2.192, 1.77, -1.21, 0.024, 1.15, 0.56, 2);
  block(2.216, 1.77, -1.19, 0.018, 1.08, 0.5, 1);
  block(2.234, 2.21, -0.8, 0.024, 0.13, 0.018, 3);
  for (let i = 0; i < 5; i++) block(-2.27 + i * 0.35, 2.95, 1.37, 0.024, 0.32, 0.024, 2);
  block(-2.27, 3.25, 1.37, 1.43, 0.027, 0.024, 2);
  return faces;
}
export const pavilion = buildPavilion();

export function camera(width: number, height: number, angle: number) {
  const narrow = width < 700;
  const low = height < 650 && width >= 700;
  const pitch = 0.27;
  const scale = narrow
    ? Math.min(width * 0.165, height * 0.061)
    : Math.min(width * 0.0805, height * (low ? 0.093 : 0.105));
  const right: Point = [Math.cos(angle), 0, -Math.sin(angle)];
  const depth: Point = [
    Math.sin(angle) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(angle) * Math.cos(pitch),
  ];
  const up: Point = [
    -Math.sin(angle) * Math.sin(pitch),
    Math.cos(pitch),
    -Math.cos(angle) * Math.sin(pitch),
  ];
  return {
    right,
    up,
    depth,
    scale,
    x: width * (narrow ? 0.52 : 0.575),
    y: narrow ? height * 0.583 : height * 0.792,
  };
}
export function dot(a: Point, b: Point) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// The same view/light projection is used for the shadow pass and the colour pass.
const vertexSource = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPoint;
layout(location=1) in vec3 aNormal;
layout(location=2) in float aMaterial;
layout(location=3) in float aWing;
layout(location=4) in vec3 aTravel;
layout(location=5) in float aSlot;
uniform vec3 uCounts;
uniform vec3 uOpen;
uniform vec3 uRight, uUp, uDepth;
uniform vec4 uFrame;
uniform bool uShadow;
out vec3 p, n, shadeCoord;
flat out int material;
out vec2 plateUV;
out float opening;
const vec3 sun = normalize(vec3(-.84,1.30,1.02));
const vec3 lr = normalize(vec3(sun.z,0.,-sun.x));
const vec3 lu = cross(sun,lr);
void main(){
  if(aSlot>=0. && aSlot>=uCounts[int(max(0.,aWing))]){gl_Position=vec4(2.,2.,2.,1.);return;}
  opening = aWing < -.5 ? 0. : uOpen[int(aWing+.5)];
  p = aPoint + aTravel * opening;
  n = aNormal; material = int(aMaterial + .5);
  plateUV=vec2(0.);
  if(material==6){
    int chamber=int(aWing+.5);
    vec3 inward=chamber==0?vec3(0,0,-1):(chamber==1?vec3(0,0,1):vec3(1,0,0));
    vec2 stamp=chamber==0?vec2((aPoint.x+1.21)/2.53,(1.39-aPoint.z)/.58):
      (chamber==1?vec2((2.16-aPoint.x)/2.21,(aPoint.z+1.76)/.58):vec2((aPoint.z+1.16)/2.06,(aPoint.x+2.1)/.58));
    float hinge=.63*opening,span=stamp.y*.58;
    p+=inward*span*(cos(hinge)-1.)+vec3(0,span*sin(hinge),0);
    n=vec3(0,cos(hinge),0)-inward*sin(hinge);
    plateUV=vec2(stamp.x,(float(chamber)+.01+.98*(1.-stamp.y))/3.);
  }
  vec3 lightP = vec3(dot(p,lr)/8.,dot(p-vec3(0,2.5,0),lu)/8.,-dot(p,sun)/16.);
  shadeCoord = lightP*.5+.5;
  if(uShadow) gl_Position=vec4(lightP,1.);
  else gl_Position=vec4(dot(p,uRight)*uFrame.x+uFrame.z,dot(p,uUp)*uFrame.y+uFrame.w,-dot(p,uDepth)/32.,1.);
}`;

const fragmentSource = `#version 300 es
precision highp float;
in vec3 p,n,shadeCoord;
flat in int material;
in vec2 plateUV;
in float opening;
uniform sampler2D uTexture, uDepthMap, uEtch;
uniform vec3 uViewport;
uniform vec3 uPigment[6];
uniform bool uShadow;
out vec4 colour;
const vec3 sun=normalize(vec3(-.84,1.30,1.02));
float visibility(){
  float bias=max(.00046,.00155*(1.-dot(sun,n)));
  float sum=0.;
  vec2 center=clamp(shadeCoord.xy,0.,1.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    float penumbra=.0011+clamp(shadeCoord.z-texture(uDepthMap,center).r,0.,.22)*.017;
    vec2 offset=vec2(float(i),float(j))*penumbra;
    sum+=smoothstep(-.0009,.0009,texture(uDepthMap,center+offset).r-(shadeCoord.z-bias));
  }
  return sum/9.;
}
void main(){
  if(uShadow){colour=vec4(1.);return;}
  float lit=visibility();
  if(material==5){
    vec2 q=p.xz/vec2(3.3,2.8);
    float contact=.18*exp(-dot(q,q)*1.9);
    vec2 screen=gl_FragCoord.xy/uViewport.xy;
    float roomForText=uViewport.z>.5 ? smoothstep(.34,.415,screen.y) :
      smoothstep(.24,.39,screen.x)*(1.-smoothstep(.73,.88,screen.x));
    float opacity=clamp((1.-lit)*.49+contact,0.,.67)*mix(.36,1.,roomForText);
    if(opacity<.005)discard;
    colour=vec4(.23,.17,.12,opacity);return;
  }
  vec3 an=abs(n);
  vec2 uv=an.y>.75 ? p.xz : (an.z>.75 ? p.xy : p.zy);
  vec4 textureA=texture(uTexture,uv*.39);
  vec4 fine=texture(uTexture,uv*1.55+.28);
  vec3 pigment=uPigment[min(material,5)];
  if(material==6) pigment=texture(uEtch,plateUV).rgb;
  float weather=(textureA.r-.5)*.20+(textureA.g-.5)*.19+(fine.g-.5)*.12;
  if(material==0 || material==4){
    weather+=(texture(uTexture,uv*vec2(.23,1.8)).r-.5)*.07;
    if(an.y<.1 && max(an.x,an.z)>.99){
      vec2 panel=(uv+vec2(.14,.19))/vec2(1.15,.77);
      vec2 d=(.5-abs(fract(panel)-.5))*vec2(1.15,.77);
      weather-=.105*(1.-smoothstep(.001,.009,min(d.x,d.y)));
      vec2 hole=(fract(panel)-vec2(.17,.23))*vec2(1.15,.77);
      float r=length(hole);
      weather-=.51*(1.-smoothstep(.012,.020,r));
      weather+=.18*(1.-smoothstep(.003,.010,abs(length(hole+vec2(.002,.004))-.019)));
    }
  }else if(material==1){
    weather+=(texture(uTexture,uv*vec2(2.1,.19)).r-.5)*.32;
    pigment=mix(pigment,vec3(.35,.20,.12),smoothstep(.58,.88,textureA.r)*.58);
  }else if(material==3){pigment*=.84+opening*.25;}
  float diffuse=max(0.,dot(n,sun));
  float bounce=.37+max(0.,n.y)*.075+max(0.,n.z)*.085;
  float light=bounce+lit*diffuse*.86;
  vec3 rgb=pigment*(1.+weather)*light;
  rgb=mix(rgb,vec3(.205,.12,.075),.09*(1.-lit));
  // A polished reading surface reflects the sky even inside the shaded recess.
  if(material==6) rgb=pigment*(1.+weather*.32)*max(light,.84+.09*opening);
  colour=vec4(rgb,1.);
}`;

function grain() {
  const size = 256;
  let seed = 5309;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const grids = [4, 8, 16, 32, 64].map((n) => ({
    n,
    data: Float32Array.from({ length: n * n }, random),
  }));
  const data = new Uint8Array(size * size * 4);
  function sample(x: number, y: number, grid: (typeof grids)[number]) {
    const { n, data: values } = grid,
      u = (x * n) / size,
      v = (y * n) / size;
    const a = Math.floor(u),
      b = Math.floor(v);
    let fx = u - a,
      fy = v - b;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const at = (i: number, j: number) => values[(j % n) * n + (i % n)];
    return (
      (at(a, b) * (1 - fx) + at(a + 1, b) * fx) * (1 - fy) +
      (at(a, b + 1) * (1 - fx) + at(a + 1, b + 1) * fx) * fy
    );
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4,
        mote = random();
      const coarse = grids.reduce(
        (v, g, k) => v + sample(x, y, g) * [0.48, 0.25, 0.15, 0.08, 0.04][k],
        0,
      );
      data[i] = clamp((coarse - 0.5) * 1.8 + 0.5, 0, 1) * 255;
      data[i + 1] = (mote < 0.04 ? mote * 0.4 : 0.25 + mote * 0.75) * 255;
      data[i + 2] = 0;
      data[i + 3] = 255;
    }
  return data;
}

export function createPavilionRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  const shaders: WebGLShader[] = [];
  const buffers: WebGLBuffer[] = [];
  const textures: WebGLTexture[] = [];
  const shadow = gl.createFramebuffer();
  function dispose() {
    for (const s of shaders) gl!.deleteShader(s);
    for (const b of buffers) gl!.deleteBuffer(b);
    for (const t of textures) gl!.deleteTexture(t);
    gl!.deleteFramebuffer(shadow);
    gl!.deleteProgram(program);
  }
  try {
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, vertexSource],
      [gl.FRAGMENT_SHADER, fragmentSource],
    ] as const) {
      const shader = gl.createShader(kind);
      if (!shader) throw Error("Shader unavailable");
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader) ?? "Shader compilation failed");
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error("Pavilion program unavailable");
    gl.useProgram(program);
    const data: number[] = [];
    const floor: Face = {
      points: [
        [-48, -0.014, -48],
        [-48, -0.014, 48],
        [48, -0.014, 48],
        [48, -0.014, -48],
      ],
      normal: [0, 1, 0],
      material: 5,
      wing: -1,
      travel: still,
    };
    for (const f of [...pavilion, floor]) {
      for (const index of [0, 1, 2, 0, 2, 3])
        data.push(...f.points[index], ...f.normal, f.material, f.wing, ...f.travel, f.slot ?? -1);
    }
    const buffer = gl.createBuffer();
    if (!buffer) throw Error("Mesh unavailable");
    buffers.push(buffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    for (const [i, n, offset] of [
      [0, 3, 0],
      [1, 3, 3],
      [2, 1, 6],
      [3, 1, 7],
      [4, 3, 8],
      [5, 1, 11],
    ]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, offset * 4);
    }
    const uniforms = Object.fromEntries(
      [
        "uEtch",
        "uViewport",
        "uCounts",
        "uOpen",
        "uRight",
        "uUp",
        "uDepth",
        "uFrame",
        "uShadow",
        "uTexture",
        "uDepthMap",
        "uPigment",
      ].map((k) => [k, gl.getUniformLocation(program, k)]),
    );
    gl.uniform3fv(
      uniforms.uPigment,
      new Float32Array(
        pigments.flatMap((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)),
      ),
    );
    const surface = gl.createTexture(),
      depthMap = gl.createTexture();
    if (!surface || !depthMap || !shadow) throw Error("Texture unavailable");
    textures.push(surface, depthMap);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, surface);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(uniforms.uTexture, 0);
    gl.uniform1i(uniforms.uDepthMap, 1);
    const folio = gl.createTexture();
    if (!folio) throw Error("Folio texture unavailable");
    textures.push(folio);
    gl.uniform1i(uniforms.uEtch, 2);
    const lettering = document.createElement("canvas");
    lettering.width = 768;
    lettering.height = 480;
    const ink = lettering.getContext("2d");
    let lastText: readonly string[] | undefined;
    function engrave(lines: readonly string[]) {
      if (!gl || !ink || lastText === lines) return;
      lastText = lines;
      for (let i = 0; i < 3; i++) {
        const top = i * 160;
        ink.fillStyle = "#dcaf79";
        ink.fillRect(0, top, 768, 160);
        ink.fillStyle = "#34241b";
        ink.font = "bold 20px Arial";
        ink.fillText(["I    OCULUS", "II    PASSAGE", "III    VAULT"][i], 20, top + 28);
        ink.fillRect(20, top + 38, 728, 2);
        ink.font = "26px Georgia";
        const words = lines[i].trim().slice(0, 240).split(/\s+/);
        let line = "",
          row = 0;
        for (const word of words) {
          if (line && ink.measureText(line + " " + word).width > 721) {
            ink.fillText(line, 20, top + 74 + row * 31, 726);
            row++;
            line = "";
          }
          if (row > 2) break;
          line = line ? line + " " + word : word;
        }
        if (row < 3 && line) ink.fillText(line, 20, top + 74 + row * 31, 726);
      }
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, folio);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lettering);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    gl.activeTexture(gl.TEXTURE1);
    const shadowSize = 1536;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, depthMap);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.DEPTH_COMPONENT24,
      shadowSize,
      shadowSize,
      0,
      gl.DEPTH_COMPONENT,
      gl.UNSIGNED_INT,
      null,
    );
    for (const which of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, which, gl.NEAREST);
    for (const which of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, which, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadow);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthMap, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error("Shadow map unavailable");
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const count = data.length / 12;
    gl.enable(gl.DEPTH_TEST);
    let lastOpening = "";
    function draw(
      w: number,
      h: number,
      angle: number,
      opened: Point,
      counts: Point,
      lines: readonly string[],
    ) {
      if (!gl || gl.isContextLost()) return;
      engrave(lines);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const bw = Math.round(w * dpr),
        bh = Math.round(h * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      const view = camera(w, h, angle);
      gl.uniform3fv(uniforms.uOpen, opened);
      gl.uniform3fv(uniforms.uCounts, counts);
      const key = opened.map((n) => n.toFixed(4)).join("/") + ":" + counts.join("/");
      if (key !== lastOpening) {
        lastOpening = key;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadow);
        gl.viewport(0, 0, shadowSize, shadowSize);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniform1i(uniforms.uShadow, 1);
        gl.drawArrays(gl.TRIANGLES, 0, count - 6);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, depthMap);
      gl.viewport(0, 0, bw, bh);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(uniforms.uViewport, bw, bh, w < 700 ? 1 : 0);
      gl.uniform1i(uniforms.uShadow, 0);
      gl.uniform3fv(uniforms.uRight, view.right);
      gl.uniform3fv(uniforms.uUp, view.up);
      gl.uniform3fv(uniforms.uDepth, view.depth);
      gl.uniform4f(
        uniforms.uFrame,
        (2 * view.scale) / w,
        (2 * view.scale) / h,
        (2 * view.x) / w - 1,
        1 - (2 * view.y) / h,
      );
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    return { draw, dispose };
  } catch {
    dispose();
    return null;
  }
}
