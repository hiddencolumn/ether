/*
 * ETHER, off-device prototype for the nRF24LU1+ USB controller.
 * Source basis: Nordic nRF24LU1+ Product Specification v1.1, sections
 * 7.3-7.9 and Appendix A. USB 2.0 chapter 9 and HID 1.11.
 * No OUT or feature reports. No vendor requests or flash operations.
 * Assumes a fresh controller, a running USB clock and polling firmware.
 * USB 1209:0001 is a non-unique pid.codes test ID for private evaluation.
 * Do not distribute or sell devices using this identity.
 * Physical enumeration, timing and suspend power remain unvalidated.
 */
#include "ether_usb.h"
typedef unsigned char octet;
#if defined(ETHER_USB_TEST)
#define ROM
#define RAM
static volatile octet shadow[0x200];
#define REG(n) shadow[(n) - 0xC600u]
#define CLEAR_IRQ(reg,mask) do { (reg) &= (octet)~(mask); } while (0)
#elif defined(__SDCC_mcs51)
#define ROM __code
#define RAM __xdata
#define REG(n) (*((volatile __xdata octet *)(n)))
#define CLEAR_IRQ(reg,mask) do { (reg) = (mask); } while (0)
#else
#error Target an SDCC mcs51 build or use the isolated host test.
#endif
#if !defined(ETHER_VID) || !defined(ETHER_PID)
#error Supply USB identifiers assigned to your prototype.
#elif ETHER_VID < 1 || ETHER_VID >= 65535 || ETHER_PID < 1 || ETHER_PID >= 65535
#error USB IDs must fit a non-reserved 16-bit value.
#endif

#define EVENTS REG(0xC7AB)
#define EP0CS REG(0xC7B4)
#define EP1CS REG(0xC7B6)
#define EP0_TX(n) REG(0xC700u+(n))
#define EP1_TX(n) REG(0xC680u+(n))
#define SETUP(n) REG(0xC7E8u+(n))
#define FRAMELO REG(0xC7D8)
#define LE16(n) ((n)&255), (((n)>>8)&255)

static const ROM octet device_desc[] = {
    18,1,LE16(0x0200),0,0,0,64,LE16(ETHER_VID),LE16(ETHER_PID),
    LE16(0x0001),0,1,0,1
};
static const ROM octet language[] = {4,3,9,4};
static const ROM octet product[] = {
    24,3,'E',0,'T',0,'H',0,'E',0,'R',0,' ',0,'M',0,'e',0,'t',0,'e',0,'r',0
};
static const ROM octet report_desc[] = {
    0x06,0x45,0xff, /* vendor page */
    0x09,1,0xa1,1, /* application collection */
    0x15,0,0x26,0xff,0, /* logical range 0..255 */
    0x75,8,0x95,48, /* 48 bytes */
    0x19,2,0x29,49, /* one usage per byte */
    0x81,2,0xc0 /* input, data, variable, absolute */
};
static const ROM octet config_desc[] = {
    9,2,LE16(34),1,1,0,0x80,50, /* bus powered, 100 mA */
    9,4,0,0,1,3,0,0,0,
    9,0x21,LE16(0x0111),0,1,0x22,LE16(sizeof(report_desc)),
    7,5,0x81,3,LE16(48),8
};

static RAM octet saved[48], setup[8];
static octet session_changed, configured, asleep, have_frame, idle, last_sof;
static unsigned int elapsed_ms;

static void config(octet enable) {
    REG(0xC7DE) = 1; /* EP0 only during reconfiguration */
    EP1CS = 2; /* unarm and clear halt */
#ifdef ETHER_USB_TEST
    EP1CS = 0;
#endif
    REG(0xC7D7) = 0x11; /* select IN1 */
    REG(0xC7D7) = 0x31; /* DATA0 */
    configured = enable; session_changed=1;
    have_frame = idle = 0;
    elapsed_ms = 0;
    last_sof = FRAMELO;
    if (enable) REG(0xC7DE) = 3;
}

static void defaults(void) {
    octet i;
    /* EP0 OUT 64 B, IN arena starts at 64 B. EP0 IN and EP1 IN
       each get a 64 B slot. Zero the unused pointer registers (Appendix A). */
    REG(0xC7DD) = 0;
    REG(0xC7DF) = 1;
    REG(0xC7E0) = REG(0xC7E1) = 0;
    for (i=1; i<=5; ++i) {
        REG(0xC780u+i) = 0; /* No OUT endpoints beyond EP0. PS 7.7.3. */
        REG(0xC788u+i) = (i==1 ? 32 : 0);
    }
    REG(0xC788) = 16;
    REG(0xC7E2) = 12;
    REG(0xC7E3) = 0;
    asleep = 0;
    config(0);
}

void ether_usb_init(void) {
    REG(0xC7D6) = 8; /* keep pull-up disconnected during setup */
    REG(0xC7AC) = REG(0xC7AD) = REG(0xC7AE) = 0; /* poll IRQ flags */
    CLEAR_IRQ(EVENTS,0x1f);
    CLEAR_IRQ(REG(0xC7A9),0x3f);
    CLEAR_IRQ(REG(0xC7AA),0x3f);
    defaults();
    REG(0xC7D6) = 0;
}

/* Every supported reply fits in one EP0 transaction. */
static void reply(octet n) {
    if (EP0CS & 0x20) return; /* superseded SETUP */
    if (!setup[7] && n>setup[6]) n = setup[6];
    REG(0xC7B5) = n;
    EP0CS = 2; /* clear HSNak */
}
static void descriptor(const ROM octet *p, octet n) {
    octet i;
    for (i=0; i<n; i++) EP0_TX(i) = p[i];
    reply(n);
}
static void one(octet value) {
    EP0_TX(0) = value;
    reply(1);
}
static void control(void) {
    octet i,t,q,v,h,index,zero;
    EP0CS = 0x20; /* clear chgset before taking a stable snapshot */
#ifdef ETHER_USB_TEST
    EP0CS = 0;
#endif
    for (i=0;i<8;i++) setup[i]=SETUP(i);
    if (EP0CS & 0x20) return;
    t=setup[0]; q=setup[1]; v=setup[2]; h=setup[3]; index=setup[4];
    zero=!setup[6] && !setup[7];
    if (t==0x80 && q==6 && !v && !index && !setup[5]) {
        if (h==1) { descriptor(device_desc,sizeof device_desc); return; }
        if (h==2) { descriptor(config_desc,sizeof config_desc); return; }
        if (h==3) { descriptor(language,sizeof language); return; }
    }
    if (t==0x80 && q==6 && h==3 && v==1 && index==9 && setup[5]==4) {
        descriptor(product,sizeof product); return;
    }
    if (setup[5]) { EP0CS=3; return; }
    if (t==0x81 && q==6 && !v && !index) {
        if (h==0x21) { descriptor(config_desc+18,9); return; }
        if (h==0x22) { descriptor(report_desc,sizeof report_desc); return; }
    }
    /* SET_ADDRESS is managed by the controller. */
    if (t==0 && q==5 && !h && v<128 && !index && zero) { EP0CS=2; return; }
    if (t==0 && q==9 && !h && v<=1 && !index && zero) {
        config(v); EP0CS=2; return;
    }
    if (t==0x80 && q==8 && !h && !v && !index) { one(configured); return; }
    if (q==0 && !h && !v && (((t==0x80 || (t==0x81 && configured)) && !index) ||
          (t==0x82 && (!index || index==0x80 || (configured && index==0x81))))) {
        EP0_TX(0) = index==0x81 ? (EP1CS&1) : 0;
        EP0_TX(1) = 0;
        reply(2); return;
    }
    if (!configured) { EP0CS=3; return; }
    if (t==2 && !h && !v && index==0x81 && zero && (q==1 || q==3)) {
        if (q==1) { EP1CS=0; REG(0xC7D7)=0x11; REG(0xC7D7)=0x31; }
        else EP1CS=1;
        EP0CS=2; return;
    }
    if (!index && !v) {
        if (t==0x81 && q==10 && !h) { one(0); return; }
        if (t==1 && q==11 && !h && zero) { config(1); EP0CS=2; return; }
        if (t==0xa1 && q==2 && !h) { one(idle); return; }
        if (t==0x21 && q==10 && zero) {
            idle=h; elapsed_ms=0; last_sof=FRAMELO; EP0CS=2; return;
        }
        if (t==0xa1 && q==1 && h==1 && have_frame) {
            for (i=0;i<48;i++) EP0_TX(i)=saved[i];
            reply(48); return;
        }
    }
    EP0CS=3; /* unsupported request */
}

unsigned char ether_usb_reconfigured(void) {
    octet changed=session_changed;
    session_changed=0;
    return changed;
}
unsigned char ether_usb_active(void) {
    return configured && !asleep && !(EVENTS & 0x18) && !(EP1CS & 1);
}
unsigned char ether_usb_ready(void) {
    return ether_usb_active() && !(EP1CS & 2);
}

static void queue_saved(void) {
    octet i;
    for (i=0;i<48;i++) EP1_TX(i)=saved[i];
    REG(0xC7B7)=48;
#ifdef ETHER_USB_TEST
    EP1CS=2;
#endif
    elapsed_ms=0;
    last_sof=FRAMELO;
}

/* ES is a status message, always distinct from an ET observation.
   Save it for HID GET_REPORT too. No raw input, output or feature interface. */
unsigned char ether_usb_status(octet code, octet reg, octet expected, octet observed) {
    octet i;
    if (code>4 || (!code && (reg || expected || observed)) || !ether_usb_ready()) return 0;
    saved[0]='E'; saved[1]='S'; saved[2]=1; saved[3]=code;
    saved[4]=reg; saved[5]=expected; saved[6]=observed;
    for (i=7;i<48;i++) saved[i]=0;
    have_frame=1;
    queue_saved();
    return 1;
}
unsigned char ether_usb_send(const unsigned char *frame) {
    octet i;
    if (!frame || !ether_usb_ready()) return 0;
    if (frame[0]!='E' || frame[1]!='T' || frame[2]!=1 ||
        frame[4]!=16 || frame[5]!=42) return 0;
    for (i=6;i<48;i++) if (frame[i]>16) return 0;
    for (i=0;i<48;i++) saved[i]=frame[i];
    have_frame=1;
    queue_saved();
    return 1;
}

void ether_usb_poll(unsigned char allow_repeat) {
    octet events=EVENTS, now;
    if (events & 0x10) { CLEAR_IRQ(EVENTS,0x10); defaults(); }
    if (events & 2) { CLEAR_IRQ(EVENTS,2); asleep=0; }
    if (events & 8) { CLEAR_IRQ(EVENTS,8); asleep=1; }
    if (events & 4) CLEAR_IRQ(EVENTS,4);
    if (events & 1) { CLEAR_IRQ(EVENTS,1); asleep=0; control(); }
    if (REG(0xC7A9)&3) CLEAR_IRQ(REG(0xC7A9),3);
    if (allow_repeat && idle && have_frame && !asleep) {
        now=FRAMELO;
        if (elapsed_ms < 4u*idle) elapsed_ms += (octet)(now-last_sof);
        last_sof=now;
        if (elapsed_ms >= 4u*idle && ether_usb_ready()) queue_saved();
    }
}
