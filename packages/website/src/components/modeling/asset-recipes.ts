export const playgroundShapeRecipes = {
  vase: `# Profile runs around Z. The inner wall returns to the axis at the floor.
vase = revolve([(0,0),(0.43,0),(0.53,0.14),(0.65,0.56),(0.57,0.9),(0.34,1.26),(0.42,1.64),(0.35,1.64),(0.27,1.26),(0.49,0.88),(0.57,0.56),(0.41,0.14),(0,0.14)],segs=48)
  | mat("terracotta",color=(0.86,0.44,0.22)) | smooth(64)`,
  star: `outline = [(0,0.72),(0.18,0.21),(0.71,0.21),(0.28,-0.12),(0.44,-0.66),(0,-0.34),(-0.44,-0.66),(-0.28,-0.12),(-0.71,0.21),(-0.18,0.21)]
star = extrude2d(outline,-0.08,0.08) | rot(90,0,0) | mat("amber",color=(1,0.78,0.20))`,
  curve: `rail = bezier([(0,0,0),(0.40,0,0.80),(1,-0.30,1.20),(1.60,-0.60,1.00)],segs=28)
curve = sweep(circle2d(0.22,segs=24),rail,scale_end=0.3,up=(0,1,0))
  | mat("sky",color=(0.30,0.70,1)) | smooth(70)`
};
