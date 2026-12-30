/* Isolated software verification only. No hardware registers or operating
   system USB APIs are used. The identifiers below are host-only fixtures. */
#include <assert.h>
#include <stdio.h>
#define ETHER_USB_TEST
#define ETHER_VID 0xABAC
#define ETHER_PID 0xBDCD
#include "ether_usb.c"

static void ask(unsigned t,unsigned q,unsigned v,unsigned x,unsigned n) {
    SETUP(0)=(octet)(t); SETUP(1)=(octet)(q); SETUP(2)=(octet)(v); SETUP(3)=(octet)(v>>8);
    SETUP(4)=(octet)(x); SETUP(5)=(octet)(x>>8); SETUP(6)=(octet)(n); SETUP(7)=(octet)(n>>8);
    EVENTS=1; ether_usb_poll(1);
}

int main(void) {
    unsigned i;
    unsigned char frame[48]={'E','T',1,142,16,42};
    ether_usb_init();
    assert(!ether_usb_ready() && !ether_usb_send(frame));
    for (i=1;i<=5;i++) {
        assert(REG(0xC780+i)==0);
        assert(REG(0xC788+i)==(i==1 ? 32 : 0));
    }
    assert(REG(0xC788)==16);
    assert(REG(0xC7DE)==1 && REG(0xC7DF)==1);
    ask(128,6,256,0,8);
    assert(EP0CS==2 && REG(0xC7B5)==8 && EP0_TX(7)==64);
    ask(128,6,512,0,255);
    assert(REG(0xC7B5)==34 && EP0_TX(29)==0x81 && EP0_TX(31)==48);
    assert(EP0_TX(25)==sizeof report_desc);
    ask(129,6,0x2200,0,255);
    assert(REG(0xC7B5)==sizeof report_desc && EP0_TX(1)==0x45 && EP0_TX(2)==0xff);
    assert(EP0_TX(4)==1 && EP0_TX(15)==48);
    ask(0,9,1,0,0);
    assert(ether_usb_ready() && REG(0xC7DE)==3 && REG(0xC7DF)==1);
    ask(0xa1,1,256,0,48); assert(EP0CS==3);
    frame[7]=17; assert(!ether_usb_send(frame));
    frame[7]=16; assert(ether_usb_send(frame));
    assert(REG(0xC7B7)==48 && !ether_usb_ready() && !ether_usb_send(frame));
    for (i=0;i<48;i++) assert(EP1_TX(i)==frame[i]);
    ask(0xa1,1,256,0,48); assert(EP0CS==2 && REG(0xC7B5)==48);
    for (i=0;i<48;i++) assert(EP0_TX(i)==frame[i]);
    EP1CS=0; ask(0x21,10,256,0,0); assert(idle==1);
    FRAMELO=4; EVENTS=2; ether_usb_poll(1); assert(!ether_usb_ready());
    EP1CS=0; ask(0x21,10,0,0,0);
    ask(0x21,9,512,0,48); assert(EP0CS==3);
    ask(0x40,1,0,0,0); assert(EP0CS==3);
    ask(2,3,0,0x81,0); assert(!ether_usb_ready());
    ask(2,1,0,0x81,0); assert(ether_usb_ready());
    EVENTS=8; ether_usb_poll(1); assert(!ether_usb_ready());
    EVENTS=2; ether_usb_poll(1); assert(ether_usb_ready());
    EVENTS=16; ether_usb_poll(1); assert(!ether_usb_ready() && !have_frame);
    puts("USB descriptor, SETUP, aggregate frame, busy, halt, idle, suspend and reset cases passed.");
    return 0;
}
