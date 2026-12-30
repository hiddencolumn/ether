#ifndef ETHER_METER_H
#define ETHER_METER_H

#include <stdint.h>

#define ETHER_BINS        42u
#define ETHER_PASSES      16u
#define ETHER_HEADER_BYTES 6u
#define ETHER_FRAME_BYTES (ETHER_HEADER_BYTES + ETHER_BINS)

/* Use one state per independent input stream. A single caller owns the state.
 * The application may place this object in external data memory on an 8051. */
typedef struct {
    uint8_t frame[ETHER_FRAME_BYTES];
    uint8_t bin;    /* Next input index. Its center is 2400 + 2 * bin MHz. */
    uint8_t pass;   /* Completed passes in this frame. */
} ether_meter_t;

void ether_meter_init(ether_meter_t *m);

/* Supply one valid detector reading for m->bin. Any nonzero value is one hit.
 * Omit this call when a sample is missing and retry the same bin.
 * Returns 1 exactly when m->frame is complete. Copy or consume that frame
 * before the next push. The first sequence is 0 and wraps after 255. */
uint8_t ether_meter_push(ether_meter_t *m, uint8_t hit);

#endif
