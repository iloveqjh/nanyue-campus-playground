import * as T from 'three'
// Continuous façade lights were extinguished during clip 2. Keep circulation lighting separate.
const fixtures=new Map([
 ['ffe3a6',[0xffca7e,1.8,true]],['ffcc78',[0xffb850,3.45,true]],
 ['ffedc9',[0xffdda2,1.11,false]],['effaff',[0xfff2dc,1.72,false]]
])
const windows=new Set(['455d6c','62808c','546d7c','506e78','759199','536e7d','385065','445761','334859'])
export function illumination(root,sun,hemi){
  const lighting={value:0}
  const materials=new Set()
  root.traverse(o=>{if(o.material)materials.add(o.material)})
  for(const m of materials){
    m.onBeforeCompile=shader=>{
      shader.uniforms.nyLighting=lighting
      shader.vertexShader='varying vec3 nyCoord;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      nyCoord=(modelMatrix*vec4(transformed,1.)).xyz+vec3(875.,0.,570.);`)
      const litWindow=windows.has(m.name.slice(3))
      shader.fragmentShader='varying vec3 nyCoord;uniform float nyLighting;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(nyLighting>0.5){
          vec3 p=nyCoord;
          vec3 tint=vec3(1.,.64,.305);
          float facade=1.-step(1.5,nyLighting);
          float nearCampus=step(p.x,934.)*step(788.,p.x)*step(419.,p.z)*step(p.z,584.);
          float nearAdmin=step(810.,p.x)*step(p.x,858.)*step(596.,p.z)*step(p.z,674.);
          float nearHall=step(909.,p.x)*step(p.x,983.)*step(624.,p.z)*step(p.z,668.);
          float level=nearAdmin>.5?2.57:2.75;
          float h=mod(p.y+.09,level);
          float wash=(.32+.72*exp(-2.6*abs(h-level)))*smoothstep(1.5,4.,p.y);
          float uplight=exp(-p.y*.79)*(.74+.22*cos(p.x*4.+p.z*2.48));
          float buildings=(nearCampus+nearAdmin)*(wash+uplight)+nearHall*(uplight+.18);
          vec3 base=diffuseColor.rgb;
          outgoingLight+=tint*facade*buildings*base*smoothstep(.37,.98,p.y);
          if(length(p.xz-vec2(886.,722.))<8.)outgoingLight+=base*.42;
          if(p.x>855.&&p.x<876.&&abs(p.z-634.)<2.5)outgoingLight+=base*.45;
          if(p.x>946.&&p.x<1018.&&p.z<557.&&p.z>516.){
            outgoingLight+=vec3(.65,.53,.4)*base*(.47+.51*exp(-abs(mod(p.y-.75,2.06)-1.96)*2.))*smoothstep(.16,.65,p.y);
          }
          if(p.y<2.2){
            float row=abs(abs(p.x-886.)-(p.z>680.?15.:10.21));
            float along=mod(p.z-595.+8.35,16.7)-8.35;
            float road=step(583.,p.z)*step(p.z,742.)*exp(-.074*(row*row+along*along));
            float q=length(p.xz-vec2(886.,722.));
            float lane=step(p.z,590.)*step(533.,p.z)*exp(-.053*pow(abs((p.x-911.)*.767+(p.z-584.)*.641),2.));
            outgoingLight+=base*vec3(.85,.91,.99)*(.9*road+.48*lane+.45*exp(-q*.18));
          }
          ${litWindow?`float rnd=fract(sin(dot(floor(p/vec3(2.52,2.2,2.5)),vec3(17.,13.,25.)))*174.9);
          outgoingLight+=vec3(.97,.814,.6)*(rnd>.83?.22:.013);
          outgoingLight*=.8;`:''}
        }
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey=()=>windows.has(m.name.slice(3))?'ny-window':'ny-base'
  }
  return (mode,clay)=>{
    lighting.value=mode
    sun.intensity=mode?.32:2.15
    sun.color.setHex(mode?0x879deb:0xfff5e6)
    hemi.intensity=mode?.61:1.66
    hemi.color.setHex(mode?0x94b6ec:0xe6f2ff)
    hemi.groundColor.setHex(mode?0x8f91aa:0xffe8d7)
    for(const m of materials){
      const f=fixtures.get(m.name.slice(3))
      if(!f)continue
      m.emissive.setHex(f[0]);m.emissiveIntensity=mode&&(!f[2]||mode===1)&&!clay?f[1]:0
    }
  }
}
