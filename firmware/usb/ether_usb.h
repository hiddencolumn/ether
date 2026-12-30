#ifndef ETHER_USB_H
#define ETHER_USB_H
/* Single application collection FF45:0001, unnumbered, interrupt IN only.
   Call from one loop, never from an ISR. Call poll even while not ready.
   ready = configured, awake and EP1 has space. send = 1 if copied. */
void ether_usb_init(void);
/* A new frame or sensor failure takes precedence over idle repeats. */
void ether_usb_poll(unsigned char allow_repeat);
unsigned char ether_usb_active(void);
unsigned char ether_usb_ready(void);
unsigned char ether_usb_reconfigured(void);
unsigned char ether_usb_status(unsigned char code, unsigned char reg,
                               unsigned char expected, unsigned char observed);
unsigned char ether_usb_send(const unsigned char *frame);
#endif
