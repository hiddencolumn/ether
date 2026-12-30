/* Host-only test and optional generator of simulated data. */
#include "ether_meter.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CHECK(condition) do { if (!(condition)) { \
    fprintf(stderr, "Check failed on line %d: %s\n", __LINE__, #condition); \
    exit(EXIT_FAILURE); \
} } while (0)

static void check_header(const ether_meter_t *m, unsigned seq)
{
    CHECK(m->frame[0] == 0x45 && m->frame[1] == 0x54);
    CHECK(m->frame[2] == 1 && m->frame[3] == (seq & 255u));
    CHECK(m->frame[4] == 16 && m->frame[5] == 42);
    CHECK(m->pass == 16 && m->bin == 0);
}

/* Integer-only synthetic signal. Two triangular peaks move over a low floor. */
static unsigned peak(int x, int center, int amplitude, int slope)
{
    int h = amplitude - slope * abs(x - center);
    return h > 0 ? (unsigned)h : 0u;
}

static unsigned simulated_count(int t, int bin)
{
    unsigned a = peak(bin, 4 + abs(t % 64 - 32), 15, 3);
    unsigned b = peak(bin, 29, 15 - abs(t % 24 - 12), 2);
    unsigned floor = ((bin * 7 + (t / 3) * 13) % 11) < 4;
    return (a > b ? a : b) + floor;
}

static void check_frame(ether_meter_t *m, unsigned seq, const uint8_t counts[42])
{
    unsigned p, b;
    for (p = 0; p < 16; ++p) {
        for (b = 0; b < 42; ++b) {
            /* Permute the 16 visits per bin and use a non-unit true value. */
            uint8_t hit = ((p * 5u + b) % 16u < counts[b]) ? 255u : 0u;
            CHECK(m->bin == b);
            CHECK(ether_meter_push(m, hit) == (p == 15 && b == 41));
        }
    }
    check_header(m, seq);
    CHECK(memcmp(&m->frame[6], counts, 42) == 0);
}

static void test_meter(void)
{
    ether_meter_t m;
    uint8_t counts[42];
    unsigned b, k;

    CHECK(sizeof(m.frame) == 48);
    memset(&m, 0xa5, sizeof(m));
    ether_meter_init(&m);
    memset(counts, 0, sizeof(counts));
    check_frame(&m, 0, counts);
    memset(counts, 16, sizeof(counts));
    check_frame(&m, 1, counts);
    memset(counts, 0, sizeof(counts));
    check_frame(&m, 2, counts);

    /* Every count from 0 to 16, including the sequence wrap at frame 256. */
    for (k = 3; k < 260; ++k) {
        for (b = 0; b < 42; ++b)
            counts[b] = (uint8_t)((b + k) % 17u);
        check_frame(&m, k, counts);
    }

    /* An incomplete frame must not leak into a new run. */
    for (k = 0; k < 671; ++k)
        CHECK(ether_meter_push(&m, 1) == 0);
    ether_meter_init(&m);
    memset(counts, 0, sizeof(counts));
    counts[0] = 1;
    counts[41] = 16;
    check_frame(&m, 0, counts);
}

static void write_example(const char *path)
{
    FILE *out = fopen(path, "wb");
    ether_meter_t m;
    uint8_t counts[42];
    int t, b;
    if (!out) {
        perror(path);
        exit(EXIT_FAILURE);
    }
    ether_meter_init(&m);
    for (t = 0; t < 256; ++t) {
        for (b = 0; b < 42; ++b)
            counts[b] = (uint8_t)simulated_count(t, b);
        check_frame(&m, (unsigned)t, counts);
        CHECK(fwrite(m.frame, 1, 48, out) == 48);
    }
    CHECK(fclose(out) == 0);
    puts("Wrote 256 simulated frames (12288 bytes).");
}

int main(int argc, char **argv)
{
    if (argc > 2) {
        fputs("Usage: test_meter [simulated-output-file]\n", stderr);
        return EXIT_FAILURE;
    }
    test_meter();
    puts("Energy counter checks passed.");
    if (argc == 2)
        write_example(argv[1]);
    return EXIT_SUCCESS;
}
