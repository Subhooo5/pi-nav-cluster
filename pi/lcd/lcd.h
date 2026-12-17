#ifndef LCD_H
#define LCD_H

#include <stddef.h>
#include <stdint.h>

/* 8-bit parallel ILI9488/ILI9486, RGB565. Wiring in README.md. */

struct lcd_cfg {
    int slow;   /* extra GPLEV0 reads per WR edge; raise if the image is corrupt */
    int model;  /* 9488 | 9486 */
    int madctl; /* 0x48 portrait, 0x28 landscape, 0xE8 landscape flipped */
};

#define LCD_CFG_DEFAULT {.slow = 1, .model = 9488, .madctl = 0x28}

/* Parses "slow=N", "model=N" or "madctl=0xNN" into cfg. Returns 1 if arg was consumed. */
int lcd_parse_arg(struct lcd_cfg *cfg, const char *arg);

int lcd_init(const struct lcd_cfg *cfg); /* 0 on success */
int lcd_width(void);
int lcd_height(void);

/* Inclusive bounds; follow with lcd_push_pixels. */
void lcd_set_window(int x0, int y0, int x1, int y1);
void lcd_push_pixels(const uint16_t *px, size_t n);
void lcd_fill_rect(int x, int y, int w, int h, uint16_t color);

#endif
