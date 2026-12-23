import * as THREE from 'three';
import { mainGroup, renderer } from './scene.js';
import { CONFIG, STATE } from './config.js';
import { TAU, random as rnd, ease } from './utils.js';

const instances = [],
    particles = [];
const holder = new THREE.Object3D();
const mist = [];
let lights;
export function scatterPosition(min = 6, max = 22) {
    const a = rnd() * TAU,
        h = rnd() * 2 - 1,
        r = min + (max - min) * rnd(),
        d = r * Math.sqrt(1 - h * h);
    return new THREE.Vector3(1.27 * d * Math.cos(a), r * h * 0.85, d * Math.sin(a) * 0.8);
}
export function ornaments(geo, material, items) {
    const mesh = new THREE.InstancedMesh(geo, material, items.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mainGroup.add(mesh);
    instances.push(mesh);
    items.forEach(({ pos, size, tilt = 0 }, i) => {
        particles.push({
            mesh,
            i,
            pos,
            size,
            tilt,
            goal: scatterPosition(),
            phase: rnd() * TAU,
            delay: rnd() * 0.24,
        });
    });
}
export function spark(x, y, z, size, color, kind = 0) {
    mist.push({ x, y, z, size, color, kind });
}
// 同一个点精灵里分开计算灯芯、晕光和星芒，避免全屏辉光把照片高光冲白。
export function createDust() {
    for (let i = 0; i < CONFIG.particles.dustCount; i++) {
        const t = rnd(),
            a = rnd() * TAU,
            r = (0.94 + rnd() * 0.25) * (8.85 * (1 - t) + 0.28);
        spark(
            Math.cos(a) * r,
            t * 22 - 10.9,
            Math.sin(a) * r,
            0.13 + 0.43 * rnd() ** 4,
            rnd() < 0.75 ? [1, 0.73, 0.32] : [1, 0.95, 0.73],
            1,
        );
    }
    for (let i = 0; i < 480; i++) {
        const a = rnd() * TAU,
            r = 6 + rnd() * 5;
        spark(
            Math.cos(a) * r,
            -11.35 + rnd() ** 3 * 0.68,
            Math.sin(a) * r * 0.78,
            0.16 + rnd() * 0.35,
            [1, 0.72, 0.31],
            1,
        );
    }
    const geo = new THREE.BufferGeometry();
    const p = [],
        to = [],
        tint = [],
        data = [];
    mist.forEach((s) => {
        p.push(s.x, s.y, s.z);
        const dest = scatterPosition(4, 30);
        to.push(dest.x, dest.y, dest.z);
        tint.push(...s.color);
        data.push(s.size, s.kind, rnd() * TAU, rnd() * 0.22);
    });
    for (const [name, list, count] of [
        ['position', p, 3],
        ['goal', to, 3],
        ['tint', tint, 3],
        ['params', data, 4],
    ])
        geo.setAttribute(name, new THREE.Float32BufferAttribute(list, count));
    mist.length = 0;
    const mat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uMix: { value: 0 }, scale: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          uniform float uTime,uMix,scale;
          attribute vec3 goal,tint;
          attribute vec4 params;
          varying vec3 col;
          varying float kind,light;
          void main(){
            float f=smoothstep(params.w,params.w+.78,uMix);
            float wave=sin(f*3.14159);
            vec3 p=mix(position,goal,f);
            float a=wave*(.16+params.z*.15)+f*sin(uTime*.25+params.z)*.08;
            p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
            p.y+=wave*(1.+sin(params.z)*2.)+f*.75*sin(uTime*.45+params.z);
            vec4 view=modelViewMatrix*vec4(p,1.);
            gl_Position=projectionMatrix*view;
            kind=params.y;
            float twinkle=.5+.5*sin(uTime*(1.5+.25*params.z)+params.z*9.);
            light=kind>.5 ? .42+.53*twinkle : .74+.26*twinkle;
            col=tint;
            gl_PointSize=clamp(params.x*scale*projectionMatrix[1][1]/max(.2,-view.z)
                *(.85+.25*twinkle)*(1.+.38*wave),2.,240.);
          }`,
        fragmentShader: `
          varying vec3 col;
          varying float kind,light;
          void main(){
            vec2 xy=abs(gl_PointCoord*2.-1.);
            float d=length(xy);
            if(d>1.) discard;
            float core=1.-smoothstep(.025,kind==1.? .29 : .17,d);
            float fog=pow(1.-d,3.)*(kind==1.? .58 : .53);
            float rays=0.;
            if(kind>1.5) {
              rays=(exp(-xy.x*65.)+exp(-xy.y*65.))*pow(1.-d,2.)*.78;
            }
            gl_FragColor=vec4(col*(fog+core+rays)*light+vec3(.45,.32,.23)*core*core,1.);
          }`,
    });
    lights = new THREE.Points(geo, mat);
    lights.frustumCulled = false;
    mainGroup.add(lights);
}
export function updateParticles() {
    const { spread, time } = STATE;
    const u = lights.material.uniforms;
    u.uMix.value = spread;
    u.uTime.value = time;
    u.scale.value = renderer.domElement.height * 0.5;
    for (const p of particles) {
        const f = ease((spread - p.delay) / 0.76);
        const wave = Math.sin(f * Math.PI);
        holder.position.lerpVectors(p.pos, p.goal, f);
        holder.position.y +=
            wave * (1.2 + Math.sin(p.phase) * 1.8) + f * 0.62 * Math.sin(time * 0.6 + p.phase);
        const a = wave * (0.22 + p.phase * 0.1);
        const { x, z } = holder.position;
        holder.position.x = x * Math.cos(a) + z * Math.sin(a);
        holder.position.z = z * Math.cos(a) - x * Math.sin(a);
        holder.rotation.set(
            f * Math.sin(time * 0.37 + p.phase),
            p.phase + time * 0.13,
            p.tilt + f * Math.sin(time * 0.52 + p.phase),
        );
        holder.scale.setScalar(p.size * (1 - f * 0.27));
        holder.updateMatrix();
        p.mesh.setMatrixAt(p.i, holder.matrix);
    }
    for (const m of instances) m.instanceMatrix.needsUpdate = true;
}
