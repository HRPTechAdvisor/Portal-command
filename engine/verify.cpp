#include "reference.h"
#include <algorithm>
#include <cassert>
#include <cmath>
#include <iostream>
#include <random>
/* Native deterministic stress verification of capture and radius invariants. */
int main() {
    std::mt19937_64 rng(0x504f5254414cULL);
    std::uniform_real_distribution<double> coord(-1800.0,1800.0), radius(1.0,350.0), progress(-100.0,100.0), rate(0.0,20.0), dt(0.0,0.25);
    for (int i=0;i<100000;++i) {
        auto x=coord(rng),y=coord(rng),cx=coord(rng),cy=coord(rng),r=radius(rng);
        auto dx=x-cx,dy=y-cy;
        assert(circle_contains(x,y,cx,cy,r)==(dx*dx+dy*dy<r*r));
        auto p=progress(rng),v=rate(rng),d=dt(rng),dir=i%2?1.0:-1.0;
        auto result=capture_advance(p,v,d,dir);
        assert(result>=-100.0&&result<=100.0);
        assert(dir>0?result>=p:result<=p);
        assert(std::abs(result-std::clamp(p+dir*v*d,-100.0,100.0))<1e-10);
    }
    assert(circle_contains(3,4,0,0,5)==0);
    assert(capture_advance(99,20,1,1)==100);
    assert(capture_advance(-99,20,1,-1)==-100);
    std::cout<<"100,000 deterministic native tactical invariants passed (C/C++).\n";
}
