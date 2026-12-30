#include "ether_meter.h"

void ether_meter_init(ether_meter_t *m)
{
    uint8_t i;
    m->frame[0] = 0x45; /* E */
    m->frame[1] = 0x54; /* T */
    m->frame[2] = 1;
    m->frame[3] = 0;
    m->frame[4] = ETHER_PASSES;
    m->frame[5] = ETHER_BINS;
    for (i = ETHER_HEADER_BYTES; i < ETHER_FRAME_BYTES; ++i)
        m->frame[i] = 0;
    m->bin = 0;
    m->pass = 0;
}

uint8_t ether_meter_push(ether_meter_t *m, uint8_t hit)
{
    uint8_t offset;
    if (m->pass == ETHER_PASSES) {
        ++m->frame[3];
        m->pass = 0;
    }

    /* Replace each old count on its first sample, avoiding a clearing pass. */
    offset = (uint8_t)(ETHER_HEADER_BYTES + m->bin);
    if (m->pass == 0)
        m->frame[offset] = (hit != 0);
    else if (hit)
        ++m->frame[offset];

    if (++m->bin < ETHER_BINS)
        return 0;

    m->bin = 0;
    ++m->pass;
    return m->pass == ETHER_PASSES;
}
