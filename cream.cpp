// Visual model of a cosmetic surface. The coefficients express an art direction,
// not physical measurements. No dynamic allocation or host imports.
namespace {
constexpr int N = 96;
constexpr int cells = N*N;
constexpr float diameter = 2.84f;
constexpr float scale = N / diameter;
float height[cells], velocity[cells];
unsigned char pixels[cells];
float clamp(float x, float lo, float hi) { return x < lo ? lo : (x > hi ? hi : x); }
}
extern "C" {
unsigned char* surface_map() { return pixels; }
int resolution() { return N; }
void reset() {
  for (int i=0; i<cells; ++i) {
    velocity[i] = height[i] = 0.f;
    pixels[i] = 128;
  }
}

// A displaced centre and raised ring with approximately zero net volume.
void disturb(float x, float z, float radius, float strength, float body) {
  // A heavier base yields less to the same impulse. This also keeps deep
  // depressions within the displacement texture's signed range.
  strength *= 1.f-.62f*clamp(body,0.f,1.f);
  const float inv = 1.f/(radius*radius);
  for (int j=1; j<N-1; ++j) {
    const float dz=(j+.5f-N*.5f)/scale-z;
    if (dz < -radius || dz > radius) continue;
    for (int i=1; i<N-1; ++i) {
      const float dx=(i+.5f-N*.5f)/scale-x;
      const float r2=(dx*dx+dz*dz)*inv;
      if (r2<1.f) velocity[j*N+i] += strength*(4.f*r2-1.f)*(1.f-r2)*(1.f-r2);
    }
  }
}

void advance(float seconds, float body) {
  // Damped wave equation with a fixed circular boundary. Semi-implicit
  // Euler, substep chosen below the 2-D CFL limit even for the thinnest liquid.
  body=clamp(body,0.f,1.f);
  seconds=clamp(seconds,0.f,.09f);
  const int steps=1+int(seconds*110.f);
  const float dt=seconds/steps;
  const float speed=(1.87f-1.42f*body)*scale;
  const float atten=1.f/(1.f+(2.2f+body*7.1f)*dt);
  for(int step=0;step<steps;++step) {
    for(int y=1;y<N-1;++y) for(int x=1;x<N-1;++x) {
      const int i=y*N+x;
      const int a=2*x+1-N, b=2*y+1-N;
      if(a*a+b*b>=(N-1)*(N-1)) continue;
      const float lap=height[i-1]+height[i+1]+height[i-N]+height[i+N]-4.f*height[i];
      velocity[i]=(velocity[i]+dt*(speed*speed*lap-12.f*height[i]))*atten;
    }
    for(int i=N+1;i<cells-N-1;++i) height[i]+=dt*velocity[i];
  }
  for(int i=0;i<cells;++i)
    pixels[i]=static_cast<unsigned char>(clamp(128.5f+height[i]*768.f,0.f,255.f));
}
}
