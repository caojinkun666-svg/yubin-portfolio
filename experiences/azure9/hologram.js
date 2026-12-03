import*as THREE from"three";export async function installHologram(cockpit){const response=await fetch("./hologram-motion.json");if(!response.ok)throw Error("\u5168\u606F\u88C5\u7F6E\u52A8\u753B\u8F7D\u5165\u5931\u8D25");const{times,tracks}=await response.json();const mixer=new THREE.AnimationMixer(cockpit);const clock={value:0};const scanHeight={value:1.8};let scan;const bindings=[];cockpit.traverse(mesh=>{if(!mesh.isMesh)return;const name=mesh.material.name;if(tracks[name]){const samples=tracks[name];for(const[property,start,end,Track]of[["position",0,3,THREE.VectorKeyframeTrack],["quaternion",3,7,THREE.QuaternionKeyframeTrack],["scale",7,10,THREE.VectorKeyframeTrack]])bindings.push(new Track(mesh.uuid+"."+property,times,samples.flatMap(row=>row.slice(start,end))))}if(name==="SCAN_MAT")scan=mesh;if(name!=="HOLO_CYAN"&&!name.startsWith("RAY_"))return;const tower=name==="HOLO_CYAN";mesh.material=new THREE.ShaderMaterial({uniforms:{time:clock,scanY:scanHeight},transparent:true,depthWrite:false,side:THREE.FrontSide,vertexShader:`
        varying vec3 p, n, viewDir;
        void main(){
          vec4 world = modelMatrix * vec4(position,1.);
          vec4 mv = viewMatrix * world;
          p = world.xyz;
          n = normalMatrix * normal;
          viewDir = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,fragmentShader:`
        uniform float time, scanY;
        varying vec3 p, n, viewDir;
        void main(){
          float rim = pow(1.-abs(dot(normalize(n),normalize(viewDir))),2.);
          float band = exp(-abs(p.y-scanY)*48.);
          float coord = p.y*60.-time*.55;
          float detail = max(0.,1.-fwidth(coord));
          float lines = (.5+.5*cos(coord*6.283))*detail;
          vec3 jade = vec3(.026,.58,.38);
          vec3 ice = vec3(.23,.97,.83);
          float intensity = clamp(rim*.75+band*.8+lines*.25,0.,1.);
          vec3 glow = mix(jade,ice,intensity) * ${tower?"0.76":"1.0"};
          gl_FragColor = vec4(glow,${tower?".18+.38*rim+.18*lines+.2*band":".012+.07*rim+.045*band"});
          #include <colorspace_fragment>
        }`})});const action=mixer.clipAction(new THREE.AnimationClip("\u6728\u5854\u6295\u5F71",times.at(-1),bindings));action.setLoop(THREE.LoopPingPong,Infinity).play();const center=new THREE.Vector3;if(scan)scan.geometry.computeBoundingBox();return seconds=>{mixer.setTime(seconds+71/24);if(scan){scan.geometry.boundingBox.getCenter(center);scanHeight.value=scan.localToWorld(center).y}clock.value=seconds}}
