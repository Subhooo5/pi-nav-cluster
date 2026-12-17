#include "lcd.h"

#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

#define PIN_D0  4 /* D0..D7 = GPIO4..11 */
#define PIN_WR  12
#define PIN_RS  13
#define PIN_CS  16
#define PIN_RST 17

#define GPSET0 7
#define GPCLR0 10
#define GPLEV0 13

#define BIT(pin) (1u << (pin))

static volatile uint32_t *gpio;
static int slow, width, height;

int lcd_parse_arg(struct lcd_cfg *cfg, const char *arg)
{
    const char *eq = strchr(arg, '=');
    if (!eq)
        return 0;
    int v = (int)strtol(eq + 1, NULL, 0);
    size_t n = (size_t)(eq - arg);
    if (n == 4 && !strncmp(arg, "slow", 4))
        cfg->slow = v;
    else if (n == 5 && !strncmp(arg, "model", 5))
        cfg->model = v;
    else if (n == 6 && !strncmp(arg, "madctl", 6))
        cfg->madctl = v;
    else
        return 0;
    return 1;
}

int lcd_width(void) { return width; }
int lcd_height(void) { return height; }

static void sleep_ms(int ms)
{
    struct timespec ts = {ms / 1000, (ms % 1000) * 1000000L};
    nanosleep(&ts, NULL);
}

static void pin_output(int pin)
{
    volatile uint32_t *fsel = &gpio[pin / 10];
    int shift = (pin % 10) * 3;
    *fsel = (*fsel & ~(7u << shift)) | (1u << shift);
}

/* GPLEV0 reads stall until prior writes land: used as bus delay */
static inline void bus_wait(void)
{
    for (int i = 0; i < slow; i++)
        (void)gpio[GPLEV0];
}

static inline void write8(uint8_t b)
{
    gpio[GPCLR0] = ((uint32_t)(uint8_t)~b << PIN_D0) | BIT(PIN_WR);
    gpio[GPSET0] = (uint32_t)b << PIN_D0;
    bus_wait();
    gpio[GPSET0] = BIT(PIN_WR); /* latched on rising edge */
    bus_wait();
}

static void send(uint8_t cmd, const uint8_t *data, size_t n)
{
    gpio[GPCLR0] = BIT(PIN_RS);
    write8(cmd);
    gpio[GPSET0] = BIT(PIN_RS);
    for (size_t i = 0; i < n; i++)
        write8(data[i]);
}

#define CMD(c) send(c, NULL, 0)
#define SEND(c, ...) do { const uint8_t d_[] = {__VA_ARGS__}; send(c, d_, sizeof d_); } while (0)

static void init_ili9488(void)
{
    SEND(0xE0, 0x00, 0x03, 0x09, 0x08, 0x16, 0x0A, 0x3F, 0x78, 0x4C, 0x09, 0x0A, 0x08, 0x16, 0x1A, 0x0F);
    SEND(0xE1, 0x00, 0x16, 0x19, 0x03, 0x0F, 0x05, 0x32, 0x45, 0x46, 0x04, 0x0E, 0x0D, 0x35, 0x37, 0x0F);
    SEND(0xC0, 0x17, 0x15);       /* power control 1 */
    SEND(0xC1, 0x41);             /* power control 2 */
    SEND(0xC5, 0x00, 0x12, 0x80); /* VCOM */
    SEND(0xB0, 0x00);             /* interface mode */
    SEND(0xB1, 0xA0);             /* frame rate 60 Hz */
    SEND(0xB4, 0x02);             /* 2-dot inversion */
    SEND(0xB6, 0x02, 0x02, 0x3B); /* display function */
    SEND(0xE9, 0x00);
    SEND(0xF7, 0xA9, 0x51, 0x2C, 0x82);
}

static void init_ili9486(void)
{
    SEND(0xC0, 0x0E, 0x0E);
    SEND(0xC1, 0x41, 0x00);
    SEND(0xC2, 0x55);
    SEND(0xC5, 0x00, 0x00, 0x00, 0x00);
    SEND(0xE0, 0x0F, 0x1F, 0x1C, 0x0C, 0x0F, 0x08, 0x48, 0x98, 0x37, 0x0A, 0x13, 0x04, 0x11, 0x0D, 0x00);
    SEND(0xE1, 0x0F, 0x32, 0x2E, 0x0B, 0x0D, 0x05, 0x47, 0x75, 0x37, 0x06, 0x10, 0x03, 0x24, 0x20, 0x00);
    CMD(0x20); /* inversion off */
}

int lcd_init(const struct lcd_cfg *cfg)
{
    if (cfg->model != 9488 && cfg->model != 9486) {
        fprintf(stderr, "lcd: unsupported model %d (9488|9486)\n", cfg->model);
        return -1;
    }
    int fd = open("/dev/gpiomem", O_RDWR | O_SYNC);
    if (fd < 0) {
        perror("lcd: /dev/gpiomem");
        return -1;
    }
    void *map = mmap(NULL, 4096, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
    close(fd);
    if (map == MAP_FAILED) {
        perror("lcd: mmap");
        return -1;
    }
    gpio = map;
    slow = cfg->slow;

    gpio[GPSET0] = BIT(PIN_WR) | BIT(PIN_RS) | BIT(PIN_CS) | BIT(PIN_RST);
    for (int pin = PIN_D0; pin < PIN_D0 + 8; pin++)
        pin_output(pin);
    pin_output(PIN_WR);
    pin_output(PIN_RS);
    pin_output(PIN_CS);
    pin_output(PIN_RST);

    sleep_ms(5);
    gpio[GPCLR0] = BIT(PIN_RST);
    sleep_ms(20);
    gpio[GPSET0] = BIT(PIN_RST);
    sleep_ms(150);
    gpio[GPCLR0] = BIT(PIN_CS); /* only device on the bus: keep selected */

    CMD(0x01); /* software reset */
    sleep_ms(120);
    CMD(0x11); /* sleep out */
    sleep_ms(120);
    if (cfg->model == 9488)
        init_ili9488();
    else
        init_ili9486();
    SEND(0x3A, 0x55); /* 16 bpp */
    SEND(0x36, (uint8_t)cfg->madctl);
    CMD(0x29); /* display on */

    int landscape = cfg->madctl & 0x20; /* MV: row/column exchange */
    width = landscape ? 480 : 320;
    height = landscape ? 320 : 480;
    return 0;
}

void lcd_set_window(int x0, int y0, int x1, int y1)
{
    uint8_t col[] = {x0 >> 8, x0, x1 >> 8, x1};
    uint8_t row[] = {y0 >> 8, y0, y1 >> 8, y1};
    send(0x2A, col, sizeof col);
    send(0x2B, row, sizeof row);
    CMD(0x2C); /* memory write */
}

void lcd_push_pixels(const uint16_t *px, size_t n)
{
    for (size_t i = 0; i < n; i++) {
        write8(px[i] >> 8);
        write8(px[i]);
    }
}

void lcd_fill_rect(int x, int y, int w, int h, uint16_t color)
{
    lcd_set_window(x, y, x + w - 1, y + h - 1);
    for (size_t i = (size_t)w * h; i > 0; i--) {
        write8(color >> 8);
        write8(color);
    }
}
