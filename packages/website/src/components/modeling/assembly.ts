export const assemblyParts = [
  { name: 'base', label: 'Mounting plate' },
  { name: 'housing', label: 'Cutaway housing' },
  { name: 'impeller', label: 'Impeller disk' },
  { name: 'vanes', label: 'Impeller vanes' },
  { name: 'shaft', label: 'Stepped shaft' },
  { name: 'outlet', label: 'Swept outlet' },
  { name: 'coupling', label: 'Outlet coupling' },
  { name: 'cover', label: 'Lofted cover' },
  { name: 'fasteners', label: 'Mounting fasteners' }
] as const;

export const pumpRecipe = `# Cutaway centrifugal pump. Sculta uses Z up.
bolt_centers = [(-3.42,-2.25,0), (-3.42,2.25,0), (3.42,-2.25,0), (3.42,2.25,0)]
base_profile = rect2d(7.8,5.5,r=0.36) | cut2d(slot2d(1.4,0.42,at=(2.55,-1.57)))
base = extrude2d(base_profile,-0.40,0)
  | cut(cyl(0.17,1.2,segs=24), at=bolt_centers)
  | mat("slate", color=(0.42,0.53,0.60))

# Remove a section of the housing to show the rotor.
housing = pipe(2.14,1.75,0.82,segs=64) | move(-1,0,0.44)
  | cut(box(4.6,2.8,2), at=(-1.2,-2.39,0.5))
  | mat("teal", color=(0.12,0.64,0.64))

impeller = cyl(1.61,0.18,segs=64) | cut(cyl(0.38,0.8,segs=32))
  | move(-1,0,0.25) | mat("bronze", color=(0.62,0.31,0.12))
blade = [(0.51,-0.09),(0.90,-0.20),(1.50,-0.47),(1.59,-0.27),(1.17,0.04),(0.61,0.13)]
vanes = extrude2d(blade,0.31,0.68) | radial(9) | move(-1,0,0)
  | mat("brass", color=(0.94,0.56,0.19))
shaft = revolve([(0,0.12),(0.35,0.12),(0.35,0.43),(0.52,0.43),(0.52,0.63),(0.28,0.74),(0.28,1.19),(0,1.19)],segs=48)
  | move(-1,0,0) | mat("steel", color=(0.62,0.72,0.83))

outlet_path = bezier([(0.62,1.02,0.47),(1.88,1.02,0.39),(2.26,1.02,1.55),(3.16,1.02,1.51)],segs=22)
outlet = sweep(circle2d(0.31,segs=24),outlet_path,scale_end=0.78,up=(0,0,1))
  | mat("copper", color=(0.86,0.41,0.18))
coupling = pipe(0.43,0.21,0.22,segs=32) | rot(0,90,0) | move(3.20,1.02,1.51)
  | mat("steel", color=(0.62,0.72,0.83))

cover = loft([(0,rect2d(1.40,1.55,r=0.19)),(0.24,rect2d(1.40,1.55,r=0.19)),(0.50,rect2d(1.13,1.24,r=0.19))])
  | move(2.47,-0.39,0) | mat("teal", color=(0.12,0.64,0.64))
fasteners = [cyl(0.25,0.17,segs=6,at=(x,y,0.10)) for (x,y,z) in bolt_centers]
  | mat("steel", color=(0.62,0.72,0.83))

assert size_x(base) > 7.7, "Mounting plate is too narrow"
`;
