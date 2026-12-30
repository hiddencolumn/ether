/* Full loop on the host. No USB driver, timer peripheral, or physical radio. */
#include <stdio.h>
#define ETHER_HOST_TEST 1
#define ETHER_USB_TEST 1
#define ETHER_VID 0xABAC
#define ETHER_PID 0xBDCD
#include "../board/clock.c"
#include "../usb/ether_usb.c"
#include "../radio/energy.c"
#include "../main.c"

static void tick(void) {
    flag1 = 1;
    EP1CS = 0; /* Host finished any previous transfer. */
    app_cycle();
}
static void connect_host(void) {
    SETUP(0)=0; SETUP(1)=9; SETUP(2)=1; EVENTS=1;
    tick();
    assert(warming && !running && !ce);
    assert(EP1_TX(0)=='E' && EP1_TX(1)=='S' && EP1_TX(3)==0);
}
int main(void) {
    unsigned i;
    app_init();
    /* Let the one-byte clock wrap during startup. */
    for(i=0;i<250;i++) {
        tick();
        assert(!running && !ce);
    }
    connect_host();
    for(i=0;i<WARM_TICKS;i++) tick();
    assert(running && !fault && regs[5]==0);
    for(i=0;i<672;i++) {
        hit_test=i%2;
        app_cycle();
    }
    assert(pending && !ce);
    EP1CS=2;
    for(i=0;i<50;i++) app_cycle();
    assert(pending && ce_count==672);
    tick();
    assert(!pending && EP1_TX(0)=='E' && EP1_TX(1)=='T');
    assert(EP1_TX(2)==1 && EP1_TX(3)==0 && EP1_TX(4)==16 && EP1_TX(5)==42);
    for(i=0;i<42;i++) assert(EP1_TX(6+i)==(i%2)*16);
    for(i=0;i<2048;i++) tick(); /* Outlive the original bench trial. */
    assert(running && !fault && !ce);
    EVENTS=8; tick();
    assert(!running && !ce && !started);
    EVENTS=2; tick();
    assert(warming);
    badspi=1;
    for(i=0;i<WARM_TICKS;i++) tick();
    assert(fault && !ce && !running);
    assert(EP1_TX(0)=='E' && EP1_TX(1)=='S' && EP1_TX(3)==ETHER_SPI_ERROR);
    for(i=7;i<48;i++) assert(EP1_TX(i)==0);
    puts("Simulated full loop passed (warmup, wrap, stall, suspend, sensor error).");
    return 0;
}
