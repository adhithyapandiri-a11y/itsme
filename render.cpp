// Offline orthographic portrait renderer. The head, neck and torso have
// independent transforms. Each surface is sampled in the reference camera.
#include <cstdio>
#include <vector>
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <cstdint>
using namespace std;
extern "C" uint8_t* WebPDecodeRGBA(const uint8_t*,size_t,int*,int*);
extern "C" size_t WebPEncodeRGBA(const uint8_t*,int,int,int,float,uint8_t**);
extern "C" void WebPFree(void*);
const int W=1122,H=1402,M=864,N=1080;
struct Color {float r,g,b,a; Color operator*(float t)const{return {r*t,g*t,b*t,a*t};}
Color operator+(Color v)const{return{r+v.r,g+v.g,b+v.b,a+v.a};}};
Color src[H][W],back[H][W],head[H][W];
float sat(float x){return clamp(x,0.f,1.f);}
float smooth(float a,float b,float x){x=sat((x-a)/(b-a));return x*x*(3-2*x);}
float sq(float x){return x*x;}
float gauss(float x,float y){return expf(-x*x-y*y);}
float jaw(float x){
 static float a[][2]={{0,504},{430,504},{439,522},{451,539},{469,553},{493,566},{521,583},{530,588},{540,591},{551,593},{570,594},{590,592},{603,589},{615,584},{641,567},{664,553},{679,541},{687,533},{700,514},{712,499},{1122,499}};
 for(int i=1;i<20;i++)if(x<=a[i][0])return a[i-1][1]+(x-a[i-1][0])/(a[i][0]-a[i-1][0])*(a[i][1]-a[i-1][1]);return 500;
}
struct V {float x,y,z;};
V face[630][W],chest[H][W];
void build(){
 FILE *f=fopen("dist/assets/portrait.webp","rb");vector<uint8_t> image(3000000);int n=fread(image.data(),1,image.size(),f);int w,h;auto p=WebPDecodeRGBA(image.data(),n,&w,&h);if(w!=W||h!=H)abort();
 for(int y=0;y<H;y++)for(int x=0;x<W;x++,p+=4)src[y][x]={(float)p[0],(float)p[1],(float)p[2],p[3]/255.f};
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float u=x-565.f,v=y-361.f,ax=abs(u);
  auto c=src[y][x];float edge=jaw(x);
  if(y<630){
   head[y][x]=c;head[y][x].a*=smooth(-.9,1.1,edge-y);
   // Skull, temple, zygomatic arch, eye sockets, bridge, lips and chin.
   float width=183-40*smooth(421,573,y)+52*smooth(301,155,y);
   float z=14+161*sqrtf(max(.065f,1-sq(u/width)*.85f));
   z-=12*smooth(149,211,ax)*smooth(244,346,y);
   z+=14*gauss((ax-90)/55,(y-416.f)/48)-10*gauss((ax-78)/41,(y-355.f)/25);
   z+=36*gauss(u/35,(y-431.f)/29)+24*gauss(u/29,(y-393.f)/64);
   z+=13*gauss(u/69,(y-486.f)/22)+9*gauss(u/60,(y-552.f)/35);
   z+=34*gauss((ax-72)/154,(y-136.f)/95)-60*smooth(105,0,y);
   // Glasses sit on a shallower arc than the underlying cheeks.
   float lens=smooth(305,336,y)*smooth(430,405,y)*smooth(170,131,ax);
   z+=lens*(195-.0017f*u*u-z)*.77f;
   face[y][x]={u,v,z};
  }
  // Reconstruct the occluded strip of the neck under the jaw.
  if(y<edge+5){
    if(y<489||x<449||x>682)c={0,0,0,0};
    else{
     int xx=clamp(x,455,677);
     int row=clamp(int(jaw(xx)+4+(edge-y)*.18),551,622);
     c=src[row][xx];float d=1-.28*smooth(0,50,edge-y);
     c.r*=d;c.g*=d;c.b*=d;c.a=smooth(449,456,x)*smooth(682,677,x);
    }
  }
  back[y][x]=c;
  float depth=30+96*sqrtf(max(.01f,1-sq(u/560)))-45*smooth(600,1170,y);
  depth+=65*gauss((ax-145)/95,(y-752.f)/100)-60*gauss(u/112,(y-635.f)/100);
  chest[y][x]={u,y-860.f,depth};
 }
}
struct Vertex{float x,y,z;Color c;};
struct Render{
 vector<Color> buffer;vector<float> depth;
 Render():buffer(N*M),depth(N*M,-1000){}
 void triangle(Vertex a,Vertex b,Vertex c){
  float ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y,d=ux*vy-uy*vx;
  if(abs(d)<.00001)return;
  int l=max(0,int(ceilf(min({a.x,b.x,c.x})))),r=min(M-1,int(floorf(max({a.x,b.x,c.x}))));
  int top=max(0,int(ceilf(min({a.y,b.y,c.y})))),bot=min(N-1,int(floorf(max({a.y,b.y,c.y}))));
  for(int y=top;y<=bot;y++)for(int x=l;x<=r;x++){
   float w1=((x-a.x)*vy-(y-a.y)*vx)/d,w2=((y-a.y)*ux-(x-a.x)*uy)/d,w0=1-w1-w2;
   if(min({w0,w1,w2})<-.0001)continue;
   int k=x+y*M;float z=w0*a.z+w1*b.z+w2*c.z;if(depth[k]>=z-.0001)continue;
   auto co=a.c*w0+b.c*w1+c.c*w2;
   if(co.a<.001)continue;
   if(buffer[k].a>0&&co.a<1){auto under=buffer[k];co=co*co.a+under*(1-co.a);co.a=1;}
   buffer[k]=co;depth[k]=z;
  }
 }
 void frame(int id){
 float t=id/32.f,amt=abs(t),lift=sinf(amt*3.14159f),gaze=6.5f*t+3.5f*sin(t*3.14159f);
 for(int layer=0;layer<2;layer++){
  float yaw=t*(layer?.305f:.113f),pitch=layer?(.028f*amt-.073f*lift):0,roll=layer?-.026f*t:.0f;
  float sy=sin(yaw),cy=cos(yaw),sp=sin(pitch),cp=cos(pitch),sr=sin(roll),cr=cos(roll);
  Vertex prev[W],cur[W];int lo=layer?275:0,hi=layer?852:W;
  for(int y=layer?0:490;y<(layer?599:H);y++){
   for(int x=lo;x<hi;x++){
    auto v=layer?face[y][x]:chest[y][x];
    float xx=cy*v.x+sy*v.z,zz=-sy*v.x+cy*v.z;
    float yy=cp*v.y-sp*zz,dep=sp*v.y+cp*zz;
    float X=565+cr*xx-sr*yy, Y=(layer?361:860)+sr*xx+cr*yy;
    Color c=layer?head[y][x]:back[y][x];
    if(!layer){
      Y-=lift*5*smooth(1240,800,y);
      Y+=amt*5*smooth(220,540,abs(v.x));
      float sh=1-.12f*amt*gauss((v.x-40*t)/82,(y-609.f)/47);
      c.r*=sh;c.g*=sh;c.b*=sh;
    }else{
      Y-=lift*3;
      float eye=x<560?488.5:645.2;
      if(abs(x-eye)<37&&abs(y-355)<15){
       float h=(x-eye)/33.5f;
       float lid=smooth(0,2.2f,min(y-(341.f+14*h*h),(368.7f-9*h*h)-y));
       float sample=x-gaze;int i=(int)sample;auto iris=src[y][i]*(1-(sample-i))+src[y][i+1]*(sample-i);
       c=c*(1-lid)+iris*lid;
      }
      // Off-axis strip softbox reflected by the curved lenses and metal rims.
      float lens=smooth(1,.90,powf(abs((x-eye)/60.f),4)+powf(abs((y-371.f)/41.f),4));
      float offset=(x-eye)+.43f*(y-370)-112*t;
      float spec=amt*2.2f*lens*(.28f*expf(-sq(offset/17))+.085f*expf(-sq((offset+24)/5)));
      float rim=gauss((abs(v.x)-151)/64,(y-300.f)/300);
      float dir=(v.x>0?1:-1)*t;
      c.r+=spec*(255-c.r)+rim*max(0.f,dir)*32;
      c.g+=spec*(255-c.g)+rim*abs(t)*8;
      c.b+=spec*(255-c.b)+rim*max(0.f,-dir)*29;
    }
    cur[x]={X*M/W,Y*N/H,dep+layer*500,c};
    if(y>(layer?0:490)&&x>lo&&(c.a+prev[x].c.a+cur[x-1].c.a+prev[x-1].c.a>0)){
     triangle(prev[x-1],prev[x],cur[x-1]);triangle(cur[x],cur[x-1],prev[x]);
    }
   }
   copy(cur+lo,cur+hi,prev+lo);
  }
 }
 vector<uint8_t> pixels(M*N*4);int i=0;
 for(auto c:buffer){for(auto q:{c.r,c.g,c.b,c.a*255})pixels[i++]=clamp(int(q+.5f),0,255);}
 uint8_t *out;auto bytes=WebPEncodeRGBA(pixels.data(),M,N,M*4,86,&out);char name[180];snprintf(name,sizeof name,"dist/assets/turn/%02d.webp",id+32);
 FILE *f=fopen(name,"wb");fwrite(out,1,bytes,f);fclose(f);WebPFree(out);
 }
};
int main(int argc,char **argv){
 build();
 #pragma omp parallel for schedule(dynamic) num_threads(5)
 for(int j=1;j<argc;j++){Render r;r.frame(atoi(argv[j]));}
}
