import * as T from 'three'

// The distant band rotates with the view from the spinning habitat.
// Nearby motes pass the bow independently of habitat time.
export function starfield(parent: T.Group) {
  let seed = 935
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => random() * 256),
    256,
    256,
    T.RedFormat,
  )
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.magFilter = noise.minFilter = T.LinearFilter
  noise.needsUpdate = true
  const sky = new T.Group()
  parent.add(sky)
  const gas = new T.Mesh(
    new T.SphereGeometry(13600, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { grain: { value: noise } },
      vertexShader: `varying vec3 ray;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);
        #include <logdepthbuf_vertex>
      }`,
      fragmentShader: `varying vec3 ray;
    #include <logdepthbuf_pars_fragment>
    uniform sampler2D grain;
    float dust(vec2 p){
      float t=0.,k=.5;
      for(int i=0;i<8;i++){
        t+=k*texture2D(grain,p/256.).r;
        p=mat2(1.6,1.25,-1.25,1.6)*p+32.;
        k*=.53;
      }
      return t;
    }
    void main(){
      #include <logdepthbuf_fragment>
      vec3 d=normalize(ray);
      vec2 p=vec2(d.x*.92+d.y*.39,d.y*.92-d.x*.39)+vec2(d.z*.37,-.12);
      float w=dust(p*5.+36.);
      float b=p.y+.34*(w-.5);
      float knots=dust(p*23.+w*2.);
      float lane=smoothstep(.01,.085,abs(b+.075*(knots-.5)));
      float plume=exp(-abs(b)*7.)*pow(knots,2.)*(.28+lane)*w;
      vec3 gas=mix(vec3(.27,.59,.88),vec3(1.,.55,.32),smoothstep(.35,.74,w));
      vec3 black=vec3(.008,.017,.042)+vec3(.025,.056,.1)*w;
      gl_FragColor=vec4(black+gas*plume*1.35+vec3(.07,.08,.18)*exp(-abs(b)*4.)*knots,1.);
    }`,
    }),
  )
  gas.renderOrder = 10
  gas.frustumCulled = false
  sky.add(gas)
  const elapsed = { value: 0 }
  function points(count: number, moving: boolean) {
    const xyz = [],
      attrs = []
    for (let i = 0; i < count; i++) {
      const theta = random() * Math.PI * 2
      const h =
        i < count * 0.48
          ? random() * 2 - 1
          : (random() + random() + random() - 1.5) * 0.19 + 0.12
      const r = Math.sqrt(1 - h * h)
      const x = r * Math.cos(theta)
      if (moving)
        xyz.push(random() * 420 - 210, random() * 420 - 210, -random() * 700)
      else
        xyz.push(
          13200 * (x * 0.92 - h * 0.39),
          13200 * (x * 0.39 + h * 0.92),
          13200 * r * Math.sin(theta),
        )
      attrs.push(random(), random(), random())
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('traits', new T.Float32BufferAttribute(attrs, 3))
    const mat = new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { elapsed },
      defines: { MOVING: moving ? 1 : 0 },
      vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      uniform float elapsed;
      attribute vec3 traits;
      varying vec3 tint;
      varying float power;
      void main(){
        vec3 p=position;
        float fade=1.;
        power=pow(traits.x,8.);
        #if MOVING
          p.z=mod(p.z+elapsed*(12.+traits.y*12.),700.)-700.;
          fade=smoothstep(0.,110.,-p.z)*(1.-smoothstep(560.,700.,-p.z));
          power=.11+traits.x*.56;
        #endif
        tint=mix(vec3(.52,.73,1.),vec3(1.,.78,.54),traits.z)*fade;
        #if MOVING
          p=normalize(p)*13000.;
        #endif
        vec4 view=vec4(mat3(modelViewMatrix)*p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=2.+6.*power+22.*pow(power,14.);
        #include <logdepthbuf_vertex>
      }`,
      fragmentShader: `
      #include <logdepthbuf_pars_fragment>
      varying vec3 tint;
      varying float power;
      void main(){
        #include <logdepthbuf_fragment>
        vec2 p=gl_PointCoord-.5;
        float r=length(p);
        float k=pow(power,14.);
        float star=exp(-r*r*(42.+k*230.))*(.48+power*1.6)+power*.22*exp(-r*7.);
        star+=k*.3*exp(-abs(p.x*p.y)*1400.-r*7.);
        gl_FragColor=vec4(tint*star,1.);
      }`,
    })
    const stars = new T.Points(g, mat)
    stars.frustumCulled = false
    ;(moving ? parent : sky).add(stars)
  }
  points(41000, false)
  points(1050, true)
  return (seconds: number) => {
    elapsed.value = seconds
    sky.rotation.z = seconds * 0.004
  }
}
