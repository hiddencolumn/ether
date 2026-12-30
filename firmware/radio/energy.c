/* ETHER off-device engineering prototype, nRF24LU1+.
 * Nordic nRF24LU1+ PS 1.1 sections 6.3, 6.5, 6.6, 11.3.1 and 20.4.1.
 * Radio data pipes and auto-acknowledgements stay off. There is no transmit
 * path, no packet FIFO operation and no command interface from the host.
 * The physical RPD response with all pipes disabled needs bench verification.
 */
#include "energy.h"
#include "../meter/ether_meter.h"
#define FAIL 255u
#define ACTIVE_CONFIG 0x73u  /* mask IRQ outputs, power up in receive mode */
#define SLEEP_CONFIG 0x71u
#ifdef ETHER_HOST_TEST
#include "../tests/fake_radio.h"
#elif defined(__SDCC_mcs51)
__sfr __at (0xe5) E_RFDAT;
__sfr __at (0xe6) E_RFCTL;
__sbit __at (0x90) E_CE;
__sbit __at (0x91) E_CSN;
__sbit __at (0x92) E_RFCKEN;
__sbit __at (0xc0) E_RFRDY;
__sfr __at (0x89) E_TMOD;
__sfr __at (0x8a) E_TL0;
__sfr __at (0x8c) E_TH0;
__sbit __at (0x8c) E_TR0;
__sbit __at (0x8d) E_TF0;
__sbit __at (0xa9) E_ET0;
static void prepare(void) {
    E_CE = 0; E_CSN = 1; E_RFCKEN = 1;
    E_RFCTL = 0x10;  /* transfer mode from the working A2.1 meter */
    E_ET0 = 0; E_TR0 = 0; E_TF0 = 0;
    E_TMOD = (E_TMOD & 0xf0u) | 1u;
}
static void receive(uint8_t enable) { E_CE = (enable != 0); }
static void select_radio(uint8_t enable) { E_CSN = (enable == 0); }
static uint8_t spi_byte(uint8_t x, uint8_t *reply) {
    uint8_t guard = 255;
    E_RFDAT = x; E_RFRDY = 0;
    while (!E_RFRDY) if (--guard == 0) return 0;
    E_RFRDY = 0; *reply = E_RFDAT;
    return 1;
}
static uint8_t settle(void) {
    /* 272 timer ticks at 16 MHz / 12 = 204 us, above 170 us minimum. */
    uint16_t guard = 4000;
    E_TR0 = 0; E_TF0 = 0; E_TH0 = 0xfe; E_TL0 = 0xf0;
    E_TR0 = 1;
    while (!E_TF0 && guard) --guard;
    E_TR0 = 0;
    return E_TF0 ? 1 : 0;
}
#else
#error Use SDCC mcs51 for target source checks or ETHER_HOST_TEST for offline tests.
#endif
static uint8_t started;
uint8_t energy_error, energy_register, energy_wanted, energy_observed;
static void note(uint8_t code, uint8_t reg, uint8_t wanted, uint8_t observed) {
    if (energy_error) return;
    energy_error=code; energy_register=reg;
    energy_wanted=wanted; energy_observed=observed;
}
static uint8_t timed_wait(void) {
    if (settle()) return 1;
    note(ETHER_DELAY_ERROR,0,0,0);
    return 0;
}
void energy_prepare(void) {
    prepare(); started=0;
    energy_error=energy_register=energy_wanted=energy_observed=0;
}
static uint8_t transfer(uint8_t command,uint8_t value,uint8_t *reply) {
    uint8_t ignored;
    uint8_t ok;
    select_radio(1);
    ok = spi_byte(command,&ignored) && spi_byte(value,reply);
    select_radio(0);
    if (!ok) note(ETHER_SPI_ERROR,command & 31u,0,0);
    return ok;
}
static uint8_t pin_setting(uint8_t reg,uint8_t value) {
    uint8_t r;
    if (!transfer(0x20u | reg,value,&r) || !transfer(reg,0,&r)) return 0;
    /* Nordic PS 1.1, section 6.6: RF_SETUP bit 0 is obsolete.
       Ignore only that readback bit. All other bits must match. */
    if (r==value || (reg==0x06u && ((r ^ value) & 0xfeu)==0)) return 1;
    note(ETHER_VERIFY_ERROR,reg,value,r);
    return 0;
}
void energy_stop(void) {
    uint8_t unused;
    receive(0); select_radio(0); started=0;
    (void)transfer(0x20,SLEEP_CONFIG,&unused);
}
uint8_t energy_start(void) {
    if (!timed_wait() ||
        !pin_setting(0x01,0) || /* clear forced CRC condition before CONFIG readback */
        /* Check alternating bits while CE is low. Restore the channel first. */
        !pin_setting(0x05,0x15) ||
        !pin_setting(0x05,0x2a) ||
        !pin_setting(0x05,0) ||
        !pin_setting(0x00,SLEEP_CONFIG) ||
        !pin_setting(0x02,0) || /* all six RX address pipes disabled */
        !pin_setting(0x04,0) || /* no retry */
        !pin_setting(0x06,0) || /* 1 Mbps, carrier and PLL test modes off */
        !pin_setting(0x00,ACTIVE_CONFIG) ||
        !timed_wait()) {
        energy_stop();
        return 0;
    }
    started=1;
    return 1;
}
uint8_t energy_sample(uint8_t bin) {
    uint8_t reading;
    if (!started || bin>=ETHER_BINS) { note(ETHER_THRESHOLD_ERROR,5,ETHER_BINS-1u,bin); goto fault; }
    receive(0);
    if (!pin_setting(0x05,(uint8_t)(2u*bin))) goto fault;
    receive(1);
    if (!timed_wait()) goto fault;
    receive(0);
    if (!transfer(0x09,0,&reading)) goto fault;
    if (reading>1u) { note(ETHER_THRESHOLD_ERROR,9,1,reading); goto fault; }
    return reading;
fault:
    energy_stop();
    return FAIL;
}
