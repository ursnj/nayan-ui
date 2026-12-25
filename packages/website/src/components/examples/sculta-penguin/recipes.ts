export const heelHeight = 0.024;

function flipper(side: -1 | 1) {
  return `# The shoulder is at the origin. Negative Z points down from the joint.
sections = [(-0.32,0.005,0.006,0.051,0.044),(-0.26,0.035,0.036,0.062,0.029),(-0.16,0.047,0.057,0.054,0.016),(-0.06,0.056,0.069,0.021,0.005),(0.020,0.044,0.049,0,0),(0.045,0.019,0.027,0,0)]
paddle = loft([(z,ellipse2d(rx,ry,at=(${side}*x,y),segs=64)) for (z,rx,ry,x,y) in sections],interp="pchip",steps=5)
  | vcolor(axis=y, ramp=[(-0.10,(0.48,0.54,0.58)),(-0.051,(0.32,0.37,0.40)),(-0.035,(0.17,0.21,0.26)),(0.12,(0.12,0.16,0.20))])
  | smooth(72)
`;
}

export const recipes = {
  body: `# Z up, negative Y forward. The body origin is the pelvis.
# Cubic sections round the silhouette from the belly to the crown.
rings = [(-0.335,0.022,0.046,0.052),(-0.319,0.136,0.113,0.048),(-0.270,0.232,0.179,0.043),(-0.195,0.290,0.225,0.036),(-0.090,0.319,0.253,0.020),(0.024,0.330,0.259,0.012),(0.127,0.312,0.249,0.008),(0.221,0.279,0.218,0.012),(0.315,0.246,0.193,0.016),(0.405,0.234,0.187,0.012),(0.488,0.230,0.188,0.007),(0.562,0.214,0.171,0.016),(0.622,0.182,0.141,0.034),(0.671,0.134,0.106,0.058),(0.705,0.077,0.068,0.075),(0.714,0.045,0.043,0.079),(0.72,0.006,0.006,0.082)]
plumage = loft([(z,ellipse2d(rx,ry,at=(0,y),segs=112)) for (z,rx,ry,y) in rings],interp="pchip",steps=4)
  | vcolor(axis=y, ramp=[(-0.28,(0.95,0.97,0.97)),(-0.179,(0.88,0.92,0.93)),(-0.153,(0.78,0.84,0.87)),(-0.133,(0.15,0.19,0.23)),(0.30,(0.10,0.13,0.17))])
  | smooth(74)

brows = [tube(bezier([(s*0.031,-0.158,0.543),(s*0.058,-0.168,0.581),(s*0.105,-0.153,0.573),(s*0.134,-0.127,0.533)],segs=24),r=0.012) for s in [-1,1]]
  | mat("slate",color=(0.21,0.25,0.29)) | smooth(70)

# The upper bill stays attached to the head. The lower bill has its own hinge.
upper_bill = loft([(0,ellipse2d(0.085,0.029,at=(0,0.011))),(0.044,ellipse2d(0.073,0.025,at=(0,0.011))),(0.105,ellipse2d(0.043,0.017,at=(0,0.008))),(0.151,ellipse2d(0.009,0.007,at=(0,-0.005)))],interp="pchip",steps=5)
  | rot(90,0,0) | move(0,-0.158,0.417) | mat("ochre",color=(0.90,0.58,0.25)) | smooth(74)
tail = loft([(0,ellipse2d(0.100,0.067)),(0.075,ellipse2d(0.081,0.042)),(0.155,ellipse2d(0.030,0.013))],interp="pchip",steps=5)
  | rot(-108,0,0) | move(0,0.208,-0.189) | mat("slate",color=(0.17,0.21,0.26)) | smooth(74)
`,
  eye: `# One eye at its center so the same mesh can turn left and right.
sclera = sphere(1,segs=44,rings=28) | scale(0.052,0.034,0.056)
  | mat("porcelain",color=(0.91,0.95,0.96)) | smooth(70)
iris = sphere(1,segs=32,rings=20) | scale(0.028,0.016,0.035) | move(0,-0.029,-0.002)
  | mat("ice",color=(0.31,0.56,0.70)) | smooth(70)
pupil = sphere(1,segs=24,rings=16) | scale(0.016,0.012,0.024) | move(0,-0.040,-0.002)
  | mat("ink",color=(0.09,0.11,0.15)) | smooth(70)
glint = sphere(0.009,segs=16,rings=12,at=(-0.009,-0.049,0.010))
  | mat("snow",color=(0.98,1.0,1.0))
`,
  eyelid: `# A tapered seam that follows the eye as the lids close.
crease = sweep(ellipse2d(0.005,0.004,segs=16),bezier([(-0.048,0,0.006),(-0.026,-0.018,-0.011),(0.021,-0.018,-0.011),(0.048,0,0.006)],segs=20))
  | mat("slate",color=(0.16,0.20,0.24)) | smooth(72)
`,
  lowerBill: `# The hinge is at the origin. The bill extends forward along negative Y.
bill = loft([(0,ellipse2d(0.075,0.019)),(0.051,ellipse2d(0.067,0.017)),(0.105,ellipse2d(0.036,0.014)),(0.138,ellipse2d(0.009,0.006))],interp="pchip",steps=5)
  | rot(90,0,0) | mat("umber",color=(0.72,0.39,0.17)) | smooth(74)
`,
  mouth: `# The lining and tongue are attached to the lower bill.
lining = sphere(1,segs=28,rings=18) | scale(0.055,0.054,0.017) | move(0,-0.060,0.013)
  | mat("throat",color=(0.24,0.12,0.14)) | smooth(70)
tongue = sphere(1,segs=24,rings=16) | scale(0.027,0.044,0.010) | move(0,-0.076,0.023)
  | mat("rose",color=(0.70,0.30,0.34)) | smooth(70)
`,
  flipperL: flipper(-1),
  flipperR: flipper(1),
  foot: `# A compact heel supports a low web with three splayed toes.
web = [(-0.033,0.023),(-0.049,-0.022),(-0.064,-0.091),(-0.076,-0.136),(-0.065,-0.156),(-0.053,-0.151),(-0.031,-0.137),(-0.013,-0.166),(-0.003,-0.180),(0.011,-0.179),(0.023,-0.157),(0.033,-0.139),(0.054,-0.156),(0.068,-0.148),(0.077,-0.132),(0.061,-0.083),(0.046,-0.021),(0.032,0.024)] | fillet2d(0.006,segs=5)
foot = loft([(0,[(x*0.9,y*0.96) for (x,y) in web]),(0.009,web),(0.020,[(x*0.93,y*0.97) for (x,y) in web]),(0.028,[(x*0.71,y*0.76) for (x,y) in web]),(0.033,[(x*0.52,y*0.5) for (x,y) in web])],interp="pchip",steps=5)
  | vcolor(axis=y, ramp=[(-0.18,(0.73,0.49,0.30)),(-0.076,(0.62,0.42,0.29)),(0.024,(0.44,0.34,0.28))]) | smooth(70)
claws = [loft([(0,ellipse2d(0.008,0.004)),(0.010,ellipse2d(0.006,0.004)),(0.018,ellipse2d(0.0015,0.0015,at=(0,-0.004)))],interp="pchip",steps=3) | rot(90,0,a) | move(x,y,0.011) for (x,y,a) in [(-0.058,-0.141,-15),(0.004,-0.164,0),(0.059,-0.143,15)]]
  | mat("horn",color=(0.35,0.28,0.23)) | smooth(65)
`,
  leg: `# A short tarsus broadens toward the feathered hock at the body.
ankle = loft([(0,ellipse2d(0.37,0.36)),(0.18,ellipse2d(0.32,0.33)),(0.42,ellipse2d(0.29,0.31)),(0.66,ellipse2d(0.35,0.37)),(0.86,ellipse2d(0.45,0.43)),(1,ellipse2d(0.39,0.39))],interp="pchip",steps=5)
  | vcolor(axis=z,ramp=[(0,(0.45,0.34,0.28)),(0.32,(0.46,0.36,0.31)),(0.63,(0.23,0.25,0.27)),(1,(0.14,0.18,0.22))]) | smooth(70)
`
};

export type PenguinPart = keyof typeof recipes;

export const penguinParts: { part: PenguinPart; label: string }[] = [
  { part: 'body', label: 'Plumage and upper beak' },
  { part: 'eye', label: 'Eyes' },
  { part: 'eyelid', label: 'Eyelids' },
  { part: 'lowerBill', label: 'Lower beak' },
  { part: 'mouth', label: 'Mouth and tongue' },
  { part: 'flipperL', label: 'Left flipper' },
  { part: 'flipperR', label: 'Right flipper' },
  { part: 'foot', label: 'Feet' },
  { part: 'leg', label: 'Legs' }
];
