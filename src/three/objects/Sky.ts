import * as T from 'three'
import { solid, part, halo, random } from './build'

export function SkyEnvironment(p: T.Group, map: T.Texture) {
  const mat = new T.ShaderMaterial({
    uniforms: { sky: { value: map }, time: { value: 0 } },
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D sky;uniform float time;varying vec2 v;
 void main(){
 vec2 q=(v-.5)*vec2(1.52,1.55)+vec2(.52,.448);
 q.x+=.004*sin(time*.14+q.y*8.)*smoothstep(.05,.3,distance(q,vec2(.72,.76)));
 vec3 c=texture2D(sky,q).rgb;
 float dusk=smoothstep(.16,.8,c.r-c.b);
 c=mix(c*vec3(.5,.74,1.25)+vec3(.012,.038,.058), c*vec3(1.,.88,.79)+vec3(.08,.033,.048),dusk);
 c=mix(c,vec3(.004,.033,.045),.875*smoothstep(.02,.202,abs(q.y-.743)));
 float rays=sin(32.*atan(q.x-.72,q.y-.76)+time*.1);
 c+=vec3(.078,.03,.008)*max(0.,rays)*max(0.,1.-3.*distance(q,vec2(.72,.76)));
 c=mix(vec3(.0006,.006,.008),c,smoothstep(.23,.43,q.y));
 gl_FragColor=vec4(mix(vec3(.001,.015,.019),c,smoothstep(.459,.70,q.x)*(1.-smoothstep(.87,1.,q.y))*(1.-smoothstep(.935,1.04,q.x))),1.);
 #include <colorspace_fragment>
 }`,
  })
  solid(p, new T.PlaneGeometry(), mat, 0, 0, -6, 22, 14, 1)
  return (t: number) => (mat.uniforms.time.value = t)
}
export function SunsetGlow(p: T.Group, map: T.Texture) {
  solid(
    p,
    new T.PlaneGeometry(),
    halo(map, '#ff9922', 0.5),
    3.01,
    2.94,
    -5,
    4,
    4,
    1,
  )
}
export function SceneLighting(p: T.Group) {
  part(p, new T.HemisphereLight('#aecfe0', '#2d3943', 1.02))
  part(p, new T.DirectionalLight('#ffbd5d', 6.2), -4, 5, -5)
  part(p, new T.DirectionalLight('#fff3dd', 1.48), -4, 4, 5)
  part(p, new T.PointLight('#ffdfad', 32, 7), -3.2, .18, 6.7)
  part(p, new T.PointLight('#ffd776', 3.2, 2.5), -.2, .3, 4.9)
  part(p, new T.PointLight('#ffbf7d', 16, 6), -5, 1.8, 11.4)
  return part(p, new T.PointLight('#ff9b37', 2.4, 3.3))
}
export function AtmosphericMist(p: T.Group) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 } },
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float time;
 float hash(vec2 x){return fract(sin(dot(x,vec2(43.1,93.2)))*4563.);}
 float noise(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f);vec2 a=floor(p);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
 void main(){
 vec2 a=v*vec2(31,7)+vec2(time*.07,0.);
 float n=noise(a)+.5*noise(a*2.5)+.25*noise(a*6.)+.125*noise(a*14.);
 float band=exp(-65.*pow(abs(v.y-.5-.18*sin(v.x*8.-2.)),2.));
 gl_FragColor=vec4(.85,.91,.92,.54*smoothstep(.55,1.5,n)*band*(1.-smoothstep(.45,.62,v.x)+smoothstep(.7,.88,v.x)));
 }`,
  })
  solid(p, new T.PlaneGeometry(), mat, 0, -0.32, 3.7, 17, 4, 1)
  return (t: number) => (mat.uniforms.time.value = t)
}
export function GoldenParticles(p: T.Group, map: T.Texture) {
  const r = random(233),
    a = new Float32Array(210)
  for (let i = 0; i < 70; i++)
    a.set([r() * 16 - 8, r() * 2.5 - 2.94, 4 + r() * 0.32], 3 * i)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(a, 3))
  const points = part(
    p,
    new T.Points(
      geo,
      new T.PointsMaterial({
        color: '#ffb02e',
        size: 13,
        sizeAttenuation: false,
        map,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  )
  return (t: number) => {
    points.position.y = 0.19 * Math.sin(t * 0.51)
    points.position.x = 0.12 * Math.cos(t * 0.34)
  }
}
