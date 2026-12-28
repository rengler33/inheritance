import type { MeshBasicMaterial } from 'three'
import { ship } from './ship'

// The axial tube returns its luminous material. Use the same haze uniform as
// the telescope filter, so seams disappear entirely to the unaided eye.
export function spine(core: MeshBasicMaterial) {
  core.defines = { USE_UV: '' }
  core.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      if(haze < .99){
        vec2 cell = vUv * vec2(32., ${(ship.length / 24).toFixed(1)});
        vec2 edge = abs(fract(cell)-.5);
        vec2 aa = fwidth(cell);
        vec2 joint = smoothstep(.47-aa, .49+aa, edge);
        float rail = smoothstep(.406-aa.x,.42+aa.x,edge.x);
        float slit = smoothstep(.41-aa.y,.42+aa.y,edge.y);
        float stud = rail*slit;
        float seam = max(joint.x,joint.y);
        float light = .93+.19*cos(3.14159*edge.x)+.07*cos(6.283*edge.y);
        light += .05*mod(floor(cell.x)+floor(cell.y),2.);
        diffuseColor.rgb *= light-.17*rail-.31*seam+.52*stud;
        diffuseColor.rgb += vec3(.07,.036,.009)*stud;
      }
      `,
    )
  }
}
