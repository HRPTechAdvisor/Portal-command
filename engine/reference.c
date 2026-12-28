#include "reference.h"
#include <math.h>
/* Independent native reference for the browser's tactical geometry. */
int circle_contains(double x,double y,double cx,double cy,double radius) {
    return hypot(x-cx,y-cy)<radius;
}
double capture_advance(double progress,double rate,double delta,double direction) {
    return fmin(100.0,fmax(-100.0,progress+direction*rate*delta));
}
