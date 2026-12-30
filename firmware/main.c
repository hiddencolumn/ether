/* Continuous reference application. See README.md for differences from the bench unit. */
#include "board/clock.h"
#include "radio/energy.h"
#include "meter/ether_meter.h"
#include "usb/ether_usb.h"
#if defined(__SDCC_mcs51)
__sfr __at(0xa3) ether_clkctl;
__sbit __at(0xaf) ether_ea;
__sfr __at(0x8e) ether_ckcon;
static __xdata ether_meter_t meter;
#else
static ether_meter_t meter;
#endif
/* Clock wraps every 256 timer ticks. Use unsigned differences for short waits. */
#define WARM_TICKS 42u
#define STATUS_TICKS 5u
static uint8_t pending, running, fault, warming, since, status_due, last_status;
static void show_status(uint8_t now) {
    if (!status_due && (uint8_t)(now-last_status)<STATUS_TICKS) return;
    if (ether_usb_status(energy_error,energy_register,energy_wanted,energy_observed)) {
        status_due=0; last_status=now;
    }
}
static void step(void) {
    uint8_t hit,now=ether_clock();
    ether_usb_poll(running && !pending && !fault);
    if (ether_usb_reconfigured() || !ether_usb_active()) {
        if (running) energy_stop();
        running=pending=warming=0;
        status_due=1;
        if (!ether_usb_active()) return;
    }
    if (fault) {
        show_status(now);
        return;
    }
    if (!running) {
        if (!warming) {
            energy_prepare();
            warming=1; since=now; status_due=1;
        }
        if ((uint8_t)(now-since)<WARM_TICKS) {
            show_status(now);
            return;
        }
        warming=0;
        ether_meter_init(&meter);
        running=energy_start();
        if (!running) { fault=1; status_due=1; show_status(now); }
        return;
    }
    if (pending) {
        if (ether_usb_send(meter.frame)) pending=0;
        return;
    }
    hit=energy_sample(meter.bin);
    if (hit>1u) {
        fault=1; running=0; status_due=1;
        show_status(now);
        return;
    }
    pending=ether_meter_push(&meter,hit);
}

static void app_cycle(void) {
    ether_clock_poll();
    step();
}

static void app_init(void) {
    pending=running=fault=warming=0;
    since=last_status=0; status_due=1;
    ether_clock_init();
    ether_usb_init();
}

#if defined(__SDCC_mcs51)
void main(void) {
    ether_ea=0;
    ether_ckcon=1;
    ether_clkctl=0x80;
    app_init();
    for (;;) app_cycle();
}
#endif
