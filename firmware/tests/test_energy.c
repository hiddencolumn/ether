#define ETHER_HOST_TEST 1
#include "../radio/energy.c"
#include <stdio.h>
int main(void) {
    unsigned i;
    /* Exercise every possible read of the RF_SETUP register.
       Only the obsolete low bit may vary. */
    for (i=0;i<=255u;++i) {
        energy_prepare();
        setup_xor=(uint8_t)i;
        if (i<2u) {
            if (!energy_start()) {
                fprintf(stderr,"FAIL: RF_SETUP value 0x%02x blocked startup.\n",i);
                return 1;
            }
            assert(energy_sample(0)==0);
            energy_stop();
        } else {
            assert(!energy_start() && !ce && !started && !selected);
        }
    }
    puts("RF_SETUP passed all 256 readbacks. Two accepted, 254 rejected.");
    energy_prepare();
    setup_xor=0;
    assert(energy_start());
    for(i=0;i<672;i++) {
        hit_test=(uint8_t)(i%2);
        assert(energy_sample((uint8_t)(i%42))==hit_test);
        assert(regs[5]==(i%42)*2 && !ce && !selected);
    }
    assert(wait_count==672 && ce_count==672);
    assert(energy_sample(42)==255);
    badwait=1;assert(energy_sample(0)==255&&!ce&&!started);badwait=0;
    mismatch=1;assert(!energy_start()&&!ce);mismatch=0;
    assert(energy_start());badspi=1;assert(energy_sample(0)==255&&!ce&&!selected);badspi=0;
    assert(energy_start());hit_test=255;assert(energy_sample(2)==255&&!ce);
    assert(energy_start());energy_stop();assert(regs[0]==0x71&&!ce);
    puts("Radio state machine passed with simulated SPI, timer and threshold bits.");
    return 0;
}
