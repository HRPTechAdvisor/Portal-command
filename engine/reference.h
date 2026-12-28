#ifndef PORTAL_REFERENCE_H
#define PORTAL_REFERENCE_H
#ifdef __cplusplus
extern "C" {
#endif
int circle_contains(double x,double y,double cx,double cy,double radius);
double capture_advance(double progress,double rate,double delta,double direction);
#ifdef __cplusplus
}
#endif
#endif
