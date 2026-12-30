#ifndef ETHER_CLOCK_H
#define ETHER_CLOCK_H
#include <stdint.h>
/* One tick is nominally 49.152 ms at 16 MHz / 12. Poll at least once per tick. */
void ether_clock_init(void);
void ether_clock_poll(void);
uint8_t ether_clock(void);
#endif
