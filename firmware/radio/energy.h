#ifndef ETHER_ENERGY_H
#define ETHER_ENERGY_H
#include <stdint.h>
/* Input-only detector. A failed sensor stays off until the next startup. */
#define ETHER_DELAY_ERROR 1u
#define ETHER_SPI_ERROR 2u
#define ETHER_VERIFY_ERROR 3u
#define ETHER_THRESHOLD_ERROR 4u
extern uint8_t energy_error, energy_register, energy_wanted, energy_observed;
void energy_prepare(void);
uint8_t energy_start(void);
uint8_t energy_sample(uint8_t bin);
void energy_stop(void);
#endif
