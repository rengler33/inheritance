import { fountain, monument, rose } from './ship'
import { air } from './sky'
import * as T from 'three'

const loader = new T.TextureLoader()
function surface(name: string) {
  function load(channel: string) {
    const tex = loader.load(
      import.meta.env.BASE_URL +
        'materials/' +
        name +
        '_' +
        channel +
        '_1k.jpg',
    )
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = 4
    if (channel === 'diff') tex.colorSpace = T.SRGBColorSpace
    return tex
  }
  return new T.MeshStandardMaterial({
    map: load('diff'),
    normalMap: load('nor_gl'),
    roughnessMap: load('rough'),
    normalScale: new T.Vector2(0.55, 0.55),
    roughness: 0.95,
  })
}

// Use metre-based UVs so changing a panel's proportions doesn't stretch the grain.
export function castConcrete() {
  const wall = surface('concrete')
  wall.color.setScalar(2.4)
  wall.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 pour;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vec3 extent = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec2 size = abs(normal.x)>.5 ? extent.zy : abs(normal.y)>.5 ? extent.xz : extent.xy;
      vMapUv = uv * size / 4. + fract(instanceMatrix[3].xz * .137);
      vNormalMapUv=vMapUv;
      vRoughnessMapUv=vMapUv;
      pour = vec3(uv*size, 1.-abs(normal.y));
    `,
      )
    // Generations of condensation: runoff below every edge, grime at the
    // foot of each wall and the lift lines of the original formwork.
    shader.fragmentShader =
      'varying vec3 pour;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      {
      vec3 p = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
      float streak = texture2D(weather,vec2(dot(p.xz,vec2(.043,.037)),p.y*.0031)).r;
      float near = 1.-smoothstep(120.,520.,length(vViewPosition));
      float row = pour.y/3.;
      float width = fwidth(row);
      float joint = smoothstep(.49-width,.497,abs(fract(row)-.5))*(1.-smoothstep(.1,.5,width));
      diffuseColor.rgb *= (1.-.17*smoothstep(.5,.72,streak)*pour.z*near)*(1.-.13*joint*pour.z);
      diffuseColor.rgb *= mix(.84,1.,smoothstep(0.,1.4,pour.y)+1.-pour.z);
      }
    `,
      )
  }
  return wall
}
export function promenade() {
  const paving = surface('concrete_pavement')
  paving.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vMapUv=position.xy / 2.4;
      vNormalMapUv=vMapUv;
      vRoughnessMapUv=vMapUv;
    `,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      vec3 p = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
      float edgedist = abs(p.x) - 44.;
      float inset = abs(edgedist-1.15);
      float seam = min(abs(inset-.16),abs(inset-.24));
      float width = max(fwidth(inset),.001);
      float band = (1.-smoothstep(.014,.014+width,seam)) * (1.-smoothstep(.02,.15,width));
      float border = 1.-smoothstep(.8,1.,edgedist);
      float bed = (p.x<0. && p.z>-52. && p.z<66.)?57.15:59.45;
      float shade = smoothstep(-.5,1.5,bed-abs(p.x));
      vec2 road=abs(p.x)>44. ? vec2(abs(p.x)-51.,p.z) : vec2(p.z-(p.z<0.?-110.:100.),p.x);
      float joint=abs(mod(road.y+3.,6.)-3.);
      float line=1.-smoothstep(.022,.022+fwidth(road.y),joint);
      float gutter=abs(abs(road.x)-3.6);
      float edge=1.-smoothstep(.1,.1+fwidth(road.x),gutter);
      // Blend the grating into its average coverage below pixel resolution.
      float span=max(.001,fwidth(road.y)*5.);
      float slot=abs(fract(road.y*5.+.2)-.5);
      float grate=smoothstep(.3-.5*span,.3+.5*span,slot);
      float breaks=mix(grate,.4,smoothstep(.25,.8,span));
      diffuseColor.rgb*=1.-line*.31/(1.+4.*fwidth(road.y));
      diffuseColor.rgb*=1.-edge*(.4+.23*breaks)/(1.+3.*fwidth(road.x));
      diffuseColor.rgb*=mix(1.,.76,smoothstep(3.6,3.7,abs(road.x)));
      if (abs(p.x)>44.) {
        vec2 lamp=vec2(abs(p.x)-59.,mod(p.z+18.,36.)-18.);
        float pool=exp(-dot(lamp,lamp)*.018)*step(abs(p.z),302.);
        totalEmissiveRadiance+=night*(diffuseColor.rgb*vec3(1.2,.62,.24)*pool+diffuseColor.rgb*vec3(1.8,.85,.25)*exp(-edgedist));
        diffuseColor.rgb *= mix(.32,1.,shade) * mix(1.,.46,border);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.28,.09),band);
      }
    `,
    )
  }
  return paving
}

// Dressed stone for the capital. Boxes get staggered courses and drums get
// flutes, both sized in metres. Runoff stains, darkened joints and a warm wash
// from the court lamps at night keep large walls from reading as flat colour.
export function masonry(fluted: boolean) {
  const wall = surface('concrete')
  const grain = wall.map
  wall.map = null
  wall.normalScale.setScalar(0.3)
  wall.roughness = 1.08
  wall.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: grain }
    shader.vertexShader =
      'varying vec4 course;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vec3 extent = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec2 size = abs(normal.x)>.5 ? extent.zy : abs(normal.y)>.5 ? extent.xz : extent.xy;
      course = vec4(uv*size, uv.x, 1.-abs(normal.y));
      vNormalMapUv = uv*size/4. + fract(instanceMatrix[3].xz*.137);
      vRoughnessMapUv = vNormalMapUv;
    `,
      )
    shader.fragmentShader =
      'varying vec4 course; uniform sampler2D grain;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      {
      vec3 p = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
      float fine = texture2D(grain,vNormalMapUv).g;
      diffuseColor.rgb *= .74+.52*fine;
      ${
        fluted
          ? `
      float turn = course.z*22.;
      float soft = 1.-smoothstep(.15,.6,fwidth(turn));
      float flute = abs(sin(turn*3.14159));
      diffuseColor.rgb *= mix(1.,.7+.36*flute,soft*course.w*step(2.,course.y+2.*(1.-course.w)));
      `
          : `
      vec2 cell = vec2(course.x/2.4+.5*mod(floor(course.y/1.2),2.),course.y/1.2);
      vec2 width = fwidth(cell);
      float soft = 1.-smoothstep(.1,.5,max(width.x,width.y));
      vec2 seam = smoothstep(vec2(.488,.476)-width,vec2(.496,.492),abs(fract(cell)-.5));
      float tone = fract(sin(dot(floor(cell),vec2(12.9,78.2)))*43758.5);
      diffuseColor.rgb *= mix(1.,.93+.13*tone,soft)*(1.-.3*max(seam.x,seam.y)*soft*course.w);
      `
      }
      // Rain never falls here, but condensation leaves the same vertical marks.
      float streak = texture2D(weather,vec2(dot(p.xz,vec2(.043,.037)),p.y*.0031)).r;
      float near = 1.-smoothstep(120.,520.,length(vViewPosition));
      diffuseColor.rgb *= 1.-.2*smoothstep(.5,.72,streak)*course.w*near;
      diffuseColor.rgb *= mix(.8,1.,smoothstep(0.,1.6,course.y)+1.-course.w);
      float along = -5200.-p.z;
      float court = 33.+6.*clamp((along-140.)/12.,0.,1.)+7.*clamp((along-400.)/14.,0.,1.)+12.*clamp((along-640.)/36.,0.,1.);
      float rise = p.y-court;
      float wash = exp(-max(rise,0.)*.075)*step(-1.5,rise)*step(-12.,along)*(1.-smoothstep(62.,96.,abs(p.x)));
      totalEmissiveRadiance += night*diffuseColor.rgb*vec3(1.,.66,.36)*.5*wash*(.35+.65*course.w);
      }
    `,
      )
  }
  return wall
}

// Large stone slabs for the capital courts, set out in ship coordinates so
// separate panels of paving share one continuous pattern.
export function plaza() {
  const paving = surface('concrete_pavement')
  paving.color.set(0xf4efe6).multiplyScalar(1.3)
  paving.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vMapUv=(modelMatrix*vec4(position,1.)).xz/2.7;
      vNormalMapUv=vMapUv;
      vRoughnessMapUv=vMapUv;
    `,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      {
      vec3 p = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
      float along = -5200. - p.z;
      vec2 slab = vec2(p.x, along) / 3.;
      vec2 width = fwidth(slab);
      float detail = 1.-smoothstep(.12,.55,max(width.x,width.y));
      vec2 seam = smoothstep(.488-width,vec2(.493),abs(fract(slab)-.5));
      float tone = fract(sin(dot(floor(slab),vec2(12.9,78.2)))*43758.5);
      float check = mod(floor(slab.x/3.)+floor(slab.y/3.),2.);
      diffuseColor.rgb *= mix(1.,.9+.2*tone,detail) * (1.-.3*max(seam.x,seam.y)*detail) * (.95+.07*check);
      // Darker margins and bronze inlays run the length of each court.
      float side = abs(p.x);
      diffuseColor.rgb *= mix(1.,.72,smoothstep(55.4,55.6,side));
      float inlay = min(abs(side-32.),abs(side-55.));
      float strip = (1.-smoothstep(.09,.09+fwidth(side),inlay)) / (1.+6.*fwidth(side));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.5,.29,.11),strip);
      float rib = abs(mod(along+24.,48.)-24.);
      float band = (1.-smoothstep(.3,.3+fwidth(along),rib)) / (1.+6.*fwidth(along));
      diffuseColor.rgb *= 1.-.22*band;
      diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb,vec3(.3,.5,.2))),diffuseColor.rgb,.5)*vec3(1.03,1.,.95);
      // A bronze compass rose is set into the Star Terrace.
      vec2 card = vec2(p.x,along-${rose.d.toFixed(1)});
      float span = length(card);
      float rings = min(abs(span-${rose.radius.toFixed(1)}),min(abs(span-${(rose.radius * 0.66).toFixed(1)}),abs(span-3.)));
      float spoke = span > 3. && span < ${rose.radius.toFixed(1)} ? abs(sin(atan(card.x,card.y)*4.))*span : 9.;
      float fine = fwidth(span)*1.5;
      float mark = (1.-smoothstep(.26,.26+fine,min(rings,spoke))) / (1.+2.*fine);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.42,.25,.1),mark);
      // Standards along the margins and low bollards beside the central walk.
      vec2 lamp = vec2(side-50.6,mod(along,24.)-12.);
      vec2 post = vec2(side-25.,mod(along,12.)-6.);
      float spill = exp(-dot(lamp,lamp)*.011)+.75*exp(-dot(post,post)*.034);
      // The fountain and the armillary are lit from their basins.
      vec2 jet = vec2(p.x,along-${fountain.d.toFixed(1)});
      vec2 orb = vec2(p.x,along-${monument.d.toFixed(1)});
      vec3 wash = vec3(.3,.62,.78)*exp(-dot(jet,jet)*.0026)+vec3(.9,.62,.34)*exp(-dot(orb,orb)*.0022);
      totalEmissiveRadiance += night*(diffuseColor.rgb*(vec3(1.25,.72,.33)*spill+wash+vec3(.035,.05,.075))+vec3(.12,.32,.4)*mark);
      }
    `,
    )
  }
  return paving
}

// Individual panes with varied blinds, warm interiors, frames and reflected light.
export function glazing() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.21, metalness: 0.34 })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 paneUv; varying float block;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      paneUv=uv*vec2(round((abs(normal.x)>.5?size.z:size.x)/2.25),max(1.,round(size.y/4.)));
      block=dot(instanceMatrix[3].xyz,vec3(.13,1.71,4.5));
    `,
      )
    shader.fragmentShader =
      'varying vec2 paneUv; varying float block;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 cell=fract(paneUv);
      float seed=fract(sin(dot(floor(paneUv),vec2(78.1,34.7))+block)*4157.);
      vec2 edge=min(cell,1.-cell);
      vec2 frame=smoothstep(vec2(.018,.077),vec2(.018,.077)+fwidth(paneUv),edge);
      float pane=frame.x*frame.y;
      float blind=smoothstep(.0,.01,cell.y-.95+seed*seed*.71);
      float lit=smoothstep(.92-.43*night,.94-.43*night,seed);
      vec3 tint=mix(vec3(.016,.042,.067),vec3(.1,.19,.23),seed);
      diffuseColor.rgb=mix(vec3(.038,.055,.066),tint*(1.+blind*.65),pane);
      vec3 ray=(vec4(normalize(vViewPosition),0.)*viewMatrix).xyz;
      float reflectedSky=smoothstep(-.42,.24,-ray.y+.06*seed);
      // Parallax projection onto a simplified skyline across the canal.
      vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float reach=(abs(p.x)+67.)/max(.12,abs(ray.x));
      vec2 opposite=p.zy-ray.zy*reach+seed*.55;
      float tower=fract(sin(floor(opposite.x/43.)*45.38)*717.3);
      float roof=15.+tower*tower*107.;
      vec2 reflectedPane=fract(opposite/vec2(2.5,4.2));
      float detail=step(.15,reflectedPane.x)*step(.18,reflectedPane.y);
      float silhouette=(1.-smoothstep(roof-1.,roof+1.,opposite.y))*smoothstep(-1.,1.,opposite.y);
      float visibility=1.-smoothstep(.9,4.,fwidth(opposite.y));
      vec3 reflection=vec3(.093,.155,.2)*reflectedSky*(.36+seed*.7);
      reflection=mix(reflection,vec3(.057,.071,.08)*(1.-detail*.71),silhouette*visibility);
      float strips=1.-smoothstep(.015,.025,abs(cell.x-.49));
      float slat=.5+.5*cos(cell.y*110.);
      float interior=(1.-strips)*(.22+.35*cell.y+blind*(.26+.13*slat));
      totalEmissiveRadiance+=pane*(reflection*(1.-.97*night)+lit*mix(vec3(.93,.43,.12),vec3(.43,.62,.74),step(.87,fract(seed*17.)))*interior);
    `,
      )
  }
  return mat
}

// Use radial distance instead of view-space Z to keep haze stable during a pan.
export function atmosphere(scene: T.Scene) {
  const seen = new Set<T.Material>()
  scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const mat: T.Material = obj.material
    if (seen.has(mat) || mat instanceof T.ShaderMaterial) return
    seen.add(mat)
    const previous = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => key + '-air'
    mat.onBeforeCompile = function (shader, renderer) {
      previous.call(this, shader, renderer)
      shader.vertexShader =
        'varying vec3 airRay;\n' +
        shader.vertexShader.replace(
          '#include <fog_vertex>',
          `
        #include <fog_vertex>
        airRay=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
      `,
        )
      Object.assign(shader.uniforms, air)
      shader.fragmentShader =
        `varying vec3 airRay;
         uniform float night,mist,drift,haze;
         uniform vec3 skyTint,beam,solar;
         uniform sampler2D weather;
         float clouds(vec2 xz){
           return smoothstep(.46,.74,texture2D(weather,xz/1650.+vec2(drift,drift*.32)).r);
         }
         ` +
        shader.fragmentShader.replace(
          '#include <fog_fragment>',
          `
        #ifdef USE_FOG
          float dist=length(airRay);
          vec3 dir=normalize(airRay);
          float towardSun=max(0.,dot(dir,solar));
          float glow=pow(towardSun,10.);
          float depth=1.-exp(-dist*(.00043+.000000035*dist)*(1.-night*.58)*haze);
          vec3 sky=mix(skyTint,beam,glow*.72*beam.r);
          // Integrate exponential valley mist between the eye and the surface.
          float h0=max(cameraPosition.y,0.)/25.;
          float h1=max(cameraPosition.y+airRay.y,0.)/25.;
          float mistDensity=abs(h1-h0)<.01?exp(-h0):(exp(-h0)-exp(-h1))/(h1-h0);
          depth=1.-(1.-depth)*exp(-mist*mistDensity*dist*.003*haze);
          // Preserve cool shadow detail on unlit paths after tone mapping.
          vec3 lift=vec3(.026,.047,.082)*night;
          gl_FragColor.rgb=mix(lift+(1.-lift)*gl_FragColor.rgb,sky,depth);
          // March up to the cloud base, projecting each sample toward the light.
          float top=420.;
          float hit=(top-cameraPosition.y)/(abs(dir.y)<.0001?.0001:dir.y);
          if(hit>0. && hit<dist){
            vec3 point=cameraPosition+dir*hit;
            float edge=1.-smoothstep(740.,990.,abs(point.x));
            float opacity=clouds(point.xz)*edge*smoothstep(0.,140.,hit)*exp(-hit*.00042)*haze;
            gl_FragColor.rgb=mix(gl_FragColor.rgb,skyTint*.86+beam*.39,opacity*.65);
          }
          if(cameraPosition.y<top && beam.r>.01 && dist>30.){
            float extent=min(min(dist,1150.),dir.y>0.?hit:1150.);
            vec2 slope=solar.xz/max(solar.y,.15);
            vec2 start=cameraPosition.xz+slope*(top-cameraPosition.y);
            vec2 delta=(dir.xz-dir.y*slope)*extent/7.;
            float scatter=0.;
            for(int i=0;i<7;i++){
              scatter+=1.-clouds(start+(float(i)+.5)*delta);
            }
            gl_FragColor.rgb+=beam*(.04+.19*glow)*scatter/7.*(1.-exp(-max(0.,extent-30.)*.002))*haze;
          }
        #endif
      `,
        )
    }
  })
}
