/* Host-only radio bus simulator. Exercise the driver's actual transactions. */
#include <assert.h>
#include <string.h>
static uint8_t regs[32], cmd, selected, phase, ce, hit_test;
/* Set bits to flip only when reading RF_SETUP. */
static uint8_t setup_xor;
static unsigned int ce_count, wait_count, badwait, badspi, mismatch;
static void prepare(void) {
    ce=0; selected=0; ce_count=wait_count=0;
    memset(regs,0xff,sizeof(regs));
}
static void receive(uint8_t enable) {
    if (enable) {
        assert(!selected && regs[0]==0x73 && !regs[1] && !regs[2] && !regs[4]);
        assert(!regs[6] && regs[5]<=82 && !(regs[5]&1u));
        ++ce_count;
    }
    ce=enable;
}
static void select_radio(uint8_t yes) {assert(!ce);selected=yes;phase=0;}
static uint8_t settle(void) {if (ce) ++wait_count; return badwait?0:1;}
static uint8_t spi_byte(uint8_t x,uint8_t *reply) {
    assert(selected && !ce);
    if (badspi) return 0;
    if (!phase) {
        assert(x==0||x==1||x==2||x==4||x==5||x==6||x==9||
               x==0x20||x==0x21||x==0x22||x==0x24||x==0x25||x==0x26);
        cmd=x;phase=1;*reply=0;
    } else {
        assert(phase==1); phase=2;
        if(cmd & 0x20) {regs[cmd&31]=x;*reply=0;}
        else {
            assert(x==0);
            *reply=(cmd==9)?hit_test:(mismatch?0xff:regs[cmd]);
            if (cmd==6) *reply ^= setup_xor;
        }
    }
    return 1;
}
