// محرك 3D صغير بدون أي مكتبات
const GL=(()=>{
const cv=document.getElementById('gl'),gl=cv.getContext('webgl',{antialias:true});
const vs=`attribute vec3 p,n,c;attribute float s;uniform mat4 vp,m;varying vec3 N,C,W;varying float S;
void main(){vec4 w=m*vec4(p,1.);W=w.xyz;N=mat3(m)*n;C=c;S=s;gl_Position=vp*w;}`;
const fs=`precision mediump float;varying vec3 N,C,W;varying float S;uniform vec3 eye,fog,sun;uniform float alpha;
void main(){vec3 n=normalize(N),v=normalize(eye-W);float d=max(dot(n,sun),0.);
vec3 col=C*(mix(vec3(.30,.28,.34),vec3(.50,.58,.74),n.y*.5+.5)+vec3(1.,.82,.58)*d*.8);
if(S>.0&&S<1.5){float h=pow(max(dot(n,normalize(sun+v)),0.),48.);float f=pow(1.-max(dot(n,v),0.),3.);col+=vec3(1.,.93,.8)*h*S*.8+vec3(.45,.6,.85)*f*S*.18;}
if(S>1.5)col=C*1.25;
float k=clamp((distance(eye,W)-60.)/330.,0.,1.);gl_FragColor=vec4(mix(col,fog,k),alpha);}`;
const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s};
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);gl.useProgram(pr);
const A=['p','n','c','s'].map(a=>gl.getAttribLocation(pr,a));A.forEach(a=>gl.enableVertexAttribArray(a));
const U=Object.fromEntries(['vp','m','eye','fog','sun','alpha'].map(u=>[u,gl.getUniformLocation(pr,u)]));
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
class Mesh{
  constructor(){this.d=[]}
  tri(a,b,c,col,s=0){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,k=hex(col);
    for(const p of [a,b,c])this.d.push(p[0],p[1],p[2],n[0]/l,n[1]/l,n[2]/l,k[0],k[1],k[2],s)}
  quad(a,b,c,d,col,s){this.tri(a,b,c,col,s);this.tri(a,c,d,col,s)}
  box(x,y,z,w,h,l,col,s){const X=x-w/2,Y=y,Z=z-l/2,x2=x+w/2,y2=y+h,z2=z+l/2;
    this.quad([X,y2,Z],[X,y2,z2],[x2,y2,z2],[x2,y2,Z],col,s);this.quad([X,Y,Z],[X,y2,Z],[x2,y2,Z],[x2,Y,Z],col,s);
    this.quad([x2,Y,z2],[x2,y2,z2],[X,y2,z2],[X,Y,z2],col,s);this.quad([X,Y,z2],[X,y2,z2],[X,y2,Z],[X,Y,Z],col,s);this.quad([x2,Y,Z],[x2,y2,Z],[x2,y2,z2],[x2,Y,z2],col,s)}
  flat(x,y,z,w,l,col){this.quad([x-w/2,y,z-l/2],[x-w/2,y,z+l/2],[x+w/2,y,z+l/2],[x+w/2,y,z-l/2],col)}
  cone(x,y,z,r,h,col,n=7){for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283;this.tri([x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x,y+h,z],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],col)}}
  // مقطع جانبي (z,y) ممدود بالعرض، والسقف أضيق من تحت
  prism(pts,wid,col,s,taper=()=>1){const P=(i,sx)=>[sx*wid/2*taper(pts[i][1]),pts[i][1],pts[i][0]],n=pts.length;
    for(let i=0;i<n;i++){const j=(i+1)%n;this.quad(P(i,-1),P(j,-1),P(j,1),P(i,1),col,s)}
    for(let i=1;i<n-1;i++){this.tri(P(0,1),P(i,1),P(i+1,1),col,s);this.tri(P(0,-1),P(i+1,-1),P(i,-1),col,s)}}
  wheel(x,y,z,r,w,rim){const n=16,sx=Math.sign(x);for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,
    P=(t,rr,dx)=>[x+dx*sx,y+Math.sin(t)*rr,z+Math.cos(t)*rr];
    this.quad(P(a,r,-w/2),P(b,r,-w/2),P(b,r,w/2),P(a,r,w/2),0x14161a);
    const o=w/2;const face=(r1,r2,col,s,dx)=>sx>0?this.quad(P(a,r1,dx),P(a,r2,dx),P(b,r2,dx),P(b,r1,dx),col,s):this.quad(P(b,r1,dx),P(b,r2,dx),P(a,r2,dx),P(a,r1,dx),col,s);
    face(r,r*.66,0x1b1d22,0,o);face(r*.66,r*.54,rim,1,o+.01);face(r*.54,0,i%3?rim:0x2a2d34,1,o+.02)}}
  build(){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.d),gl.STATIC_DRAW);const n=this.d.length/10;this.d=null;return{b,n,free:()=>gl.deleteBuffer(b)}}
}
const mul=(a,b)=>{const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)r[i*4+j]+=a[k*4+j]*b[i*4+k];return r};
const model=(x,y,z,h)=>{const c=Math.cos(h),s=Math.sin(h);return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, x,y,z,1])};
const norm=v=>{const l=Math.hypot(...v);return v.map(a=>a/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function camera(eye,at,fov){const f=norm([at[0]-eye[0],at[1]-eye[1],at[2]-eye[2]]),r=norm(cross(f,[0,1,0])),u=cross(r,f);
  const view=new Float32Array([r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, -dot(r,eye),-dot(u,eye),dot(f,eye),1]);
  const t=1/Math.tan(fov/2),asp=cv.width/cv.height,n=.5,F=900;
  const proj=new Float32Array([t/asp,0,0,0, 0,t,0,0, 0,0,(F+n)/(n-F),-1, 0,0,2*F*n/(n-F),0]);
  gl.uniformMatrix4fv(U.vp,false,mul(proj,view));gl.uniform3fv(U.eye,eye)}
return{Mesh,model,camera,
  size(w,h){const d=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}gl.viewport(0,0,cv.width,cv.height)},
  begin(){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform3f(U.fog,.95,.66,.48);gl.uniform3fv(U.sun,norm([.5,.6,-.45]))},
  draw(mesh,m,alpha=1){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.b);[[3,0],[3,12],[3,24],[1,36]].forEach(([n,o],i)=>gl.vertexAttribPointer(A[i],n,gl.FLOAT,false,40,o));
    gl.uniformMatrix4fv(U.m,false,m||model(0,0,0,0));gl.uniform1f(U.alpha,alpha);gl.drawArrays(gl.TRIANGLES,0,mesh.n)}
};
})();
