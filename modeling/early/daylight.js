import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {smooth} from './geo.js'
import {waters} from './plan.js'

// These two optical effects belong only to the viewer. GLB keeps an opaque lake.
export function daylight(scene){
  const sky=new T.Mesh(new T.SphereGeometry(1510,40,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{night:{value:0}},
    vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float night;varying vec3 dir;
    void main(){
      float v=smoothstep(-.05,.52,normalize(dir).y);
      gl_FragColor=night>.5?vec4(mix(vec3(.026,.047,.086),vec3(.003,.009,.024),v),1.):vec4(mix(vec3(.83,.885,.92),vec3(.28,.535,.82),v),1.);
      #include <colorspace_fragment>
    }`
  }))
  const lake=new T.Shape(smooth(waters[0],true).map(([x,z])=>new T.Vector2(x-875,570-z)))
  const shader={...Reflector.ReflectorShader,
    fragmentShader:`uniform sampler2D tDiffuse;
      varying vec4 vUv;
      void main(){
        vec2 uv=vUv.xy/vUv.w;
        float ripple=sin(uv.x*112.+uv.y*242.)*.0008+sin(uv.x*39.+uv.y*910.)*.00125;
        vec3 c=texture2D(tDiffuse,uv+vec2(ripple,ripple*1.5)).rgb;
        gl_FragColor=vec4(mix(vec3(.095,.267,.276),c,.47),1.);
        #include <colorspace_fragment>
      }`
  }
  const mirror=new Reflector(new T.ShapeGeometry(lake),{textureWidth:1024,textureHeight:768,multisample:0,clipBias:.001,shader})
  mirror.rotation.x=-Math.PI/2;mirror.position.y=.094
  scene.add(sky,mirror)
  return (camera,view,mode)=>{
    sky.material.uniforms.night.value=mode
    if(camera.isPerspectiveCamera){
      scene.fog.color.setHex(mode?0x1f2d48:0xd2e3ea)
      scene.fog.density=mode?.0031:.00237
    }
    sky.visible=camera.isPerspectiveCamera===true
    if(sky.visible)sky.position.copy(camera.position)
    mirror.visible=view===7||view===9||view===17||view===18
  }
}
