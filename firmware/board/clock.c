/* Free-running timer 1 and watchdog, Nordic nRF24LU1+ PS 1.1.
 * Only a short modular clock is needed for startup and status messages. */
#include "clock.h"
#ifdef ETHER_HOST_TEST
static uint8_t div_tick,watch_ctl,watch_hi,watch_lo;
static uint8_t tmod1,tl1,th1,run1,flag1;
#else
#if !defined(__SDCC_mcs51)
#error Requires SDCC mcs51 or the host simulator
#endif
__sfr __at (0xb5) div_tick;
__sfr __at (0xad) watch_ctl;
__sfr __at (0xab) watch_hi;
__sfr __at (0xac) watch_lo;
__sfr __at (0x89) tmod1;
__sfr __at (0x8b) tl1;
__sfr __at (0x8d) th1;
__sbit __at (0x8e) run1;
__sbit __at (0x8f) flag1;
#endif

static uint8_t ticks;
static void service(void) {
    /* Do not overwrite an unfinished transfer to the slow clock domain. */
    if (watch_ctl & 0x10u) return;
    watch_hi=0;
    watch_lo=128; /* nominal 1.024 s at 32 kHz with divider set to 255 */
    watch_ctl=8;
}

void ether_clock_init(void) {
    ticks=0;
    div_tick=255;
    service();
    run1=0;
    tmod1=0x11; /* timer 1 for the clock, timer 0 for the radio */
    th1=0; tl1=0; flag1=0; run1=1;
}

void ether_clock_poll(void) {
    if (flag1) {
        flag1=0;
        service();
        ++ticks;
    }
}

uint8_t ether_clock(void) { return ticks; }
